import React, { useState } from 'react';
import {
  Activity,
  Download,
  FileText,
  Code2,
  Trash2,
  Pause,
  Play,
  CheckCircle2,
  GitCompare,
  ShieldAlert,
  MapPin,
} from 'lucide-react';
import { useInpData } from './hooks/useInpData';
import { InpScorecard } from './components/InpScorecard';
import { ThreePhaseBar } from './components/ThreePhaseBar';
import { LoafFlameGraph } from './components/LoafFlameGraph';
import { LoafWaterfallChart } from './components/LoafWaterfallChart';
import { ReflowAlertList } from './components/ReflowAlertList';
import { InteractionTable } from './components/InteractionTable';
import { StressPlayground } from './components/StressPlayground';
import { RemediationCard } from './components/RemediationCard';
import { EmbedCodeModal } from './components/EmbedCodeModal';
import { AudioSettingsToggle } from './components/AudioSettingsToggle';
import { SessionComparatorModal } from './components/SessionComparatorModal';
import { BudgetSettingsModal } from './components/BudgetSettingsModal';
import { SourceMapUploaderModal } from './components/SourceMapUploaderModal';
import { diagnoseInteraction, diagnoseAggregateStats, exportSessionData } from 'inplens';

export const App: React.FC = () => {
  const {
    lens,
    stats,
    interactions,
    reflows,
    loafs,
    selectedInteraction,
    setSelectedInteraction,
    isObserving,
    toggleObserving,
    clearData,
    exportJson,
    exportMarkdown,
  } = useInpData();

  const [isEmbedModalOpen, setIsEmbedModalOpen] = useState(false);
  const [isComparatorOpen, setIsComparatorOpen] = useState(false);
  const [isBudgetOpen, setIsBudgetOpen] = useState(false);
  const [isSourceMapOpen, setIsSourceMapOpen] = useState(false);

  // Active breakdown is either the manually selected interaction or the worst interaction
  const activeRecord = selectedInteraction || stats.worstInteraction;
  const activeBreakdown = activeRecord
    ? activeRecord.breakdown
    : {
        inputDelay: 0,
        processingDuration: 0,
        presentationDelay: 0,
        duration: 0,
        inputDelayPercent: 33.3,
        processingPercent: 33.3,
        presentationPercent: 33.4,
      };

  const advices = activeRecord
    ? diagnoseInteraction(activeRecord)
    : diagnoseAggregateStats(stats, stats.worstInteraction);

  const currentSessionPayload = lens ? exportSessionData(lens.buffer) : {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    url: typeof window !== 'undefined' ? window.location.href : '',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    stats,
    interactions,
    reflows,
    loafs,
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Navigation Bar */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-sky-400 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-white">INPLens</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  Studio Pro
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Core Web Vitals INP &amp; LoAF Diagnostic Engine
              </p>
            </div>
          </div>

          {/* Action buttons & feature tools */}
          <div className="flex items-center gap-2">
            {/* Audio Sonification Toggle */}
            <AudioSettingsToggle />

            {/* A/B Comparator */}
            <button
              onClick={() => setIsComparatorOpen(true)}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Compare A/B Sessions"
            >
              <GitCompare className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden xl:inline">Compare A/B</span>
            </button>

            {/* Performance Budgets */}
            <button
              onClick={() => setIsBudgetOpen(true)}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Performance Budgets & CI/CD"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden xl:inline">Budgets</span>
            </button>

            {/* Source Maps */}
            <button
              onClick={() => setIsSourceMapOpen(true)}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Source Map Resolver"
            >
              <MapPin className="w-3.5 h-3.5 text-orange-400" />
              <span className="hidden xl:inline">Source Maps</span>
            </button>

            {/* Embed Snippet */}
            <button
              onClick={() => setIsEmbedModalOpen(true)}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Embed</span>
            </button>

            {/* Observer Status */}
            <button
              onClick={toggleObserving}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                isObserving
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
              }`}
            >
              {isObserving ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="hidden sm:inline">Observing</span>
                  <Pause className="w-3 h-3 ml-0.5" />
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="hidden sm:inline">Paused</span>
                  <Play className="w-3 h-3 ml-0.5" />
                </>
              )}
            </button>

            {/* Export JSON */}
            <button
              onClick={exportJson}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Export session data as JSON"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden lg:inline">JSON</span>
            </button>

            {/* Export Markdown Report */}
            <button
              onClick={exportMarkdown}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Export full diagnostic report as Markdown"
            >
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden lg:inline">Report</span>
            </button>

            {/* Clear Data */}
            <button
              onClick={clearData}
              className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-rose-400 border border-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Clear recorded buffer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>

            <a
              href="https://github.com/alexandrmotologa/inplens"
              target="_blank"
              rel="noreferrer"
              className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 rounded-lg transition-colors flex items-center justify-center"
              title="View on GitHub"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
            </a>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6 w-full">
        {/* INP Scorecard */}
        <InpScorecard stats={stats} reflowCount={reflows.length} />

        {/* Stress Playground Fuzzer */}
        <StressPlayground />

        {/* LoAF Frame Execution Waterfall */}
        <LoafWaterfallChart loafs={loafs} />

        {/* Split Grid: Latency Analysis vs Diagnostics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (7 cols): Three Phase Bar & Interaction Table */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <ThreePhaseBar
              breakdown={activeBreakdown}
              title={
                selectedInteraction
                  ? `Selected: ${selectedInteraction.type} on ${selectedInteraction.target}`
                  : stats.worstInteraction
                  ? `Worst: ${stats.worstInteraction.type} on ${stats.worstInteraction.target}`
                  : 'Three-Phase Latency Decomposition'
              }
              subtitle={
                selectedInteraction
                  ? `Recorded at ${Math.round(selectedInteraction.timestamp)}ms`
                  : stats.worstInteraction
                  ? 'Canonical INP contributor'
                  : 'Decomposes delay into queue, handler, and paint'
              }
            />

            <InteractionTable
              interactions={interactions}
              selectedId={selectedInteraction?.id}
              onSelect={(record) => setSelectedInteraction(record)}
            />

            <RemediationCard advices={advices} />
          </div>

          {/* Right Column (5 cols): LoAF Flamegraph & Reflow Alerts */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <LoafFlameGraph loafs={loafs} />
            <ReflowAlertList reflows={reflows} />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/60 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-cyan-500" />
            <span>INPLens Core Web Vitals Diagnostic Studio</span>
          </div>
          <div>
            Built with TypeScript, React 19, Tailwind CSS, Event Timing &amp; LoAF API
          </div>
        </div>
      </footer>

      {/* Modals */}
      <EmbedCodeModal
        isOpen={isEmbedModalOpen}
        onClose={() => setIsEmbedModalOpen(false)}
      />

      <SessionComparatorModal
        isOpen={isComparatorOpen}
        onClose={() => setIsComparatorOpen(false)}
        currentSession={currentSessionPayload}
      />

      <BudgetSettingsModal
        isOpen={isBudgetOpen}
        onClose={() => setIsBudgetOpen(false)}
        stats={stats}
        reflows={reflows}
        loafs={loafs}
      />

      <SourceMapUploaderModal
        isOpen={isSourceMapOpen}
        onClose={() => setIsSourceMapOpen(false)}
      />
    </div>
  );
};

export default App;
