import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { generateWordSearch } from '../src/engine/wordSearchEngine.js';
import { validateSelection } from '../src/engine/selectionEngine.js';
import { getDifficultyConfig } from '../src/data/difficulties.js';
import { getCategoryById } from '../src/data/categories.js';
import { getWordColor } from '../src/utils/helpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '../dist');

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_PLAYERS = 2;
const DISCONNECT_CLEANUP_MS = 2 * 60 * 1000; // 2-minute grace window for reconnect
const MAX_CHAT_MESSAGES = 80;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function generateRoomCode(existingRooms) {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      const idx = crypto.randomInt(0, ROOM_CODE_ALPHABET.length);
      code += ROOM_CODE_ALPHABET[idx];
    }
    if (!existingRooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function sanitizeName(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 20);
  return cleaned || 'Player';
}

function sanitizeMessage(raw) {
  return String(raw || '').trim().slice(0, 240);
}

/**
 * Compute authoritative elapsed seconds for a room.
 */
function getElapsedSeconds(room, now = Date.now()) {
  if (!room.timer) return 0;
  let totalMs = room.timer.accumulatedMs;
  if (room.status === 'playing' && room.timer.runningSince) {
    totalMs += Math.max(0, now - room.timer.runningSince);
  }
  return Math.floor(totalMs / 1000);
}

/**
 * Build a client-safe snapshot of the cooperative room (hiding secret player tokens).
 */
function buildRoomSnapshot(room) {
  return {
    code: room.code,
    status: room.status, // 'waiting' | 'playing' | 'paused' | 'completed'
    difficulty: room.difficulty,
    category: room.category,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      connected: p.connected,
      color: p.color,
      wordsHelpedCount: p.wordsHelpedCount,
      lastSeenAt: p.lastSeenAt,
    })),
    puzzle: room.puzzle,
    foundWords: room.foundWords,
    hintsRemaining: room.hintsRemaining,
    hintsUsed: room.hintsUsed,
    activeHint: room.activeHint,
    elapsedSeconds: getElapsedSeconds(room),
    chat: room.chat,
    completedAt: room.completedAt,
    createdAt: room.createdAt,
  };
}

/**
 * Static SPA server helper for production deployments (when dist/ exists).
 */
function handleHttpRequest(req, res, rooms) {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, activeRooms: rooms.size }));
    return;
  }

  if (fs.existsSync(DIST_DIR)) {
    const safeRel = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = path.join(DIST_DIR, safeRel === '/' ? 'index.html' : safeRel);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ service: 'WordHunt 3D Cooperative Server', status: 'running' }));
}

