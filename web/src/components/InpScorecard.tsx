import React from 'react';
import { Activity, AlertTriangle, CheckCircle, Clock, Zap } from 'lucide-react';
import { INPStats } from 'inplens';

interface InpScorecardProps {
  stats: INPStats;
  reflowCount: number;
}

export const InpScorecard: React.FC<InpScorecardProps> = ({ stats, reflowCount }) => {
  const getBadgeConfig = () => {
    switch (stats.currentCategory) {
      case 'good':
        return {
          label: 'Good (<= 200ms)',
          color: 'text-emerald-400',
          bg: 'bg-emerald-500/10',
          border: 'border-emerald-500/30',
          indicator: 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]',
          icon: CheckCircle,
        };
      case 'needs-improvement':
        return {
          label: 'Needs Work (201-500ms)',
          color: 'text-amber-400',
          bg: 'bg-amber-500/10',
          border: 'border-amber-500/30',
          indicator: 'bg-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.5)]',
          icon: Clock,
        };
      case 'poor':
      default:
        return {
          label: 'Poor (> 500ms)',
          color: 'text-rose-400',
          bg: 'bg-rose-500/10',
          border: 'border-rose-500/30',
          indicator: 'bg-rose-500 shadow-[0_0_12px_rgba(239,68,68,0.5)]',
          icon: AlertTriangle,
        };
    }
  };

  const badge = getBadgeConfig();
  const Icon = badge.icon;

  // Percentage on 0-600ms visual gauge
  const gaugePercent = Math.min(100, Math.max(0, (stats.currentINP / 600) * 100));

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md relative overflow-hidden shadow-xl">
      {/* Subtle background glow */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs uppercase font-bold tracking-widest text-slate-400">
              Core Web Vital
            </span>
            <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.bg} ${badge.color} ${badge.border}`}>
              <div className={`w-2 h-2 rounded-full ${badge.indicator}`} />
              <Icon className="w-3.5 h-3.5" />
              <span>{badge.label}</span>
            </div>
          </div>
          <div className="flex items-baseline gap-3">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight font-mono">
              {Math.round(stats.currentINP)}
              <span className="text-2xl sm:text-3xl font-medium text-slate-400 ml-1">ms</span>
            </h1>
            <span className="text-sm text-slate-400 font-medium">
              Interaction to Next Paint (p98)
            </span>
          </div>
        </div>

        {/* Gauge bar */}
        <div className="w-full lg:w-96 flex flex-col gap-2">
          <div className="flex justify-between text-xs font-medium text-slate-400">
            <span className="text-emerald-400">0ms</span>
            <span className="text-emerald-400">200ms (Good)</span>
            <span className="text-amber-400">500ms</span>
            <span className="text-rose-400">&gt;600ms</span>
          </div>
          <div className="h-3 w-full bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800 flex relative">
            {/* Zones */}
            <div className="w-1/3 h-full bg-emerald-500/20 border-r border-emerald-500/40" />
            <div className="w-1/2 h-full bg-amber-500/20 border-r border-amber-500/40" />
            <div className="w-1/6 h-full bg-rose-500/20" />

            {/* Indicator Marker */}
            <div
              className={`absolute top-0 bottom-0 w-2 -ml-1 rounded-full transition-all duration-300 ${badge.indicator}`}
              style={{ left: `${gaugePercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Metric Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-6">
        <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-3.5">
          <div className="text-xs font-medium text-slate-400 mb-1 flex items-center justify-between">
            <span>p50 (Median)</span>
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="text-lg font-bold font-mono text-white">
            {Math.round(stats.p50)}<span className="text-xs text-slate-400 font-normal ml-0.5">ms</span>
          </div>
        </div>

        <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-3.5">
          <div className="text-xs font-medium text-slate-400 mb-1 flex items-center justify-between">
            <span>p75 Target</span>
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-lg font-bold font-mono text-white">
            {Math.round(stats.p75)}<span className="text-xs text-slate-400 font-normal ml-0.5">ms</span>
          </div>
        </div>

        <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-3.5">
          <div className="text-xs font-medium text-slate-400 mb-1 flex items-center justify-between">
            <span>p95 Spike</span>
            <Zap className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-lg font-bold font-mono text-white">
            {Math.round(stats.p95)}<span className="text-xs text-slate-400 font-normal ml-0.5">ms</span>
          </div>
        </div>

        <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-3.5">
          <div className="text-xs font-medium text-slate-400 mb-1 flex items-center justify-between">
            <span>Max Latency</span>
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-lg font-bold font-mono text-white">
            {Math.round(stats.max)}<span className="text-xs text-slate-400 font-normal ml-0.5">ms</span>
          </div>
        </div>

        <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-3.5">
          <div className="text-xs font-medium text-slate-400 mb-1">
            Interactions
          </div>
          <div className="text-lg font-bold font-mono text-white">
            {stats.interactionCount}
          </div>
        </div>

        <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-3.5">
          <div className="text-xs font-medium text-slate-400 mb-1 flex items-center justify-between">
            <span>Reflow Alerts</span>
            <span className={`w-2 h-2 rounded-full ${reflowCount > 0 ? 'bg-rose-500' : 'bg-slate-600'}`} />
          </div>
          <div className={`text-lg font-bold font-mono ${reflowCount > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
            {reflowCount}
          </div>
        </div>
      </div>
    </div>
  );
};
