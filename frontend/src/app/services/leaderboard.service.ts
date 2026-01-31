import { Injectable } from '@angular/core';

export type ScoreEntry = {
  id: string;
  songId: string;
  score: number;
  at: number;
};

type LeaderboardState = {
  entries: ScoreEntry[];
  personalBestBySong: Record<string, number>;
  personalBestOverall: number;
};

const KEY = 'partyscore.leaderboard.v1';

function uid(): string {
  return Math.random().toString(16).slice(2) + '-' + Date.now().toString(16);
}

@Injectable({ providedIn: 'root' })
export class LeaderboardService {
  private state: LeaderboardState = this.load();

  private load(): LeaderboardState {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        return { entries: [], personalBestBySong: {}, personalBestOverall: 0 };
      }
      const parsed = JSON.parse(raw);
      return {
        entries: Array.isArray(parsed.entries) ? parsed.entries : [],
        personalBestBySong: parsed.personalBestBySong ?? {},
        personalBestOverall: typeof parsed.personalBestOverall === 'number' ? parsed.personalBestOverall : 0,
      };
    } catch {
      return { entries: [], personalBestBySong: {}, personalBestOverall: 0 };
    }
  }

  private save(): void {
    localStorage.setItem(KEY, JSON.stringify(this.state));
  }

  getEntries(): ScoreEntry[] {
    return [...this.state.entries].sort((a, b) => b.score - a.score || b.at - a.at).slice(0, 30);
  }

  getPersonalBestOverall(): number {
    return this.state.personalBestOverall;
  }

  getPersonalBestForSong(songId: string): number {
    return this.state.personalBestBySong[songId] ?? 0;
  }

  addScore(songId: string, score: number): { isPB: boolean; isSongPB: boolean; entry: ScoreEntry } {
    const entry: ScoreEntry = { id: uid(), songId, score, at: Date.now() };
    this.state.entries.push(entry);

    const prevOverall = this.state.personalBestOverall;
    const prevSong = this.getPersonalBestForSong(songId);

    const isPB = score > prevOverall;
    const isSongPB = score > prevSong;

    if (isPB) this.state.personalBestOverall = score;
    if (isSongPB) this.state.personalBestBySong[songId] = score;

    // keep bounded
    this.state.entries = this.state.entries.slice(-200);
    this.save();

    return { isPB, isSongPB, entry };
  }

  clear(): void {
    this.state = { entries: [], personalBestBySong: {}, personalBestOverall: 0 };
    this.save();
  }
}
