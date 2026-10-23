import React from 'react';
import { LoafRecord } from 'inplens';
import { Clock, Code, Terminal } from 'lucide-react';

interface LoafWaterfallChartProps {
  loafs: LoafRecord[];
}

export const LoafWaterfallChart: React.FC<LoafWaterfallChartProps> = ({ loafs }) => {
  if (loafs.length === 0) return null;

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-orange-400" />
            LoAF Frame Execution Waterfall
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Horizontal time-scale timeline visualizing frame lifecycle and main-thread blocking script phases.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 max-h-[360px] overflow-y-auto pr-1">
        {loafs.slice(0, 5).map((loaf) => {
          const totalDuration = Math.max(loaf.duration, 60);

          return (
            <div key={loaf.id} className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 flex flex-col gap-3">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="font-bold text-white">
                  Frame: <span className="text-orange-400">{loaf.duration}ms</span>
                </span>
                <span className="text-slate-400">
                  Blocking: <span className="text-rose-400 font-bold">{loaf.blockingDuration}ms</span>
                </span>
              </div>

              {/* Horizontal Timeline Track */}
              <div className="relative h-7 w-full bg-slate-900/80 rounded-lg border border-slate-800 overflow-hidden flex items-center px-1">
                {/* 50ms Long Task Threshold Marker */}
                <div
                  className="absolute top-0 bottom-0 border-r border-dashed border-rose-500/60 z-10"
                  style={{ left: `${Math.min(100, (50 / totalDuration) * 100)}%` }}
                  title="50ms Long Task threshold"
                />

                {/* Script blocks */}
                {loaf.scripts.map((script, idx) => {
                  const widthPercent = Math.max(4, (script.duration / totalDuration) * 100);
                  return (
                    <div
                      key={idx}
                      className="h-5 bg-gradient-to-r from-cyan-600 to-sky-500 rounded text-[10px] font-mono text-white flex items-center px-1.5 truncate border border-cyan-400/30"
                      style={{ width: `${widthPercent}%` }}
                      title={`${script.sourceFunctionName}(): ${script.duration}ms`}
                    >
                      <span className="truncate">{script.sourceFunctionName}()</span>
                    </div>
                  );
                })}

                {/* Style & Layout block */}
                {loaf.styleAndLayoutStart > 0 && (
                  <div
                    className="h-5 bg-gradient-to-r from-amber-600 to-amber-500 rounded text-[10px] font-mono text-white flex items-center px-1.5 truncate border border-amber-400/30 ml-auto"
                    style={{ width: '18%' }}
                    title="Style Recalculation & Layout"
                  >
                    <span className="truncate">Layout</span>
                  </div>
                )}
              </div>

              {/* Script details */}
              {loaf.scripts.length > 0 && (
                <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                  {loaf.scripts.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded px-2 py-0.5 text-slate-300"
                    >
                      <Code className="w-3 h-3 text-cyan-400" />
                      <span className="text-cyan-300 font-semibold">{s.sourceFunctionName}()</span>
                      <span className="text-amber-400">({s.duration}ms)</span>
                      <span className="text-slate-500 flex items-center gap-0.5">
                        <Terminal className="w-2.5 h-2.5" />
                        {s.invokerType}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