export function createCoopServer({ port = Number(process.env.PORT) || 3001 } = {}) {
  const rooms = new Map();
  const cleanupTimers = new Map();

  const httpServer = http.createServer((req, res) => handleHttpRequest(req, res, rooms));
  const corsOrigin = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim())
    : '*';

  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST'],
    },
    pingTimeout: 20000,
    pingInterval: 10000,
  });

  function cancelRoomCleanup(code) {
    const existing = cleanupTimers.get(code);
    if (existing) {
      clearTimeout(existing);
      cleanupTimers.delete(code);
    }
  }

  function scheduleRoomCleanup(code) {
    cancelRoomCleanup(code);
    const timer = setTimeout(() => {
      const room = rooms.get(code);
      if (room && room.players.every((p) => !p.connected)) {
        rooms.delete(code);
      }
      cleanupTimers.delete(code);
    }, DISCONNECT_CLEANUP_MS);
    cleanupTimers.set(code, timer);
  }

  function addSystemMessage(room, text) {
    const msg = {
      id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'system',
      text,
      timestamp: Date.now(),
    };
    room.chat.push(msg);
    if (room.chat.length > MAX_CHAT_MESSAGES) room.chat.shift();
    io.to(room.code).emit('chat:message', msg);
  }

  function createSharedPuzzle(room, difficulty, category) {
    const diffCfg = getDifficultyConfig(difficulty || room.difficulty);
    const catCfg = category === 'random' ? 'random' : getCategoryById(category || room.category).id;
    const puzzle = generateWordSearch({
      difficulty: diffCfg.id,
      category: catCfg,
    });
    room.difficulty = puzzle.difficulty;
    room.category = puzzle.category;
    room.puzzle = puzzle;
    room.foundWords = [];
    room.hintsRemaining = diffCfg.maxHints;
    room.hintsUsed = 0;
    room.activeHint = null;
    room.completedAt = null;
    room.timer = {
      accumulatedMs: 0,
      runningSince: Date.now(),
    };
    room.status = 'playing';
    room.players.forEach((p) => {
      p.wordsHelpedCount = 0;
    });
  }

  function bindSocketToRoom(socket, room, player) {
    socket.data.roomCode = room.code;
    socket.data.playerId = player.id;
    socket.join(room.code);
    cancelRoomCleanup(room.code);
  }

  function getActiveContext(socket) {
    const { roomCode, playerId } = socket.data || {};
    if (!roomCode || !playerId) return null;
    const room = rooms.get(roomCode);
    if (!room) return null;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return null;
    return { room, player };
  }

  // Periodically sync shared elapsed time while a room is actively playing
  const timerInterval = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      if (room.status === 'playing') {
        io.to(room.code).emit('timer:sync', {
          elapsedSeconds: getElapsedSeconds(room, now),
        });
      }
    }
  }, 1000);

  io.on('connection', (socket) => {
    socket.on('room:create', (payload = {}, ack = () => {}) => {
      try {
        const name = sanitizeName(payload.playerName);
        const difficulty = getDifficultyConfig(payload.difficulty || 'medium').id;
        const category = payload.category === 'random' ? 'random' : getCategoryById(payload.category || 'animals').id;

        const code = generateRoomCode(rooms);
        const playerId = crypto.randomUUID();
        const playerToken = crypto.randomBytes(18).toString('hex');

        const host = {
          id: playerId,
          token: playerToken,
          name,
          isHost: true,
          connected: true,
          socketId: socket.id,
          color: '#7C5CFC',
          wordsHelpedCount: 0,
          lastSeenAt: Date.now(),
        };

        const room = {
          code,
          status: 'waiting',
          difficulty,
          category,
          players: [host],
          puzzle: null,
          foundWords: [],
          hintsRemaining: 0,
          hintsUsed: 0,
          activeHint: null,
          timer: { accumulatedMs: 0, runningSince: null },
          chat: [],
          completedAt: null,
          createdAt: Date.now(),
        };

        rooms.set(code, room);
        bindSocketToRoom(socket, room, host);
        addSystemMessage(room, `${host.name} created the room. Share code ${code} to play together!`);

        ack({
          ok: true,
          roomCode: code,
          playerId,
          playerToken,
          room: buildRoomSnapshot(room),
        });
      } catch (err) {
        ack({ ok: false, error: err.message || 'Unable to create room.' });
      }
    });

    socket.on('room:join', (payload = {}, ack = () => {}) => {
      const code = String(payload.roomCode || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
      const name = sanitizeName(payload.playerName);

      const room = rooms.get(code);
      if (!room) {
        ack({ ok: false, error: 'Room not found. Double-check the 6-character code.' });
        return;
      }

      if (room.players.length >= MAX_PLAYERS) {
        ack({ ok: false, error: 'This cooperative room already has 2 players.' });
        return;
      }

      const playerId = crypto.randomUUID();
      const playerToken = crypto.randomBytes(18).toString('hex');

      const partner = {
        id: playerId,
        token: playerToken,
        name,
        isHost: false,
        connected: true,
        socketId: socket.id,
        color: '#39D5C8',
        wordsHelpedCount: 0,
        lastSeenAt: Date.now(),
      };

      room.players.push(partner);
      bindSocketToRoom(socket, room, partner);

      // Keep host informed and broadcast updated player list
      addSystemMessage(room, `${partner.name} joined the team!`);
      io.to(room.code).emit('room:updated', buildRoomSnapshot(room));

      ack({
        ok: true,
        roomCode: room.code,
        playerId,
        playerToken,
        room: buildRoomSnapshot(room),
      });
    });

    socket.on('room:reconnect', (payload = {}, ack = () => {}) => {
      const code = String(payload.roomCode || '').trim().toUpperCase();
      const token = String(payload.playerToken || '').trim();
      const room = rooms.get(code);

      if (!room || !token) {
        ack({ ok: false, error: 'Session expired or room no longer exists.' });
        return;
      }

      const player = room.players.find((p) => p.token === token);
      if (!player) {
        ack({ ok: false, error: 'Could not verify your seat in this room.' });
        return;
      }

      player.connected = true;
      player.socketId = socket.id;
      player.lastSeenAt = Date.now();
      bindSocketToRoom(socket, room, player);

      addSystemMessage(room, `${player.name} reconnected!`);
      io.to(room.code).emit('room:updated', buildRoomSnapshot(room));

      ack({
        ok: true,
        roomCode: room.code,
        playerId: player.id,
        playerToken: player.token,
        room: buildRoomSnapshot(room),
      });
    });

    socket.on('room:updateSettings', (payload = {}, ack = () => {}) => {
      const ctx = getActiveContext(socket);
      if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
      const { room } = ctx;
      if (room.status !== 'waiting') {
        return ack({ ok: false, error: 'Settings can only change before starting.' });
      }
      if (payload.difficulty) {
        room.difficulty = getDifficultyConfig(payload.difficulty).id;
      }
      if (payload.category) {
        room.category = payload.category === 'random' ? 'random' : getCategoryById(payload.category).id;
      }
      io.to(room.code).emit('room:updated', buildRoomSnapshot(room));
      return ack({ ok: true });
    });

    socket.on('game:start', (payload = {}, ack = () => {}) => {
      const ctx = getActiveContext(socket);
      if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
      const { room, player } = ctx;

      if (room.players.length < 2) {
        return ack({ ok: false, error: 'Wait for your teammate to join before starting.' });
      }

      try {
        createSharedPuzzle(room, payload.difficulty, payload.category);
        addSystemMessage(
          room,
          `${player.name} started a shared ${getDifficultyConfig(room.difficulty).name} puzzle! Work together to find all ${room.puzzle.words.length} words.`
        );
        io.to(room.code).emit('game:started', buildRoomSnapshot(room));
        return ack({ ok: true });
      } catch (err) {
        return ack({ ok: false, error: err.message || 'Could not start puzzle.' });
      }
    });

    socket.on('game:restart', (payload = {}, ack = () => {}) => {
      const ctx = getActiveContext(socket);
      if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
      const { room, player } = ctx;

      try {
        createSharedPuzzle(room, payload.difficulty, payload.category);
        addSystemMessage(room, `${player.name} started a fresh shared puzzle!`);
        io.to(room.code).emit('game:started', buildRoomSnapshot(room));
        return ack({ ok: true });
      } catch (err) {
        return ack({ ok: false, error: err.message || 'Could not restart puzzle.' });
      }
    });

    socket.on('selection:update', (payload = {}) => {
      const ctx = getActiveContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      if (room.status !== 'playing' || !Array.isArray(payload.cells)) return;

      const safeCells = payload.cells
        .slice(0, 20)
        .filter((c) => Number.isInteger(c?.row) && Number.isInteger(c?.col))
        .map((c) => ({ row: c.row, col: c.col }));

      socket.to(room.code).emit('partner:selection', {
        playerId: player.id,
        name: player.name,
        color: player.color,
        cells: safeCells,
      });
    });

    socket.on('selection:clear', () => {
      const ctx = getActiveContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      socket.to(room.code).emit('partner:selection', {
        playerId: player.id,
        name: player.name,
        color: player.color,
        cells: [],
      });
    });

    socket.on('selection:submit', (payload = {}, ack = () => {}) => {
      const ctx = getActiveContext(socket);
      if (!ctx) return ack({ ok: false, status: 'error', reason: 'Not in a room.' });
      const { room, player } = ctx;

      if (room.status !== 'playing' || !room.puzzle) {
        return ack({ ok: false, status: 'ignored' });
      }

      const result = validateSelection({
        cells: payload.cells,
        grid: room.puzzle.grid,
        targetWords: room.puzzle.words,
        foundWordIds: room.foundWords.map((fw) => fw.id),
        allowBackward: room.puzzle.allowBackward,
        allowedDirections: room.puzzle.allowedDirections,
      });

      // Always clear partner preview after submitting
      socket.to(room.code).emit('partner:selection', {
        playerId: player.id,
        name: player.name,
        color: player.color,
        cells: [],
      });

      if (result.status !== 'found') {
        return ack({
          ok: true,
          status: result.status,
          letters: result.letters,
          reason: result.reason,
          matchedDisplay: result.matchedWord?.display,
        });
      }

      const colorIndex = room.foundWords.length;
      const color = getWordColor(colorIndex);
      const newFound = {
        id: result.matchedWord.id,
        word: result.matchedWord.word,
        display: result.matchedWord.display,
        cells: result.selectedCells,
        colorIndex,
        color,
        foundById: player.id,
        foundByName: player.name,
        foundAt: Date.now(),
      };

      room.foundWords.push(newFound);
      player.wordsHelpedCount += 1;

      if (room.activeHint && room.activeHint.wordId === newFound.id) {
        room.activeHint = null;
      }

      const isComplete = room.foundWords.length === room.puzzle.words.length;
      if (isComplete) {
        const now = Date.now();
        if (room.timer.runningSince) {
          room.timer.accumulatedMs += Math.max(0, now - room.timer.runningSince);
          room.timer.runningSince = null;
        }
        room.status = 'completed';
        room.completedAt = now;
      }

      addSystemMessage(room, `${player.name} spotted ${newFound.display}!`);

      io.to(room.code).emit('word:found', {
        foundWord: newFound,
        foundCount: room.foundWords.length,
        totalCount: room.puzzle.words.length,
        activeHint: room.activeHint,
        status: room.status,
        elapsedSeconds: getElapsedSeconds(room),
        players: room.players.map((p) => ({
          id: p.id,
          name: p.name,
          isHost: p.isHost,
          connected: p.connected,
          color: p.color,
          wordsHelpedCount: p.wordsHelpedCount,
        })),
      });

      return ack({ ok: true, status: 'found', foundWord: newFound });
    });

    socket.on('hint:use', (arg1, arg2) => {
      const ack = typeof arg1 === 'function' ? arg1 : typeof arg2 === 'function' ? arg2 : () => {};
      const ctx = getActiveContext(socket);
      if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
      const { room, player } = ctx;

      if (room.status !== 'playing' || !room.puzzle) {
        return ack({ ok: false, error: 'Puzzle is not active.' });
      }
      if (room.hintsRemaining <= 0) {
        return ack({ ok: false, error: 'No team hints left for this puzzle.' });
      }

      const foundSet = new Set(room.foundWords.map((fw) => fw.id));
      const nextWord = room.puzzle.words.find((w) => !foundSet.has(w.id));
      if (!nextWord) {
        return ack({ ok: false, error: 'All words are already discovered!' });
      }

      room.hintsRemaining -= 1;
      room.hintsUsed += 1;
      room.activeHint = {
        wordId: nextWord.id,
        display: nextWord.display,
        start: nextWord.start,
        direction: nextWord.direction,
        requestedBy: player.name,
        createdAt: Date.now(),
      };

      addSystemMessage(
        room,
        `${player.name} used a team hint for "${nextWord.display}" (row ${nextWord.start.row + 1}, col ${nextWord.start.col + 1}).`
      );

      io.to(room.code).emit('hint:updated', {
        hintsRemaining: room.hintsRemaining,
        hintsUsed: room.hintsUsed,
        activeHint: room.activeHint,
      });

      return ack({ ok: true, activeHint: room.activeHint });
    });

    socket.on('game:togglePause', (arg1, arg2) => {
      const ack = typeof arg1 === 'function' ? arg1 : typeof arg2 === 'function' ? arg2 : () => {};
      const ctx = getActiveContext(socket);
      if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
      const { room, player } = ctx;
      const now = Date.now();

      if (room.status === 'playing') {
        if (room.timer.runningSince) {
          room.timer.accumulatedMs += Math.max(0, now - room.timer.runningSince);
          room.timer.runningSince = null;
        }
        room.status = 'paused';
        addSystemMessage(room, `${player.name} paused the shared timer.`);
      } else if (room.status === 'paused') {
        room.timer.runningSince = now;
        room.status = 'playing';
        addSystemMessage(room, `${player.name} resumed the game.`);
      } else {
        return ack({ ok: false, error: 'Cannot pause right now.' });
      }

      io.to(room.code).emit('room:statusChanged', {
        status: room.status,
        elapsedSeconds: getElapsedSeconds(room, now),
        changedBy: player.name,
      });
      return ack({ ok: true, status: room.status });
    });

    socket.on('chat:send', (payload = {}, ack = () => {}) => {
      const ctx = getActiveContext(socket);
      if (!ctx) return ack({ ok: false, error: 'Not in a room.' });
      const { room, player } = ctx;

      const text = sanitizeMessage(payload.text);
      if (!text) return ack({ ok: false, error: 'Message cannot be empty.' });

      const msg = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: 'player',
        playerId: player.id,
        senderName: player.name,
        senderColor: player.color,
        text,
        timestamp: Date.now(),
      };
      room.chat.push(msg);
      if (room.chat.length > MAX_CHAT_MESSAGES) room.chat.shift();

      io.to(room.code).emit('chat:message', msg);
      return ack({ ok: true, message: msg });
    });

    socket.on('room:leave', (arg1, arg2) => {
      const ack = typeof arg1 === 'function' ? arg1 : typeof arg2 === 'function' ? arg2 : () => {};
      const ctx = getActiveContext(socket);
      if (!ctx) return ack({ ok: true });
      const { room, player } = ctx;

      socket.leave(room.code);
      socket.data.roomCode = null;
      socket.data.playerId = null;

      room.players = room.players.filter((p) => p.id !== player.id);

      if (room.players.length === 0) {
        cancelRoomCleanup(room.code);
        rooms.delete(room.code);
      } else {
        if (player.isHost && room.players[0]) {
          room.players[0].isHost = true;
        }
        // Return room to waiting state if partner leaves mid-game
        if (room.status === 'playing' || room.status === 'paused') {
          room.status = 'waiting';
          room.puzzle = null;
          room.foundWords = [];
          room.activeHint = null;
          room.timer = { accumulatedMs: 0, runningSince: null };
        }
        addSystemMessage(room, `${player.name} left the room.`);
        io.to(room.code).emit('room:updated', buildRoomSnapshot(room));
      }

      return ack({ ok: true });
    });

    socket.on('disconnect', () => {
      const ctx = getActiveContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      // Ignore stale disconnect if player already reconnected on a newer socket
      if (player.socketId !== socket.id) return;

      player.connected = false;
      player.lastSeenAt = Date.now();

      // Clear any lingering selection highlight from the disconnected partner
      socket.to(room.code).emit('partner:selection', {
        playerId: player.id,
        name: player.name,
        color: player.color,
        cells: [],
      });

      addSystemMessage(
        room,
        `${player.name} lost connection — waiting for them to reconnect…`
      );
      io.to(room.code).emit('room:updated', buildRoomSnapshot(room));

      if (room.players.every((p) => !p.connected)) {
        scheduleRoomCleanup(room.code);
      }
    });
  });

  function start() {
    return new Promise((resolve) => {
      httpServer.listen(port, '0.0.0.0', () => {
        const addr = httpServer.address();
        const actualPort = typeof addr === 'object' && addr ? addr.port : port;
        resolve({ port: actualPort });
      });
    });
  }

  function close() {
    clearInterval(timerInterval);
    for (const timer of cleanupTimers.values()) clearTimeout(timer);
    cleanupTimers.clear();
    return new Promise((resolve) => {
      io.close(() => {
        httpServer.close(() => resolve());
      });
    });
  }

  return { io, httpServer, rooms, start, close };
}

// Start automatically when invoked directly via `node server/index.js`
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const srv = createCoopServer();
  srv.start().then(({ port }) => {
    console.log(`WordHunt 3D Cooperative Server listening on http://localhost:${port}`);
  });
}
