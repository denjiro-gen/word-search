import { getDifficultyConfig } from '../data/difficulties.js';
import { validateSelection } from './selectionEngine.js';

export const VERSUS_TIME_LIMITS = {
  easy: 180,   // 3 min fast duel
  medium: 240, // 4 min classic duel
  hard: 300,   // 5 min intense duel
  expert: 420, // 7 min master duel
};

export const AVATAR_OPTIONS = [
  { emoji: '⚡', color: '#7C5CFC', label: 'Bolt' },
  { emoji: '🔥', color: '#F97316', label: 'Blaze' },
  { emoji: '🦊', color: '#FB7185', label: 'Fox' },
  { emoji: '🐉', color: '#34D399', label: 'Dragon' },
  { emoji: '👑', color: '#FFD166', label: 'Crown' },
  { emoji: '🚀', color: '#39D5C8', label: 'Rocket' },
  { emoji: '🐺', color: '#60A5FA', label: 'Wolf' },
  { emoji: '🎯', color: '#A78BFA', label: 'Target' },
];

export const PLAYER_SLOT_COLORS = {
  host: { primary: '#7C5CFC', bg: 'rgba(124, 92, 252, 0.30)', border: '#A78BFA', text: '#F5F3FF', stroke: '#7C5CFC' },
  guest: { primary: '#FB7185', bg: 'rgba(251, 113, 133, 0.30)', border: '#FDA4AF', text: '#FFF1F2', stroke: '#FB7185' },
};

export function getVersusTimeLimit(difficultyId) {
  return VERSUS_TIME_LIMITS[difficultyId] || VERSUS_TIME_LIMITS.medium;
}

/**
 * Deterministic competitive word scoring formula (mirrors Postgres RPC `versus_calc_word_points`).
 * Rewards difficulty tier, word length, and earlier claim speed.
 */
export function calculateCompetitiveWordPoints(
  difficultyId,
  wordLength,
  elapsedMs = 0,
  timeLimitSeconds = getVersusTimeLimit(difficultyId)
) {
  const cfg = getDifficultyConfig(difficultyId);
  const basePts = cfg.pointsPerWord;
  const lengthBonus = Math.max(0, (wordLength - 3) * 15);
  const ratio =
    timeLimitSeconds > 0
      ? Math.max(0, Math.min(1, 1 - elapsedMs / (timeLimitSeconds * 1000)))
      : 0;
  const speedBonus = Math.round(ratio * 50);
  return basePts + lengthBonus + speedBonus;
}

/**
 * Aggregate scores, word counts, and last-claim timestamp for each player from claims list.
 */
export function computeVersusStandings(hostId, guestId, claims = []) {
  const stats = {
    [hostId]: { playerId: hostId, score: 0, words: 0, lastClaimMs: null, firstClaimMs: null },
    [guestId]: { playerId: guestId, score: 0, words: 0, lastClaimMs: null, firstClaimMs: null },
  };

  for (const claim of claims) {
    const pid = claim.player_id || claim.playerId;
    if (!pid) continue;
    if (!stats[pid]) {
      stats[pid] = { playerId: pid, score: 0, words: 0, lastClaimMs: null, firstClaimMs: null };
    }
    const s = stats[pid];
    s.score += Number(claim.points) || 0;
    s.words += 1;
    const ms = Number(claim.elapsed_ms ?? claim.elapsedMs ?? 0);
    s.lastClaimMs = s.lastClaimMs === null ? ms : Math.max(s.lastClaimMs, ms);
    s.firstClaimMs = s.firstClaimMs === null ? ms : Math.min(s.firstClaimMs, ms);
  }

  return stats;
}

/**
 * Fair deterministic tie-breaking algorithm (mirrors Postgres RPC `versus_finalize_match`):
 *  1. Higher Score
 *  2. More Correctly Discovered Words
 *  3. Earlier Last Word Discovery (faster completion time)
 *  4. Draw
 */
export function resolveVersusWinner(p1Stats, p2Stats) {
  if (!p1Stats || !p2Stats) {
    return { winnerId: null, reason: 'draw', explanation: 'Match concluded as a draw.' };
  }

  if (p1Stats.score > p2Stats.score) {
    return {
      winnerId: p1Stats.playerId,
      reason: 'score',
      explanation: `Won on score (${p1Stats.score} vs ${p2Stats.score}).`,
    };
  }
  if (p2Stats.score > p1Stats.score) {
    return {
      winnerId: p2Stats.playerId,
      reason: 'score',
      explanation: `Won on score (${p2Stats.score} vs ${p1Stats.score}).`,
    };
  }

  if (p1Stats.words > p2Stats.words) {
    return {
      winnerId: p1Stats.playerId,
      reason: 'words',
      explanation: `Tie-break: more words discovered (${p1Stats.words} vs ${p2Stats.words}).`,
    };
  }
  if (p2Stats.words > p1Stats.words) {
    return {
      winnerId: p2Stats.playerId,
      reason: 'words',
      explanation: `Tie-break: more words discovered (${p2Stats.words} vs ${p1Stats.words}).`,
    };
  }

  if (
    p1Stats.words > 0 &&
    p2Stats.words > 0 &&
    p1Stats.lastClaimMs !== null &&
    p2Stats.lastClaimMs !== null
  ) {
    if (p1Stats.lastClaimMs < p2Stats.lastClaimMs) {
      return {
        winnerId: p1Stats.playerId,
        reason: 'time',
        explanation: 'Tie-break: faster final word discovery time.',
      };
    }
    if (p2Stats.lastClaimMs < p1Stats.lastClaimMs) {
      return {
        winnerId: p2Stats.playerId,
        reason: 'time',
        explanation: 'Tie-break: faster final word discovery time.',
      };
    }
  }

  return {
    winnerId: null,
    reason: 'draw',
    explanation: 'Dead heat! Identical score, words found, and discovery time.',
  };
}

/**
 * Local pre-flight validation mirroring backend `versus_claim_word` RPC.
 */
export function validateVersusClaimLocal({ cells, puzzle, existingClaims = [] }) {
  if (!puzzle) return { status: 'invalid', reason: 'Puzzle not loaded.' };
  const claimedIds = existingClaims.map((c) => c.word_id || c.wordId);
  const res = validateSelection({
    cells,
    grid: puzzle.grid,
    targetWords: puzzle.words,
    foundWordIds: claimedIds,
    allowBackward: puzzle.allowBackward,
    allowedDirections: puzzle.allowedDirections,
  });

  if (res.status === 'already-found') {
    return { status: 'already-claimed', matchedWord: res.matchedWord, letters: res.letters };
  }
  return res;
}

/**
 * Build a shareable invitation link for a 1v1 private room.
 */
export function buildVersusInviteUrl(roomCode) {
  if (typeof window === 'undefined') return `?mode=versus&code=${roomCode}`;
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('mode', 'versus');
  url.searchParams.set('code', String(roomCode || '').toUpperCase());
  return url.toString();
}

/**
 * Parse `?mode=versus&code=XXXXXX` from current window URL.
 */
export function parseVersusInviteParams() {
  if (typeof window === 'undefined') return { isVersus: false, code: '' };
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const code = (params.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return {
    isVersus: mode === 'versus' || mode === '1v1',
    code,
  };
}
