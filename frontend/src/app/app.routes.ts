import { Routes } from '@angular/router';
import { OnboardingComponent } from './onboarding/onboarding.component';
import { PlayComponent } from './play/play.component';
import { ScoreComponent } from './score/score.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: OnboardingComponent },
  { path: 'play', component: PlayComponent },
  { path: 'score', component: ScoreComponent },
  { path: '**', redirectTo: '' },
];
