import React, { useState } from 'react';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { audioFeedback } from 'inplens';

export const AudioSettingsToggle: React.FC = () => {
  const [enabled, setEnabled] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.3);
  const [showSlider, setShowSlider] = useState<boolean>(false);

  const toggleSound = () => {
    const nextState = !enabled;
    setEnabled(nextState);
    audioFeedback.setOptions({ enabled: nextState, volume });
    if (nextState) {
      audioFeedback.play('good');
    }
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    audioFeedback.setOptions({ volume: newVol });
  };

  const handleTestChime = (e: React.MouseEvent) => {
    e.stopPropagation();
    audioFeedback.setOptions({ enabled: true, volume });
    audioFeedback.play('good');
  };

  return (
    <div className="relative">
      <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
        <button
          onClick={toggleSound}
          onMouseEnter={() => setShowSlider(true)}
          className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            enabled
              ? 'text-cyan-400 bg-cyan-950/60'
              : 'text-slate-400 hover:text-slate-200'
          }`}
          title={enabled ? 'Audio Latency Sonification: ON' : 'Audio Latency Sonification: OFF'}
        >
          {enabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
          <span className="hidden lg:inline text-[11px]">{enabled ? 'Sound On' : 'Muted'}</span>
        </button>

        {enabled && (
          <button
            onClick={handleTestChime}
            className="p-1.5 text-slate-400 hover:text-cyan-300 transition-colors"
            title="Test Chime Sound"
          >
            <Sparkles className="w-3 h-3" />
          </button>
        )}
      </div>

      {showSlider && (
        <div
          onMouseLeave={() => setShowSlider(false)}
          className="absolute right-0 top-full mt-1.5 bg-slate-900 border border-slate-800 rounded-xl p-3 shadow-xl z-50 w-44 flex flex-col gap-2"
        >
          <div className="flex justify-between items-center text-[11px] text-slate-400">
            <span>Audio Volume</span>
            <span className="font-mono text-cyan-400">{Math.round(volume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.05"
            max="1.0"
            step="0.05"
            value={volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
        </div>
      )}
    </div>
  );
};
