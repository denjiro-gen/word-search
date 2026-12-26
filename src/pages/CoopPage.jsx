import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Lightbulb, RefreshCw } from 'lucide-react';
import GameGrid from '../components/GameGrid.jsx';
import WordList from '../components/WordList.jsx';
import PauseOverlay from '../components/PauseOverlay.jsx';
import CoopLobby from '../components/coop/CoopLobby.jsx';
import CoopWaitingRoom from '../components/coop/CoopWaitingRoom.jsx';
import CoopHeader from '../components/coop/CoopHeader.jsx';
import CoopChat from '../components/coop/CoopChat.jsx';
import CoopVictoryModal from '../components/coop/CoopVictoryModal.jsx';
import { useGameStore } from '../store/gameStore.js';
import {
  clearCoopSession,
  createCoopSocket,
  emitWithAck,
  loadCoopSession,
  saveCoopSession,
} from '../utils/coopClient.js';
import {
  playCompletionSound,
  playHintSound,
  playInvalidSound,
  playWordFoundSound,
} from '../utils/sound.js';

export default function CoopPage() {
  const profile = useGameStore((s) => s.profile);
  const selectedDifficulty = useGameStore((s) => s.selectedDifficulty);
  const selectedCategory = useGameStore((s) => s.selectedCategory);
  const soundEnabledRef = useRef(profile.soundEnabled);
  soundEnabledRef.current = profile.soundEnabled;

  const socketRef = useRef(null);
  const lastSelectionEmitRef = useRef(0);

  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [room, setRoom] = useState(null);
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [partnerSelection, setPartnerSelection] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const roomRef = useRef(null);
  const completedLoggedRef = useRef(null);
  const recordCoopWordFound = useGameStore((s) => s.recordCoopWordFound);
  const recordCoopChatSent = useGameStore((s) => s.recordCoopChatSent);
  const recordCoopGameCompleted = useGameStore((s) => s.recordCoopGameCompleted);

  const showFeedback = useCallback((next) => {
    setFeedback({ id: Date.now() + Math.random(), ...next });
  }, []);

  useEffect(() => {
    if (!feedback) return undefined;
    const t = window.setTimeout(() => setFeedback(null), 2600);
    return () => window.clearTimeout(t);
  }, [feedback]);

  // Establish Socket.IO connection & wire real-time event handlers
  useEffect(() => {
    const socket = createCoopSocket();
    socketRef.current = socket;

    const tryAutoReconnect = async () => {
      const saved = loadCoopSession();
      if (!saved) return;
      setReconnecting(true);
      const res = await emitWithAck(socket, 'room:reconnect', {
        roomCode: saved.roomCode,
        playerToken: saved.playerToken,
      });
      setReconnecting(false);
      if (res.ok) {
        setMyPlayerId(res.playerId);
        setRoom(res.room);
        setElapsedSeconds(res.room.elapsedSeconds || 0);
        setError('');
      } else {
        clearCoopSession();
      }
    };

    socket.on('connect', () => {
      setConnected(true);
      setError('');
      tryAutoReconnect();
    });

    socket.on('disconnect', () => {
      setConnected(false);
      setPartnerSelection(null);
      if (loadCoopSession()) {
        setReconnecting(true);
      }
    });

    socket.on('room:updated', (snapshot) => {
      setRoom(snapshot);
      setElapsedSeconds(snapshot.elapsedSeconds || 0);
    });

    socket.on('game:started', (snapshot) => {
      setRoom(snapshot);
      setElapsedSeconds(snapshot.elapsedSeconds || 0);
      setPartnerSelection(null);
      setFeedback(null);
    });

    socket.on('timer:sync', ({ elapsedSeconds: synced }) => {
      setElapsedSeconds(synced);
    });

    socket.on('room:statusChanged', ({ status, elapsedSeconds: synced }) => {
      setElapsedSeconds(synced);
      setRoom((prev) => (prev ? { ...prev, status } : prev));
    });

    socket.on('partner:selection', (payload) => {
      if (!payload?.cells?.length) {
        setPartnerSelection(null);
      } else {
        setPartnerSelection(payload);
      }
    });

    socket.on('word:found', ({ foundWord, activeHint, status, elapsedSeconds: synced, players }) => {
      setElapsedSeconds(synced);
      setRoom((prev) => {
        if (!prev) return prev;
        const already = prev.foundWords.some((fw) => fw.id === foundWord.id);
        const updated = {
          ...prev,
          foundWords: already ? prev.foundWords : [...prev.foundWords, foundWord],
          activeHint,
          status,
          players: players || prev.players,
        };
        roomRef.current = updated;
        if (!already) {
          recordCoopWordFound();
        }
        if (status === 'completed' && updated.puzzle) {
          const completionKey = `${updated.code}-${updated.puzzle.id}`;
          if (completedLoggedRef.current !== completionKey) {
            completedLoggedRef.current = completionKey;
            recordCoopGameCompleted({
              roomCode: updated.code,
              difficulty: updated.difficulty,
              totalWords: updated.puzzle.words.length,
              hintsUsed: updated.hintsUsed || 0,
            });
          }
        }
        return updated;
      });

      if (status === 'completed') {
        playCompletionSound(soundEnabledRef.current);
      } else {
        playWordFoundSound(soundEnabledRef.current, 1);
      }
      showFeedback({
        type: 'found',
        message: `${foundWord.foundByName} found ${foundWord.display}!`,
      });
    });

    socket.on('hint:updated', ({ hintsRemaining, hintsUsed, activeHint }) => {
      setRoom((prev) =>
        prev ? { ...prev, hintsRemaining, hintsUsed, activeHint } : prev
      );
      playHintSound(soundEnabledRef.current);
      if (activeHint) {
        showFeedback({
          type: 'hint',
          message: `Team hint: "${activeHint.display}" starts at row ${activeHint.start.row + 1}, col ${activeHint.start.col + 1}`,
        });
      }
    });

    socket.on('chat:message', (msg) => {
      setRoom((prev) => {
        if (!prev) return prev;
        if (prev.chat.some((m) => m.id === msg.id)) return prev;
        return { ...prev, chat: [...prev.chat, msg].slice(-80) };
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [showFeedback]);

  const handleCreateRoom = async ({ playerName, difficulty, category }) => {
    setBusy(true);
    setError('');
    const res = await emitWithAck(socketRef.current, 'room:create', {
      playerName,
      difficulty,
      category,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Could not create room.');
      return;
    }
    saveCoopSession({
      roomCode: res.roomCode,
      playerId: res.playerId,
      playerToken: res.playerToken,
      playerName,
    });
    setMyPlayerId(res.playerId);
    setRoom(res.room);
    setElapsedSeconds(res.room.elapsedSeconds || 0);
  };

  const handleJoinRoom = async ({ playerName, roomCode }) => {
    setBusy(true);
    setError('');
    const res = await emitWithAck(socketRef.current, 'room:join', {
      playerName,
      roomCode,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Could not join room.');
      return;
    }
    saveCoopSession({
      roomCode: res.roomCode,
      playerId: res.playerId,
      playerToken: res.playerToken,
      playerName,
    });
    setMyPlayerId(res.playerId);
    setRoom(res.room);
    setElapsedSeconds(res.room.elapsedSeconds || 0);
  };

  const handleUpdateSettings = async (patch) => {
    await emitWithAck(socketRef.current, 'room:updateSettings', patch);
  };

  const handleStartGame = async (opts) => {
    setBusy(true);
    setError('');
    const res = await emitWithAck(socketRef.current, 'game:start', opts);
    setBusy(false);
    if (!res.ok) setError(res.error || 'Could not start shared game.');
  };

  const handleRestartGame = async () => {
    await emitWithAck(socketRef.current, 'game:restart', {
      difficulty: room?.difficulty,
      category: room?.category,
    });
  };

  const handleSelectionChange = useCallback((cells) => {
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;
    if (!cells || cells.length === 0) {
      socket.emit('selection:clear');
      return;
    }
    // Lightweight throttle to keep network chatter ultra-smooth
    const now = Date.now();
    if (now - lastSelectionEmitRef.current < 45) return;
    lastSelectionEmitRef.current = now;
    socket.emit('selection:update', { cells });
  }, []);

  const handleSubmitSelection = useCallback(
    async (cells) => {
      const res = await emitWithAck(socketRef.current, 'selection:submit', { cells });
      if (!res.ok || res.status === 'ignored') return;
      if (res.status === 'already-found') {
        showFeedback({
          type: 'already-found',
          message: `"${res.matchedDisplay}" was already found!`,
        });
      } else if (res.status === 'invalid') {
        playInvalidSound(soundEnabledRef.current);
        showFeedback({
          type: 'invalid',
          message: res.letters ? `"${res.letters}" is not a target word` : res.reason,
        });
      }
    },
    [showFeedback]
  );

  const handleHint = async () => {
    const res = await emitWithAck(socketRef.current, 'hint:use');
    if (!res.ok && res.error) {
      showFeedback({ type: 'already-found', message: res.error });
    }
  };

  const handleTogglePause = async () => {
    await emitWithAck(socketRef.current, 'game:togglePause');
  };

  const handleSendChat = (text) => {
    emitWithAck(socketRef.current, 'chat:send', { text });
    recordCoopChatSent();
  };

  const handleLeave = async () => {
    await emitWithAck(socketRef.current, 'room:leave');
    clearCoopSession();
    setRoom(null);
    setMyPlayerId(null);
    setPartnerSelection(null);
    setError('');
  };

  return (
    <div className="relative">
      {/* Reconnecting banner */}
      {reconnecting && (
        <div
          role="status"
          className="sticky top-16 z-30 flex items-center justify-center gap-2 border-b border-[#FFD166]/30 bg-[#FFD166]/12 px-4 py-2 text-xs font-semibold text-[#FEF3C7] backdrop-blur-md"
        >
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#FFD166]" />
          Reconnecting to your cooperative room…
        </div>
      )}

      {!room && (
        <CoopLobby
          defaultName={profile.name}
          defaultDifficulty={selectedDifficulty}
          defaultCategory={selectedCategory}
          connected={connected}
          busy={busy}
          error={error}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      )}

      {room && room.status === 'waiting' && (
        <CoopWaitingRoom
          room={room}
          myPlayerId={myPlayerId}
          busy={busy}
          error={error}
          onUpdateSettings={handleUpdateSettings}
          onStartGame={handleStartGame}
          onSendChat={handleSendChat}
          onLeave={handleLeave}
        />
      )}

      {room && room.puzzle && room.status !== 'waiting' && (
        <div className="game-layout-container px-3 py-4 pb-12 sm:px-6 sm:py-6 safe-area-pad">
          <CoopHeader
            room={room}
            myPlayerId={myPlayerId}
            elapsedSeconds={elapsedSeconds}
            onHint={handleHint}
            onTogglePause={handleTogglePause}
            onLeave={handleLeave}
          />

          {/* Shared feedback toast */}
          <div className="mt-3 flex min-h-[2.4rem] items-center justify-center">
            <AnimatePresence mode="wait">
              {feedback && (
                <motion.div
                  key={feedback.id}
                  initial={{ opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  role="status"
                  aria-live="polite"
                  data-testid="coop-feedback"
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold sm:text-sm ${
                    feedback.type === 'found'
                      ? 'border-[#34D399]/40 bg-[#34D399]/15 text-[#A7F3D0]'
                      : feedback.type === 'hint'
                      ? 'border-[#FFD166]/45 bg-[#FFD166]/15 text-[#FEF3C7]'
                      : feedback.type === 'already-found'
                      ? 'border-[#39D5C8]/40 bg-[#39D5C8]/15 text-[#CCFBF1]'
                      : 'border-[#FB7185]/45 bg-[#FB7185]/15 text-[#FFE4E6]'
                  }`}
                >
                  {feedback.type === 'found' && <CheckCircle2 className="h-4 w-4 text-[#34D399]" />}
                  {feedback.type === 'hint' && <Lightbulb className="h-4 w-4 text-[#FFD166]" />}
                  {(feedback.type === 'invalid' || feedback.type === 'already-found') && (
                    <AlertCircle className="h-4 w-4 text-[#FB7185]" />
                  )}
                  <span>{feedback.message}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="game-play-grid mt-2 flex flex-col gap-5">
            <div className="game-board-column">
              <GameGrid
                grid={room.puzzle.grid}
                gridSize={room.puzzle.gridSize}
                foundWords={room.foundWords}
                activeHint={room.activeHint}
                partnerSelection={partnerSelection}
                disabled={room.status !== 'playing'}
                lastFeedback={feedback}
                onSubmitSelection={handleSubmitSelection}
                onSelectionChange={handleSelectionChange}
              />
            </div>

            <div className="flex w-full flex-col gap-4 lg:sticky lg:top-20">
              <WordList
                words={room.puzzle.words}
                foundWords={room.foundWords}
                activeHint={room.activeHint}
              />
              <CoopChat
                messages={room.chat || []}
                myPlayerId={myPlayerId}
                onSend={handleSendChat}
                defaultOpen
                compact
              />
            </div>
          </div>

          <AnimatePresence>
            {room.status === 'paused' && (
              <PauseOverlay
                onResume={handleTogglePause}
                onRestart={handleRestartGame}
                onExit={handleLeave}
              />
            )}
          </AnimatePresence>

          {room.status === 'completed' && (
            <CoopVictoryModal
              room={room}
              elapsedSeconds={elapsedSeconds}
              reducedMotion={profile.reducedMotion}
              onPlayAgain={handleRestartGame}
              onLeave={handleLeave}
            />
          )}
        </div>
      )}
    </div>
  );
}
