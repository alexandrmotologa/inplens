import React from 'react';
import { RemediationAdvice } from 'inplens';
import { Lightbulb, AlertTriangle, AlertCircle, Info, Copy, Check } from 'lucide-react';

interface RemediationCardProps {
  advices: RemediationAdvice[];
}

export const RemediationCard: React.FC<RemediationCardProps> = ({ advices }) => {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (advices.length === 0) {
    return null;
  }

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-400" />
            Automated Optimization &amp; Remediation Playbook
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Diagnostic insights and code patterns to bring your interaction latency below 200ms.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {advices.map((advice) => {
          const isCopied = copiedId === advice.id;
          const severityConfig =
            advice.severity === 'critical'
              ? { badge: 'Critical', bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30', icon: AlertTriangle }
              : advice.severity === 'warning'
              ? { badge: 'Warning', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30', icon: AlertCircle }
              : { badge: 'Notice', bg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30', icon: Info };

          const Icon = severityConfig.icon;

          return (
            <div
              key={advice.id}
              className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border flex items-center gap-1 ${severityConfig.bg}`}>
                    <Icon className="w-3 h-3" />
                    {severityConfig.badge}
                  </span>
                  <h4 className="text-xs font-bold text-white">{advice.title}</h4>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {advice.message}
              </p>

              {advice.codeSnippet && (
                <div className="relative group">
                  <pre className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-300 overflow-x-auto">
                    <code>{advice.codeSnippet}</code>
                  </pre>
                  <button
                    onClick={() => handleCopy(advice.id, advice.codeSnippet!)}
                    className="absolute top-2 right-2 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-medium border border-slate-700 flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
