import React from 'react';
import { LoafRecord } from 'inplens';
import { Flame, Code, Clock, Terminal } from 'lucide-react';

interface LoafFlameGraphProps {
  loafs: LoafRecord[];
}

export const LoafFlameGraph: React.FC<LoafFlameGraphProps> = ({ loafs }) => {
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-400" />
            Long Animation Frames (LoAF) Script Attribution
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Chromium 123+ API attributing main thread stalls &gt;50ms directly to source files and functions.
          </p>
        </div>
        <div className="text-xs font-semibold px-2.5 py-1 rounded-md bg-orange-500/10 text-orange-400 border border-orange-500/30">
          {loafs.length} Long Frame{loafs.length === 1 ? '' : 's'}
        </div>
      </div>

      {loafs.length === 0 ? (
        <div className="bg-slate-950/40 border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs">
          No long animation frames (&gt;50ms) recorded yet. Trigger a heavy CPU workload to view script attribution.
        </div>
      ) : (
        <div className="flex flex-col gap-4 max-h-[380px] overflow-y-auto pr-1">
          {loafs.map((loaf) => {
            const blockingPercent = Math.min(100, Math.round((loaf.blockingDuration / loaf.duration) * 100));

            return (
              <div
                key={loaf.id}
                className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 transition-all hover:border-slate-700"
              >
                {/* Frame Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white font-mono">
                      Frame Duration: <span className="text-orange-400">{loaf.duration}ms</span>
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      (Blocking: {loaf.blockingDuration}ms / {blockingPercent}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>Render: {loaf.renderStart > 0 ? `${loaf.renderStart}ms` : 'deferred'}</span>
                  </div>
                </div>

                {/* Duration bar */}
                <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden mb-3 flex">
                  <div
                    className="h-full bg-orange-500"
                    style={{ width: `${blockingPercent}%` }}
                    title={`Blocking duration: ${loaf.blockingDuration}ms`}
                  />
                  <div
                    className="h-full bg-slate-700"
                    style={{ width: `${100 - blockingPercent}%` }}
                    title="Non-blocking frame duration"
                  />
                </div>

                {/* Culprit Scripts */}
                {loaf.scripts.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                      Attributed Script Executions:
                    </span>
                    {loaf.scripts.map((script, idx) => {
                      const fileName = script.sourceURL ? script.sourceURL.split('/').pop() : 'inline script';

                      return (
                        <div
                          key={idx}
                          className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono"
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            <Code className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            <span className="text-cyan-300 font-bold truncate">
                              {script.sourceFunctionName}()
                            </span>
                            <span className="text-slate-500 text-[11px] truncate">
                              in {fileName}{script.sourceCharPosition > 0 ? `:${script.sourceCharPosition}` : ''}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1">
                              <Terminal className="w-2.5 h-2.5 text-violet-400" />
                              {script.invokerType}
                            </span>
                            <span className="text-amber-400 font-bold font-mono">
                              {script.duration}ms
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500 italic">
                    Browser captured long frame duration without detailed script attribution stack.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
