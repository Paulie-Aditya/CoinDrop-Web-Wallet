"use client";

import { useEffect, useMemo, useRef } from "react";
import { garlandLayers, SCENES } from "./art";
import type { HolidayId } from "./calendar";
import { useHoliday } from "./useHoliday";
import "./holiday.css";

/** Snow, petals, bats and so on, drifting behind the first screen of a page. */
export function HolidayScene({ amount = 1 }: { amount?: number }) {
  const holiday = useHoliday();
  return holiday ? <Drift id={holiday.id} amount={amount} /> : null;
}

const between = (min: number, max: number) => min + Math.random() * (max - min);

function Drift({ id, amount }: { id: HolidayId; amount: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const scene = SCENES[id];
    const shape = scene.shape ? new Path2D(scene.shape) : null;
    const { motion } = scene;
    let width = 0;
    let height = 0;

    const makePiece = () => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size: scene.size[0] + (scene.size[1] - scene.size[0]) * depth ** 2,
        speed: scene.speed * (0.5 + depth),
        color: scene.colors[Math.floor(Math.random() * scene.colors.length)],
        alpha: 0.35 + depth * 0.5,
        phase: Math.random() * Math.PI * 2,
        turn: between(-0.6, 0.6),
        heading: Math.random() < 0.5 ? -1 : 1,
      };
    };
    let pieces: ReturnType<typeof makePiece>[] = [];

    const draw = (time: number, step: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const p of pieces) {
        const wave = Math.sin(time * 0.7 + p.phase);
        if (motion === "fall" || motion === "rise") {
          p.y += p.speed * step * (motion === "fall" ? 1 : -1);
          p.x += wave * p.speed * 0.35 * step;
        } else {
          p.x += p.speed * p.heading * step;
          if (motion === "fly") p.y += wave * 9 * step;
        }
        // Leave on one side, come back on the other
        const edge = p.size;
        if (p.y > height + edge) p.y = -edge;
        else if (p.y < -edge) p.y = height + edge;
        if (p.x > width + edge) p.x = -edge;
        else if (p.x < -edge) p.x = width + edge;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        if (motion === "puff") {
          const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size / 2);
          cloud.addColorStop(0, p.color);
          cloud.addColorStop(1, `${p.color}00`);
          ctx.fillStyle = cloud;
          ctx.globalAlpha = 0.3 + wave * 0.12;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        } else if (!shape) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const scale = p.size / 16;
          if (motion === "twinkle") ctx.globalAlpha = p.alpha * (0.6 + Math.sin(time * 1.4 + p.phase) * 0.4);
          if (motion === "fall") ctx.rotate(p.phase + time * p.turn);
          if (motion === "rise") ctx.rotate(wave * 0.25);
          ctx.scale(scale, motion === "fly" ? scale * (0.8 + Math.sin(time * 9 + p.phase) * 0.3) : scale);
          ctx.translate(0, -8);
          ctx.fill(shape);
        }
        ctx.restore();
      }
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let onScreen = false;

    const tick = (now: number) => {
      draw(now / 1000, last ? Math.min((now - last) / 1000, 0.05) : 0);
      last = now;
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (still.matches) draw(0, 0);
      else if (onScreen) frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      // Phones resize the page as the address bar hides; only a new width starts over
      if (canvas.clientWidth === width && canvas.clientHeight === height) return;
      const newWidth = canvas.clientWidth !== width;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (newWidth) {
        const count = Math.min(90, Math.max(22, (width * height) / 14_000)) * scene.amount * amount;
        pieces = Array.from({ length: Math.round(count) }, makePiece);
      }
      update();
    };

    const sizes = new ResizeObserver(resize);
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    sizes.observe(canvas);
    visibility.observe(canvas);
    still.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      visibility.disconnect();
      still.removeEventListener("change", update);
    };
  }, [id, amount]);

  return <canvas ref={ref} className="holiday-scene" aria-hidden="true" />;
}

/** The string of ornaments. Takes no space: it hangs over whatever comes next. */
export function HolidayGarland() {
  const holiday = useHoliday();
  const layers = useMemo(() => (holiday ? garlandLayers(holiday.id) : null), [holiday]);
  if (!layers) return null;
  return (
    <div className="holiday-garland" aria-hidden="true">
      {layers.lights.map((image, i) => (
        <span key={i} className="holiday-lights" style={{ backgroundImage: image, animationDelay: `${i * -1.6}s` }} />
      ))}
      <span style={{ backgroundImage: layers.ornaments }} />
    </div>
  );
}

/** A Santa hat for the logo, at Christmas only. Sized and placed by the parent's font size. */
export function HolidayHat({ className }: { className?: string }) {
  const holiday = useHoliday();
  if (holiday?.id !== "christmas") return null;
  return (
    <svg className={`holiday-hat ${className ?? ""}`} viewBox="0 0 48 34" aria-hidden="true">
      <path d="M7 26C8 12 17 3 28 4 38 5 43 11 43 20 39 15 35 14 33 15 36 19 37 23 37 26Z" fill="#e5252a" />
      <path d="M33 15C31 11 28 9 25 9 30 12 32 17 32 26H37C37 23 36 19 33 15Z" fill="#b3141b" />
      <circle cx="43" cy="21" r="4.6" fill="#fff" />
      <rect x="3" y="24" width="38" height="8.5" rx="4.2" fill="#fff" />
    </svg>
  );
}

export function HolidayGreeting({ className, fallback = null }: { className?: string; fallback?: string | null }) {
  const text = useHoliday()?.greeting ?? fallback;
  return text ? <span className={className}>{text}</span> : null;
}
