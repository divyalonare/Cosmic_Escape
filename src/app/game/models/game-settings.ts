import type {Mode} from '../display';
export const defaults = {
  graphics:'auto' as Mode, tilt: true, sensitivity: 100, vibration: true, effects: true, voices: true, music: true, motionEffects: true
};
export type GameSettings = typeof defaults;
