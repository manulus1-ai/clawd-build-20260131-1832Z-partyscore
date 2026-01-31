import { Injectable } from '@angular/core';

export type AudioFrame = {
  pitchHz: number | null;
  rms: number; // 0..1-ish
};

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

/** YIN-lite / autocorrelation-ish pitch estimator (fast + good enough for party scoring). */
function estimatePitchHz(timeDomain: Float32Array, sampleRate: number): number | null {
  // Remove DC bias
  let mean = 0;
  for (let i = 0; i < timeDomain.length; i++) mean += timeDomain[i];
  mean /= timeDomain.length;

  const buf = new Float32Array(timeDomain.length);
  for (let i = 0; i < timeDomain.length; i++) buf[i] = timeDomain[i] - mean;

  // Basic energy gate
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / buf.length);
  if (rms < 0.01) return null;

  const minHz = 80;
  const maxHz = 900;
  const minLag = Math.floor(sampleRate / maxHz);
  const maxLag = Math.floor(sampleRate / minHz);

  // Autocorrelation
  let bestLag = -1;
  let bestCorr = 0;
  for (let lag = minLag; lag <= Math.min(maxLag, buf.length - 1); lag++) {
    let corr = 0;
    for (let i = 0; i < buf.length - lag; i++) {
      corr += buf[i] * buf[i + lag];
    }
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }

  if (bestLag <= 0) return null;

  // crude confidence gate: compare best corr to zero-lag energy
  let energy = 0;
  for (let i = 0; i < buf.length; i++) energy += buf[i] * buf[i];
  const norm = bestCorr / (energy + 1e-9);
  if (norm < 0.12) return null;

  return sampleRate / bestLag;
}

@Injectable({ providedIn: 'root' })
export class AudioService {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;

  async ensureStarted(): Promise<void> {
    if (this.ctx && this.analyser) return;
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });
    this.ctx = new AudioContext();
    const source = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.2;
    source.connect(this.analyser);
  }

  getFrame(): AudioFrame {
    if (!this.ctx || !this.analyser) {
      return { pitchHz: null, rms: 0 };
    }
    const buf = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(buf);

    // RMS energy
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / buf.length);

    const pitchHz = estimatePitchHz(buf, this.ctx.sampleRate);
    return { pitchHz, rms: clamp01(rms * 3.5) };
  }

  stop(): void {
    try {
      this.stream?.getTracks().forEach(t => t.stop());
    } catch {}
    try {
      this.ctx?.close();
    } catch {}
    this.ctx = null;
    this.analyser = null;
    this.stream = null;
  }
}
