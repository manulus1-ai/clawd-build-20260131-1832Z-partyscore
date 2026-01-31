import { Injectable, signal } from '@angular/core';
import { ChallengeV1 } from './challenge.service';

export type GameSettings = {
  songId: string;
  roundSeconds: number;
  rounds: number;
  challengeScoreToBeat?: number;
};

export type RoundResult = {
  roundIndex: number;
  score: number;
  avgPitchHz: number;
  pitchStability: number; // 0..1
  energy: number; // 0..1
};

@Injectable({ providedIn: 'root' })
export class GameService {
  // current settings (mutable via UI)
  settings = signal<GameSettings>({
    songId: 'sow-01',
    roundSeconds: 15,
    rounds: 3,
  });

  // runtime
  roundIndex = signal(0);
  results = signal<RoundResult[]>([]);
  lastScore = signal<number | null>(null);

  applyChallenge(ch: ChallengeV1): void {
    this.settings.update(s => ({
      ...s,
      songId: ch.songId,
      roundSeconds: ch.roundSeconds,
      challengeScoreToBeat: ch.scoreToBeat,
    }));
  }

  resetRun(): void {
    this.roundIndex.set(0);
    this.results.set([]);
    this.lastScore.set(null);
  }

  pushRound(res: RoundResult): void {
    this.results.update(arr => [...arr, res]);
    const total = this.results().reduce((sum, r) => sum + r.score, 0);
    this.lastScore.set(Math.round(total / this.results().length));
  }

  getAggregateScore(): number {
    const arr = this.results();
    if (!arr.length) return 0;
    const total = arr.reduce((sum, r) => sum + r.score, 0);
    return Math.round(total / arr.length);
  }
}
