-- =============================================================================
-- WordHunt 3D — Gamification, Rewards, Achievements, Challenges & Miles Schema
-- Run this in your Supabase SQL Editor alongside supabase/schema.sql.
--
-- Security design:
--  * Direct INSERT/UPDATE/DELETE by `anon` is denied by RLS.
--  * Rewards, purchases, achievement unlocks, daily/weekly claims, and miles
--    milestones are validated & deduplicated atomically inside SECURITY DEFINER RPCs.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.player_progression (
  player_id UUID PRIMARY KEY,
  xp INTEGER NOT NULL DEFAULT 0,
  coins INTEGER NOT NULL DEFAULT 0,
  total_miles INTEGER NOT NULL DEFAULT 0,
  daily_streak INTEGER NOT NULL DEFAULT 0,
  best_daily_streak INTEGER NOT NULL DEFAULT 0,
  last_active_date TEXT,
  owned_items JSONB NOT NULL DEFAULT '["avatar-default","theme-midnight","bg-default","title-default"]'::jsonb,
  equipped_avatar TEXT NOT NULL DEFAULT 'avatar-default',
  equipped_theme TEXT NOT NULL DEFAULT 'theme-midnight',
  equipped_background TEXT NOT NULL DEFAULT 'bg-default',
  equipped_title TEXT NOT NULL DEFAULT 'title-default',
  metrics_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  daily_key TEXT,
  daily_progress JSONB NOT NULL DEFAULT '{}'::jsonb,
  weekly_key TEXT,
  weekly_progress JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.player_reward_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.player_progression(player_id) ON DELETE CASCADE,
  reward_key TEXT NOT NULL,
  reward_type TEXT NOT NULL CHECK (reward_type IN ('puzzle', 'achievement', 'challenge', 'miles', 'streak', 'purchase')),
  xp_delta INTEGER NOT NULL DEFAULT 0,
  coins_delta INTEGER NOT NULL DEFAULT 0,
  miles_delta INTEGER NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_player_reward_key UNIQUE (player_id, reward_key)
);

CREATE INDEX IF NOT EXISTS idx_reward_ledger_player ON public.player_reward_ledger(player_id);

ALTER TABLE public.player_progression ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_reward_ledger ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "progression_select" ON public.player_progression;
CREATE POLICY "progression_select" ON public.player_progression FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "ledger_select" ON public.player_reward_ledger;
CREATE POLICY "ledger_select" ON public.player_reward_ledger FOR SELECT USING (TRUE);

