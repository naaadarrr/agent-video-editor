import React, { useState, useEffect } from 'react';
import { X, Sparkles, Zap, DollarSign } from 'lucide-react';
import { Segment } from '../types';
import { STYLE_PRESETS } from '../constants';

interface RemakePanelProps {
  isOpen: boolean;
  onClose: () => void;
  segment: Segment | null;
}

export const RemakePanel: React.FC<RemakePanelProps> = ({ isOpen, onClose, segment }) => {
  const [prompt, setPrompt] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  
  // Calculate cost
  const duration = segment ? segment.endTime - segment.startTime : 0;
  const baseCost = duration * 2; // 2 credits per second base
  const multiplier = selectedPreset ? STYLE_PRESETS.find(p => p.id === selectedPreset)?.costMultiplier || 1 : 1;
  const totalCost = Math.round(baseCost * multiplier);

  // Reset local state when panel closes or segment changes
  useEffect(() => {
    if (!isOpen) {
      setPrompt('');
      setSelectedPreset(null);
    }
  }, [isOpen, segment?.id]);

  if (!isOpen || !segment) return null;

  return (
    <div className="absolute bottom-32 right-8 w-96 bg-[#1e1e1e] border border-white/10 rounded-xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-300 z-40">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10 bg-[#252525]">
        <div className="flex items-center gap-2">
          <Sparkles className="text-purple-400" size={18} />
          <h3 className="font-semibold text-white">Remake Segment</h3>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-white">
          <X size={18} />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-6">
        
        {/* Info */}
        <div className="flex items-center justify-between text-xs text-gray-400">
           <span>Segment: {segment.startTime.toFixed(1)}s - {segment.endTime.toFixed(1)}s</span>
           <span>Duration: {duration.toFixed(1)}s</span>
        </div>

        {/* Prompt Input */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-300 uppercase tracking-wide">Instruction</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe how you want to change this clip... (e.g. 'Make the background a futuristic city')"
            className="w-full bg-[#111] border border-white/10 rounded-lg p-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 resize-none h-24 transition-all"
          />
        </div>

        {/* Presets */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-300 uppercase tracking-wide">Style Presets</label>
          <div className="grid grid-cols-2 gap-2">
            {STYLE_PRESETS.map((style) => (
              <button
                key={style.id}
                onClick={() => setSelectedPreset(selectedPreset === style.id ? null : style.id)}
                className={`px-3 py-2 rounded-md text-xs font-medium border transition-all text-left ${
                  selectedPreset === style.id
                    ? 'bg-purple-500/20 border-purple-500 text-purple-200'
                    : 'bg-[#2a2a2a] border-transparent text-gray-400 hover:bg-[#333]'
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>
        </div>

        {/* Cost & Action */}
        <div className="pt-2 border-t border-white/10">
          <div className="flex items-center justify-between mb-4">
             <div className="flex items-center gap-1 text-yellow-500">
                <Zap size={14} fill="currentColor" />
                <span className="text-xs font-bold">按秒计费</span>
             </div>
             <div className="text-right">
                <span className="text-xl font-bold text-white">{totalCost}</span>
                <span className="text-xs text-gray-500 ml-1">credits</span>
             </div>
          </div>

          <button
            disabled={!prompt && !selectedPreset}
            className={`w-full py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all ${
              !prompt && !selectedPreset
                ? 'bg-[#333] text-gray-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white shadow-lg shadow-purple-900/20'
            }`}
          >
            <Sparkles size={16} />
            Generate Remake
          </button>
        </div>
      </div>
    </div>
  );
};
