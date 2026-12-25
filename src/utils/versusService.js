import { supabase, isSupabaseConfigured } from './supabaseClient.js';
import { generateWordSearch } from '../engine/wordSearchEngine.js';

const PLAYER_ID_KEY = 'wordhunt3d_versus_player_id_v1';
const ROOM_SESSION_KEY = 'wordhunt3d_versus_room_code_v1';
const PROFILE_KEY = 'wordhunt3d_versus_profile_v1';

/**
 * Keep player ID per browser tab (sessionStorage) so two tabs can duel 1v1
 * AND survive page refreshes smoothly.
 */
export function getOrCreateVersusPlayerId() {
  try {
    const existing = window.sessionStorage.getItem(PLAYER_ID_KEY);
    if (existing) return existing;
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, '0')}`;
    window.sessionStorage.setItem(PLAYER_ID_KEY, id);
    return id;
  } catch {
    return `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, '0')}`;
  }
}

export function loadVersusProfile(fallbackName = 'Challenger') {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    displayName: fallbackName,
    avatarEmoji: '⚡',
    avatarColor: '#7C5CFC',
  };
}

export function saveVersusProfile(profile) {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function saveActiveVersusRoom(code) {
  try {
    if (code) window.sessionStorage.setItem(ROOM_SESSION_KEY, code);
    else window.sessionStorage.removeItem(ROOM_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function loadActiveVersusRoom() {
  try {
    return window.sessionStorage.getItem(ROOM_SESSION_KEY) || '';
  } catch {
    return '';
  }
}

function assertConfigured() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
}

export async function upsertVersusPlayer({ playerId, displayName, avatarEmoji, avatarColor }) {
  assertConfigured();
  const { data, error } = await supabase.rpc('versus_upsert_player', {
    p_player_id: playerId,
    p_display_name: displayName,
    p_avatar_emoji: avatarEmoji,
    p_avatar_color: avatarColor,
  });
  if (error) throw error;
  return data;
}

export async function createVersusRoom({ playerId, profile, difficulty, category }) {
  assertConfigured();
  const { data, error } = await supabase.rpc('versus_create_room', {
    p_player_id: playerId,
    p_display_name: profile.displayName,
    p_avatar_emoji: profile.avatarEmoji,
    p_avatar_color: profile.avatarColor,
    p_difficulty: difficulty,
    p_category: category,
  });
  if (error) throw error;
  saveActiveVersusRoom(data.code);
  return data;
}

export async function joinVersusRoom({ code, playerId, profile }) {
  assertConfigured();
  const { data, error } = await supabase.rpc('versus_join_room', {
    p_code: code,
    p_player_id: playerId,
    p_display_name: profile.displayName,
    p_avatar_emoji: profile.avatarEmoji,
    p_avatar_color: profile.avatarColor,
  });
  if (error) throw error;
  if (!data?.ok) {
    return { ok: false, error: data?.error || 'Could not join room.' };
  }
  saveActiveVersusRoom(data.room.code);
  return { ok: true, room: data.room };
}

export async function updateVersusSettings({ roomId, playerId, difficulty, category }) {
  assertConfigured();
  const { data, error } = await supabase.rpc('versus_update_settings', {
    p_room_id: roomId,
    p_player_id: playerId,
    p_difficulty: difficulty,
    p_category: category,
  });
  if (error) throw error;
  return data;
}

export async function setVersusReady({ roomId, playerId, ready, difficulty, category, needsPuzzle }) {
  assertConfigured();
  const puzzle = needsPuzzle ? generateWordSearch({ difficulty, category }) : null;
  const { data, error } = await supabase.rpc('versus_set_ready', {
    p_room_id: roomId,
    p_player_id: playerId,
    p_ready: ready,
    p_puzzle_json: puzzle,
  });
  if (error) throw error;
  return data;
}

export async function claimVersusWord({ roomId, playerId, cells }) {
  assertConfigured();
  const { data, error } = await supabase.rpc('versus_claim_word', {
    p_room_id: roomId,
    p_player_id: playerId,
    p_cells_json: cells,
  });
  if (error) throw error;
  return data;
}

export async function finalizeVersusMatch(roomId) {
  assertConfigured();
  const { data, error } = await supabase.rpc('versus_finalize_match', {
    p_room_id: roomId,
  });
  if (error) throw error;
  return data;
}

export async function requestVersusRematch({ roomId, playerId, difficulty, category }) {
  assertConfigured();
  const puzzle = generateWordSearch({ difficulty, category });
  const { data, error } = await supabase.rpc('versus_request_rematch', {
    p_room_id: roomId,
    p_player_id: playerId,
    p_puzzle_json: puzzle,
  });
  if (error) throw error;
  return data;
}

export async function fetchRoomSnapshotByCode(code) {
  assertConfigured();
  const { data, error } = await supabase
    .from('versus_rooms')
    .select('*')
    .eq('code', String(code || '').toUpperCase())
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchPlayersByIds(ids) {
  assertConfigured();
  const validIds = (ids || []).filter(Boolean);
  if (validIds.length === 0) return {};
  const { data, error } = await supabase
    .from('versus_players')
    .select('*')
    .in('id', validIds);
  if (error) throw error;
  const map = {};
  for (const row of data || []) map[row.id] = row;
  return map;
}

export async function fetchClaimsForRound(roomId, roundNumber) {
  assertConfigured();
  const { data, error } = await supabase
    .from('versus_claims')
    .select('*')
    .eq('room_id', roomId)
    .eq('round_number', roundNumber)
    .order('elapsed_ms', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function fetchLeaderboard(limit = 25) {
  assertConfigured();
  const { data, error } = await supabase
    .from('versus_players')
    .select('*')
    .gt('matches_played', 0)
    .order('wins', { ascending: false })
    .order('total_score', { ascending: false })
    .order('best_streak', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function fetchMatchHistory(playerId = null, limit = 25) {
  assertConfigured();
  let query = supabase
    .from('versus_match_history')
    .select('*')
    .order('completed_at', { ascending: false })
    .limit(limit);
  if (playerId) {
    query = query.or(`player1_id.eq.${playerId},player2_id.eq.${playerId}`);
  }
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

/**
 * Subscribe to real-time updates for a 1v1 room:
 *  - postgres_changes on `versus_rooms` (ready flags, countdown, match status, rematch)
 *  - postgres_changes on `versus_claims` (authoritative word claims & scores)
 *  - broadcast channel for ultra-fast opponent live selection cursor previews
 */
export function subscribeToVersusRoom({
  roomId,
  onRoomChange,
  onClaimInsert,
  onOpponentSelection,
}) {
  assertConfigured();
  const channel = supabase.channel(`versus-room-${roomId}`, {
    config: { broadcast: { self: false } },
  });

  channel
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'versus_rooms',
        filter: `id=eq.${roomId}`,
      },
      (payload) => onRoomChange?.(payload.new)
    )
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'versus_claims',
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => onClaimInsert?.(payload.new)
    )
    .on('broadcast', { event: 'selection' }, ({ payload }) => {
      onOpponentSelection?.(payload);
    })
    .subscribe();

  return channel;
}

export function broadcastSelection(channel, payload) {
  if (!channel) return;
  channel.send({
    type: 'broadcast',
    event: 'selection',
    payload,
  });
}

export function unsubscribeChannel(channel) {
  if (channel && supabase) {
    supabase.removeChannel(channel);
  }
}
