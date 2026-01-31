export function hzToMidi(hz: number): number {
  return 69 + 12 * Math.log2(hz / 440);
}

export function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

export type ScoreSummary = {
  score: number; // 0..100
  avgPitchHz: number;
  pitchStability: number; // 0..1
  energy: number; // 0..1
};

export function summarizeFrames(frames: Array<{ pitchHz: number | null; rms: number }>): ScoreSummary {
  const total = frames.length;
  if (!total) return { score: 0, avgPitchHz: 0, pitchStability: 0, energy: 0 };

  const energy = frames.reduce((s, f) => s + f.rms, 0) / total;

  const voiced = frames.filter(f => f.pitchHz != null && f.rms > 0.06) as Array<{ pitchHz: number; rms: number }>;
  const pitchStability = voiced.length / total;

  const midis = voiced.map(f => hzToMidi(f.pitchHz));
  const avgMidi = midis.length ? midis.reduce((s, x) => s + x, 0) / midis.length : 0;
  const variance = midis.length
    ? midis.reduce((s, x) => s + (x - avgMidi) * (x - avgMidi), 0) / midis.length
    : 999;
  const std = Math.sqrt(variance);

  // std of ~0.5 semitones feels "steady"; 2 semitones feels wobbly.
  const steadiness = midis.length ? clamp01(1 - (std - 0.4) / 2.4) : 0;

  // Fun-first score: don't punish too hard; let energy carry.
  const score01 = clamp01(0.55 * energy + 0.25 * pitchStability + 0.20 * steadiness);
  const score = Math.round(score01 * 100);

  const avgPitchHz = voiced.length
    ? voiced.reduce((s, f) => s + f.pitchHz, 0) / voiced.length
    : 0;

  return {
    score,
    avgPitchHz,
    pitchStability: clamp01(pitchStability),
    energy: clamp01(energy),
  };
}
