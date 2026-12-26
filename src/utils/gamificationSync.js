import { supabase, isSupabaseConfigured } from './supabaseClient.js';

const SYNC_ID_KEY = 'wordhunt3d_sync_player_id_v1';

export function getOrCreateSyncPlayerId() {
  try {
    const existing = window.localStorage.getItem(SYNC_ID_KEY);
    if (existing) return existing;
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `00000000-0000-4000-9000-${Date.now().toString(16).padStart(12, '0')}`;
    window.localStorage.setItem(SYNC_ID_KEY, id);
    return id;
  } catch {
    return null;
  }
}

export async function grantServerReward({
  rewardKey,
  rewardType,
  xp = 0,
  coins = 0,
  miles = 0,
  metadata = {},
}) {
  if (!isSupabaseConfigured || !supabase) return null;
  const playerId = getOrCreateSyncPlayerId();
  if (!playerId) return null;
  try {
    const { data, error } = await supabase.rpc('gamification_grant_reward', {
      p_player_id: playerId,
      p_reward_key: rewardKey,
      p_reward_type: rewardType,
      p_xp: xp,
      p_coins: coins,
      p_miles: miles,
      p_metadata: metadata,
    });
    if (error) return null;
    return data;
  } catch {
    return null;
  }
}

export async function purchaseServerItem({ itemId, price, extraItems = [] }) {
  if (!isSupabaseConfigured || !supabase) return null;
  const playerId = getOrCreateSyncPlayerId();
  if (!playerId) return null;
  try {
    const { data, error } = await supabase.rpc('gamification_purchase_item', {
      p_player_id: playerId,
      p_item_id: itemId,
      p_price: price,
      p_extra_items: extraItems,
    });
    if (error) return null;
    return data;
  } catch {
    return null;
  }
}

export async function syncProgressionToServer(gamification) {
  if (!isSupabaseConfigured || !supabase) return null;
  const playerId = getOrCreateSyncPlayerId();
  if (!playerId) return null;
  try {
    const { data, error } = await supabase.rpc('gamification_sync_state', {
      p_player_id: playerId,
      p_equipped_avatar: gamification.equippedAvatar,
      p_equipped_theme: gamification.equippedTheme,
      p_equipped_background: gamification.equippedBackground,
      p_equipped_title: gamification.equippedTitle,
      p_equipped_frame: gamification.equippedFrame || 'frame-none',
      p_equipped_selection_effect: gamification.equippedSelectionEffect || 'sel-default',
      p_equipped_victory_effect: gamification.equippedVictoryEffect || 'vic-default',
      p_equipped_aura: gamification.equippedAura || 'aura-none',
      p_daily_streak: gamification.dailyStreak,
      p_best_daily_streak: gamification.bestDailyStreak,
      p_last_active_date: gamification.lastActiveDateKey,
      p_metrics_json: gamification.metrics,
      p_daily_key: gamification.dailyKey,
      p_daily_progress: gamification.dailyProgress,
      p_weekly_key: gamification.weeklyKey,
      p_weekly_progress: gamification.weeklyProgress,
    });
    if (error) return null;
    return data;
  } catch {
    return null;
  }
}
