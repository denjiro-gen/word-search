-- =============================================================================
-- WordHunt 3D — 1v1 Competitive Multiplayer Schema (Supabase / PostgreSQL)
-- Run this entire script in the Supabase SQL Editor.
--
-- Security design:
--  * Tables allow public READ for Realtime sync & leaderboard display.
--  * Direct INSERT / UPDATE / DELETE by `anon` is DENIED by RLS.
--  * All mutations (create room, join, ready, claim word, finalize, rematch)
--    go through atomic SECURITY DEFINER RPC functions that validate paths,
--    directions, letters, timers, duplicate claims, and scores on the server.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Competitive Player Profiles & Stats (separate from Single Player / Co-op)
CREATE TABLE IF NOT EXISTS public.versus_players (
  id UUID PRIMARY KEY,
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 24),
  avatar_emoji TEXT NOT NULL DEFAULT '⚡',
  avatar_color TEXT NOT NULL DEFAULT '#7C5CFC',
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  draws INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  total_score INTEGER NOT NULL DEFAULT 0,
  total_words INTEGER NOT NULL DEFAULT 0,
  matches_played INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Private 1v1 Match Rooms
CREATE TABLE IF NOT EXISTS public.versus_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE CHECK (char_length(code) = 6),
  status TEXT NOT NULL DEFAULT 'waiting'
    CHECK (status IN ('waiting', 'countdown', 'playing', 'completed')),
  difficulty TEXT NOT NULL DEFAULT 'medium'
    CHECK (difficulty IN ('easy', 'medium', 'hard', 'expert')),
  category TEXT NOT NULL DEFAULT 'animals',
  round_number INTEGER NOT NULL DEFAULT 1,
  host_id UUID NOT NULL REFERENCES public.versus_players(id),
  guest_id UUID REFERENCES public.versus_players(id),
  host_ready BOOLEAN NOT NULL DEFAULT FALSE,
  guest_ready BOOLEAN NOT NULL DEFAULT FALSE,
  rematch_host_ready BOOLEAN NOT NULL DEFAULT FALSE,
  rematch_guest_ready BOOLEAN NOT NULL DEFAULT FALSE,
  puzzle_json JSONB,
  time_limit_seconds INTEGER NOT NULL DEFAULT 420,
  countdown_starts_at TIMESTAMPTZ,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  winner_id UUID REFERENCES public.versus_players(id),
  win_reason TEXT CHECK (win_reason IN ('score', 'words', 'time', 'draw')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_versus_rooms_code ON public.versus_rooms(code);

-- 3. Authoritative Word Claims (UNIQUE prevents simultaneous duplicate claims!)
CREATE TABLE IF NOT EXISTS public.versus_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.versus_rooms(id) ON DELETE CASCADE,
  round_number INTEGER NOT NULL DEFAULT 1,
  word_id TEXT NOT NULL,
  word TEXT NOT NULL,
  display TEXT NOT NULL,
  player_id UUID NOT NULL REFERENCES public.versus_players(id),
  cells_json JSONB NOT NULL,
  direction TEXT NOT NULL,
  points INTEGER NOT NULL CHECK (points > 0),
  elapsed_ms INTEGER NOT NULL DEFAULT 0,
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_versus_room_round_word UNIQUE (room_id, round_number, word_id)
);

CREATE INDEX IF NOT EXISTS idx_versus_claims_room_round
  ON public.versus_claims(room_id, round_number);

