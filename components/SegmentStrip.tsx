import React, { useRef, useState } from 'react';
import { Segment } from '../types';
import { SegmentCard } from './SegmentCard';
import { Play, Pause, Loader2, History } from 'lucide-react';
import { TOTAL_DURATION } from '../constants';

interface SegmentStripProps {
  segments: Segment[];
  currentTime: number;
  onSeek: (time: number) => void;
  splicingProgress: number;
  activeSegmentId: string | null;
  onSegmentClick: (segment: Segment) => void;
  generatingSegmentId?: string | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  newlyModifiedSegments: Set<string>;
}

export const SegmentStrip: React.FC<SegmentStripProps> = ({
  segments,
  currentTime,
  onSeek,
  splicingProgress,
  activeSegmentId,
  onSegmentClick,
  generatingSegmentId,
  isPlaying,
  onTogglePlay,
  newlyModifiedSegments
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const isSplicing = splicingProgress < 100;

  // --- Global Needle Drag Logic ---
  const handleMouseDown = (e: React.MouseEvent) => {
    // If clicking on a segment card (which has its own onClick), don't start drag/seek immediately
    // unless it's a drag action. But for now, we want click to snap to start.
    // We'll rely on the fact that if the user clicks a card, the card's onClick fires.
    // If we want to prevent the "jump to mouse X" on simple click, we can check if target is the needle area or if we are dragging.

    // Actually, the user wants "Click segment -> snap to start". 
    // If we have this global mouse down, it might override.
    // We can check if the event target is inside a segment card and if so, let the card handle the click?
    // Or simpler: The card's onClick will fire. We just need to make sure this handler doesn't seek on *down* if it's just a click.
    // But standard timeline behavior is seek on down.
    // The user specifically said "Click segment... needle moves to left".
    // So we should probably disable the "seek to mouse X" on initial click if it's on a segment, 
    // OR just let the card click handler (which runs after) overwrite the seek.
    // But if we seek on mouse down, it jumps visually first.

    // Let's try to only seek if we are dragging (mouse move), or if clicking on the needle track specifically?
    // But the whole area is the track.

    // Strategy: 
    // 1. On MouseDown, set dragging true, but DON'T seek yet if we are on a segment.
    // 2. Wait for MouseMove to seek.
    // 3. If MouseUp happens without move, it's a click.

    setIsDragging(true);
    // updateTimeFromMouse(e); // Don't seek immediately on down to avoid "jump"

    const handleWindowMouseMove = (we: MouseEvent) => {
      updateTimeFromMouse(we);
    };

    const handleWindowMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
  };

  const updateTimeFromMouse = (e: React.MouseEvent | MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const percentage = x / rect.width;
    const newTime = percentage * TOTAL_DURATION;
    onSeek(newTime);
  };

  // Calculate needle position percentage
  const needleLeft = Math.min((currentTime / TOTAL_DURATION) * 100, 100);

  return (
    <div className="w-[80%] mx-auto bg-[#1C1C1D] rounded-xl px-6 pt-2 pb-6 flex flex-col relative select-none mt-auto mb-6">

      <div className="flex items-center justify-center gap-4 mb-3">

        {/* Play/Pause Button */}
        <button
          className="p-2 text-white hover:text-[#4E40F3] transition-colors"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePlay();
          }}
        >
          {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
        </button>

        {/* Time Display */}
        <div className="font-medium text-xs select-none font-mono text-white/50">
          <span className="text-white">{currentTime.toFixed(2)}</span> / {TOTAL_DURATION.toFixed(2)}
        </div>
      </div>


      {/* Outer wrapper for needle + strip */}
      <div
        ref={containerRef}
        className="relative w-full h-24 group/strip"
        onMouseDown={handleMouseDown}
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
      >

        {/* SEGMENTS CONTAINER (Clipped) */}
        <div className="absolute inset-x-0 bottom-0 h-20 rounded-lg overflow-hidden bg-[#121212]">

          {/* Loading Overlay */}
          {isSplicing && (
            <div className="absolute inset-0 z-30 bg-[#121212] flex flex-col items-center justify-center pointer-events-none">
              <div className="w-1/3 max-w-md space-y-3">
                <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-purple-500 transition-all duration-300 ease-out"
                    style={{ width: `${splicingProgress}%` }}
                  />
                </div>
                <div className="flex items-center justify-center gap-2 text-gray-500 text-xs uppercase tracking-widest">
                  <Loader2 size={12} className="animate-spin" />
                  <span>Analyzing</span>
                </div>
              </div>
            </div>
          )}

          {/* Segments Row */}
          <div className="absolute inset-0 flex h-full">
            {segments.map((segment) => {
              const duration = segment.endTime - segment.startTime;
              const widthPct = (duration / TOTAL_DURATION) * 100;

              return (
                <SegmentCard
                  key={segment.id}
                  segment={segment}
                  widthPercentage={widthPct}
                  isActive={segment.id === activeSegmentId}
                  isGenerating={segment.id === generatingSegmentId}
                  isNew={newlyModifiedSegments.has(segment.id)}
                  onClick={() => onSegmentClick(segment)}
                  onNewClick={() => onSegmentClick(segment)}
                />
              );
            })}
          </div>
        </div>

        {/* Global Playback Needle (Extends above) */}
        {!isSplicing && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white z-40 pointer-events-none"
            style={{
              left: `${needleLeft}%`,
            }}
          >
            {/* Needle Body (White line) */}
            <div className="absolute top-0 bottom-0 left-0 w-full bg-white shadow-[0_0_2px_rgba(0,0,0,0.5)]"></div>

            {/* Needle Head (Tag Shape) */}
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-4 h-5 bg-white border border-gray-300 rounded-sm shadow-md flex items-center justify-center">
              {/* Small indicator line inside head */}
              <div className="w-0.5 h-2 bg-gray-400 rounded-full"></div>
            </div>

            {/* Tooltip on Drag */}
            {isDragging && (
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-white text-black text-xs font-mono font-bold px-2 py-1 rounded shadow-lg whitespace-nowrap z-50">
                {currentTime.toFixed(2)}s
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};