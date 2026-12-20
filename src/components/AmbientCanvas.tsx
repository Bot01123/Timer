import { useEffect, useRef } from 'react';
import type { AmbientEffect } from '../types/study';

interface AmbientCanvasProps {
  effect: AmbientEffect;
  isLight?: boolean;
  accentColor: string;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

export function AmbientCanvas({ effect, isLight = false, accentColor }: AmbientCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (effect === 'none') return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = effect === 'snow' ? 64 : effect === 'rain-glass' ? 38 : 26;
    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const side = i % 2 === 0 ? Math.random() * 0.28 : 0.72 + Math.random() * 0.28;
      return {
        x: effect === 'rain-glass' ? side * width : Math.random() * width,
        y: Math.random() * height,
        r: effect === 'snow' ? 1.2 + Math.random() * 2.6 : effect === 'rain-glass' ? 1 + Math.random() * 1.6 : 1.5 + Math.random() * 2.5,
        vx: effect === 'snow' ? (Math.random() - 0.5) * 0.35 : effect === 'fireflies' ? (Math.random() - 0.5) * 0.25 : 0.08,
        vy: effect === 'snow' ? 0.32 + Math.random() * 0.65 : effect === 'rain-glass' ? 1.2 + Math.random() * 1.8 : (Math.random() - 0.5) * 0.2,
        alpha: 0.22 + Math.random() * 0.48,
        phase: Math.random() * Math.PI * 2,
      };
    });

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        if (effect === 'snow') {
          p.x += Math.sin(now * 0.0007 + p.phase) * 0.28;
          if (p.y > height + 8) {
            p.y = -8;
            p.x = Math.random() * width;
          }
          if (p.x < -8) p.x = width + 8;
          if (p.x > width + 8) p.x = -8;
          ctx.fillStyle = isLight ? `rgba(100, 116, 139, ${p.alpha * 0.45})` : `rgba(255, 255, 255, ${p.alpha * 0.62})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (effect === 'rain-glass') {
          if (p.y > height + 20) {
            p.y = -20;
            p.x = Math.random() < 0.5 ? Math.random() * width * 0.28 : width * (0.72 + Math.random() * 0.28);
          }
          ctx.strokeStyle = isLight ? `rgba(56, 189, 248, ${p.alpha * 0.35})` : `rgba(226, 232, 240, ${p.alpha * 0.32})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + 1.5, p.y + 12 + p.r * 5);
          ctx.stroke();
        } else {
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;
          const pulse = 0.4 + 0.6 * Math.abs(Math.sin(now * 0.001 + p.phase));
          ctx.fillStyle = accentColor;
          ctx.globalAlpha = p.alpha * pulse * (isLight ? 0.3 : 0.45);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [effect, isLight, accentColor]);

  if (effect === 'none') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
