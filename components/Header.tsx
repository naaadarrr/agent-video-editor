import React from 'react';
import { ArrowLeft, Upload, CheckCircle2 } from 'lucide-react';

interface HeaderProps {
  isSaving: boolean;
  onSave: () => void;
}

export const Header: React.FC<HeaderProps> = ({ isSaving, onSave }) => {
  return (
    <header className="h-[64px] bg-[#0f0f0f] px-6 flex items-center justify-between z-50 relative">
      <div className="flex items-center gap-4">
        <button className="w-9 h-9 bg-[#272729] hover:bg-[#323235] rounded-lg flex items-center justify-center transition-colors text-white">
          <ArrowLeft size={20} />
        </button>
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={onSave}
          className="flex items-center justify-center px-4 py-[8px] bg-[#4e40f3] hover:bg-[#3d31ca] text-white text-sm font-semibold rounded-lg transition-all"
        >
          {isSaving ? (
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Saving...
            </span>
          ) : (
            <span>Save Change</span>
          )}
        </button>
      </div>
    </header>
  );
};
