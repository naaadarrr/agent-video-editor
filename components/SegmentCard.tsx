import React from 'react';
import { Segment } from '../types';

interface SegmentCardProps {
  segment: Segment;
  widthPercentage: number;
  isActive: boolean;
  isGenerating?: boolean;
  isNew?: boolean;
  onClick: () => void;
  onNewClick?: () => void;
}

export const SegmentCard: React.FC<SegmentCardProps> = ({
  segment,
  widthPercentage,
  isActive,
  isGenerating,
  isNew,
  onClick,
  onNewClick
}) => {
  const duration = segment.endTime - segment.startTime;

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      style={{ width: `${widthPercentage}%` }}
      className={`relative h-full border-r border-[#0f0f0f] bg-gray-800 transition-all group overflow-hidden cursor-pointer ${isActive ? 'ring-2 ring-inset ring-white z-10' : 'hover:bg-gray-700'
        }`}
    >
      {/* Generating Shimmer Sweep Effect */}
      {isGenerating && (
        <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
          {/* Semi-transparent dark overlay */}
          <div className="absolute inset-0 bg-black/30" />

          {/* Shimmer Sweep Animation */}
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12" />
        </div>
      )}

      {/* Thumbnail Layer */}
      <img
        src={segment.thumbnail}
        alt={`Scene ${segment.index}`}
        className={`w-full h-full object-cover transition-opacity duration-300 pointer-events-none select-none ${isActive ? 'opacity-100' : 'opacity-60 group-hover:opacity-90'}`}
        draggable={false}
      />

      {/* Index Badge (Always visible, clean circle) */}
      <div className="absolute bottom-2 left-2 w-5 h-5 bg-black/60 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/10 z-20 pointer-events-none">
        <span className={`text-[10px] font-bold ${isActive ? 'text-white' : 'text-white/70'}`}>{segment.index}</span>
      </div>

      {/* NEW Badge - Clickable */}
      {isNew && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onNewClick && onNewClick();
          }}
          className="absolute top-2 right-2 px-1.5 py-0.5 bg-red-500 rounded text-[8px] font-bold text-white z-20 shadow-sm hover:bg-red-600 transition-colors cursor-pointer"
        >
          NEW
        </button>
      )}

      {/* Duration Label (Hover only) */}
      <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/80 backdrop-blur-md rounded text-[9px] font-mono text-gray-300 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-2 group-hover:translate-y-0 z-20 pointer-events-none">
        {duration.toFixed(1)}s
      </div>

      {/* Active Overlay (Inner Glow) */}
      {isActive && (
        <div className="absolute inset-0 bg-white/5 pointer-events-none" />
      )}
    </div>
  );
};