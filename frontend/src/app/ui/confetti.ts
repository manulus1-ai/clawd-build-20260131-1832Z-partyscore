type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  rot: number;
  vrot: number;
  hue: number;
};

export function burstConfetti(canvas: HTMLCanvasElement, intensity: number = 120): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const rect = canvas.getBoundingClientRect();
  const originX = rect.width * 0.5;
  const originY = rect.height * 0.25;

  const particles: Particle[] = [];
  for (let i = 0; i < intensity; i++) {
    const angle = (-Math.PI / 2) + (Math.random() - 0.5) * Math.PI * 0.9;
    const speed = 4 + Math.random() * 7;
    particles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 3 + Math.random() * 4,
      a: 1,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 0.3,
      hue: Math.floor(Math.random() * 360),
    });
  }

  let raf = 0;
  const g = 0.12;
  const drag = 0.992;

  const tick = () => {
    raf = requestAnimationFrame(tick);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const p of particles) {
      p.vx *= drag;
      p.vy = p.vy * drag + g;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.a *= 0.994;

      if (p.y > rect.height + 30) p.a *= 0.9;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.a));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = `hsl(${p.hue} 95% 60%)`;
      ctx.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
      ctx.restore();
    }

    const alive = particles.some(p => p.a > 0.06);
    if (!alive) {
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const onResize = () => resize();
  window.addEventListener('resize', onResize);

  tick();

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
  };
}
