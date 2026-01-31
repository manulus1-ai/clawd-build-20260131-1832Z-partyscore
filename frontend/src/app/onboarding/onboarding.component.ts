import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AudioService } from '../services/audio.service';
import { ChallengeService } from '../services/challenge.service';
import { GameService } from '../services/game.service';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  templateUrl: './onboarding.component.html',
  styleUrl: './onboarding.component.css',
})
export class OnboardingComponent {
  private router = inject(Router);
  private audio = inject(AudioService);
  private challenge = inject(ChallengeService);
  game = inject(GameService);

  busy = signal(false);
  err = signal<string | null>(null);

  ch = computed(() => this.challenge.readFromHash());

  constructor() {
    const ch = this.challenge.readFromHash();
    if (ch) this.game.applyChallenge(ch);
  }

  songLabel = computed(() => {
    const id = this.game.settings().songId;
    if (id.startsWith('sow-')) return `Song of the Week (${id})`;
    return `Song (${id})`;
  });

  async enableMicAndStart(): Promise<void> {
    this.err.set(null);
    this.busy.set(true);
    try {
      await this.audio.ensureStarted();
      this.game.resetRun();
      await this.router.navigateByUrl('/play');
    } catch (e: any) {
      const msg = (e?.name === 'NotAllowedError')
        ? 'Mic permission was blocked. Please allow microphone access and try again.'
        : 'Could not start microphone. Try refreshing the page.';
      this.err.set(msg);
    } finally {
      this.busy.set(false);
    }
  }

  setRoundSeconds(sec: number): void {
    this.game.settings.update(s => ({ ...s, roundSeconds: sec }));
  }

  setRounds(rounds: number): void {
    this.game.settings.update(s => ({ ...s, rounds }));
  }

  cycleSong(): void {
    const options = ['sow-01', 'sow-02', 'sow-03'];
    const cur = this.game.settings().songId;
    const idx = options.indexOf(cur);
    const next = options[(idx + 1 + options.length) % options.length];
    this.game.settings.update(s => ({ ...s, songId: next }));
  }
}
