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
            <div className="flex flex-col">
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
                        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                            {isProcessing && (
                                <>
                                    <Loader2 size={24} className="text-purple-500 animate-spin mb-2" />
                                    <span className="text-xs text-gray-400">Generating... {task.progress}%</span>
                                </>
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