-- 4. Completed 1v1 Match History
CREATE TABLE IF NOT EXISTS public.versus_match_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.versus_rooms(id) ON DELETE CASCADE,
  room_code TEXT NOT NULL,
  round_number INTEGER NOT NULL,
  difficulty TEXT NOT NULL,
  category TEXT NOT NULL,
  player1_id UUID NOT NULL REFERENCES public.versus_players(id),
  player1_name TEXT NOT NULL,
  player1_avatar TEXT NOT NULL,
  player1_color TEXT NOT NULL,
  player1_score INTEGER NOT NULL DEFAULT 0,
  player1_words INTEGER NOT NULL DEFAULT 0,
  player1_last_claim_ms INTEGER,
  player2_id UUID NOT NULL REFERENCES public.versus_players(id),
  player2_name TEXT NOT NULL,
  player2_avatar TEXT NOT NULL,
  player2_color TEXT NOT NULL,
  player2_score INTEGER NOT NULL DEFAULT 0,
  player2_words INTEGER NOT NULL DEFAULT 0,
  player2_last_claim_ms INTEGER,
  winner_id UUID REFERENCES public.versus_players(id),
  win_reason TEXT NOT NULL CHECK (win_reason IN ('score', 'words', 'time', 'draw')),
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_versus_history_room_round UNIQUE (room_id, round_number)
);

CREATE INDEX IF NOT EXISTS idx_versus_history_completed
  ON public.versus_match_history(completed_at DESC);

-- Enable Row Level Security (read-only directly; writes via SECURITY DEFINER RPCs)
ALTER TABLE public.versus_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.versus_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.versus_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.versus_match_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "versus_players_select" ON public.versus_players;
CREATE POLICY "versus_players_select" ON public.versus_players FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "versus_rooms_select" ON public.versus_rooms;
CREATE POLICY "versus_rooms_select" ON public.versus_rooms FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "versus_claims_select" ON public.versus_claims;
CREATE POLICY "versus_claims_select" ON public.versus_claims FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "versus_history_select" ON public.versus_match_history;
CREATE POLICY "versus_history_select" ON public.versus_match_history FOR SELECT USING (TRUE);

-- =============================================================================
-- Helper Functions
-- =============================================================================

CREATE OR REPLACE FUNCTION public.versus_generate_room_code()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  alphabet CONSTANT TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate TEXT;
  i INTEGER;
BEGIN
  LOOP
    candidate := '';
    FOR i IN 1..6 LOOP
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::INT, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.versus_rooms WHERE code = candidate);
  END LOOP;
  RETURN candidate;
END;
$$;

CREATE OR REPLACE FUNCTION public.versus_difficulty_time_limit(p_difficulty TEXT)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_difficulty
    WHEN 'easy' THEN 180
    WHEN 'medium' THEN 240
    WHEN 'hard' THEN 300
    WHEN 'expert' THEN 420
    ELSE 240
  END;
$$;

