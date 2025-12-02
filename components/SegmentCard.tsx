import React from 'react';
import { Segment } from '../types';

interface SegmentCardProps {
  segment: Segment;
  widthPercentage: number;
  isActive: boolean;
  isGenerating?: boolean;
  isNew?: boolean;
  isSplicing?: boolean;
  onClick: () => void;
  onNewClick?: () => void;
}

export const SegmentCard: React.FC<SegmentCardProps> = ({
  segment,
  widthPercentage,
  isActive,
  isGenerating,
  isNew,
  isSplicing = false,
  onClick,
  onNewClick
}) => {
  return (
    <div
      onClick={(e) => {
        // Calculate relative click position within this segment
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const relativePosition = clickX / rect.width; // 0 to 1

        onClick(relativePosition);
      }}
      style={{ width: `${widthPercentage}%` }}
      className={`relative h-full transition-all group overflow-hidden cursor-pointer rounded-[8px] ${isActive ? 'z-10' : ''}`}
    >
      {/* Selection Border - Only on selected/active segment */}
      {isActive && (
        <div className="absolute inset-0 border-[1.5px] border-[#4E40F3] pointer-events-none z-50 rounded-[8px]" />
      )}
      {/* Generating Shimmer Sweep Effect */}
      {isGenerating && (
        <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
          {/* Semi-transparent dark overlay */}
          <div className="absolute inset-0 bg-black/30" />

          {/* Shimmer Sweep Animation */}
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12" />

          {/* Generating Label */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[10px] font-bold text-white/90 tracking-wider uppercase drop-shadow-md animate-pulse">Generating...</span>
          </div>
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
      <div className="absolute bottom-1 left-1 w-5 h-5 bg-black/60 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/10 z-20 pointer-events-none">
        <span className={`text-[10px] font-bold ${isActive ? 'text-white' : 'text-white/70'}`}>{segment.index}</span>

        {/* Red Dot (Unread Notification) - Attached to Badge */}
        {isNew && (
          <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full border border-[#1C1C1D]" />
        )}
      </div>

      {/* Failed Status Label */}
      {/* Assuming we might pass a status prop later, for now using a placeholder if needed, or relying on isGenerating */}

      {/* Active Overlay (Inner Glow) */}
      {isActive && (
        <div className="absolute inset-0 bg-white/5 pointer-events-none" />
      )}
    </div>
  );
};