import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { ChallengeService, ChallengeV1 } from '../services/challenge.service';
import { GameService } from '../services/game.service';
import { LeaderboardService } from '../services/leaderboard.service';
import { burstConfetti } from '../ui/confetti';

@Component({
  selector: 'app-score',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './score.component.html',
  styleUrl: './score.component.css',
})
export class ScoreComponent implements OnDestroy {
  private router = inject(Router);
  private challenge = inject(ChallengeService);
  game = inject(GameService);
  lb = inject(LeaderboardService);

  @ViewChild('confetti', { static: true }) confetti?: ElementRef<HTMLCanvasElement>;

  score = signal(0);
  isPB = signal(false);
  isSongPB = signal(false);

  shareStatus = signal<string | null>(null);
  private cleanupConfetti: (() => void) | null = null;

  entries = computed(() => this.lb.getEntries());

  constructor() {
    const s = this.game.getAggregateScore();
    this.score.set(s);

    const { isPB, isSongPB } = this.lb.addScore(this.game.settings().songId, s);
    this.isPB.set(isPB);
    this.isSongPB.set(isSongPB);

    // Confetti on PB (designer requirement)
    if (isPB && this.confetti?.nativeElement) {
      this.cleanupConfetti = burstConfetti(this.confetti.nativeElement, 180);
    }
  }

  ngOnDestroy(): void {
    this.cleanupConfetti?.();
  }

  buildChallengeLink(): string {
    const ch: ChallengeV1 = {
      v: 1,
      songId: this.game.settings().songId,
      scoreToBeat: this.score(),
      roundSeconds: this.game.settings().roundSeconds,
      createdAt: Date.now(),
    };
    const token = this.challenge.encode(ch);
    const url = new URL(window.location.href);
    url.hash = new URLSearchParams({ c: token }).toString();
    url.pathname = url.pathname.replace(/\/score$/, '/');
    return url.toString();
  }

  async share(): Promise<void> {
    const link = this.buildChallengeLink();
    const text = `I scored ${this.score()} on PartyScore Karaoke. Beat me: ${link}`;

    try {
      if ((navigator as any).share) {
        await (navigator as any).share({ title: 'PartyScore Karaoke', text, url: link });
        this.shareStatus.set('Shared!');
        return;
      }
      await navigator.clipboard.writeText(link);
      this.shareStatus.set('Link copied!');
    } catch {
      // fallback prompt
      window.prompt('Copy your challenge link:', link);
    }
  }

  async playAgain(): Promise<void> {
    this.game.resetRun();
    await this.router.navigateByUrl('/play');
  }

  async home(): Promise<void> {
    await this.router.navigateByUrl('/');
  }

  clearLeaderboard(): void {
    if (!confirm('Clear local leaderboard?')) return;
    this.lb.clear();
  }
}
