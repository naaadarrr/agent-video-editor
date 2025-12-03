import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, X, History, Sparkles, Trash2, Plus, ImageIcon, ChevronRight } from 'lucide-react';
import { RemakeModalState, RemakeTask, Segment } from '../types';
import { REMAKE_SHORTCUTS } from '../constants';
import { VideoResultCard } from './VideoResultCard';
import { FullscreenVideoPreview } from './FullscreenVideoPreview';

interface UploadItem {
  id: string;
  previewUrl: string;
  file?: File;
}

type ModalView = 'INPUT' | 'RESULTS';

interface RemakeModalProps {
  isOpen: boolean;
  segment: Segment | null;
  tasks: RemakeTask[];
  onClose: () => void;
  onGenerate: (prompt: string, images: string[]) => void;
  onApply: (task: RemakeTask) => void;
  onApplyOriginal?: (segment: Segment) => void;
  initialView?: ModalView;
  hasNewResults?: boolean;
  onResultViewed?: (taskId: string) => void;
  onViewChange?: (view: ModalView) => void;
}

export const RemakeModal: React.FC<RemakeModalProps> = ({
  isOpen,
  segment,
  tasks,
  onClose,
  onGenerate,
  onApply,
  onApplyOriginal,
  initialView = 'INPUT',
  hasNewResults = false,
  onResultViewed,
  onViewChange
}) => {
  // --- State ---
  const [view, setView] = useState<ModalView>(initialView);
  const [selectedShortcutId, setSelectedShortcutId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [uploadItems, setUploadItems] = useState<UploadItem[]>([]);
  const [fullscreenPreview, setFullscreenPreview] = useState<{ videoUrl: string; title: string; onApply?: () => void } | null>(null);
  const [showAgentSuggestions, setShowAgentSuggestions] = useState(false);
  const suggestionsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sample agent suggestion images
  const agentSuggestions = [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400',
    'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400'
  ];

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const prevSegmentIdRef = useRef<string | null>(null);
  const prevInitialViewRef = useRef<ModalView | undefined>(undefined);
  const uploadButtonRef = useRef<HTMLButtonElement>(null);
  const [suggestionsPosition, setSuggestionsPosition] = useState<{ top: number; left: number } | null>(null);

  // Reset state on open/close or segment change
  useEffect(() => {
    if (isOpen) {
      // Only reset view when segment changes or modal first opens
      const segmentChanged = prevSegmentIdRef.current !== segment?.id;
      const initialViewChanged = prevInitialViewRef.current !== initialView;

      if (segmentChanged || (segment?.id === prevSegmentIdRef.current && initialViewChanged)) {
        setView(initialView);
        prevSegmentIdRef.current = segment?.id || null;
        prevInitialViewRef.current = initialView;
      }
      // When opening RESULTS view, clear the "new" status for this segment
      if (initialView === 'RESULTS' && segment?.id && hasNewResults && segmentChanged) {
        onResultViewed && onResultViewed(segment.id);
      }
    } else {
      prevSegmentIdRef.current = null;
      prevInitialViewRef.current = undefined;
      // Clear suggestions timeout on close
      if (suggestionsTimeoutRef.current) {
        clearTimeout(suggestionsTimeoutRef.current);
        suggestionsTimeoutRef.current = null;
      }
      setTimeout(() => {
        setSelectedShortcutId(null);
        setPrompt('');
        setUploadItems([]);
        setFullscreenPreview(null);
        setView('INPUT');
        setShowAgentSuggestions(false);
      }, 300);
    }
  }, [isOpen, segment?.id, initialView, hasNewResults, onResultViewed, onViewChange]);

  // Update suggestions position when showing
  useEffect(() => {
    if (showAgentSuggestions && uploadButtonRef.current) {
      const rect = uploadButtonRef.current.getBoundingClientRect();
      setSuggestionsPosition({
        top: rect.bottom + 8, // 8px = mt-2
        left: rect.left
      });
    } else {
      setSuggestionsPosition(null);
    }
  }, [showAgentSuggestions]);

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
      e.target.value = ''; // Clear the input so the same file can be uploaded again
    }
  };

  const removeItem = (index: number) => {
    setUploadItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleShortcutSelect = (shortcut: typeof REMAKE_SHORTCUTS[0]) => {
    if (selectedShortcutId === shortcut.id) {
      // Toggle off if clicking same
      setSelectedShortcutId(null);
      setPrompt('');
      setUploadItems([]);
    } else {
      setSelectedShortcutId(shortcut.id);
      setPrompt(''); // Empty so placeholder shows
      setUploadItems([]); // Clear uploads when switching
    }
  };

  const handleGenerateClick = () => {
    const images = uploadItems.map(i => i.previewUrl);
    onGenerate(prompt, images);
    setView('RESULTS');
    onViewChange && onViewChange('RESULTS');

    // Clear "new" status when switching to RESULTS view
    if (segment?.id && hasNewResults) {
      onResultViewed && onResultViewed(segment.id);
    }

    // Clear state
    setSelectedShortcutId(null);
    setPrompt('');
    setUploadItems([]);
    setShowAgentSuggestions(false); // Close suggestions
  };

  // Handle applying suggested image
  const handleApplySuggestion = (imageUrl: string) => {
    const newItem: UploadItem = {
      id: Math.random().toString(36).substr(2, 9),
      previewUrl: imageUrl,
      file: null as any // For suggestions, we use URL directly
    };
    setUploadItems(prev => [...prev, newItem].slice(0, 6));
    setShowAgentSuggestions(false);
  };

  // --- Validation & Cost ---
  const cost = 4;

  const isProductFix = selectedShortcutId === 'product_appearance';
  const isTextRequired = ['replace_text', 'remove_elements'].includes(selectedShortcutId || '');

  const currentShortcut = REMAKE_SHORTCUTS.find(s => s.id === selectedShortcutId);

  let isValid = false;
  if (selectedShortcutId) {
    if (isProductFix) {
      isValid = uploadItems.length > 0; // Must have image for product fix
    } else if (isTextRequired) {
      isValid = prompt.trim().length > 0; // Must have text for these options
    } else {
      isValid = true; // Other options are always valid (text optional)
    }
  }

  return (
    <div className="fixed top-[80px] right-6 bottom-[224px] z-50 animate-in slide-in-from-right-4 fade-in duration-300 flex flex-col">
      {/* Fixed Width & Responsive Height Container */}
      <div
        className="w-[316px] h-full bg-[#151516] border border-white/5 rounded-2xl overflow-hidden flex flex-col shadow-2xl shadow-black/50 transition-all duration-500 ease-in-out relative group/scrollbar"
      >

        {/* 1. Header */}
        <div className="px-5 py-4 border-b border-white/[0.02] flex items-center justify-between bg-[#151516] shrink-0">
          <div className="flex items-center gap-2">
            {view === 'RESULTS' && (
              <button onClick={() => {
                setView('INPUT');
                onViewChange && onViewChange('INPUT');
              }} className="mr-2 text-gray-500 hover:text-white">
                <ArrowLeft size={16} />
              </button>
            )}
            <span className="font-semibold text-white">
              {view === 'INPUT' ? 'Remake' : `Remake Results: Shot ${segment?.index}`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* History Button - Hidden in RESULTS view and when no tasks */}
            {view !== 'RESULTS' && tasks.length > 0 && (
              <button
                onClick={() => {
                  setView('RESULTS');
                  onViewChange && onViewChange('RESULTS');
                  // Clear "new" status when switching to RESULTS view
                  if (segment?.id && hasNewResults) {
                    onResultViewed && onResultViewed(segment.id);
                  }
                }}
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

        {/* Content Area */}
        <div className="p-5 overflow-y-auto custom-scrollbar flex-1 min-h-0 relative">

          {/* VIEW: INPUT */}
          {view === 'INPUT' && (
            <div className="space-y-2 animate-in fade-in slide-in-from-right-8 duration-300 pb-4">
              {REMAKE_SHORTCUTS.map(shortcut => {
                const isSelected = selectedShortcutId === shortcut.id;
                const isThisProductFix = shortcut.id === 'product_appearance';
                const isThisCustom = shortcut.id === 'custom';

                return (
                  <div
                    key={shortcut.id}
                    className={`rounded-xl border transition-all duration-300 overflow-hidden
                      ${isSelected
                        ? 'bg-[#252526] border-white/10'
                        : 'bg-[#1C1C1D] border-white/5 hover:border-white/10'
                      }`}
                  >
                    {/* Accordion Header */}
                    <button
                      onClick={() => handleShortcutSelect(shortcut)}
                      className="w-full text-left p-3 flex items-center justify-between cursor-pointer"
                    >
                      <span className={`text-sm font-normal transition-colors ${isSelected ? 'text-white' : 'text-gray-400 group-hover:text-gray-200'}`}>
                        {shortcut.label}
                      </span>
                    </button>

                    {/* Accordion Content */}
                    {isSelected && (
                      <div className="px-3 pb-3 pt-0 animate-in slide-in-from-top-2 fade-in duration-200">
                        {/* Hint */}
                        {shortcut.hint && (
                          <p className="text-xs text-gray-500 mb-3">
                            {shortcut.hint}
                          </p>
                        )}

                        {/* Text Input (Rendered FIRST) */}
                        {(shortcut.placeholder || isThisCustom || ['replace_text', 'remove_elements'].includes(shortcut.id)) && (
                          <textarea
                            autoFocus
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder={shortcut.placeholder || "Enter details..."}
                            className="w-full bg-[#111] border border-white/10 rounded-lg p-3 text-xs text-white placeholder-white/50 focus:outline-none focus:border-[#4E40F3] resize-none h-20 mb-3"
                          />
                        )}

                        {/* Image Upload for Product Fix (Rendered SECOND) */}
                        {(isThisProductFix || isThisCustom) && (
                          <div className="space-y-2">
                            {uploadItems.length > 0 && (
                              <div className="grid grid-cols-4 gap-2">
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

                            <div className="flex gap-2 relative">
                              <button
                                ref={uploadButtonRef}
                                onClick={() => fileInputRef.current?.click()}
                                onMouseEnter={() => {
                                  if (isThisProductFix) {
                                    if (suggestionsTimeoutRef.current) {
                                      clearTimeout(suggestionsTimeoutRef.current);
                                      suggestionsTimeoutRef.current = null;
                                    }
                                    setShowAgentSuggestions(true);
                                  }
                                }}
                                onMouseLeave={() => {
                                  if (isThisProductFix) {
                                    // Delay closing to allow mouse to move to popover
                                    suggestionsTimeoutRef.current = setTimeout(() => {
                                      setShowAgentSuggestions(false);
                                    }, 200);
                                  }
                                }}
                                disabled={uploadItems.length >= 6}
                                className="w-[80px] h-[80px] flex items-center justify-center rounded-lg border border-dashed border-white/20 hover:border-white/40 hover:bg-white/5 text-gray-400 hover:text-white transition-all"
                              >
                                <Plus size={24} />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>
          )}

          {/* VIEW: RESULTS */}
          {view === 'RESULTS' && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-8 duration-300">
              <VideoResultCard
                isOriginal={true}
                originalSegment={segment}
                onApply={segment && onApplyOriginal ? () => onApplyOriginal(segment) : undefined}
                onCardClick={() => setFullscreenPreview({
                  videoUrl: segment?.videoUrl || '/videos/previewvideo.mp4',
                  title: `Shot ${segment?.index} - Original`,
                  onApply: segment && onApplyOriginal ? () => onApplyOriginal(segment) : undefined
                })}
              />

              {tasks.map(task => (
                <VideoResultCard
                  key={task.id}
                  task={task}
                  onApply={() => onApply(task)}
                  onViewed={() => onResultViewed && onResultViewed(task.id)}
                  onCardClick={() => {
                    if (task.status === 'completed') {
                      setFullscreenPreview({
                        videoUrl: task.videoUrl || '/videos/previewvideo.mp4',
                        title: `Shot ${segment?.index} - Completed`,
                        onApply: () => onApply(task)
                      });
                    }
                  }}
                />
              ))}
            </div>
          )}

        </div>

        {/* Footer (Always visible in INPUT view) */}
        {view === 'INPUT' && (
          <div className="p-5 pt-4 bg-[#151516] border-t border-white/[0.02] shrink-0 flex items-center justify-between gap-3 relative z-50">
            {/* Generate Button */}
            <button
              disabled={!isValid}
              onClick={handleGenerateClick}
              className={`w-full h-11 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all duration-200
                  ${isValid
                  ? 'bg-[#4E40F3] hover:bg-[#3d31c4] text-white shadow-lg shadow-blue-900/30'
                  : 'bg-[#2C2C2E] text-gray-500 cursor-not-allowed border border-white/5'
                }
                `}
            >
              <Sparkles size={16} />
              <span>
                Generate <span className="opacity-80 font-normal">| {cost}</span>
              </span>
            </button>
          </div>
        )}

      </div>

      {/* Fullscreen Preview */}
      {
        fullscreenPreview && (
          <FullscreenVideoPreview
            videoUrl={fullscreenPreview.videoUrl}
            title={fullscreenPreview.title}
            onClose={() => setFullscreenPreview(null)}
            onApply={fullscreenPreview.onApply}
          />
        )
      }

      {/* Agent Suggestions Popover - Rendered outside modal container for proper z-index */}
      {showAgentSuggestions && selectedShortcutId === 'product_appearance' && suggestionsPosition && (
        <div
          className="fixed bg-[#1C1C1D] border border-[#4E40F3]/30 rounded-xl shadow-2xl p-4 w-[280px] animate-in fade-in slide-in-from-top-2 duration-200 z-[100]"
          style={{
            top: `${suggestionsPosition.top}px`,
            left: `${suggestionsPosition.left}px`
          }}
          onMouseEnter={() => {
            if (suggestionsTimeoutRef.current) {
              clearTimeout(suggestionsTimeoutRef.current);
              suggestionsTimeoutRef.current = null;
            }
          }}
          onMouseLeave={() => {
            if (suggestionsTimeoutRef.current) {
              clearTimeout(suggestionsTimeoutRef.current);
            }
            setShowAgentSuggestions(false);
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-white tracking-wide">SUGGESTIONS</span>
            <button onClick={() => setShowAgentSuggestions(false)}><X size={14} className="text-gray-500" /></button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {agentSuggestions.map((imageUrl, idx) => (
              <button
                key={idx}
                onClick={() => handleApplySuggestion(imageUrl)}
                className="aspect-square rounded-lg overflow-hidden border border-transparent hover:border-[#4E40F3]"
              >
                <img src={imageUrl} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div >
  );
};