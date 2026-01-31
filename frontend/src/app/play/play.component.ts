import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AudioService } from '../services/audio.service';
import { GameService } from '../services/game.service';
import { summarizeFrames } from '../services/scoring';

type Phase = 'ready' | 'countdown' | 'singing' | 'between';

@Component({
  selector: 'app-play',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './play.component.html',
  styleUrl: './play.component.css',
})
export class PlayComponent implements OnDestroy {
  private router = inject(Router);
  private audio = inject(AudioService);
  game = inject(GameService);

  phase = signal<Phase>('ready');
  err = signal<string | null>(null);

  countdown = signal(3);
  secondsLeft = signal(0);

  livePitch = signal<number | null>(null);
  liveRms = signal(0);

  private frames: Array<{ pitchHz: number | null; rms: number }> = [];
  private ticker: number | null = null;
  private timer: number | null = null;

  roundLabel = computed(() => `Round ${Math.min(this.game.roundIndex() + 1, this.game.settings().rounds)} / ${this.game.settings().rounds}`);

  meterWidth = computed(() => Math.min(100, this.liveRms() * 100));

  constructor() {
    // If user refreshed on /play, try to recover mic.
    this.audio.ensureStarted().catch(() => {
      this.err.set('Mic not ready. Go back and enable microphone.');
    });

    if (this.game.results().length === 0) {
      this.game.roundIndex.set(0);
    }
  }

  ngOnDestroy(): void {
    this.stopLoops();
  }

  async back(): Promise<void> {
    this.stopLoops();
    await this.router.navigateByUrl('/');
  }

  async startRound(): Promise<void> {
    this.err.set(null);
    try {
      await this.audio.ensureStarted();
    } catch {
      this.err.set('Could not start mic.');
      return;
    }

    this.phase.set('countdown');
    this.countdown.set(3);

    let c = 3;
    const countdownTimer = window.setInterval(() => {
      c -= 1;
      this.countdown.set(c);
      if (c <= 0) {
        window.clearInterval(countdownTimer);
        void this.beginSinging();
      }
    }, 700);
  }

  private async beginSinging(): Promise<void> {
    this.phase.set('singing');
    this.frames = [];
    const roundSeconds = this.game.settings().roundSeconds;
    this.secondsLeft.set(roundSeconds);

    const startAt = performance.now();

    this.ticker = window.setInterval(() => {
      const f = this.audio.getFrame();
      this.frames.push(f);
      this.livePitch.set(f.pitchHz);
      this.liveRms.set(f.rms);

      // keep bounded
      if (this.frames.length > roundSeconds * 50) this.frames.shift();
    }, 33);

    this.timer = window.setInterval(() => {
      const elapsed = (performance.now() - startAt) / 1000;
      const left = Math.max(0, Math.ceil(roundSeconds - elapsed));
      this.secondsLeft.set(left);
      if (elapsed >= roundSeconds) {
        this.finishRound();
      }
    }, 120);
  }

  private finishRound(): void {
    this.stopLoops();

    const summary = summarizeFrames(this.frames);
    const roundIndex = this.game.results().length;

    this.game.pushRound({
      roundIndex,
      score: summary.score,
      avgPitchHz: summary.avgPitchHz,
      pitchStability: summary.pitchStability,
      energy: summary.energy,
    });

    const nextRound = this.game.results().length;
    if (nextRound < this.game.settings().rounds) {
      this.game.roundIndex.set(nextRound);
      this.phase.set('between');
    } else {
      void this.router.navigateByUrl('/score');
    }
  }

  next(): void {
    this.phase.set('ready');
    this.livePitch.set(null);
    this.liveRms.set(0);
  }

  private stopLoops(): void {
    if (this.ticker != null) window.clearInterval(this.ticker);
    if (this.timer != null) window.clearInterval(this.timer);
    this.ticker = null;
    this.timer = null;
  }
}
