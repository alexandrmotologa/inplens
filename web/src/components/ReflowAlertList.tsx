import React from 'react';
import { ReflowIncident } from 'inplens';
import { AlertOctagon, CornerDownRight, FileCode, RefreshCw } from 'lucide-react';

interface ReflowAlertListProps {
  reflows: ReflowIncident[];
}

export const ReflowAlertList: React.FC<ReflowAlertListProps> = ({ reflows }) => {
  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 text-rose-400" />
            Layout Thrashing &amp; Reflow Inspector
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Interleaved DOM read-after-write cycles forcing synchronous layout recalculations.
          </p>
        </div>
        <div className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${
          reflows.length > 0
            ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
            : 'bg-slate-800 text-slate-400 border-slate-700'
        }`}>
          {reflows.length} Incident{reflows.length === 1 ? '' : 's'}
        </div>
      </div>

      {reflows.length === 0 ? (
        <div className="bg-slate-950/40 border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-500 text-xs">
          No layout thrashing detected. DOM mutations and geometry reads are properly separated.
        </div>
      ) : (
        <div className="flex flex-col gap-3 max-h-[380px] overflow-y-auto pr-1">
          {reflows.map((incident) => {
            return (
              <div
                key={incident.id}
                className="bg-slate-950/60 border border-rose-500/20 rounded-xl p-3.5 hover:border-rose-500/40 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-rose-500/20 text-rose-400 border border-rose-500/30">
                      Forced Reflow
                    </span>
                    <span className="text-xs font-mono font-bold text-white">
                      Read: <code className="text-rose-300 font-semibold">{incident.property}</code>
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    Est. Delay: ~{incident.durationEstimateMs}ms
                  </span>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 flex flex-col gap-1.5 text-xs font-mono">
                  <div className="flex items-center gap-2 text-slate-400">
                    <RefreshCw className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Preceding DOM write:</span>
                    <span className="text-amber-300 font-semibold">{incident.triggerWrite}</span>
                  </div>

                  <div className="flex items-center gap-2 text-slate-400 pt-1 border-t border-slate-800/80">
                    <CornerDownRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <FileCode className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>Call site:</span>
                    <span className="text-cyan-300 truncate">
                      {incident.sourceFile || 'unknown'}:{incident.sourceLine || 0}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
