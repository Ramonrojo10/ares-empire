// Resorte mínimo (grados, amortiguado). El rAF solo corre mientras algo se mueve.
export function createSprings(count: number, apply: (i: number, angle: number) => void, K = 120, C = 7) {
  const s = Array.from({ length: count }, () => ({ a: 0, v: 0 }));
  let raf = 0;
  let last = 0;
  const step = (t: number) => {
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016);
    last = t;
    let moving = false;
    s.forEach((p, i) => {
      if (p.a === 0 && p.v === 0) return;
      p.v += (-K * p.a - C * p.v) * dt;
      p.a += p.v * dt;
      if (Math.abs(p.a) < 0.01 && Math.abs(p.v) < 0.05) { p.a = 0; p.v = 0; }
      else moving = true;
      apply(i, p.a);
    });
    raf = moving ? requestAnimationFrame(step) : 0;
  };
  return {
    kick(i: number, a: number, v: number) {
      s[i].a = a;
      s[i].v = v;
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    },
  };
}
