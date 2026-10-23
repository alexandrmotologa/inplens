import React, { useState } from 'react';
import { X, ShieldAlert, CheckCircle, AlertTriangle, Download } from 'lucide-react';
import {
  BudgetEvaluationResult,
  DEFAULT_BUDGET,
  INPBudgetConfig,
  INPStats,
  LoafRecord,
  ReflowIncident,
  evaluateBudgets,
  triggerFileDownload,
} from 'inplens';

interface BudgetSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: INPStats;
  reflows: ReflowIncident[];
  loafs: LoafRecord[];
}

export const BudgetSettingsModal: React.FC<BudgetSettingsModalProps> = ({
  isOpen,
  onClose,
  stats,
  reflows,
  loafs,
}) => {
  const [budget, setBudget] = useState<INPBudgetConfig>({
    maxInpMs: DEFAULT_BUDGET.maxInpMs,
    maxP95Ms: DEFAULT_BUDGET.maxP95Ms,
    maxP75Ms: DEFAULT_BUDGET.maxP75Ms,
    maxReflows: DEFAULT_BUDGET.maxReflows,
    maxLoafFrames: DEFAULT_BUDGET.maxLoafFrames,
  });

  if (!isOpen) return null;

  const evaluation: BudgetEvaluationResult = evaluateBudgets(stats, reflows, loafs, budget);

  const handleDownloadConfig = () => {
    const config = {
      $schema: 'https://inplens.dev/schema/budget.json',
      budgets: budget,
    };
    triggerFileDownload(JSON.stringify(config, null, 2), 'inplens.config.json', 'application/json');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-cyan-400" />
              Performance Budgets &amp; CI/CD Thresholds
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Set automated pass/fail limits for continuous integration and regression testing.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-4 overflow-y-auto">
          {/* Status banner */}
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
              evaluation.passed
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {evaluation.passed ? (
                <CheckCircle className="w-5 h-5 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 shrink-0" />
              )}
              <span className="text-xs font-bold">{evaluation.summary}</span>
            </div>
            <span
              className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                evaluation.passed
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-rose-500/20 text-rose-400'
              }`}
            >
              {evaluation.passed ? 'PASSED' : 'FAILED'}
            </span>
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 flex flex-col gap-1.5">
              <label className="text-slate-400 font-medium">Max Allowable INP (ms)</label>
              <input
                type="number"
                min="50"
                max="1000"
                step="10"
                value={budget.maxInpMs}
                onChange={(e) => setBudget({ ...budget, maxInpMs: Number(e.target.value) })}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
              />
              <span className="text-[10px] text-slate-500">Current actual: {stats.currentINP}ms</span>
            </div>

            <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 flex flex-col gap-1.5">
              <label className="text-slate-400 font-medium">Max Allowable p95 Spike (ms)</label>
              <input
                type="number"
                min="50"
                max="800"
                step="10"
                value={budget.maxP95Ms}
                onChange={(e) => setBudget({ ...budget, maxP95Ms: Number(e.target.value) })}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
              />
              <span className="text-[10px] text-slate-500">Current actual: {stats.p95}ms</span>
            </div>

            <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 flex flex-col gap-1.5">
              <label className="text-slate-400 font-medium">Max Forced Layout Reflows</label>
              <input
                type="number"
                min="0"
                max="20"
                step="1"
                value={budget.maxReflows}
                onChange={(e) => setBudget({ ...budget, maxReflows: Number(e.target.value) })}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
              />
              <span className="text-[10px] text-slate-500">Current actual: {reflows.length}</span>
            </div>

            <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 flex flex-col gap-1.5">
              <label className="text-slate-400 font-medium">Max Long Animation Frames</label>
              <input
                type="number"
                min="0"
                max="50"
                step="1"
                value={budget.maxLoafFrames}
                onChange={(e) => setBudget({ ...budget, maxLoafFrames: Number(e.target.value) })}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
              />
              <span className="text-[10px] text-slate-500">Current actual: {loafs.length}</span>
            </div>
          </div>

          {/* Violations List */}
          {evaluation.violations.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-slate-300">Active Violations ({evaluation.violations.length}):</span>
              {evaluation.violations.map((v, i) => (
                <div
                  key={i}
                  className="bg-rose-950/30 border border-rose-500/30 rounded-lg p-2.5 text-xs font-mono text-rose-300 flex items-start gap-2"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white">{v.metric}:</span> {v.message}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800 flex justify-between items-center">
          <button
            onClick={handleDownloadConfig}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export inplens.config.json
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
