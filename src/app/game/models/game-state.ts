export interface PlayerRecords {
  highScore: number;
  highestLevel: number;
  totalGames: number;
  totalCrystals: number;
  longestSurvival: number;
}

export type FlightPhase = 'countdown' | 'playing' | 'paused' | 'finished';
