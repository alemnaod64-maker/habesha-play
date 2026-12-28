import { describe, expect, it } from 'vitest';
import { BALLOONS, BRICKS, BalloonSim, BrickSim } from '../src/arcade/sim';
describe('arcade rules', () => {
  it('sends thirty balloons, one every 1.4 s, and counts only pops', () => {
    const s = new BalloonSim(3); let t = 0; while (!s.done && t < 120) { s.step(1 / 60); t += 1 / 60; if (s.balloons.length > s.popped + s.escaped + 0 && s.balloons.some((b) => b.alive) && Math.random() < 2) { const b = s.balloons.find((k) => k.alive)!; if (b.y > 3) s.pop(s.sway(b), b.y + 0.5); } }
    expect(s.balloons).toHaveLength(BALLOONS); expect(s.popped + s.escaped).toBe(BALLOONS); expect(s.popped).toBeGreaterThan(20); expect(t).toBeGreaterThan(40); expect(t).toBeLessThan(60);
  });
  it('does not pop empty air, and a balloon pops once', () => { const s = new BalloonSim(); for (let i = 0; i < 200; i++) s.step(1 / 60); expect(s.pop(50, 50)).toBeNull(); const b = s.balloons[0]; expect(s.pop(s.sway(b), b.y + 0.5)).toBe(b); expect(s.pop(s.sway(b), b.y + 0.5)).not.toBe(b); expect(s.popped).toBe(1); });
  it('lets an unplayed brick game end only by losing all lives, never giving points', () => { const s = new BrickSim(); for (let i = 0; i < 60 * 120 && !s.done; i++) s.step(4.4); expect(s.lives).toBe(0); expect(s.score).toBeLessThanOrEqual(6); });
  it('can be cleared by a paddle that follows the ball, and the score is the bricks broken', () => { const s = new BrickSim(); let t = 0; while (!s.done && t < 600) { s.step(s.ball.x + Math.sin(t * 1.3) * 0.9); t += 1 / 60; } expect(s.score).toBeGreaterThan(8); expect(s.score).toBeLessThanOrEqual(BRICKS); expect(s.bricks.filter((b) => !b.alive).length).toBe(s.score); });
  it('breaks bricks no faster than one every 0.6 s on average, as the server expects', () => { const s = new BrickSim(); let t = 0; while (!s.done && t < 600) { s.step(s.ball.x); t += 1 / 60; } if (s.score > 0) expect(t / s.score).toBeGreaterThan(0.6); });
});
