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
  initialView?: ModalView;
  hasNewResults?: boolean;
  onResultViewed?: (taskId: string) => void;
}

export const RemakeModal: React.FC<RemakeModalProps> = ({
  isOpen,
  segment,
  tasks,
  onClose,
  onGenerate,
  onApply,
  initialView = 'INPUT',
  hasNewResults = false,
  onResultViewed
}) => {
  // --- State ---
  const [view, setView] = useState<ModalView>(initialView);
  const [selectedShortcutId, setSelectedShortcutId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [uploadItems, setUploadItems] = useState<UploadItem[]>([]);
  const [fullscreenPreview, setFullscreenPreview] = useState<{ videoUrl: string; title: string; onApply?: () => void } | null>(null);
  const [showAgentSuggestions, setShowAgentSuggestions] = useState(false);

  // Sample agent suggestion images
  const agentSuggestions = [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400',
    'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400'
  ];

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const prevSegmentIdRef = useRef<string | null>(null);

  // Reset state on open/close or segment change
  useEffect(() => {
    if (isOpen) {
      // Only reset view when segment changes or modal first opens
      const segmentChanged = prevSegmentIdRef.current !== segment?.id;
      if (segmentChanged) {
        setView(initialView);
        prevSegmentIdRef.current = segment?.id || null;
      }
      // When opening RESULTS view, clear the "new" status for this segment
      if (initialView === 'RESULTS' && segment?.id && hasNewResults && segmentChanged) {
        onResultViewed && onResultViewed(segment.id);
      }
    } else {
      prevSegmentIdRef.current = null;
      setTimeout(() => {
        setSelectedShortcutId(null);
        setPrompt('');
        setUploadItems([]);
        setFullscreenPreview(null);
        setView('INPUT');
      }, 300);
    }
  }, [isOpen, segment?.id, initialView, hasNewResults, onResultViewed]);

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
    setSelectedShortcutId(shortcut.id);
    setPrompt(shortcut.defaultPrompt);
  };

  const handleBackToOptions = () => {
    setSelectedShortcutId(null);
    setPrompt('');
    setUploadItems([]);
  };

  const handleGenerateClick = () => {
    const images = uploadItems.map(i => i.previewUrl);
    onGenerate(prompt, images);
    setView('RESULTS');
    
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

  // Stage determination
  const isStage1 = !selectedShortcutId; // No selection yet
  const isStage2 = !!selectedShortcutId; // Something selected

  return (
    <div className="fixed top-[80px] right-6 bottom-[224px] z-50 animate-in slide-in-from-right-4 fade-in duration-300 flex flex-col">
      {/* Fixed Width & Responsive Height Container */}
      <div
        className="w-[316px] h-full bg-[#1c1c1d] border border-white/5 rounded-2xl overflow-hidden flex flex-col shadow-2xl shadow-black/50 transition-all duration-500 ease-in-out relative group/scrollbar"
      >

        {/* 1. Header */}
        <div className="px-5 py-4 border-b border-white/[0.02] flex items-center justify-between bg-[#1c1c1d] shrink-0">
          <div className="flex items-center gap-2">
            {view === 'RESULTS' && (
              <button onClick={() => setView('INPUT')} className="mr-2 text-gray-500 hover:text-white">
                <ArrowLeft size={16} />
              </button>
            )}
            {/* Back button for Stage 2 */}
            {view === 'INPUT' && isStage2 && (
              <button onClick={handleBackToOptions} className="mr-2 text-gray-500 hover:text-white">
                <ArrowLeft size={16} />
              </button>
            )}
            <span className="font-semibold text-white">
              {view === 'INPUT'
                ? (isStage2 ? currentShortcut?.label : 'Remake')
                : `Remake Results: Scene ${segment?.index}`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* History Button - Hidden in RESULTS view and when no tasks */}
            {view !== 'RESULTS' && tasks.length > 0 && (
              <button
                onClick={() => {
                  setView('RESULTS');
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
            <>
              {/* STAGE 1: Option List */}
              {isStage1 && (
                <div className="space-y-2 animate-in fade-in slide-in-from-right-8 duration-300">
                  {REMAKE_SHORTCUTS.map(shortcut => (
                    <button
                      key={shortcut.id}
                      onClick={() => handleShortcutSelect(shortcut)}
                      className="w-full text-left p-3 rounded-xl border border-white/10 bg-[#080808] hover:bg-[#2C2C2E] hover:border-[#4E40F3]/60 hover:shadow-lg hover:shadow-[#4E40F3]/10 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-gray-200 group-hover:text-white transition-colors">
                          {shortcut.label}
                        </span>
                        <ChevronRight size={18} className="text-gray-500 transition-transform group-hover:translate-x-1" />
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* STAGE 2: Input Field */}
              {isStage2 && (
                <div className="space-y-4 animate-in fade-in slide-in-from-right-8 duration-300">
                  {/* Hint Text (e.g. for Product Fix) - Plain text style */}
                  {currentShortcut?.hint && (
                    <p className="text-xs text-gray-400">
                      {currentShortcut.hint}
                    </p>
                  )}

                  {/* Input Container (Wraps Images + Textarea) */}
                  <div className="w-full bg-[#0F0F0F] border border-white/10 rounded-lg p-4 min-h-[200px] focus-within:border-[#4E40F3] transition-colors flex flex-col">
                    {/* Image Preview Grid (Inside Input) */}
                    {uploadItems.length > 0 && (
                      <div className="grid grid-cols-6 gap-2 mb-3">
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

                    {/* Textarea Input */}
                    <textarea
                      autoFocus
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder={currentShortcut?.placeholder || "Describe your changes..."}
                      className="w-full bg-transparent border-none p-0 text-sm text-white placeholder-gray-500 focus:ring-0 resize-none flex-1 focus:outline-none"
                    />
                  </div>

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
            </>
          )}

          {/* VIEW: RESULTS */}
          {view === 'RESULTS' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-300">
              <div className="grid grid-cols-2 gap-4 pb-4">
                <VideoResultCard
                  isOriginal={true}
                  originalSegment={segment}
                  onCardClick={() => setFullscreenPreview({
                    videoUrl: segment?.videoUrl || '/videos/previewvideo.mp4',
                    title: `Scene ${segment?.index} - Original`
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
                          title: `Scene ${segment?.index} - Completed`,
                          onApply: () => onApply(task)
                        });
                      }
                    }}
                  />
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer (Input View Stage 2 Only) */}
        {view === 'INPUT' && isStage2 && (
          <div className="p-5 pt-4 bg-[#1c1c1d] border-t border-white/[0.02] shrink-0 flex items-center justify-between gap-3 relative z-50">
            {/* Upload Button (Left) - Only for Product Fix */}
            {/* Upload Image Button - Show for product fix and custom instructions */}
            {(isProductFix || currentShortcut?.id === 'custom') && (
              <div className="relative">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  onMouseEnter={() => isProductFix && setShowAgentSuggestions(true)}
                  disabled={uploadItems.length >= 6}
                  className="h-11 w-11 flex items-center justify-center rounded-lg border border-white/10 bg-[#1C1C1D] text-gray-400 hover:text-white hover:bg-white/5 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Upload Image"
                >
                  <ImageIcon size={20} />
                </button>

                {/* Agent Suggestions Popover - Above the button (for Product Fix only) */}
                {showAgentSuggestions && isProductFix && (
                  <div
                    className="absolute bottom-full left-0 mb-3 bg-[#1C1C1D] border border-[#4E40F3]/30 rounded-2xl shadow-2xl p-5 z-50 w-[320px] animate-in fade-in slide-in-from-bottom-2 duration-200"
                    onMouseLeave={() => setShowAgentSuggestions(false)}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex flex-col">
                        <span className="text-[14px] font-bold text-white tracking-wide">AGENT</span>
                        <span className="text-[14px] font-bold text-white tracking-wide">SUGGESTIONS</span>
                      </div>
                      <button
                        onClick={() => setShowAgentSuggestions(false)}
                        className="text-gray-500 hover:text-white transition-colors p-1 hover:bg-white/10 rounded-full"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      {agentSuggestions.map((imageUrl, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleApplySuggestion(imageUrl)}
                          className="aspect-square rounded-xl overflow-hidden bg-black border-2 border-transparent hover:border-[#4E40F3] transition-all cursor-pointer group relative shadow-lg"
                        >
                          <img
                            src={imageUrl}
                            alt={`Suggestion ${idx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                          {/* Hover Overlay */}
                          <div className="absolute inset-0 bg-[#4E40F3]/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* Generate Button */}
            <button
              disabled={!isValid}
              onClick={handleGenerateClick}
              className={`${(isProductFix || currentShortcut?.id === 'custom') ? 'flex-1' : 'w-full'} h-11 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all duration-200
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
    </div >
  );
};