CREATE OR REPLACE FUNCTION public.versus_calc_word_points(
  p_difficulty TEXT,
  p_word_length INTEGER,
  p_elapsed_ms INTEGER,
  p_time_limit_seconds INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  base_pts INTEGER;
  length_bonus INTEGER;
  ratio NUMERIC;
  speed_bonus INTEGER;
BEGIN
  base_pts := CASE p_difficulty
    WHEN 'easy' THEN 100
    WHEN 'medium' THEN 150
    WHEN 'hard' THEN 200
    WHEN 'expert' THEN 300
    ELSE 150
  END;

  length_bonus := GREATEST(0, (p_word_length - 3) * 15);
  ratio := CASE
    WHEN p_time_limit_seconds > 0 THEN
      GREATEST(0, LEAST(1, 1.0 - (p_elapsed_ms::NUMERIC / (p_time_limit_seconds * 1000.0))))
    ELSE 0
  END;
  speed_bonus := ROUND(ratio * 50)::INT;

  RETURN base_pts + length_bonus + speed_bonus;
END;
$$;

CREATE OR REPLACE FUNCTION public.versus_direction_key(p_dr INTEGER, p_dc INTEGER)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_dr = 0 AND p_dc = 1 THEN 'E'
    WHEN p_dr = 0 AND p_dc = -1 THEN 'W'
    WHEN p_dr = 1 AND p_dc = 0 THEN 'S'
    WHEN p_dr = -1 AND p_dc = 0 THEN 'N'
    WHEN p_dr = 1 AND p_dc = 1 THEN 'SE'
    WHEN p_dr = -1 AND p_dc = -1 THEN 'NW'
    WHEN p_dr = 1 AND p_dc = -1 THEN 'SW'
    WHEN p_dr = -1 AND p_dc = 1 THEN 'NE'
    ELSE NULL
  END;
$$;

-- =============================================================================
-- Upsert Player Profile
-- =============================================================================
CREATE OR REPLACE FUNCTION public.versus_upsert_player(
  p_player_id UUID,
  p_display_name TEXT,
  p_avatar_emoji TEXT DEFAULT '⚡',
  p_avatar_color TEXT DEFAULT '#7C5CFC'
)
RETURNS public.versus_players
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_name TEXT;
  v_row public.versus_players;
BEGIN
  v_name := left(regexp_replace(trim(coalesce(p_display_name, 'Challenger')), '\s+', ' ', 'g'), 24);
  IF v_name = '' THEN v_name := 'Challenger'; END IF;

  INSERT INTO public.versus_players (id, display_name, avatar_emoji, avatar_color)
  VALUES (p_player_id, v_name, coalesce(p_avatar_emoji, '⚡'), coalesce(p_avatar_color, '#7C5CFC'))
  ON CONFLICT (id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    avatar_emoji = EXCLUDED.avatar_emoji,
    avatar_color = EXCLUDED.avatar_color,
    updated_at = NOW()
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- =============================================================================
-- Create Private 1v1 Room
-- =============================================================================
CREATE OR REPLACE FUNCTION public.versus_create_room(
  p_player_id UUID,
  p_display_name TEXT,
  p_avatar_emoji TEXT,
  p_avatar_color TEXT,
  p_difficulty TEXT DEFAULT 'medium',
  p_category TEXT DEFAULT 'animals'
)
RETURNS public.versus_rooms
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_diff TEXT;
  v_room public.versus_rooms;
BEGIN
  PERFORM public.versus_upsert_player(p_player_id, p_display_name, p_avatar_emoji, p_avatar_color);

  v_diff := CASE WHEN p_difficulty IN ('easy', 'medium', 'hard', 'expert') THEN p_difficulty ELSE 'medium' END;

  INSERT INTO public.versus_rooms (
    code, status, difficulty, category, host_id, time_limit_seconds
  )
  VALUES (
    public.versus_generate_room_code(),
    'waiting',
    v_diff,
    coalesce(nullif(trim(p_category), ''), 'animals'),
    p_player_id,
    public.versus_difficulty_time_limit(v_diff)
  )
  RETURNING * INTO v_room;

  RETURN v_room;
END;
$$;

-- =============================================================================
-- Join Private 1v1 Room by Code
-- =============================================================================
CREATE OR REPLACE FUNCTION public.versus_join_room(
  p_code TEXT,
  p_player_id UUID,
  p_display_name TEXT,
  p_avatar_emoji TEXT,
  p_avatar_color TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_code TEXT;
  v_room public.versus_rooms;
BEGIN
  v_code := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  PERFORM public.versus_upsert_player(p_player_id, p_display_name, p_avatar_emoji, p_avatar_color);

  SELECT * INTO v_room FROM public.versus_rooms WHERE code = v_code FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Room not found. Check the 6-character code.');
  END IF;

  -- Allow host or guest to rejoin smoothly
  IF v_room.host_id = p_player_id OR v_room.guest_id = p_player_id THEN
    RETURN jsonb_build_object('ok', TRUE, 'room', to_jsonb(v_room));
  END IF;

  IF v_room.guest_id IS NOT NULL THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'This 1v1 room is already full.');
  END IF;

  UPDATE public.versus_rooms
  SET guest_id = p_player_id,
      guest_ready = FALSE,
      updated_at = NOW()
  WHERE id = v_room.id
  RETURNING * INTO v_room;

  RETURN jsonb_build_object('ok', TRUE, 'room', to_jsonb(v_room));
END;
$$;

-- =============================================================================
-- Update Room Settings (Host only while waiting)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.versus_update_settings(
  p_room_id UUID,
  p_player_id UUID,
  p_difficulty TEXT,
  p_category TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_room public.versus_rooms;
  v_diff TEXT;
BEGIN
  SELECT * INTO v_room FROM public.versus_rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Room not found.');
  END IF;
  IF v_room.host_id <> p_player_id THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Only the room host can change settings.');
  END IF;
  IF v_room.status <> 'waiting' THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Cannot change settings after match start.');
  END IF;

  v_diff := CASE WHEN p_difficulty IN ('easy', 'medium', 'hard', 'expert') THEN p_difficulty ELSE v_room.difficulty END;

  UPDATE public.versus_rooms
  SET difficulty = v_diff,
      category = coalesce(nullif(trim(p_category), ''), v_room.category),
      time_limit_seconds = public.versus_difficulty_time_limit(v_diff),
      host_ready = FALSE,
      guest_ready = FALSE,
      updated_at = NOW()
  WHERE id = v_room.id
  RETURNING * INTO v_room;

  RETURN jsonb_build_object('ok', TRUE, 'room', to_jsonb(v_room));
END;
$$;

-- =============================================================================
-- Ready Up & Auto-Start Synchronized Countdown
-- =============================================================================
CREATE OR REPLACE FUNCTION public.versus_set_ready(
  p_room_id UUID,
  p_player_id UUID,
  p_ready BOOLEAN,
  p_puzzle_json JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_room public.versus_rooms;
  v_host_ready BOOLEAN;
  v_guest_ready BOOLEAN;
  v_starts_at TIMESTAMPTZ;
  v_ends_at TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_room FROM public.versus_rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Room not found.');
  END IF;
  IF v_room.status <> 'waiting' THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Match already started.');
  END IF;

  v_host_ready := v_room.host_ready;
  v_guest_ready := v_room.guest_ready;

  IF p_player_id = v_room.host_id THEN
    v_host_ready := p_ready;
  ELSIF p_player_id = v_room.guest_id THEN
    v_guest_ready := p_ready;
  ELSE
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Not a participant in this room.');
  END IF;

  -- Store supplied shared puzzle if not yet set
  IF v_room.puzzle_json IS NULL AND p_puzzle_json IS NOT NULL THEN
    v_room.puzzle_json := p_puzzle_json;
  END IF;

  -- Both players ready & puzzle available => start synchronized 3-2-1 countdown!
  IF v_host_ready AND v_guest_ready AND v_room.guest_id IS NOT NULL AND v_room.puzzle_json IS NOT NULL THEN
    v_starts_at := NOW() + INTERVAL '4 seconds';
    v_ends_at := v_starts_at + make_interval(secs => v_room.time_limit_seconds);

    UPDATE public.versus_rooms
    SET host_ready = TRUE,
        guest_ready = TRUE,
        puzzle_json = v_room.puzzle_json,
        status = 'countdown',
        countdown_starts_at = NOW(),
        starts_at = v_starts_at,
        ends_at = v_ends_at,
        completed_at = NULL,
        winner_id = NULL,
        win_reason = NULL,
        rematch_host_ready = FALSE,
        rematch_guest_ready = FALSE,
        updated_at = NOW()
    WHERE id = v_room.id
    RETURNING * INTO v_room;
  ELSE
    UPDATE public.versus_rooms
    SET host_ready = v_host_ready,
        guest_ready = v_guest_ready,
        puzzle_json = v_room.puzzle_json,
        updated_at = NOW()
    WHERE id = v_room.id
    RETURNING * INTO v_room;
  END IF;

  RETURN jsonb_build_object('ok', TRUE, 'room', to_jsonb(v_room));
END;
$$;

-- =============================================================================
-- Finalize Match (Idempotent, Fair Tie-Breaking, Updates Leaderboard & History)
-- Tie-break order:
--  1. Higher Score
--  2. More Correctly Discovered Words
--  3. Earlier Last Word Discovery (faster completion / clutch time)
--  4. Draw
-- =============================================================================
CREATE OR REPLACE FUNCTION public.versus_finalize_match(p_room_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_room public.versus_rooms;
  v_p1 public.versus_players;
  v_p2 public.versus_players;
  v_p1_score INT := 0;
  v_p1_words INT := 0;
  v_p1_last_ms INT;
  v_p2_score INT := 0;
  v_p2_words INT := 0;
  v_p2_last_ms INT;
  v_winner_id UUID := NULL;
  v_reason TEXT := 'draw';
  v_duration INT;
BEGIN
  SELECT * INTO v_room FROM public.versus_rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Room not found.');
  END IF;

  IF v_room.status = 'completed' THEN
    RETURN jsonb_build_object('ok', TRUE, 'room', to_jsonb(v_room));
  END IF;

  SELECT * INTO v_p1 FROM public.versus_players WHERE id = v_room.host_id;
  SELECT * INTO v_p2 FROM public.versus_players WHERE id = v_room.guest_id;

  SELECT coalesce(SUM(points), 0), COUNT(*), MAX(elapsed_ms)
  INTO v_p1_score, v_p1_words, v_p1_last_ms
  FROM public.versus_claims
  WHERE room_id = v_room.id AND round_number = v_room.round_number AND player_id = v_room.host_id;

  SELECT coalesce(SUM(points), 0), COUNT(*), MAX(elapsed_ms)
  INTO v_p2_score, v_p2_words, v_p2_last_ms
  FROM public.versus_claims
  WHERE room_id = v_room.id AND round_number = v_room.round_number AND player_id = v_room.guest_id;

  -- Tie-breaker logic
  IF v_p1_score > v_p2_score THEN
    v_winner_id := v_p1.id;
    v_reason := 'score';
  ELSIF v_p2_score > v_p1_score THEN
    v_winner_id := v_p2.id;
    v_reason := 'score';
  ELSIF v_p1_words > v_p2_words THEN
    v_winner_id := v_p1.id;
    v_reason := 'words';
  ELSIF v_p2_words > v_p1_words THEN
    v_winner_id := v_p2.id;
    v_reason := 'words';
  ELSIF v_p1_words > 0 AND v_p2_words > 0 AND v_p1_last_ms < v_p2_last_ms THEN
    v_winner_id := v_p1.id;
    v_reason := 'time';
  ELSIF v_p1_words > 0 AND v_p2_words > 0 AND v_p2_last_ms < v_p1_last_ms THEN
    v_winner_id := v_p2.id;
    v_reason := 'time';
  ELSE
    v_winner_id := NULL;
    v_reason := 'draw';
  END IF;

  v_duration := GREATEST(
    1,
    LEAST(
      v_room.time_limit_seconds,
      EXTRACT(EPOCH FROM (NOW() - coalesce(v_room.starts_at, NOW())))::INT
    )
  );

  UPDATE public.versus_rooms
  SET status = 'completed',
      completed_at = NOW(),
      winner_id = v_winner_id,
      win_reason = v_reason,
      updated_at = NOW()
  WHERE id = v_room.id
  RETURNING * INTO v_room;

  -- Save immutable match history (idempotent via unique constraint)
  INSERT INTO public.versus_match_history (
    room_id, room_code, round_number, difficulty, category,
    player1_id, player1_name, player1_avatar, player1_color, player1_score, player1_words, player1_last_claim_ms,
    player2_id, player2_name, player2_avatar, player2_color, player2_score, player2_words, player2_last_claim_ms,
    winner_id, win_reason, duration_seconds
  )
  VALUES (
    v_room.id, v_room.code, v_room.round_number, v_room.difficulty, v_room.category,
    v_p1.id, v_p1.display_name, v_p1.avatar_emoji, v_p1.avatar_color, v_p1_score, v_p1_words, v_p1_last_ms,
    v_p2.id, v_p2.display_name, v_p2.avatar_emoji, v_p2.avatar_color, v_p2_score, v_p2_words, v_p2_last_ms,
    v_winner_id, v_reason, v_duration
  )
  ON CONFLICT (room_id, round_number) DO NOTHING;

  -- Update host stats
  UPDATE public.versus_players
  SET matches_played = matches_played + 1,
      wins = wins + CASE WHEN v_winner_id = v_p1.id THEN 1 ELSE 0 END,
      losses = losses + CASE WHEN v_winner_id = v_p2.id THEN 1 ELSE 0 END,
      draws = draws + CASE WHEN v_winner_id IS NULL THEN 1 ELSE 0 END,
      current_streak = CASE WHEN v_winner_id = v_p1.id THEN current_streak + 1 ELSE 0 END,
      best_streak = GREATEST(best_streak, CASE WHEN v_winner_id = v_p1.id THEN current_streak + 1 ELSE best_streak END),
      total_score = total_score + v_p1_score,
      total_words = total_words + v_p1_words,
      updated_at = NOW()
  WHERE id = v_p1.id;

  -- Update guest stats
  UPDATE public.versus_players
  SET matches_played = matches_played + 1,
      wins = wins + CASE WHEN v_winner_id = v_p2.id THEN 1 ELSE 0 END,
      losses = losses + CASE WHEN v_winner_id = v_p1.id THEN 1 ELSE 0 END,
      draws = draws + CASE WHEN v_winner_id IS NULL THEN 1 ELSE 0 END,
      current_streak = CASE WHEN v_winner_id = v_p2.id THEN current_streak + 1 ELSE 0 END,
      best_streak = GREATEST(best_streak, CASE WHEN v_winner_id = v_p2.id THEN current_streak + 1 ELSE best_streak END),
      total_score = total_score + v_p2_score,
      total_words = total_words + v_p2_words,
      updated_at = NOW()
  WHERE id = v_p2.id;

  RETURN jsonb_build_object('ok', TRUE, 'room', to_jsonb(v_room));
END;
$$;

-- =============================================================================
-- Claim Word (Authoritative Validation + Atomic First-Come Lock)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.versus_claim_word(
  p_room_id UUID,
  p_player_id UUID,
  p_cells_json JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_room public.versus_rooms;
  v_grid JSONB;
  v_grid_size INT;
  v_cells_len INT;
  v_r0 INT;
  v_c0 INT;
  v_r1 INT;
  v_c1 INT;
  v_dr INT;
  v_dc INT;
  v_dir TEXT;
  v_rev_dir TEXT;
  v_forward TEXT := '';
  v_reverse TEXT := '';
  v_letter TEXT;
  v_r INT;
  v_c INT;
  v_prev_r INT;
  v_prev_c INT;
  i INT;
  v_allow_backward BOOLEAN;
  v_allowed_dirs JSONB;
  v_matched JSONB := NULL;
  v_matched_dir TEXT;
  v_word_id TEXT;
  v_word TEXT;
  v_display TEXT;
  v_elapsed_ms INT;
  v_points INT;
  v_claim public.versus_claims;
  v_total_words INT;
  v_claimed_count INT;
BEGIN
  SELECT * INTO v_room FROM public.versus_rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'status', 'error', 'reason', 'Room not found.');
  END IF;

  IF p_player_id <> v_room.host_id AND p_player_id <> v_room.guest_id THEN
    RETURN jsonb_build_object('ok', FALSE, 'status', 'error', 'reason', 'Unauthorized player.');
  END IF;

  IF v_room.status = 'completed' THEN
    RETURN jsonb_build_object('ok', TRUE, 'status', 'match-ended');
  END IF;

  IF v_room.status NOT IN ('countdown', 'playing') THEN
    RETURN jsonb_build_object('ok', TRUE, 'status', 'not-playing');
  END IF;

  IF NOW() < v_room.starts_at THEN
    RETURN jsonb_build_object('ok', TRUE, 'status', 'countdown-active');
  END IF;

  IF NOW() > v_room.ends_at THEN
    PERFORM public.versus_finalize_match(v_room.id);
    RETURN jsonb_build_object('ok', TRUE, 'status', 'time-up');
  END IF;

  -- Promote countdown -> playing on first valid clock check
  IF v_room.status = 'countdown' THEN
    UPDATE public.versus_rooms SET status = 'playing', updated_at = NOW() WHERE id = v_room.id;
  END IF;

  -- Validate straight-line contiguous cells
  v_grid := v_room.puzzle_json -> 'grid';
  v_grid_size := jsonb_array_length(v_grid);
  v_cells_len := jsonb_array_length(coalesce(p_cells_json, '[]'::jsonb));

  IF v_cells_len < 2 OR v_cells_len > v_grid_size THEN
    RETURN jsonb_build_object('ok', TRUE, 'status', 'invalid', 'reason', 'Invalid selection length.');
  END IF;

  v_r0 := (p_cells_json -> 0 ->> 'row')::INT;
  v_c0 := (p_cells_json -> 0 ->> 'col')::INT;
  v_r1 := (p_cells_json -> 1 ->> 'row')::INT;
  v_c1 := (p_cells_json -> 1 ->> 'col')::INT;
  v_dr := v_r1 - v_r0;
  v_dc := v_c1 - v_c0;

  IF abs(v_dr) > 1 OR abs(v_dc) > 1 OR (v_dr = 0 AND v_dc = 0) THEN
    RETURN jsonb_build_object('ok', TRUE, 'status', 'invalid', 'reason', 'Cells must be adjacent.');
  END IF;

  v_dir := public.versus_direction_key(v_dr, v_dc);
  v_rev_dir := public.versus_direction_key(-v_dr, -v_dc);

  FOR i IN 0..(v_cells_len - 1) LOOP
    v_r := (p_cells_json -> i ->> 'row')::INT;
    v_c := (p_cells_json -> i ->> 'col')::INT;
    IF v_r < 0 OR v_r >= v_grid_size OR v_c < 0 OR v_c >= v_grid_size THEN
      RETURN jsonb_build_object('ok', TRUE, 'status', 'invalid', 'reason', 'Out of bounds.');
    END IF;
    IF i > 0 THEN
      IF (v_r - v_prev_r) <> v_dr OR (v_c - v_prev_c) <> v_dc THEN
        RETURN jsonb_build_object('ok', TRUE, 'status', 'invalid', 'reason', 'Selection must be a straight line.');
      END IF;
    END IF;
    v_letter := v_grid -> v_r ->> v_c;
    v_forward := v_forward || v_letter;
    v_reverse := v_letter || v_reverse;
    v_prev_r := v_r;
    v_prev_c := v_c;
  END LOOP;

  v_allow_backward := coalesce((v_room.puzzle_json ->> 'allowBackward')::BOOLEAN, FALSE);
  v_allowed_dirs := coalesce(v_room.puzzle_json -> 'allowedDirections', '[]'::jsonb);

  -- Match against puzzle target words strictly
  SELECT elem INTO v_matched
  FROM jsonb_array_elements(v_room.puzzle_json -> 'words') AS elem
  WHERE (
    (v_allowed_dirs ? v_dir AND elem ->> 'word' = v_forward)
    OR
    (v_allow_backward AND v_allowed_dirs ? v_rev_dir AND elem ->> 'word' = v_reverse)
  )
  LIMIT 1;

  IF v_matched IS NULL THEN
    RETURN jsonb_build_object('ok', TRUE, 'status', 'invalid', 'letters', v_forward, 'reason', 'Not a target word.');
  END IF;

  v_word_id := v_matched ->> 'id';
  v_word := v_matched ->> 'word';
  v_display := v_matched ->> 'display';
  v_matched_dir := CASE WHEN v_allowed_dirs ? v_dir AND v_word = v_forward THEN v_dir ELSE v_rev_dir END;

  v_elapsed_ms := GREATEST(0, (EXTRACT(EPOCH FROM (NOW() - v_room.starts_at)) * 1000)::INT);
  v_points := public.versus_calc_word_points(
    v_room.difficulty,
    char_length(v_word),
    v_elapsed_ms,
    v_room.time_limit_seconds
  );

  -- Atomic insert: first player wins the claim; second gets unique violation -> already-claimed
  BEGIN
    INSERT INTO public.versus_claims (
      room_id, round_number, word_id, word, display, player_id,
      cells_json, direction, points, elapsed_ms
    )
    VALUES (
      v_room.id, v_room.round_number, v_word_id, v_word, v_display, p_player_id,
      p_cells_json, v_matched_dir, v_points, v_elapsed_ms
    )
    RETURNING * INTO v_claim;
  EXCEPTION WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', TRUE, 'status', 'already-claimed', 'display', v_display);
  END;

  v_total_words := jsonb_array_length(v_room.puzzle_json -> 'words');
  SELECT COUNT(*) INTO v_claimed_count
  FROM public.versus_claims
  WHERE room_id = v_room.id AND round_number = v_room.round_number;

  IF v_claimed_count >= v_total_words THEN
    PERFORM public.versus_finalize_match(v_room.id);
  END IF;

  RETURN jsonb_build_object(
    'ok', TRUE,
    'status', 'claimed',
    'claim', to_jsonb(v_claim),
    'completed', v_claimed_count >= v_total_words
  );
END;
$$;

-- =============================================================================
-- Request Rematch (Both agree => new round + fresh shared puzzle + countdown)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.versus_request_rematch(
  p_room_id UUID,
  p_player_id UUID,
  p_puzzle_json JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_room public.versus_rooms;
  v_h BOOLEAN;
  v_g BOOLEAN;
  v_starts_at TIMESTAMPTZ;
  v_ends_at TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_room FROM public.versus_rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Room not found.');
  END IF;
  IF v_room.status <> 'completed' THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Match is not completed yet.');
  END IF;

  v_h := v_room.rematch_host_ready;
  v_g := v_room.rematch_guest_ready;

  IF p_player_id = v_room.host_id THEN
    v_h := TRUE;
  ELSIF p_player_id = v_room.guest_id THEN
    v_g := TRUE;
  ELSE
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Unauthorized player.');
  END IF;

  IF v_h AND v_g AND p_puzzle_json IS NOT NULL THEN
    v_starts_at := NOW() + INTERVAL '4 seconds';
    v_ends_at := v_starts_at + make_interval(secs => v_room.time_limit_seconds);

    UPDATE public.versus_rooms
    SET round_number = round_number + 1,
        status = 'countdown',
        puzzle_json = p_puzzle_json,
        host_ready = TRUE,
        guest_ready = TRUE,
        rematch_host_ready = FALSE,
        rematch_guest_ready = FALSE,
        countdown_starts_at = NOW(),
        starts_at = v_starts_at,
        ends_at = v_ends_at,
        completed_at = NULL,
        winner_id = NULL,
        win_reason = NULL,
        updated_at = NOW()
    WHERE id = v_room.id
    RETURNING * INTO v_room;
  ELSE
    UPDATE public.versus_rooms
    SET rematch_host_ready = v_h,
        rematch_guest_ready = v_g,
        updated_at = NOW()
    WHERE id = v_room.id
    RETURNING * INTO v_room;
  END IF;

  RETURN jsonb_build_object('ok', TRUE, 'room', to_jsonb(v_room));
END;
$$;

-- =============================================================================
-- Enable Supabase Realtime on rooms and claims
-- =============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'versus_rooms'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.versus_rooms;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'versus_claims'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.versus_claims;
  END IF;
END;
$$;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.versus_players, public.versus_rooms, public.versus_claims, public.versus_match_history TO anon, authenticated;
GRANT EXECUTE ON FUNCTION
  public.versus_upsert_player,
  public.versus_create_room,
  public.versus_join_room,
  public.versus_update_settings,
  public.versus_set_ready,
  public.versus_claim_word,
  public.versus_finalize_match,
  public.versus_request_rematch
TO anon, authenticated;
