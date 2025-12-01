import React, { useState, useEffect, useRef } from 'react';
import { X, Sparkles, Upload, Image as ImageIcon, ChevronRight, Trash2, Plus, ArrowLeft, History } from 'lucide-react';
import { Segment, RemakeTask } from '../types';
import { REMAKE_SHORTCUTS, MOCK_AGENT_IMAGES } from '../constants';
import { VideoResultCard } from './VideoResultCard';

interface RemakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  segment: Segment | null;
  onGenerate: (prompt: string, images: string[]) => void;
  tasks: RemakeTask[];
  onApply: (task: RemakeTask) => void;
  initialView?: 'INPUT' | 'RESULTS';
  hasNewResults?: boolean;
  onResultViewed?: (taskId: string) => void;
}

interface UploadItem {
  id: string;
  previewUrl: string;
  file?: File; // Optional, might be from mock URL
}

type ModalView = 'INPUT' | 'RESULTS';

export const RemakeModal: React.FC<RemakeModalProps> = ({
  isOpen,
  onClose,
  segment,
  onGenerate,
  tasks,
  onApply,
  initialView = 'INPUT',
  hasNewResults = false,
  onResultViewed
}) => {
  // State
  const [view, setView] = useState<ModalView>(initialView);
  const [prompt, setPrompt] = useState('');
  const [uploadItems, setUploadItems] = useState<UploadItem[]>([]);

  // Product Popup State
  const [isProductPopupOpen, setIsProductPopupOpen] = useState(false);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset state on open/close
  useEffect(() => {
    if (isOpen) {
      setView(initialView);
    } else {
      // Small delay to allow fade out animation before resetting content
      setTimeout(() => {
        setPrompt('');
        setUploadItems([]);
        setIsProductPopupOpen(false);
        setView('INPUT');
      }, 300);
    }
  }, [isOpen, segment?.id, initialView]);

  if (!isOpen || !segment) return null;

  // --- Handlers ---

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      const newItems: UploadItem[] = newFiles.map((file: File) => ({
        id: Math.random().toString(36).substr(2, 9),
        previewUrl: URL.createObjectURL(file),
        file: file
      }));
      setUploadItems(prev => [...prev, ...newItems].slice(0, 6));
    }
  };

  const addMockImage = (img: typeof MOCK_AGENT_IMAGES[0]) => {
    const newItem: UploadItem = {
      id: img.id,
      previewUrl: img.url
    };
    // Avoid duplicates
    if (!uploadItems.find(i => i.previewUrl === img.url)) {
      setUploadItems(prev => [...prev, newItem].slice(0, 6));
    }
  };

  const removeItem = (index: number) => {
    setUploadItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleShortcutClick = (shortcut: typeof REMAKE_SHORTCUTS[0]) => {
    setPrompt(shortcut.text);
    if (shortcut.id === 'product_appearance') {
      setIsProductPopupOpen(true);
    }
  };

  const handleGenerateClick = () => {
    const images = uploadItems.map(i => i.previewUrl);
    onGenerate(prompt, images);
    setView('RESULTS');
    // Clear prompt for next time
    setPrompt('');
    setUploadItems([]);
  };

  // --- Validation & Cost ---
  const cost = 4; // Fixed cost for demo

  // Logic: If prompt is "Fix Product Appearance", we REQUIRE an image.
  // Otherwise, just prompt OR image is enough.
  const isProductFix = prompt === 'Fix Product Appearance';
  const hasImage = uploadItems.length > 0;

  const isValid = isProductFix
    ? hasImage // Must have image for product fix
    : (prompt.trim().length > 0 || hasImage);

  const showQuickReplies = prompt.length === 0;
  const highlightUpload = isProductFix && !hasImage;

  // --- Data Processing for Popup ---
  const suggestedImages = MOCK_AGENT_IMAGES
    .filter(img => img.name !== '图1')
    .slice(0, 3);

  return (
    <div className="fixed top-24 right-5 z-50 animate-in slide-in-from-right-4 fade-in duration-300">
      {/* Fixed Width & Height Container for both views */}
      <div
        className="w-[400px] h-[600px] bg-[#1c1c1d] border border-white/5 rounded-2xl overflow-hidden flex flex-col shadow-2xl shadow-black/50 transition-all duration-500 ease-in-out relative"
      >

        {/* 1. Header (Sticky) */}
        <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between bg-[#1c1c1d] shrink-0">
          <div className="flex items-center gap-2">
            {view === 'RESULTS' && (
              <button onClick={() => setView('INPUT')} className="mr-2 text-gray-500 hover:text-white">
                <ArrowLeft size={16} />
              </button>
            )}
            <h2 className="font-semibold text-[#EAEAF5] text-m tracking-wide">
              {view === 'INPUT' ? 'Remake Shot' : `Remake Results: Scene ${segment.index}`}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {/* History Button (Header) - Hidden in RESULTS view */}
            {view !== 'RESULTS' && (
              <button
                onClick={() => setView('RESULTS')}
                className="relative text-gray-400 hover:text-white transition-colors"
                title="View History"
              >
                <History size={18} />
                {hasNewResults && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border border-[#1c1c1d]" />
                )}
              </button>
            )}

            <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content Area (Scrollable) */}
        <div className="p-5 overflow-y-auto custom-scrollbar flex-1 min-h-0 relative">

          {/* VIEW: INPUT */}
          {view === 'INPUT' && (
            <div className="max-w-2xl mx-auto space-y-4 animate-in fade-in slide-in-from-right-8 duration-300">
              {/* Main Input Container (Wraps Images, Input, and Quick Replies) */}
              <div className="relative group z-0 bg-[#0F0F0F] border border-white/10 rounded-lg p-3 transition-all focus-within:border-[#6A5ACD] focus-within:ring-1 focus-within:ring-[#6A5ACD]">

                {/* Image Upload Preview (Inside Input, Top) */}
                {uploadItems.length > 0 && (
                  <div className="grid grid-cols-6 gap-2 animate-in fade-in duration-200 mb-2">
                    {uploadItems.map((item, idx) => (
                      <div key={item.id} className="aspect-square relative group rounded-md overflow-hidden bg-black border border-white/10">
                        <img src={item.previewUrl} alt="preview" className="w-full h-full object-cover" />
                        <button
                          onClick={() => removeItem(idx)}
                          className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 size={12} className="text-white" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileUpload}
                />

                {/* Text Input */}
                <textarea
                  autoFocus
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the change…"
                  className="w-full bg-transparent border-none p-0 text-sm text-[#EAEAF5] placeholder-gray-500 focus:outline-none focus:ring-0 min-h-[120px] resize-none mb-4"
                />

                {/* Quick Actions (Inside Input Container) */}
                {showQuickReplies && (
                  <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200 pt-2 border-t border-white/5">
                    <div className="flex flex-col gap-1">
                      {REMAKE_SHORTCUTS.slice(0, 6).map(shortcut => (
                        <button
                          key={shortcut.id}
                          onClick={() => handleShortcutClick(shortcut)}
                          className="w-full text-left px-3 py-2 hover:bg-[#6A5ACD]/10 rounded-md text-xs text-gray-400 hover:text-[#EAEAF5] transition-all flex items-center justify-between group"
                        >
                          <span>{shortcut.label}</span>
                          <ChevronRight size={12} className="text-gray-600 group-hover:text-[#6A5ACD] transition-colors" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW: RESULTS */}
          {view === 'RESULTS' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-300 h-full flex flex-col">
              {/* Results Grid (2 Columns, max width for stability) */}
              <div className="grid grid-cols-2 gap-4 pb-4">
                {/* 1. Original (Fixed) */}
                <VideoResultCard
                  isOriginal={true}
                  originalSegment={segment}
                />

                {/* 2. Tasks Queue */}
                {tasks.map(task => (
                  <VideoResultCard
                    key={task.id}
                    task={task}
                    onApply={() => onApply(task)}
                    onViewed={() => onResultViewed && onResultViewed(task.id)}
                  />
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer (Input View Only) */}
        {view === 'INPUT' && (
          <div className="p-5 pt-4 bg-[#1c1c1d] border-t border-white/5 shrink-0 flex items-center justify-between gap-3 relative z-50">

            {/* Upload Button (Left) */}
            <div className="relative">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadItems.length >= 6}
                className={`h-10 w-10 flex items-center justify-center rounded-lg border transition-all duration-300
                    ${highlightUpload
                    ? 'bg-[#6A5ACD] border-[#6A5ACD] text-white shadow-[0_0_15px_rgba(106,90,205,0.5)] animate-pulse'
                    : 'bg-[#1C1C1D] border-white/5 text-gray-400 hover:text-white hover:bg-white/5'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                title="Upload Image"
              >
                <ImageIcon size={18} />
              </button>

              {/* Product Popup - Positioned relative to Upload Button, OUTSIDE the scroll area */}
              {isProductPopupOpen && (
                <div className="absolute bottom-full left-0 mb-2 w-64 bg-[#252130] border border-[#6A5ACD]/40 rounded-lg shadow-xl p-3 z-[100] animate-in fade-in zoom-in-95 duration-200 origin-bottom-left">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] uppercase font-bold text-[#6A5ACD] tracking-wider">Agent Suggestions</span>
                    <button onClick={() => setIsProductPopupOpen(false)} className="text-gray-500 hover:text-white"><X size={12} /></button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {suggestedImages.map(img => (
                      <div
                        key={img.id}
                        onClick={() => addMockImage(img)}
                        className="aspect-square rounded overflow-hidden cursor-pointer border border-transparent hover:border-[#6A5ACD] hover:ring-1 hover:ring-[#6A5ACD] relative group"
                      >
                        <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-[#6A5ACD]/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Plus size={16} className="text-white drop-shadow-md" />
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Arrow Pointer */}
                  <div className="absolute -bottom-1 left-4 w-2 h-2 bg-[#252130] border-b border-r border-[#6A5ACD]/40 rotate-45"></div>
                </div>
              )}
            </div>

            {/* Generate Button (Right) */}
            <div className="relative group/btn flex-1 max-w-[200px] ml-auto">
              <button
                disabled={!isValid}
                onClick={handleGenerateClick}
                className={`w-full h-10 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all duration-200
                   ${isValid
                    ? 'bg-[#4E40F3] hover:bg-[#3d31c4] text-white shadow-lg shadow-blue-900/30'
                    : 'bg-[#1C1C1D] text-gray-500 cursor-not-allowed border border-white/5'
                  }
                 `}
              >
                <Sparkles size={16} />
                <span>
                  Generate <span className="opacity-80 font-normal">({cost}c)</span>
                </span>
              </button>

              {!isValid && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-gray-800 text-white text-xs rounded border border-gray-700 opacity-0 group-hover/btn:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                  {isProductFix ? 'Please upload a product image' : 'Enter a description or upload an image'}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};