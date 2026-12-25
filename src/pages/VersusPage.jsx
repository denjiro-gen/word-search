import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Swords } from 'lucide-react';
import GameGrid from '../components/GameGrid.jsx';
import WordList from '../components/WordList.jsx';
import VersusLobby from '../components/versus/VersusLobby.jsx';
import VersusWaitingRoom from '../components/versus/VersusWaitingRoom.jsx';
import VersusScoreHeader from '../components/versus/VersusScoreHeader.jsx';
import VersusResultsModal from '../components/versus/VersusResultsModal.jsx';
import { useGameStore } from '../store/gameStore.js';
import { isSupabaseConfigured } from '../utils/supabaseClient.js';
import {
  PLAYER_SLOT_COLORS,
  computeVersusStandings,
  parseVersusInviteParams,
} from '../engine/versusEngine.js';
import {
  broadcastSelection,
  claimVersusWord,
  createVersusRoom,
  fetchClaimsForRound,
  fetchLeaderboard,
  fetchMatchHistory,
  fetchPlayersByIds,
  fetchRoomSnapshotByCode,
  finalizeVersusMatch,
  getOrCreateVersusPlayerId,
  joinVersusRoom,
  loadActiveVersusRoom,
  loadVersusProfile,
  requestVersusRematch,
  saveActiveVersusRoom,
  saveVersusProfile,
  setVersusReady,
  subscribeToVersusRoom,
  unsubscribeChannel,
  updateVersusSettings,
} from '../utils/versusService.js';
import {
  playClickSound,
  playCompletionSound,
  playInvalidSound,
  playWordFoundSound,
} from '../utils/sound.js';

