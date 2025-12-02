import React, { useRef, useState, useEffect } from 'react';
import { RemakeTask, Segment } from '../types';
import { Play, Pause, Maximize, CheckCircle2, AlertCircle, MessageSquare } from 'lucide-react';
import { SAMPLE_VIDEO_URL } from '../constants';

interface VideoResultCardProps {
  task?: RemakeTask; // If undefined, it's the original video
  originalSegment?: Segment; // Only needed if it's the original card
  onApply?: () => void;
  isOriginal?: boolean;
  onViewed?: () => void; // New prop to track "read" status
  onCardClick?: () => void; // New prop for fullscreen preview
}

export const VideoResultCard: React.FC<VideoResultCardProps> = ({
  task,
  originalSegment,
  onApply,
  isOriginal = false,
  onViewed,
  onCardClick
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showFeedbackToast, setShowFeedbackToast] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  // Track viewing time
  const viewingTimeRef = useRef(0);
  const hasTriggeredViewedRef = useRef(false);

  // Derive status and progress
  const status = isOriginal ? 'completed' : task?.status;
  const taskProgress = task?.progress || 0;

  // Progress text logic based on 3 stages
  const getProgressText = (p: number) => {
    if (p < 30) return "Generating Images (Banana Pro)...";
    if (p < 90) return "Generating Video (Img2Video)...";
    if (p < 100) return "Post-processing...";
    return "Finalizing...";
  };

  const handlePlayToggle = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  // Handle hover play/pause for all completed videos
  const handleMouseEnter = () => {
    setIsHovering(true);
    if ((status === 'completed' || isOriginal) && videoRef.current) {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    if ((status === 'completed' || isOriginal) && videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const pct = (videoRef.current.currentTime / videoRef.current.duration) * 100;
      setProgress(pct);

      // Track viewing time for "Unread" logic
      if (!isOriginal && !hasTriggeredViewedRef.current && isPlaying) {
        // Simple approximation: add time delta or just check current time if played continuously?
        // Better: just check if currentTime > 3s
        if (videoRef.current.currentTime > 3) {
          hasTriggeredViewedRef.current = true;
          onViewed && onViewed();
        }
      }
    }
  };

  const handleSeek = () => {
    // Seek counts as interaction
    if (!isOriginal && !hasTriggeredViewedRef.current) {
      hasTriggeredViewedRef.current = true;
      onViewed && onViewed();
    }
  };

  const handleFullscreen = () => {
    if (videoRef.current) {
      videoRef.current.requestFullscreen();
    }
  };

  const handleFeedback = () => {
    // Send feedback (mock)
    setShowFeedbackToast(true);
    setTimeout(() => setShowFeedbackToast(false), 4000);
  };

  const handleApplyClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Apply counts as interaction
    onViewed && onViewed();
    onApply && onApply();
  };

  const handleCardClick = () => {
    // Only trigger for completed videos (original or completed remakes)
    if (status === 'completed' || isOriginal) {
      onCardClick && onCardClick();
    }
  };

  // Determine Source URL
  const videoSrc = isOriginal ? SAMPLE_VIDEO_URL : (status === 'completed' ? SAMPLE_VIDEO_URL : '');

  return (
    <div
      onClick={handleCardClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative group bg-[#1A1A1A] rounded-xl overflow-hidden border border-white/5 aspect-[9/16] shadow-lg flex flex-col w-full ${(status === 'completed' || isOriginal) ? 'cursor-pointer hover:border-white/20 transition-colors' : ''
        }`}
    >

      {/* 1. Header / Label */}
      <div className="absolute top-3 left-3 z-20 flex gap-2">
        {isOriginal ? (
          <span className="bg-black/60 backdrop-blur px-2 py-1 rounded text-[10px] font-bold text-gray-300 uppercase tracking-wider border border-white/10">
            Original
          </span>
        ) : (
          <>
            {/* Only show status badge if NOT processing (processing has its own UI) */}
            {status !== 'processing' && (
              <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border border-white/10 backdrop-blur shadow-sm
                    ${status === 'completed' ? 'bg-green-500/20 text-green-300 border-green-500/30' :
                  status === 'failed' ? 'bg-red-500/20 text-red-300 border-red-500/30' : ''}`}>
                {status}
              </span>
            )}

            {/* Processing Percentage (Centered above bar, no bg) - Handled in Processing State block */}
          </>
        )}
      </div>

      {/* 2. Content Area */}
      <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">

        {/* A. Completed / Original Video */}
        {(status === 'completed' || isOriginal) && (
          <>
            <video
              ref={videoRef}
              src={videoSrc}
              className="w-full h-full object-cover"
              loop
              muted={true} // Muted by default in list view
              autoPlay={false} // Never auto play, only on hover or fullscreen
              playsInline
            />

            {/* Apply Button (Only if completed remakes) - Positioned at bottom center */}
            {!isOriginal && status === 'completed' && (
              <div className="absolute bottom-4 left-0 right-0 flex justify-center z-20 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <button
                  onClick={handleApplyClick}
                  className="bg-white text-black px-4 py-2 rounded-full font-bold shadow-xl hover:scale-105 active:scale-95 transition-transform flex items-center gap-2 pointer-events-auto text-sm"
                >
                  <CheckCircle2 size={14} />
                  Apply Change
                </button>
              </div>
            )}
          </>
        )}

        {/* B. Processing State (Internal Progress Bar) */}
        {!isOriginal && status === 'processing' && (
          <div className="absolute inset-0 bg-[#0a0a0a] flex flex-col items-center justify-center p-6 text-center space-y-4">

            {/* Percentage Label (Top Left of the card? Or centered? User said "centered above bar") */}
            {/* Actually user said "Progress number appears centered above the progress bar" */}
            {/* Percentage Label (Centered) */}
            <div className="w-full max-w-[80%] space-y-2 flex flex-col items-center">
              {/* Percentage Badge - No Background, Large Text */}
              <div className="w-full flex justify-center mb-1">
                <span className="text-[#4E40F3] font-bold text-3xl font-mono">
                  {Math.floor(taskProgress)}%
                </span>
              </div>

              <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FF0080] via-[#7928CA] to-[#4E40F3] transition-all duration-300 ease-out"
                  style={{ width: `${taskProgress}%` }}
                />
              </div>

              <div className="w-full text-center mt-2">
                <p className="text-[12px] text-gray-400 font-mono animate-pulse">
                  {getProgressText(taskProgress)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* C. Error State (Content Audit vs System Error) */}
        {!isOriginal && status === 'failed' && (
          <div className={`absolute inset-0 bg-[#121212] flex flex-col p-6
               ${task?.errorType === 'content_audit' ? 'items-center justify-center text-left' : 'items-end justify-center text-right'}
            `}>
            <div className={`flex flex-col max-w-[90%] ${task?.errorType === 'content_audit' ? 'items-start mr-auto' : 'items-end ml-auto'}`}>
              <div className="text-red-500 mb-2">
                <AlertCircle size={24} />
              </div>
              <h3 className="text-white font-bold text-xs mb-1">Generation Failed</h3>
              <p className="text-[10px] text-gray-400 mb-3 leading-relaxed">
                {task?.errorType === 'content_audit'
                  ? "This content was flagged by our safety filters."
                  : "Unexpected system error."}
              </p>

              {/* Feedback Button */}
              <button
                onClick={handleFeedback}
                className="text-[10px] flex items-center gap-2 bg-white/5 hover:bg-white/10 px-3 py-2 rounded border border-white/10 transition-colors"
              >
                <MessageSquare size={10} />
                Feedback
              </button>
            </div>
          </div>
        )}

        {/* Feedback Toast */}
        {showFeedbackToast && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-green-900/90 text-green-100 text-[10px] px-3 py-2 rounded shadow-lg whitespace-nowrap z-50 animate-in fade-in slide-in-from-bottom-2">
            Thanks! Your feedback has been sent—we’ll look into it.
          </div>
        )}
      </div>
    </div>
  );
};