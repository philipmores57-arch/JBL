import { RefreshCw } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { playTapSound } from '../utils/sound';

interface CaptchaCanvasProps {
  code: string;
  onRefresh: () => void;
}

export function generateCaptchaCode(length = 5): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function CaptchaCanvas({ code, onRefresh }: CaptchaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Carbon studio background
    ctx.fillStyle = '#141418';
    ctx.fillRect(0, 0, width, height);

    // Subtle orange acoustic wave lines
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 77, 0, 0.25)' : 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1.2;
      const startY = 8 + Math.random() * (height - 16);
      ctx.moveTo(0, startY);
      ctx.bezierCurveTo(
        width * 0.33,
        Math.random() * height,
        width * 0.66,
        Math.random() * height,
        width,
        Math.random() * height
      );
      ctx.stroke();
    }

    // Subtle mesh dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let x = 6; x < width; x += 12) {
      for (let y = 6; y < height; y += 12) {
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }

    // Draw characters with slight organic jitter
    const step = (width - 24) / code.length;
    ctx.textBaseline = 'middle';
    for (let i = 0; i < code.length; i += 1) {
      const char = code[i];
      const angle = (Math.random() - 0.5) * 0.34;
      const x = 16 + i * step + step * 0.35;
      const y = height / 2 + (Math.random() - 0.5) * 6;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillStyle = i % 2 === 0 ? '#F5F5F7' : '#FF6B2B';
      ctx.fillText(char, -7, 1);
      ctx.restore();
    }
  }, [code]);

  return (
    <div className="flex items-center gap-2 shrink-0">
      <canvas
        ref={canvasRef}
        width={136}
        height={46}
        aria-label="Security captcha image"
        className="rounded-lg border border-white/10 bg-[#141418] select-none"
      />
      <button
        type="button"
        onClick={() => {
          playTapSound();
          onRefresh();
        }}
        aria-label="Refresh captcha code"
        title="Refresh captcha"
        className="min-h-[46px] min-w-[46px] inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#1B1B20] text-[#A1A1AA] hover:text-white hover:border-[#FF4D00]/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D00]"
      >
        <RefreshCw className="w-4 h-4" />
      </button>
    </div>
  );
}
