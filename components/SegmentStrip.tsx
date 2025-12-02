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
  onSegmentClick: (segment: Segment, relativePosition: number) => void;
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

  // --- Hover Guide Logic ---
  const [hoverPosition, setHoverPosition] = useState<number | null>(null);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
      setHoverPosition(pct);
    }
  };

  const handleMouseLeave = () => {
    setHoverPosition(null);
  };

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

  // Helper for time format 00:06.24
  const formatTimeCode = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    const centiseconds = Math.floor((time % 1) * 100);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-[90%] mx-auto bg-[#1C1C1D] rounded-xl px-4 pt-2 pb-4 flex flex-col relative select-none mt-auto mb-6 shadow-2xl border border-white/5">

      <div className="flex items-center justify-center gap-4 mb-1 px-1 pb-3 border-b border-white/5">
        {/* Play/Pause Button */}
        <button
          className="p-2 text-white hover:text-[#4E40F3] transition-colors rounded-full hover:bg-white/5"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePlay();
          }}
        >
          {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
        </button>

        {/* Time Display */}
        <div className="text-xs text-white/50 px-2 py-1 tabular-nums" style={{ fontFamily: 'Inter, sans-serif' }}>
          <span className="text-white">{formatTimeCode(currentTime)}</span> / {formatTimeCode(TOTAL_DURATION)}
        </div>
      </div>


      {/* Outer wrapper for needle + strip */}
      <div
        ref={containerRef}
        className="relative w-full h-28 group/strip select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
      >

        {/* Ruler / Ticks - Facing Down */}
        <div className="absolute top-0 inset-x-0 h-6 pointer-events-none select-none">
          {Array.from({ length: Math.ceil(TOTAL_DURATION) + 1 }).map((_, i) => {
            const isMajor = i % 5 === 0;
            const pct = (i / TOTAL_DURATION) * 100;
            if (pct > 100) return null;
            const isLastTick = i === Math.ceil(TOTAL_DURATION);

            return (
              <div
                key={i}
                className={`absolute top-0 flex items-center gap-1 ${i === 0 ? '' : isLastTick ? 'right-0' : 'transform -translate-x-1/2'}`}
                style={isLastTick ? {} : { left: `${pct}%` }}
              >
                {/* Tick Mark - Hanging down from top */}
                <div className={`w-[1px] ${isMajor ? 'h-3 bg-white/50' : 'h-1.5 bg-white/20'}`} />

                {/* Time Label (Only for major ticks) - Right of tick, vertically centered */}
                {isMajor && (
                  <span className="text-[10px] text-gray-500 font-medium leading-none ml-1" style={{ fontFamily: 'Inter, sans-serif' }}>
                    {formatTimeCode(i).slice(0, 5)}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Hover Guide Line (Yellow) - Aligned with ticks */}
        {hoverPosition !== null && !isDragging && !isSplicing && (
          <div
            className="absolute top-0 bottom-0 w-[1px] bg-yellow-400/50 z-40 pointer-events-none"
            style={{ left: `${hoverPosition}%` }}
          />
        )}

        {/* SEGMENTS CONTAINER (Fit Width) */}
        <div className="absolute top-6 inset-x-0 bottom-0 rounded-lg overflow-hidden">

          {/* Loading Overlay */}
          {isSplicing && (
            <div className="absolute inset-0 z-30 bg-[#121212] flex flex-col items-center justify-center pointer-events-none">
              <div className="w-1/3 max-w-md space-y-3">
                <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#FF0080] via-[#7928CA] to-[#4E40F3] transition-all duration-300 ease-out"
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
          <div className="absolute inset-0 flex h-full w-full gap-1">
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
                  isSplicing={isSplicing}
                  onClick={(relativePos) => onSegmentClick(segment, relativePos)}
                  onNewClick={() => onSegmentClick(segment, 0)}
                />
              );
            })}
          </div>
        </div>

        {/* Global Playback Needle - Aligned with ticks */}
        {!isSplicing && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[#4E40F3] z-40 pointer-events-none"
            style={{
              left: `${needleLeft}%`,
            }}
          >
            {/* Needle Body */}
            <div className="absolute top-0 bottom-0 left-0 w-full bg-[#4E40F3] shadow-[0_0_4px_rgba(78,64,243,0.5)]"></div>

            {/* Needle Head */}
            <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#4E40F3] rotate-45 shadow-md"></div>

            {/* Tooltip on Drag */}
            {isDragging && (
              <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-[#4E40F3] text-white text-[10px] font-bold px-2 py-1 rounded shadow-lg whitespace-nowrap z-50 tabular-nums" style={{ fontFamily: 'Inter, sans-serif' }}>
                {formatTimeCode(currentTime)}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};