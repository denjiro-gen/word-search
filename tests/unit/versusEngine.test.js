import { describe, it, expect } from 'vitest';
import {
  buildVersusInviteUrl,
  calculateCompetitiveWordPoints,
  computeVersusStandings,
  resolveVersusWinner,
  validateVersusClaimLocal,
} from '../../src/engine/versusEngine.js';
import { generateWordSearch } from '../../src/engine/wordSearchEngine.js';

describe('VersusEngine (1v1 Competitive Mode)', () => {
  it('calculates deterministic competitive points rewarding difficulty, length, and speed', () => {
    const slowShort = calculateCompetitiveWordPoints('easy', 3, 180000, 180);
    const fastLong = calculateCompetitiveWordPoints('easy', 5, 10000, 180);
    expect(slowShort).toBe(100);
    expect(fastLong).toBeGreaterThan(slowShort);

    const expertPts = calculateCompetitiveWordPoints('expert', 8, 5000, 420);
    expect(expertPts).toBeGreaterThan(400);
  });

  it('aggregates standings accurately from authoritative claim records', () => {
    const claims = [
      { player_id: 'p1', points: 160, elapsed_ms: 4000 },
      { player_id: 'p2', points: 190, elapsed_ms: 7000 },
      { player_id: 'p1', points: 140, elapsed_ms: 12000 },
    ];
    const standings = computeVersusStandings('p1', 'p2', claims);
    expect(standings.p1).toMatchObject({ score: 300, words: 2, lastClaimMs: 12000 });
    expect(standings.p2).toMatchObject({ score: 190, words: 1, lastClaimMs: 7000 });
  });

  it('applies fair tie-breaking: score > words discovered > last claim time > draw', () => {
    // 1. Score wins
    expect(
      resolveVersusWinner(
        { playerId: 'p1', score: 400, words: 2, lastClaimMs: 20000 },
        { playerId: 'p2', score: 350, words: 3, lastClaimMs: 10000 }
      )
    ).toMatchObject({ winnerId: 'p1', reason: 'score' });

    // 2. Score tied -> More words wins
    expect(
      resolveVersusWinner(
        { playerId: 'p1', score: 300, words: 2, lastClaimMs: 9000 },
        { playerId: 'p2', score: 300, words: 3, lastClaimMs: 18000 }
      )
    ).toMatchObject({ winnerId: 'p2', reason: 'words' });

    // 3. Score & words tied -> Faster final discovery wins
    expect(
      resolveVersusWinner(
        { playerId: 'p1', score: 300, words: 2, lastClaimMs: 11200 },
        { playerId: 'p2', score: 300, words: 2, lastClaimMs: 15800 }
      )
    ).toMatchObject({ winnerId: 'p1', reason: 'time' });

    // 4. Everything identical -> Draw
    expect(
      resolveVersusWinner(
        { playerId: 'p1', score: 300, words: 2, lastClaimMs: 12000 },
        { playerId: 'p2', score: 300, words: 2, lastClaimMs: 12000 }
      )
    ).toMatchObject({ winnerId: null, reason: 'draw' });
  });

  it('prevents duplicate claims on the exact same target word', () => {
    const puzzle = generateWordSearch({ difficulty: 'easy', category: 'animals' });
    const target = puzzle.words[0];

    const first = validateVersusClaimLocal({ cells: target.cells, puzzle, existingClaims: [] });
    expect(first.status).toBe('found');

    const dup = validateVersusClaimLocal({
      cells: target.cells,
      puzzle,
      existingClaims: [{ word_id: target.id }],
    });
    expect(dup.status).toBe('already-claimed');
  });

  it('builds shareable invitation links with mode=versus&code=...', () => {
    const url = buildVersusInviteUrl('ab12cd');
    expect(url).toContain('mode=versus');
    expect(url).toContain('code=AB12CD');
  });
});
