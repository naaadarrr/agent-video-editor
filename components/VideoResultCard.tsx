import React from 'react';
import { Segment, RemakeTask } from '../types';
import { Play, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

interface VideoResultCardProps {
    isOriginal?: boolean;
    originalSegment?: Segment;
    task?: RemakeTask;
    onApply?: () => void;
    onCardClick?: () => void;
}

export const VideoResultCard: React.FC<VideoResultCardProps> = ({
    isOriginal,
    originalSegment,
    task,
    onApply,
    onCardClick
}) => {
    if (isOriginal && originalSegment) {
        return (
            <div className="flex flex-col animate-in fade-in zoom-in-95 duration-300">
                <div
                    className="relative aspect-[9/16] bg-black rounded-lg overflow-hidden border border-white/10 group cursor-pointer"
                    onClick={() => onCardClick && onCardClick()}
                >
                    <img
                        src={originalSegment.thumbnail}
                        alt="Original"
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm px-2 py-1 rounded text-[10px] font-bold text-white border border-white/10">
                        ORIGINAL
                    </div>

                    {/* Expand Icon on Hover */}
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-6 h-6 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center">
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-white">
                                <path d="M1 1h3m-3 0v3m0-3l3.5 3.5M11 1H8m3 0v3m0-3l-3.5 3.5M1 11h3m-3 0V8m0 3l3.5-3.5M11 11H8m3 0V8m0 3l-3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                        </div>
                    </div>

                    {/* Apply Button - Slides up from bottom on hover */}
                    {onApply && (
                        <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onApply && onApply();
                                }}
                                className="w-full py-3 bg-white text-black text-sm font-medium flex items-center justify-center gap-2 hover:bg-gray-100 transition-colors"
                            >
                                <CheckCircle2 size={14} />
                                Apply Change
                            </button>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (task) {
        const isProcessing = task.status === 'pending' || task.status === 'processing';
        const isFailed = task.status === 'failed';
        const isCompleted = task.status === 'completed';

        return (
            <div className="flex flex-col animate-in fade-in zoom-in-95 duration-300">
                <div
                    className="relative aspect-[9/16] bg-[#111] rounded-lg overflow-hidden border border-white/10 group cursor-pointer"
                    onClick={() => isCompleted && onCardClick && onCardClick()}
                >
                    {/* Content */}
                    {isCompleted && task.videoUrl ? (
                        <>
                            <video
                                src={task.videoUrl}
                                className="w-full h-full object-cover"
                                muted
                                loop
                                onMouseOver={e => e.currentTarget.play()}
                                onMouseOut={e => e.currentTarget.pause()}
                            />

                            {/* Expand Icon on Hover */}
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="w-6 h-6 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center">
                                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-white">
                                        <path d="M1 1h3m-3 0v3m0-3l3.5 3.5M11 1H8m3 0v3m0-3l-3.5 3.5M1 11h3m-3 0V8m0 3l3.5-3.5M11 11H8m3 0V8m0 3l-3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                    </svg>
                                </div>
                            </div>

                            {/* Apply Button - Slides up from bottom on hover */}
                            <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onApply && onApply();
                                    }}
                                    className="w-full py-3 bg-white text-black text-sm font-medium flex items-center justify-center gap-2 hover:bg-gray-100 transition-colors"
                                >
                                    <CheckCircle2 size={14} />
                                    Apply Change
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#1C1C1D]">
                            {isProcessing && (
                                <div className="flex flex-col items-center w-full gap-4">
                                    {/* Big Percentage Number */}
                                    <span className="text-4xl font-bold text-[#4E40F3] font-mono">
                                        {Math.round(task.progress)}%
                                    </span>

                                    {/* Progress Bar - Gradient matching initial loading */}
                                    <div className="w-full max-w-[200px] h-1.5 bg-white/10 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-[#FF0080] via-[#7928CA] to-[#4E40F3] transition-all duration-300"
                                            style={{ width: `${task.progress}%` }}
                                        />
                                    </div>

                                    {/* Unified Text with shimmer light effect */}
                                    <span className="relative text-xs tracking-wider overflow-hidden inline-block">
                                        <span 
                                            className="inline-block animate-[shimmer-text_2s_ease-in-out_infinite] bg-clip-text text-transparent" 
                                            style={{ 
                                                backgroundImage: 'linear-gradient(to right, rgba(156, 163, 175, 0.5), rgba(255, 255, 255, 1), rgba(156, 163, 175, 0.5))',
                                                backgroundSize: '200% 100%',
                                                WebkitBackgroundClip: 'text',
                                                WebkitTextFillColor: 'transparent'
                                            }}
                                        >
                                            Remaking...
                                        </span>
                                    </span>
                                </div>
                            )}
                            {isFailed && (
                                <>
                                    <AlertCircle size={24} className="text-red-500 mb-2" />
                                    <span className="text-xs text-red-400">Generation Failed</span>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return null;
};
