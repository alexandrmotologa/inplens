import React, { useState } from 'react';
import { Play, Flame, RefreshCw, Zap, Sliders, Sparkles } from 'lucide-react';
import { runCpuBurn, runLayoutThrash, runPaintDelay, runBurstClicks } from 'inplens';

export const StressPlayground: React.FC = () => {
  const [cpuDelay, setCpuDelay] = useState<number>(180);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [lastAction, setLastAction] = useState<string>('Ready to test');

  const handleCpuStress = () => {
    setIsExecuting(true);
    setLastAction(`Running ${cpuDelay}ms synchronous CPU loop...`);
    // Run in timeout to let UI update state
    setTimeout(() => {
      runCpuBurn(cpuDelay);
      setIsExecuting(false);
      setLastAction(`Finished ${cpuDelay}ms CPU burn`);
    }, 10);
  };

  const handleLayoutThrash = () => {
    setIsExecuting(true);
    setLastAction('Running 30 layout thrashing cycles...');
    setTimeout(() => {
      runLayoutThrash(30);
      setIsExecuting(false);
      setLastAction('Completed 30 layout thrash iterations');
    }, 10);
  };

  const handlePaintStress = async () => {
    setIsExecuting(true);
    setLastAction('Injecting 600 styled elements to trigger presentation lag...');
    await runPaintDelay(600);
    setIsExecuting(false);
    setLastAction('Finished paint stress injection');
  };

  const handleBurstClicks = async (e: React.MouseEvent<HTMLButtonElement>) => {
    setIsExecuting(true);
    setLastAction('Dispatching 8 rapid synthetic clicks...');
    await runBurstClicks(e.currentTarget, 8, 30);
    setIsExecuting(false);
    setLastAction('Dispatched 8 burst clicks');
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            Interactive Stress Fuzzer Workbench
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Trigger deterministic main-thread contention, layout thrashing, and paint delays to verify INP capture.
          </p>
        </div>
        <div className="text-xs font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-2.5 py-1 rounded-md">
          {lastAction}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {/* Fast Click */}
        <button
          onClick={() => setLastAction('Dispatched immediate lightweight click')}
          disabled={isExecuting}
          className="bg-slate-950/60 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 rounded-xl p-3.5 text-left transition-all group cursor-pointer disabled:opacity-50"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              Fast Interaction
            </span>
            <span className="text-[10px] font-mono text-slate-500">&lt;20ms</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            Minimal zero-overhead click handler. Demonstrates a "Good" rating.
          </p>
        </button>

        {/* CPU Burn */}
        <button
          onClick={handleCpuStress}
          disabled={isExecuting}
          className="bg-slate-950/60 hover:bg-slate-800 border border-slate-800 hover:border-violet-500/50 rounded-xl p-3.5 text-left transition-all group cursor-pointer disabled:opacity-50"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-violet-400 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              Heavy JS Task
            </span>
            <span className="text-[10px] font-mono text-slate-500">{cpuDelay}ms</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            Blocks main thread synchronously. Spikes Processing Time &amp; triggers LoAF attribution.
          </p>
        </button>

        {/* Layout Thrashing */}
        <button
          onClick={handleLayoutThrash}
          disabled={isExecuting}
          className="bg-slate-950/60 hover:bg-slate-800 border border-slate-800 hover:border-rose-500/50 rounded-xl p-3.5 text-left transition-all group cursor-pointer disabled:opacity-50"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              Layout Thrashing
            </span>
            <span className="text-[10px] font-mono text-slate-500">30 reads/writes</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            Interleaves style writes with offsetWidth reads. Triggers Reflow Detector warnings.
          </p>
        </button>

        {/* Paint & DOM Stress */}
        <button
          onClick={handlePaintStress}
          disabled={isExecuting}
          className="bg-slate-950/60 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 rounded-xl p-3.5 text-left transition-all group cursor-pointer disabled:opacity-50"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Paint / DOM Stress
            </span>
            <span className="text-[10px] font-mono text-slate-500">600 nodes</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            Injects styled DOM elements with box shadows to induce Presentation Delay.
          </p>
        </button>
      </div>

      {/* Burst Clicks and Duration Slider */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-3 border-t border-slate-800/80">
        <div className="flex items-center gap-3">
          <button
            onClick={handleBurstClicks}
            disabled={isExecuting}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 border border-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3 h-3 text-cyan-400 fill-cyan-400" />
            Fire Burst Clicks (Test p95)
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-400">Custom CPU Freeze:</span>
          <input
            type="range"
            min="30"
            max="600"
            step="10"
            value={cpuDelay}
            onChange={(e) => setCpuDelay(Number(e.target.value))}
            className="w-36 h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
          <span className="text-xs font-mono font-bold text-cyan-400 w-12 text-right">
            {cpuDelay}ms
          </span>
        </div>
      </div>
    </div>
  );
};
