export interface Segment {
  id: string;
  index: number;
  startTime: number;
  endTime: number;
  thumbnail: string;
  videoUrl?: string;
  status: 'pending' | 'analyzing' | 'ready';
}

export enum EditorState {
  IDLE = 'IDLE',
  SPLICING = 'SPLICING', // The initial analysis phase
  EDITING = 'EDITING',   // Normal interaction
}

export type RemakeModalState = {
  isOpen: boolean;
  segmentId: string | null;
  autoClosed: boolean; // Tracks if it was closed by boundary crossing
};

export interface RemakeConfig {
  prompt: string;
  stylePreset: string | null;
  estimatedCost: number;
}

export enum ViewMode {
  EDITOR = 'EDITOR',
  RESULTS_LIST = 'RESULTS_LIST',
}

export interface RemakeTask {
  id: string;
  segmentId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number; // 0-100
  prompt: string;
  videoUrl?: string;
  errorType?: 'content_audit' | 'system_error';
  errorMessage?: string;
  createdAt: number;
}

export interface UploadItem {
  id: string;
  file: File;
  previewUrl: string;
}

export interface RemakeDraft {
  view: 'INPUT' | 'RESULTS';
  shortcutId: string | null;
  prompt: string;
  uploadItems: UploadItem[];
}