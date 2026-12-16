import { Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { playBassSweepTest } from '../utils/sound';

interface SoundCheckWidgetProps {
  compact?: boolean;
}

const BAR_HEIGHTS = [35, 68, 92, 54, 86, 98, 62, 78, 44, 88, 70, 48];

export function SoundCheckWidget({ compact = false }: SoundCheckWidgetProps) {
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    if (!isTesting) return;
    const timer = window.setTimeout(() => setIsTesting(false), 680);
    return () => window.clearTimeout(timer);
  }, [isTesting]);

  const handleTestBass = () => {
    setIsTesting(true);
    playBassSweepTest(56);
  };

  return (
    <div
      className={`rounded-2xl border border-white/10 bg-[#141418] ${
        compact ? 'p-4' : 'p-5'
      } flex items-center justify-between gap-4`}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#A1A1AA]">JBL Signature Bass</p>
        <p className="mt-0.5 text-sm font-semibold text-[#F5F5F7] truncate">
          Acoustic Driver Test · 56 Hz
        </p>
        <div className="mt-2.5 flex items-end gap-1 h-5" aria-hidden="true">
          {BAR_HEIGHTS.map((height, idx) => (
            <span
              key={idx}
              style={{
                height: isTesting ? `${Math.max(25, (height * ((idx % 3) + 6)) / 8)}%` : `${Math.round(height * 0.45)}%`,
                transitionDelay: `${idx * 18}ms`,
              }}
              className={`w-1 rounded-full transition-all duration-200 ${
                isTesting ? 'bg-[#FF4D00]' : 'bg-white/20'
              }`}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={handleTestBass}
        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1F1F26] hover:bg-[#FF4D00] text-[#F5F5F7] border border-white/10 hover:border-[#FF4D00] text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D00]"
      >
        <Volume2 className="w-4 h-4" />
        <span>{isTesting ? 'Playing Bass' : 'Test Sound'}</span>
      </button>
    </div>
  );
}
