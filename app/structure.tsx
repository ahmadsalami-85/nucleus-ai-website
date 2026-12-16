"use client";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { Pause, Play } from "lucide-react";
import { useLanguage } from "./language";

type XYZ = [number, number, number];
type Dot = {
  x: number;
  y: number;
  z: number;
  size: number;
  light: number;
  group: number;
  phase: number;
};
function construction() {
  const dots: Dot[] = [];
  let seed = 145;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function dot([x, y, z]: XYZ, g: number, brightness: number) {
    dots.push({
      x,
      y,
      z,
      group: g,
      phase: random() * 6.28,
      light: brightness * (0.22 + random() * 0.78),
      size: random() > 0.978 ? 1.85 : 0.72 + random() * 0.62,
    });
  }
  function beam(a: XYZ, b: XYZ, g = 0, light = 0.8) {
    const steps = Math.ceil(
      Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * (g === 2 ? 27 : 16),
    );
    for (let i = 0; i < steps; i++) {
      const f = (i + random() * 0.65) / steps;
      dot(
        a.map((v, j) => v + (b[j] - v) * f + (random() - 0.5) * 0.026) as XYZ,
        g,
        light,
      );
    }
  }
  function block(
    x: number,
    z: number,
    nx: number,
    nz: number,
    start: number,
    floors: number,
  ) {
    const dx = 1.54,
      dz = 1.48,
      h = 1.02;
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const a = x + dx * i,
          b = z + dz * j;
        const outside = i === 0 || j === 0 || i === nx || j === nz;
        beam(
          [a, start * h, b],
          [a, (start + floors) * h, b],
          0,
          outside ? 0.9 : 0.42,
        );
        for (let f = start; f <= start + floors; f++) {
          const y = h * f;
          if (i < nx)
            beam(
              [a, y, b],
              [a + dx, y, b],
              0,
              j === 0 || j === nz ? 0.95 : 0.38,
            );
          if (j < nz)
            beam(
              [a, y, b],
              [a, y, b + dz],
              0,
              i === 0 || i === nx ? 0.95 : 0.38,
            );
          if (i < nx && j < nz) {
            for (let k = 0; k < 22; k++)
              dot([a + random() * dx, y, b + random() * dz], 1, 0.45);
          }
          if (f > start && outside) dot([a, y, b], 1, 1);
        }
      }
  }
  block(-4.62, -2.96, 6, 4, 0, 3);
  block(-4.62, -2.96, 3, 3, 3, 2);
  block(-4.62, -2.96, 2, 2, 5, 1);
  // The crane mast and triangulated jib are independent of the building.
  const cx = 3.55,
    cz = -3.52;
  for (const x of [cx - 0.16, cx + 0.16])
    for (const z of [cz - 0.16, cz + 0.16]) {
      beam([x, 0, z], [x, 6.68, z], 2);
      for (let k = 0; k < 16; k++) {
        const y = k * 0.41;
        beam([x, y, z], [2 * cx - x, y + 0.41, z], 2, 0.65);
      }
    }
  for (const z of [cz - 0.13, cz + 0.13]) {
    beam([cx - 6.4, 6.64, z], [cx + 1.8, 6.64, z], 2, 1);
    beam([cx - 6.4, 6.86, z], [cx + 1.8, 6.86, z], 2, 0.85);
    for (let i = 0; i < 32; i++) {
      const x = cx - 6.4 + i * 0.256;
      beam([x, 6.64, z], [x + 0.256, 6.86, z], 2, 0.74);
    }
  }
  beam([cx, 6.67, cz], [cx, 7.67, cz], 2, 1);
  for (const offset of [-6.3, -3.2, 1.75])
    beam([cx, 7.67, cz], [cx + offset, 6.82, cz], 2, 0.88);
  beam([cx - 5.7, 6.64, cz], [cx - 5.7, 5.33, cz], 2);
  for (let i = 0; i < 125; i++)
    dot(
      [
        cx + 1.25 + random() * 0.52,
        6.64 - random() * 0.42,
        cz + random() * 0.2,
      ],
      2,
      0.84,
    );
  for (let i = 0; i < 1100; i++)
    dot([(random() - 0.5) * 18, 0, (random() - 0.5) * 12], 3, 0.45);
  return dots;
}

export function Structure({
  paused,
  toggle,
}: {
  paused: boolean;
  toggle: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const { t } = useLanguage();
  const clock = useRef(0);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dots = construction();
    let frame = 0,
      last = 0,
      inView = true,
      w = 0,
      h = 0;
    function draw() {
      if (!ctx) return;
      const time = reduced ? 0 : clock.current;
      const yaw = 0.53 + time * 0.103;
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      const scale = Math.min(w / 13.8, h / 9.9);
      ctx.clearRect(0, 0, w, h);
      let group = -1;
      for (const p of dots) {
        if (group !== p.group) {
          group = p.group;
          ctx.fillStyle = ["#fff1d0", "#ffffff", "#ffbc29", "#579cef"][group];
        }
        const depth = p.x * s + p.z * c;
        const perspective = 30 / (30 - depth);
        const x = w / 2 + (p.x * c - p.z * s) * scale * perspective;
        const y =
          h * 0.64 + ((3 - p.y) * 0.955 + depth * 0.29) * scale * perspective;
        const sparkle = 0.8 + 0.2 * Math.cos(time * 1.8 + p.phase);
        const sweep = Math.max(
          0,
          1 - Math.abs(((time * 1.6) % 12) - 2 - p.y) * 1.9,
        );
        ctx.globalAlpha = Math.min(
          1,
          p.light * perspective * (sparkle + sweep * 0.6),
        );
        const size =
          p.size * perspective * Math.min(1.25, Math.max(0.78, scale / 45));
        ctx.fillRect(x, y, size, size);
      }
    }
    function tick(now: number) {
      if (!last || now - last >= 32) {
        if (last) clock.current += Math.min(70, now - last) / 1000;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (inView && !document.hidden && !paused && !reduced)
        frame = requestAnimationFrame(tick);
    }
    const resize = new ResizeObserver(() => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio);
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    });
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    resize.observe(canvas);
    observer.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused, reduced]);
  return (
    <div className="scene">
      <canvas aria-hidden="true" ref={ref} />
      <button
        className="playback"
        aria-label={t(paused ? "Animation starten" : "Animation anhalten")}
        onClick={toggle}
      >
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
    </div>
  );
}