-- Server-side idempotent reward claim (prevents duplicate rewards via UNIQUE constraint!)
CREATE OR REPLACE FUNCTION public.gamification_grant_reward(
  p_player_id UUID,
  p_reward_key TEXT,
  p_reward_type TEXT,
  p_xp INTEGER DEFAULT 0,
  p_coins INTEGER DEFAULT 0,
  p_miles INTEGER DEFAULT 0,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_safe_xp INT := GREATEST(0, LEAST(5000, coalesce(p_xp, 0)));
  v_safe_coins INT := GREATEST(0, LEAST(5000, coalesce(p_coins, 0)));
  v_safe_miles INT := GREATEST(0, LEAST(100000, coalesce(p_miles, 0)));
  v_row public.player_progression;
BEGIN
  INSERT INTO public.player_progression (player_id)
  VALUES (p_player_id)
  ON CONFLICT (player_id) DO NOTHING;

  -- Enforce duplicate-reward protection atomically
  BEGIN
    INSERT INTO public.player_reward_ledger (
      player_id, reward_key, reward_type, xp_delta, coins_delta, miles_delta, metadata
    )
    VALUES (
      p_player_id, p_reward_key, p_reward_type, v_safe_xp, v_safe_coins, v_safe_miles, coalesce(p_metadata, '{}'::jsonb)
    );
  EXCEPTION WHEN unique_violation THEN
    SELECT * INTO v_row FROM public.player_progression WHERE player_id = p_player_id;
    RETURN jsonb_build_object('ok', TRUE, 'duplicate', TRUE, 'progression', to_jsonb(v_row));
  END;

  UPDATE public.player_progression
  SET xp = xp + v_safe_xp,
      coins = coins + v_safe_coins,
      total_miles = total_miles + v_safe_miles,
      updated_at = NOW()
  WHERE player_id = p_player_id
  RETURNING * INTO v_row;

  RETURN jsonb_build_object('ok', TRUE, 'duplicate', FALSE, 'progression', to_jsonb(v_row));
END;
$$;

-- Server-side shop purchase (validates sufficient coins atomically)
CREATE OR REPLACE FUNCTION public.gamification_purchase_item(
  p_player_id UUID,
  p_item_id TEXT,
  p_price INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_row public.player_progression;
  v_safe_price INT := GREATEST(0, coalesce(p_price, 0));
BEGIN
  INSERT INTO public.player_progression (player_id)
  VALUES (p_player_id)
  ON CONFLICT (player_id) DO NOTHING;

  SELECT * INTO v_row FROM public.player_progression WHERE player_id = p_player_id FOR UPDATE;

  IF v_row.owned_items ? p_item_id THEN
    RETURN jsonb_build_object('ok', TRUE, 'alreadyOwned', TRUE, 'progression', to_jsonb(v_row));
  END IF;

  IF v_row.coins < v_safe_price THEN
    RETURN jsonb_build_object('ok', FALSE, 'error', 'Not enough coins.');
  END IF;

  INSERT INTO public.player_reward_ledger (
    player_id, reward_key, reward_type, coins_delta, metadata
  )
  VALUES (
    p_player_id, 'purchase:' || p_item_id, 'purchase', -v_safe_price, jsonb_build_object('itemId', p_item_id)
  )
  ON CONFLICT (player_id, reward_key) DO NOTHING;

  UPDATE public.player_progression
  SET coins = coins - v_safe_price,
      owned_items = owned_items || jsonb_build_array(p_item_id),
      updated_at = NOW()
  WHERE player_id = p_player_id
  RETURNING * INTO v_row;

  RETURN jsonb_build_object('ok', TRUE, 'alreadyOwned', FALSE, 'progression', to_jsonb(v_row));
END;
$$;

-- Sync equipped cosmetics & progression snapshot
CREATE OR REPLACE FUNCTION public.gamification_sync_state(
  p_player_id UUID,
  p_equipped_avatar TEXT,
  p_equipped_theme TEXT,
  p_equipped_background TEXT,
  p_equipped_title TEXT,
  p_daily_streak INTEGER,
  p_best_daily_streak INTEGER,
  p_last_active_date TEXT,
  p_metrics_json JSONB,
  p_daily_key TEXT,
  p_daily_progress JSONB,
  p_weekly_key TEXT,
  p_weekly_progress JSONB
)
RETURNS public.player_progression
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_row public.player_progression;
BEGIN
  INSERT INTO public.player_progression (player_id)
  VALUES (p_player_id)
  ON CONFLICT (player_id) DO NOTHING;

  UPDATE public.player_progression
  SET equipped_avatar = CASE WHEN owned_items ? p_equipped_avatar THEN p_equipped_avatar ELSE equipped_avatar END,
      equipped_theme = CASE WHEN owned_items ? p_equipped_theme THEN p_equipped_theme ELSE equipped_theme END,
      equipped_background = CASE WHEN owned_items ? p_equipped_background THEN p_equipped_background ELSE equipped_background END,
      equipped_title = CASE WHEN owned_items ? p_equipped_title THEN p_equipped_title ELSE equipped_title END,
      daily_streak = GREATEST(daily_streak, coalesce(p_daily_streak, 0)),
      best_daily_streak = GREATEST(best_daily_streak, coalesce(p_best_daily_streak, 0)),
      last_active_date = coalesce(p_last_active_date, last_active_date),
      metrics_json = coalesce(p_metrics_json, metrics_json),
      daily_key = coalesce(p_daily_key, daily_key),
      daily_progress = coalesce(p_daily_progress, daily_progress),
      weekly_key = coalesce(p_weekly_key, weekly_key),
      weekly_progress = coalesce(p_weekly_progress, weekly_progress),
      updated_at = NOW()
  WHERE player_id = p_player_id
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

GRANT SELECT ON public.player_progression, public.player_reward_ledger TO anon, authenticated;
GRANT EXECUTE ON FUNCTION
  public.gamification_grant_reward,
  public.gamification_purchase_item,
  public.gamification_sync_state
TO anon, authenticated;
