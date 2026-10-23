import React, { useState, useRef } from 'react';
import { X, Upload, GitCompare, CheckCircle, ArrowDown, ArrowUp, Copy, Check } from 'lucide-react';
import {
  DiagnosticSessionExport,
  SessionComparisonResult,
  compareSessions,
  generateComparisonMarkdown,
} from 'inplens';

interface SessionComparatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSession: DiagnosticSessionExport;
}

export const SessionComparatorModal: React.FC<SessionComparatorModalProps> = ({
  isOpen,
  onClose,
  currentSession,
}) => {
  const [baselineSession, setBaselineSession] = useState<DiagnosticSessionExport | null>(null);
  const [comparison, setComparison] = useState<SessionComparisonResult | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.stats && parsed.exportedAt) {
          setBaselineSession(parsed);
          const result = compareSessions(parsed, currentSession);
          setComparison(result);
        } else {
          alert('Invalid session JSON format.');
        }
      } catch {
        alert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleCopyMarkdown = () => {
    if (!comparison) return;
    const md = generateComparisonMarkdown(comparison);
    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-cyan-400" />
              A/B Session Benchmark Comparator
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Compare a baseline session against the current live session to quantify performance deltas.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex flex-col gap-5">
          {/* Upload Area */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
            <div>
              <span className="text-xs font-bold text-white block">Upload Baseline Session JSON</span>
              <span className="text-[11px] text-slate-400">
                {baselineSession
                  ? `Loaded: ${baselineSession.exportedAt.slice(0, 19).replace('T', ' ')}`
                  : 'Select a previously saved inplens-session-*.json'}
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              {baselineSession ? 'Replace Baseline' : 'Browse JSON File'}
            </button>
          </div>

          {comparison && (
            <div className="flex flex-col gap-4">
              {/* Summary Banner */}
              <div
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                  comparison.overallImprovement
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle className="w-5 h-5 shrink-0" />
                  <div>
                    <span className="text-xs font-bold block">{comparison.summary}</span>
                    <span className="text-[11px] text-slate-400">
                      Comparing against baseline ({comparison.baselineTimestamp.slice(0, 10)})
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleCopyMarkdown}
                  className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-900 border border-slate-800 text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copied' : 'Copy Diff Table'}</span>
                </button>
              </div>

              {/* Metric Diff Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {comparison.metricDiffs.map((diff, idx) => {
                  const isGood = diff.improved;
                  return (
                    <div
                      key={idx}
                      className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 flex flex-col justify-between"
                    >
                      <span className="text-xs text-slate-400 font-medium">{diff.metric}</span>
                      <div className="flex items-baseline justify-between mt-2">
                        <div className="text-xs text-slate-500 font-mono">
                          {diff.baseline}ms ➔
                        </div>
                        <div className="text-sm font-bold font-mono text-white">
                          {diff.current}ms
                        </div>
                      </div>

                      <div
                        className={`text-xs font-bold font-mono flex items-center gap-1 mt-1 ${
                          diff.delta === 0
                            ? 'text-slate-400'
                            : isGood
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {diff.delta < 0 ? (
                          <ArrowDown className="w-3 h-3" />
                        ) : diff.delta > 0 ? (
                          <ArrowUp className="w-3 h-3" />
                        ) : null}
                        <span>{diff.delta > 0 ? `+${diff.delta}` : diff.delta}ms</span>
                        <span className="text-[10px] font-normal">
                          ({diff.deltaPercent > 0 ? `+${diff.deltaPercent}%` : `${diff.deltaPercent}%`})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
