import React from 'react';
import { PhaseBreakdown } from 'inplens';
import { Layers } from 'lucide-react';

interface ThreePhaseBarProps {
  breakdown: PhaseBreakdown;
  title?: string;
  subtitle?: string;
}

export const ThreePhaseBar: React.FC<ThreePhaseBarProps> = ({
  breakdown,
  title = 'Three-Phase Latency Decomposition',
  subtitle,
}) => {
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            {title}
          </h3>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        <div className="text-right">
          <span className="text-xs text-slate-400 uppercase font-semibold">Total Duration</span>
          <div className="text-lg font-bold font-mono text-white">
            {breakdown.duration}ms
          </div>
        </div>
      </div>

      {/* Stacked Progress Bar */}
      <div className="h-6 w-full bg-slate-950 rounded-xl overflow-hidden p-1 border border-slate-800 flex gap-0.5 mb-4 shadow-inner">
        {breakdown.inputDelayPercent > 0 && (
          <div
            className="h-full bg-gradient-to-r from-sky-600 to-sky-500 rounded-l-lg transition-all duration-300 relative group cursor-pointer"
            style={{ width: `${breakdown.inputDelayPercent}%` }}
            title={`Input Delay: ${breakdown.inputDelay}ms (${breakdown.inputDelayPercent}%)`}
          />
        )}
        {breakdown.processingPercent > 0 && (
          <div
            className="h-full bg-gradient-to-r from-violet-600 to-violet-500 transition-all duration-300 relative group cursor-pointer"
            style={{ width: `${breakdown.processingPercent}%` }}
            title={`Processing Duration: ${breakdown.processingDuration}ms (${breakdown.processingPercent}%)`}
          />
        )}
        {breakdown.presentationPercent > 0 && (
          <div
            className="h-full bg-gradient-to-r from-amber-600 to-amber-500 rounded-r-lg transition-all duration-300 relative group cursor-pointer"
            style={{ width: `${breakdown.presentationPercent}%` }}
            title={`Presentation Delay: ${breakdown.presentationDelay}ms (${breakdown.presentationPercent}%)`}
          />
        )}
      </div>

      {/* Phase Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Phase 1: Input Delay */}
        <div className="bg-slate-950/40 border border-sky-500/20 rounded-xl p-3">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-[0_0_8px_#0284c7]" />
              <span className="text-xs font-bold text-sky-300">1. Input Delay</span>
            </div>
            <span className="text-xs font-mono font-semibold text-sky-400">
              {breakdown.inputDelayPercent}%
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-white mb-1">
            {breakdown.inputDelay}<span className="text-xs text-slate-400 ml-0.5 font-normal">ms</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            Browser queue delay before handler execution starts. Caused by background thread blocking.
          </p>
        </div>

        {/* Phase 2: Processing Duration */}
        <div className="bg-slate-950/40 border border-violet-500/20 rounded-xl p-3">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-500 shadow-[0_0_8px_#8b5cf6]" />
              <span className="text-xs font-bold text-violet-300">2. Processing Time</span>
            </div>
            <span className="text-xs font-mono font-semibold text-violet-400">
              {breakdown.processingPercent}%
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-white mb-1">
            {breakdown.processingDuration}<span className="text-xs text-slate-400 ml-0.5 font-normal">ms</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            Synchronous JavaScript execution in event listener callbacks.
          </p>
        </div>

        {/* Phase 3: Presentation Delay */}
        <div className="bg-slate-950/40 border border-amber-500/20 rounded-xl p-3">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_#f59e0b]" />
              <span className="text-xs font-bold text-amber-300">3. Presentation Delay</span>
            </div>
            <span className="text-xs font-mono font-semibold text-amber-400">
              {breakdown.presentationPercent}%
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-white mb-1">
            {breakdown.presentationDelay}<span className="text-xs text-slate-400 ml-0.5 font-normal">ms</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            Time to calculate style, layout, paint pixels, and composite the next frame on screen.
          </p>
        </div>
      </div>
    </div>
  );
};