export default function VersusPage({ initialInviteCode = '' }) {
  const gameProfile = useGameStore((s) => s.profile);
  const selectedDifficulty = useGameStore((s) => s.selectedDifficulty);
  const selectedCategory = useGameStore((s) => s.selectedCategory);
  const soundEnabledRef = useRef(gameProfile.soundEnabled);
  soundEnabledRef.current = gameProfile.soundEnabled;

  const myPlayerId = useMemo(() => getOrCreateVersusPlayerId(), []);
  const inviteParams = useMemo(() => parseVersusInviteParams(), []);
  const seedCode = initialInviteCode || inviteParams.code || '';

  const [versusProfile, setVersusProfile] = useState(() =>
    loadVersusProfile(gameProfile.name || 'Challenger')
  );
  const [room, setRoom] = useState(null);
  const [playersMap, setPlayersMap] = useState({});
  const [claims, setClaims] = useState([]);
  const [opponentSelection, setOpponentSelection] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [leaderboard, setLeaderboard] = useState([]);
  const [history, setHistory] = useState([]);
  const [myRecord, setMyRecord] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const channelRef = useRef(null);
  const lastBroadcastRef = useRef(0);
  const finalizeTriggeredRef = useRef(false);

  const showFeedback = useCallback((next) => {
    setFeedback({ id: Date.now() + Math.random(), ...next });
  }, []);

  useEffect(() => {
    if (!feedback) return undefined;
    const t = window.setTimeout(() => setFeedback(null), 2400);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const handleProfileChange = (patch) => {
    setVersusProfile((prev) => {
      const next = { ...prev, ...patch };
      saveVersusProfile(next);
      return next;
    });
  };

  const refreshStats = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setStatsLoading(true);
    try {
      const [lb, hist, meMap] = await Promise.all([
        fetchLeaderboard(25),
        fetchMatchHistory(null, 25),
        fetchPlayersByIds([myPlayerId]),
      ]);
      setLeaderboard(lb);
      setHistory(hist);
      setMyRecord(meMap[myPlayerId] || null);
    } catch {
      // ignore transient leaderboard errors
    } finally {
      setStatsLoading(false);
    }
  }, [myPlayerId]);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  // Restore active room after page refresh
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const savedCode = loadActiveVersusRoom();
    if (!savedCode || seedCode) return;

    let cancelled = false;
    (async () => {
      try {
        const snapshot = await fetchRoomSnapshotByCode(savedCode);
        if (!snapshot || cancelled) return;
        if (snapshot.host_id !== myPlayerId && snapshot.guest_id !== myPlayerId) {
          saveActiveVersusRoom('');
          return;
        }
        const [pMap, roundClaims] = await Promise.all([
          fetchPlayersByIds([snapshot.host_id, snapshot.guest_id]),
          snapshot.round_number
            ? fetchClaimsForRound(snapshot.id, snapshot.round_number)
            : Promise.resolve([]),
        ]);
        if (cancelled) return;
        setPlayersMap(pMap);
        setClaims(roundClaims);
        setRoom(snapshot);
      } catch {
        saveActiveVersusRoom('');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [myPlayerId, seedCode]);

  // Subscribe to Supabase Realtime whenever inside a room
  useEffect(() => {
    if (!isSupabaseConfigured || !room?.id) return undefined;

    const channel = subscribeToVersusRoom({
      roomId: room.id,
      onRoomChange: async (nextRoom) => {
        setRoom((prev) => {
          // Reset claims on rematch round increment
          if (prev && nextRoom.round_number > prev.round_number) {
            setClaims([]);
            finalizeTriggeredRef.current = false;
            setOpponentSelection(null);
          }
          if (prev?.status !== 'completed' && nextRoom.status === 'completed') {
            playCompletionSound(soundEnabledRef.current);
            refreshStats();
          }
          return nextRoom;
        });

        // Refresh player metadata when guest joins or names change
        try {
          const pMap = await fetchPlayersByIds([nextRoom.host_id, nextRoom.guest_id]);
          setPlayersMap(pMap);
        } catch {
          // ignore
        }
      },
      onClaimInsert: (claim) => {
        setClaims((prev) => {
          if (prev.some((c) => c.id === claim.id)) return prev;
          return [...prev, claim];
        });
        const isMine = claim.player_id === myPlayerId;
        playWordFoundSound(soundEnabledRef.current, isMine ? 2 : 1);
        setPlayersMap((currentMap) => {
          const name = currentMap[claim.player_id]?.display_name || (isMine ? 'You' : 'Opponent');
          showFeedback({
            type: isMine ? 'found' : 'opponent',
            message: `${name} claimed ${claim.display} (+${claim.points})`,
          });
          return currentMap;
        });
      },
      onOpponentSelection: (payload) => {
        if (!payload?.cells?.length) {
          setOpponentSelection(null);
        } else {
          setOpponentSelection(payload);
        }
      },
    });

    channelRef.current = channel;
    return () => {
      unsubscribeChannel(channel);
      channelRef.current = null;
    };
  }, [room?.id, myPlayerId, refreshStats, showFeedback]);

  // Synchronized tick clock for 3-2-1 countdown and match end timer
  useEffect(() => {
    if (!room || (room.status !== 'countdown' && room.status !== 'playing')) {
      return undefined;
    }
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 150);
    return () => window.clearInterval(id);
  }, [room?.status]);

  // Trigger authoritative backend finalization once timer reaches zero
  useEffect(() => {
    if (!room || !room.ends_at || room.status === 'completed' || room.status === 'waiting') {
      return;
    }
    const endMs = new Date(room.ends_at).getTime();
    if (nowMs >= endMs && !finalizeTriggeredRef.current) {
      finalizeTriggeredRef.current = true;
      finalizeVersusMatch(room.id)
        .then((res) => {
          if (res?.room) setRoom(res.room);
          refreshStats();
        })
        .catch(() => {
          finalizeTriggeredRef.current = false;
        });
    }
  }, [nowMs, room, refreshStats]);

  const handleCreateRoom = async ({ difficulty, category }) => {
    setBusy(true);
    setError('');
    try {
      const created = await createVersusRoom({
        playerId: myPlayerId,
        profile: versusProfile,
        difficulty,
        category,
      });
      const pMap = await fetchPlayersByIds([created.host_id]);
      setPlayersMap(pMap);
      setClaims([]);
      setRoom(created);
      finalizeTriggeredRef.current = false;
      playClickSound(gameProfile.soundEnabled);
    } catch (err) {
      setError(err.message || 'Could not create 1v1 room.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (code) => {
    if (!code) return;
    setBusy(true);
    setError('');
    try {
      const res = await joinVersusRoom({
        code,
        playerId: myPlayerId,
        profile: versusProfile,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const [pMap, roundClaims] = await Promise.all([
        fetchPlayersByIds([res.room.host_id, res.room.guest_id]),
        fetchClaimsForRound(res.room.id, res.room.round_number),
      ]);
      setPlayersMap(pMap);
      setClaims(roundClaims);
      setRoom(res.room);
      finalizeTriggeredRef.current = false;
      playClickSound(gameProfile.soundEnabled);
    } catch (err) {
      setError(err.message || 'Could not join room.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateSettings = async ({ difficulty, category }) => {
    try {
      const res = await updateVersusSettings({
        roomId: room.id,
        playerId: myPlayerId,
        difficulty,
        category,
      });
      if (res?.room) setRoom(res.room);
    } catch (err) {
      setError(err.message || 'Unable to update match settings.');
    }
  };

  const handleToggleReady = async (nextReady) => {
    setBusy(true);
    setError('');
    try {
      const res = await setVersusReady({
        roomId: room.id,
        playerId: myPlayerId,
        ready: nextReady,
        difficulty: room.difficulty,
        category: room.category,
        needsPuzzle: !room.puzzle_json,
      });
      if (!res?.ok) {
        setError(res?.error || 'Could not update ready state.');
        return;
      }
      setRoom(res.room);
    } catch (err) {
      setError(err.message || 'Could not update ready state.');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectionChange = useCallback(
    (cells) => {
      if (!channelRef.current) return;
      const now = Date.now();
      if (cells.length > 0 && now - lastBroadcastRef.current < 50) return;
      lastBroadcastRef.current = now;
      const isHost = room?.host_id === myPlayerId;
      broadcastSelection(channelRef.current, {
        playerId: myPlayerId,
        name: versusProfile.displayName,
        color: isHost ? PLAYER_SLOT_COLORS.host.primary : PLAYER_SLOT_COLORS.guest.primary,
        cells,
      });
    },
    [room?.host_id, myPlayerId, versusProfile.displayName]
  );

  const handleSubmitSelection = useCallback(
    async (cells) => {
      if (!room) return;
      // Clear live selection broadcast immediately
      if (channelRef.current) {
        broadcastSelection(channelRef.current, {
          playerId: myPlayerId,
          name: versusProfile.displayName,
          cells: [],
        });
      }

      try {
        const res = await claimVersusWord({
          roomId: room.id,
          playerId: myPlayerId,
          cells,
        });
        if (!res) return;
        if (res.status === 'already-claimed') {
          playInvalidSound(soundEnabledRef.current);
          showFeedback({
            type: 'already-claimed',
            message: `${res.display} was already claimed!`,
          });
        } else if (res.status === 'invalid') {
          playInvalidSound(soundEnabledRef.current);
          showFeedback({
            type: 'invalid',
            message: res.letters ? `"${res.letters}" is not a target word` : res.reason,
          });
        } else if (res.status === 'claimed' && res.claim) {
          setClaims((prev) =>
            prev.some((c) => c.id === res.claim.id) ? prev : [...prev, res.claim]
          );
        }
      } catch (err) {
        showFeedback({ type: 'invalid', message: err.message || 'Claim failed. Try again.' });
      }
    },
    [room, myPlayerId, versusProfile.displayName, showFeedback]
  );

  const handleRematch = async () => {
    try {
      const res = await requestVersusRematch({
        roomId: room.id,
        playerId: myPlayerId,
        difficulty: room.difficulty,
        category: room.category,
      });
      if (res?.room) {
        if (res.room.round_number > room.round_number) {
          setClaims([]);
          finalizeTriggeredRef.current = false;
        }
        setRoom(res.room);
      }
    } catch (err) {
      setError(err.message || 'Could not request rematch.');
    }
  };

  const handleLeave = () => {
    saveActiveVersusRoom('');
    unsubscribeChannel(channelRef.current);
    channelRef.current = null;
    setRoom(null);
    setClaims([]);
    setOpponentSelection(null);
    setError('');
    finalizeTriggeredRef.current = false;
    refreshStats();
  };

  // Compute live timings & standings
  const startMs = room?.starts_at ? new Date(room.starts_at).getTime() : 0;
  const endMs = room?.ends_at ? new Date(room.ends_at).getTime() : 0;
  const countdownRemaining = startMs ? Math.max(0, Math.ceil((startMs - nowMs) / 1000)) : 0;
  const matchActive = Boolean(room && room.status !== 'waiting' && room.status !== 'completed' && nowMs >= startMs);
  const timeRemaining = endMs ? Math.max(0, Math.ceil((endMs - nowMs) / 1000)) : room?.time_limit_seconds || 0;

  const host = room
    ? playersMap[room.host_id] || {
        id: room.host_id,
        display_name: 'Host',
        avatar_emoji: '⚡',
        avatar_color: '#7C5CFC',
      }
    : null;
  const guest = room?.guest_id
    ? playersMap[room.guest_id] || {
        id: room.guest_id,
        display_name: 'Challenger',
        avatar_emoji: '🔥',
        avatar_color: '#FB7185',
      }
    : null;

  const standings = useMemo(() => {
    if (!room) return {};
    return computeVersusStandings(room.host_id, room.guest_id, claims);
  }, [room, claims]);

  // Map claims to GameGrid's `foundWords` format colored by claiming player
  const foundWordsForGrid = useMemo(() => {
    if (!room) return [];
    return claims.map((c) => {
      const isHostClaim = c.player_id === room.host_id;
      const color = isHostClaim ? PLAYER_SLOT_COLORS.host : PLAYER_SLOT_COLORS.guest;
      const claimerName = playersMap[c.player_id]?.display_name || (isHostClaim ? 'Host' : 'Rival');
      return {
        id: c.word_id,
        word: c.word,
        display: c.display,
        cells: c.cells_json,
        color,
        foundByName: `${claimerName} +${c.points}`,
      };
    });
  }, [claims, room, playersMap]);

  if (!room) {
    return (
      <VersusLobby
        configured={isSupabaseConfigured}
        profile={versusProfile}
        initialCode={seedCode}
        defaultDifficulty={selectedDifficulty}
        defaultCategory={selectedCategory}
        busy={busy}
        error={error}
        myPlayerId={myPlayerId}
        myRecord={myRecord}
        leaderboard={leaderboard}
        history={history}
        statsLoading={statsLoading}
        onProfileChange={handleProfileChange}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        onRefreshStats={refreshStats}
      />
    );
  }

  if (room.status === 'waiting') {
    return (
      <VersusWaitingRoom
        room={room}
        playersMap={playersMap}
        myPlayerId={myPlayerId}
        busy={busy}
        error={error}
        onUpdateSettings={handleUpdateSettings}
        onToggleReady={handleToggleReady}
        onLeave={handleLeave}
      />
    );
  }

  const puzzle = room.puzzle_json;
  const hostStats = standings[room.host_id] || { score: 0, words: 0, lastClaimMs: null };
  const guestStats = standings[room.guest_id] || { score: 0, words: 0, lastClaimMs: null };

  return (
    <div className="game-layout-container px-3 py-4 pb-12 sm:px-6 sm:py-6 safe-area-pad">
      {host && guest && (
        <VersusScoreHeader
          host={host}
          guest={guest}
          hostStats={hostStats}
          guestStats={guestStats}
          myPlayerId={myPlayerId}
          timeRemaining={timeRemaining}
          totalWords={puzzle?.words?.length || 0}
          onLeave={handleLeave}
        />
      )}

      {/* Live feedback toast */}
      <div className="mt-3 flex min-h-[2.4rem] items-center justify-center">
        <AnimatePresence mode="wait">
          {feedback && (
            <motion.div
              key={feedback.id}
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold sm:text-sm ${
                feedback.type === 'found'
                  ? 'border-[#34D399]/45 bg-[#34D399]/15 text-[#A7F3D0]'
                  : feedback.type === 'opponent'
                  ? 'border-[#FB7185]/45 bg-[#FB7185]/15 text-[#FECDD3]'
                  : 'border-[#FFD166]/45 bg-[#FFD166]/15 text-[#FEF3C7]'
              }`}
            >
              {feedback.type === 'found' && <CheckCircle2 className="h-4 w-4 text-[#34D399]" />}
              {feedback.type === 'opponent' && <Swords className="h-4 w-4 text-[#FB7185]" />}
              {(feedback.type === 'invalid' || feedback.type === 'already-claimed') && (
                <AlertCircle className="h-4 w-4 text-[#FFD166]" />
              )}
              <span>{feedback.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Synchronized match arena */}
      {puzzle && (
        <div className="game-play-grid relative mt-2 flex flex-col gap-5">
          <div className="game-board-column">
            <GameGrid
              grid={puzzle.grid}
              gridSize={puzzle.gridSize}
              foundWords={foundWordsForGrid}
              activeHint={null}
              partnerSelection={opponentSelection}
              disabled={!matchActive}
              lastFeedback={feedback}
              onSubmitSelection={handleSubmitSelection}
              onSelectionChange={handleSelectionChange}
            />
          </div>

          <div className="w-full lg:sticky lg:top-20">
            <WordList
              words={puzzle.words}
              foundWords={foundWordsForGrid}
              activeHint={null}
            />
          </div>

          {/* Synchronized 3-2-1 countdown overlay */}
          <AnimatePresence>
            {countdownRemaining > 0 && room.status !== 'completed' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#0B1020]/78 backdrop-blur-sm"
              >
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#39D5C8]">
                  Match Starting
                </p>
                <motion.div
                  key={countdownRemaining}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.4, opacity: 0 }}
                  className="mt-3 font-display text-8xl font-extrabold text-white drop-shadow-lg"
                >
                  {countdownRemaining}
                </motion.div>
                <p className="mt-3 text-sm text-[#94A3B8]">First to claim each word wins its points!</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {room.status === 'completed' && host && guest && (
        <VersusResultsModal
          room={room}
          host={host}
          guest={guest}
          hostStats={hostStats}
          guestStats={guestStats}
          myPlayerId={myPlayerId}
          reducedMotion={gameProfile.reducedMotion}
          onRematch={handleRematch}
          onLeave={handleLeave}
        />
      )}
    </div>
  );
}
