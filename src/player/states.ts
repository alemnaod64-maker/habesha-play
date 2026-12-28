/** Animation state machine. Exactly one state is active, so unrelated animations never play together. */
export type PlayerState = 'idle' | 'walk' | 'run' | 'sprint' | 'jump' | 'fall' | 'land' | 'sit';
export interface StateFacts { grounded: boolean; speed: number; vy: number; jumped: boolean; sitting: boolean; sprinting: boolean; fallSpeed: number }

export const ALLOWED: Record<PlayerState, readonly PlayerState[]> = {
  idle: ['walk', 'run', 'sprint', 'jump', 'fall', 'sit'],
  walk: ['idle', 'run', 'sprint', 'jump', 'fall', 'sit'],
  run: ['idle', 'walk', 'sprint', 'jump', 'fall', 'sit'],
  sprint: ['idle', 'walk', 'run', 'jump', 'fall', 'sit'],
  jump: ['fall', 'land'],
  fall: ['land'],
  land: ['idle', 'walk', 'run', 'sprint', 'jump', 'fall'],
  sit: ['idle'],
};
export const WALK = 2.1, RUN = 4.6, SPRINT = 6.7;

export class StateMachine {
  state: PlayerState = 'idle';
  time = 0;
  private go(next: PlayerState) {
    if (next === this.state || !ALLOWED[this.state].includes(next)) return;
    this.state = next; this.time = 0;
  }
  update(f: StateFacts, dt: number): PlayerState {
    this.time += dt;
    const moving: PlayerState = f.speed < 0.25 ? 'idle' : f.speed < (WALK + RUN) / 2 ? 'walk' : f.sprinting && f.speed > (RUN + SPRINT) / 2 ? 'sprint' : 'run';
    switch (this.state) {
      case 'sit': if (!f.sitting) this.go('idle'); break;
      case 'jump': if (f.grounded && this.time > 0.08) this.go('land'); else if (f.vy < -0.5) this.go('fall'); break;
      case 'fall': if (f.grounded) this.go('land'); break;
      case 'land':
        if (f.jumped) this.go('jump');
        else if (!f.grounded && f.vy < -2) this.go('fall');
        else if (this.time > (f.fallSpeed > 8 ? 0.34 : f.speed > 0.5 ? 0.1 : 0.2)) this.go(moving);
        break;
      default:
        if (f.sitting) this.go('sit');
        else if (f.jumped) this.go('jump');
        else if (!f.grounded && f.vy < -2) this.go('fall');
        else this.go(moving);
    }
    return this.state;
  }
}
