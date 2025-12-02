import React, { useRef, useState, useEffect } from 'react';
import { X, Play, Pause, Volume2, VolumeX, CheckCircle2 } from 'lucide-react';

interface FullscreenVideoPreviewProps {
    videoUrl: string;
    title: string;
    onClose: () => void;
    onApply?: () => void; // Optional, only for completed videos
}

export const FullscreenVideoPreview: React.FC<FullscreenVideoPreviewProps> = ({
    videoUrl,
    title,
    onClose,
    onApply
}) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);

    const formatTime = (time: number) => {
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };

    const handlePlayToggle = () => {
        if (videoRef.current) {
            if (isPlaying) videoRef.current.pause();
            else videoRef.current.play();
            setIsPlaying(!isPlaying);
        }
    };

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            const current = videoRef.current.currentTime;
            const dur = videoRef.current.duration;
            setCurrentTime(current);
            setDuration(dur);
            setProgress((current / dur) * 100);
        }
    };

    const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
        if (videoRef.current) {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const pct = clickX / rect.width;
            videoRef.current.currentTime = pct * videoRef.current.duration;
        }
    };

    const toggleMute = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (videoRef.current) {
            videoRef.current.muted = !isMuted;
            setIsMuted(!isMuted);
        }
    };

    // Auto play when opened
    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.play().catch(() => {
                // Ignore autoplay errors
            });
            setIsPlaying(true);
        }
    }, [videoUrl]);

    return (
        <div
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-md h-[85vh] flex flex-col items-center"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button (Right side, outside video) */}
                <button
                    onClick={onClose}
                    className="absolute -right-14 top-0 z-30 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 backdrop-blur-md p-2 rounded-full transition-all"
                >
                    <X size={20} />
                </button>

                {/* Video Container */}
                <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-2xl bg-black group">
                    {/* Mute Button (Inside video, top-right) */}
                    <button
                        onClick={toggleMute}
                        className="absolute top-4 right-4 z-30 text-white/80 hover:text-white bg-black/40 hover:bg-black/60 backdrop-blur-md p-2 rounded-full transition-all"
                    >
                        {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                    </button>

                    <video
                        ref={videoRef}
                        src={videoUrl}
                        className="w-full h-full object-contain"
                        loop
                        muted={isMuted}
                        onTimeUpdate={handleTimeUpdate}
                        onEnded={() => setIsPlaying(false)}
                        onClick={handlePlayToggle}
                        playsInline
                    />

                    {/* Play/Pause Overlay */}
                    {!isPlaying && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/20">
                            <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center animate-in fade-in zoom-in-95 duration-200">
                                <Play size={32} className="text-white ml-1" fill="white" />
                            </div>
                        </div>
                    )}

                    {/* Bottom Controls */}
                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        {/* Progress Bar */}
                        <div
                            className="w-full h-1 bg-white/20 rounded-full mb-3 cursor-pointer hover:h-1.5 transition-all"
                            onClick={handleSeek}
                        >
                            <div
                                className="h-full bg-[#4E40F3] rounded-full relative"
                                style={{ width: `${progress}%` }}
                            >
                                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-md scale-0 group-hover:scale-100 transition-transform" />
                            </div>
                        </div>

                        {/* Time Display */}
                        <div className="flex justify-between text-[10px] font-mono text-gray-300 px-1">
                            <span>{formatTime(currentTime)}</span>
                            <span>{formatTime(duration)}</span>
                        </div>
                    </div>
                </div>

                {/* Apply Button (Outside Video) */}
                {onApply && (
                    <div className="mt-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
                        <button
                            onClick={() => {
                                onApply();
                                onClose();
                            }}
                            className="bg-white text-black px-6 py-2.5 rounded-full font-bold shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:scale-105 active:scale-95 transition-all flex items-center gap-2 text-sm"
                        >
                            <CheckCircle2 size={16} />
                            Apply Change
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};
