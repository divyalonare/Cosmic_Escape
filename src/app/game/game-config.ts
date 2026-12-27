export const GAME_CONFIG = {
  width: 360,
  height: 640,
  player: {
    width: 40,
    height: 50,
    speed: 300,
    lives: 3,
    hitRadius: 15,
    protectionSeconds: 1.5
  },
  asteroid: {
    minRadius: 14,
    maxRadius: 30
  },
  pointsPerSecond: 10,
  crystal: { radius: 10, minSpeed: 100, maxSpeed: 130, spawnInterval: 3, points: 50 },
  levelSeconds: 30
};

export const LEVELS = [
  { name: 'Earth Orbit',    minSpeed: 100, maxSpeed: 160, interval: 1.5,  sky: '#0f1931', haze: '#24394c' },
  { name: 'Lunar Passage',  minSpeed: 130, maxSpeed: 185, interval: 1.3,  sky: '#19233a', haze: '#405570' },
  { name: 'Asteroid Belt',  minSpeed: 155, maxSpeed: 210, interval: 1.1,  sky: '#201e2c', haze: '#54444a' },
  { name: 'Orion Drift',    minSpeed: 175, maxSpeed: 235, interval: 0.95, sky: '#1c1d3b', haze: '#48446a' },
  { name: "Saturn's Rings", minSpeed: 195, maxSpeed: 255, interval: 0.85, sky: '#212338', haze: '#665347' },
  { name: 'Deep Space',     minSpeed: 210, maxSpeed: 275, interval: 0.75, sky: '#0a1825', haze: '#1f424e' },
  { name: 'Event Horizon',  minSpeed: 225, maxSpeed: 290, interval: 0.7,  sky: '#100f21', haze: '#412c49' }
] as const;

export function levelAt(seconds: number): number {
  return Math.min(LEVELS.length, 1 + Math.floor(seconds / GAME_CONFIG.levelSeconds));
}

