import React from 'react';
import { Segment, RemakeTask } from '../types';
import { ArrowLeft } from 'lucide-react';
import { VideoResultCard } from './VideoResultCard';

interface ResultListViewProps {
  originalSegment: Segment;
  tasks: RemakeTask[];
  onBack: () => void;
  onApply: (task: RemakeTask) => void;
}

export const ResultListView: React.FC<ResultListViewProps> = ({
  originalSegment,
  tasks,
  onBack,
  onApply
}) => {
  return (
    <div className="flex flex-col h-full bg-[#0a0a0a]">
      {/* Header */}
      <div className="h-16 border-b border-white/10 flex items-center px-6 bg-[#0f0f0f] shrink-0">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back to Editor
        </button>
        <div className="mx-4 h-4 w-px bg-white/10" />
        <h2 className="text-white font-semibold">Remake Results: Scene {originalSegment.index}</h2>
      </div>

      {/* Grid Content */}
      <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          
          {/* 1. Original Segment (Fixed First Position) */}
          <VideoResultCard 
             isOriginal={true}
             originalSegment={originalSegment}
          />

          {/* 2. Task Queue (New tasks appended to end) */}
          {tasks.map(task => (
            <VideoResultCard 
              key={task.id}
              task={task}
              onApply={() => onApply(task)}
            />
          ))}

        </div>
      </div>
    </div>
  );
};