export const POWERS = {
  shield: { name: 'Shield', seconds: 5, color: '#a7cedb', path: 'M0 -9L8 -6V0Q7 6 0 10Q-7 6 -8 0V-6Z' },
  magnet: { name: 'Magnet', seconds: 8, color: '#e3ac92', path: 'M-8 -8V1A8 8 0 0 0 8 1V-8H3V1A3 3 0 0 1 -3 1V-8Z M-8 -4H-3M3 -4H8' },
  double: { name: 'Double score', seconds: 10, color: '#e8cd86', path: 'M2 -10L-7 1H-1L-3 10L7 -2H1Z' },
  life: { name: 'Extra life', seconds: 0, color: '#dfa2ac', path: 'M0 8L-8 0C-14 -7 -4 -11 0 -5C4 -11 14 -7 8 0Z' },
  slow: { name: 'Slow motion', seconds: 5, color: '#c2b8e0', path: 'M-7 -9H7V-6L-7 6V9H7V6L-7 -6Z' }
} as const;

export type PowerKind = keyof typeof POWERS;
export const kinds = Object.keys(POWERS) as PowerKind[];
export interface ActivePower { kind: PowerKind; seconds: number }

export class PowerUp {
  readonly radius = 15;
  y = -this.radius;
  constructor(readonly kind: PowerKind, readonly x: number) {}

  update(seconds: number) {
    this.y += 105 * seconds;
  }
}
