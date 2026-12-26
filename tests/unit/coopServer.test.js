// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { io as ioClient } from 'socket.io-client';
import { createCoopServer } from '../../server/index.js';

function connectClient(url) {
  return new Promise((resolve, reject) => {
    const socket = ioClient(url, {
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
    });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });
}

function emitAck(socket, event, payload = {}) {
  return new Promise((resolve) => {
    socket.emit(event, payload, (res) => resolve(res));
  });
}

function waitForEvent(socket, event, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out waiting for event "${event}"`)),
      timeoutMs
    );
    socket.once(event, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

describe('Socket.IO 2-Player Cooperative Server', () => {
  let server;
  let url;
  const sockets = [];

  beforeEach(async () => {
    server = createCoopServer({ port: 0 });
    const { port } = await server.start();
    url = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    while (sockets.length) {
      const s = sockets.pop();
      s.disconnect();
    }
    await server.close();
  });

  it('synchronizes room creation, joining, live selections, found words, chat, reconnect, and shared victory', async () => {
    const p1 = await connectClient(url);
    const p2 = await connectClient(url);
    sockets.push(p1, p2);

    // Player 1 creates room
    const created = await emitAck(p1, 'room:create', {
      playerName: 'Alex',
      difficulty: 'easy',
      category: 'animals',
    });
    expect(created.ok).toBe(true);
    expect(created.roomCode).toMatch(/^[A-Z0-9]{6}$/);
    const code = created.roomCode;

    // Player 2 joins room
    const p1RoomUpdatedPromise = waitForEvent(p1, 'room:updated');
    const joined = await emitAck(p2, 'room:join', {
      playerName: 'Sam',
      roomCode: code,
    });
    expect(joined.ok).toBe(true);
    const p1Updated = await p1RoomUpdatedPromise;
    expect(p1Updated.players.length).toBe(2);

    // 3rd player is rejected gracefully
    const p3 = await connectClient(url);
    sockets.push(p3);
    const full = await emitAck(p3, 'room:join', { playerName: 'Extra', roomCode: code });
    expect(full.ok).toBe(false);
    expect(full.error).toMatch(/2 players/i);

    // Start shared game
    const p1StartedPromise = waitForEvent(p1, 'game:started');
    const p2StartedPromise = waitForEvent(p2, 'game:started');
    const startRes = await emitAck(p1, 'game:start', { difficulty: 'easy', category: 'animals' });
    expect(startRes.ok).toBe(true);

    const [room1, room2] = await Promise.all([p1StartedPromise, p2StartedPromise]);
    expect(room1.puzzle.id).toBe(room2.puzzle.id);
    expect(room1.puzzle.words.length).toBe(12);

    // Live partner selection sync
    const partnerSelPromise = waitForEvent(p2, 'partner:selection');
    p1.emit('selection:update', {
      cells: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
      ],
    });
    const partnerSel = await partnerSelPromise;
    expect(partnerSel.name).toBe('Alex');
    expect(partnerSel.cells.length).toBe(2);

    // Chat sync
    const chatPromise = waitForEvent(p1, 'chat:message');
    const chatAck = await emitAck(p2, 'chat:send', { text: 'I see one on top!' });
    expect(chatAck.ok).toBe(true);
    const receivedChat = await chatPromise;
    expect(receivedChat.text).toBe('I see one on top!');
    expect(receivedChat.senderName).toBe('Sam');

    // Player 1 finds word #1 -> synced to Player 2
    const w0 = room1.puzzle.words[0];
    const p2WordPromise = waitForEvent(p2, 'word:found');
    const submitAck = await emitAck(p1, 'selection:submit', { cells: w0.cells });
    expect(submitAck.status).toBe('found');
    const wordEvent = await p2WordPromise;
    expect(wordEvent.foundWord.id).toBe(w0.id);
    expect(wordEvent.foundWord.foundByName).toBe('Alex');
    expect(wordEvent.foundCount).toBe(1);

    // Duplicate word rejected
    const dup = await emitAck(p2, 'selection:submit', { cells: w0.cells });
    expect(dup.status).toBe('already-found');

    // Team hint sync
    const hintPromise = waitForEvent(p1, 'hint:updated');
    const hintRes = await emitAck(p2, 'hint:use');
    expect(hintRes.ok).toBe(true);
    const hintUpdate = await hintPromise;
    expect(hintUpdate.activeHint).not.toBeNull();
    expect(hintUpdate.hintsUsed).toBe(1);

    // Disconnect & reconnect Player 2 using token
    const disconnectNotice = waitForEvent(p1, 'room:updated');
    p2.disconnect();
    const afterDisconnect = await disconnectNotice;
    expect(afterDisconnect.players.find((p) => p.name === 'Sam').connected).toBe(false);

    const p2Reconnected = await connectClient(url);
    sockets.push(p2Reconnected);
    const rejoinRes = await emitAck(p2Reconnected, 'room:reconnect', {
      roomCode: code,
      playerToken: joined.playerToken,
    });
    expect(rejoinRes.ok).toBe(true);
    expect(rejoinRes.room.foundWords.length).toBe(1);
    expect(rejoinRes.room.players.find((p) => p.name === 'Sam').connected).toBe(true);

    // Both players finish remaining words -> shared victory!
    const remaining = room1.puzzle.words.slice(1);
    for (let i = 0; i < remaining.length; i++) {
      const actor = i % 2 === 0 ? p2Reconnected : p1;
      const donePromise =
        i === remaining.length - 1 ? waitForEvent(p1, 'word:found') : null;
      const res = await emitAck(actor, 'selection:submit', { cells: remaining[i].cells });
      expect(res.status).toBe('found');
      if (donePromise) {
        const finalEvent = await donePromise;
        expect(finalEvent.status).toBe('completed');
        expect(finalEvent.foundCount).toBe(12);
      }
    }
  });
});
