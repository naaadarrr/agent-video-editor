import { Segment } from './types';

export const VIDEO_ASPECT_RATIO = 9 / 16;
export const SAMPLE_VIDEO_URL = "/videos/previewvideo.mp4"; // Local preview video
export const TOTAL_DURATION = 25; // Fixed max duration

// Helper to generate 10 mock segments with random durations
const generateRawSegments = (): { segments: Segment[], totalDuration: number } => {
  const count = 10;
  const segments: Segment[] = [];
  let currentTime = 0;

  // Map of segment thumbnails (1.png through 10.png, with 7 and 8 being .jpg)
  const thumbnailMap: { [key: number]: string } = {
    1: '/videos/1.png',
    2: '/videos/2.png',
    3: '/videos/3.png',
    4: '/videos/4.png',
    5: '/videos/5.png',
    6: '/videos/6.png',
    7: '/videos/7.jpg',
    8: '/videos/8.jpg',
    9: '/videos/9.png',
    10: '/videos/10.png',
  };

  // Generate exactly 10 segments with varying durations (1.5s to 4s) to total 25s
  const durations = [2.0, 2.5, 1.8, 3.2, 2.2, 2.8, 1.5, 3.5, 2.3, 2.7]; // Varying durations
  let totalGenerated = 0;

  // Adjust durations to sum exactly to TOTAL_DURATION
  const sum = durations.reduce((a, b) => a + b, 0);
  const scale = TOTAL_DURATION / sum;
  const adjustedDurations = durations.map(d => d * scale);

  for (let i = 0; i < count; i++) {
    const duration = adjustedDurations[i];
    const startTime = currentTime;
    const endTime = currentTime + duration;

    segments.push({
      id: `raw-${i}`,
      index: i + 1, // 1-based index
      startTime: startTime,
      endTime: endTime,
      thumbnail: thumbnailMap[i + 1],
      videoUrl: SAMPLE_VIDEO_URL, // All segments use the same video for now
      status: 'pending'
    });

    currentTime = endTime;
  }

  currentTime = TOTAL_DURATION;

  return { segments, totalDuration: currentTime };
};

const rawData = generateRawSegments();
export const MOCK_RAW_SEGMENTS: Segment[] = rawData.segments;

export interface RemakeShortcut {
  id: string;
  label: string;
  defaultPrompt: string;
  placeholder?: string;
  hint?: string;
}

export const REMAKE_SHORTCUTS: RemakeShortcut[] = [
  {
    id: 'product_appearance',
    label: 'The product appearance in this shot does not match the real product',
    defaultPrompt: 'The product appearance in this shot does not match the real product',
    hint: 'Please provide 1–6 reference images of your product.'
  },
  {
    id: 'fix_hand',
    label: 'Fix hand errors in the video',
    defaultPrompt: 'Fix hand errors in the video'
  },
  {
    id: 'remove_text',
    label: 'Remove abnormal subtitles/text in the frame',
    defaultPrompt: 'Remove abnormal subtitles/text in the frame'
  },
  {
    id: 'replace_text',
    label: 'Replace abnormal text with my specified text:',
    defaultPrompt: 'Replace abnormal text with my specified text:',
    placeholder: 'Enter the corrected text'
  },
  {
    id: 'remove_elements',
    label: 'Remove the specified elements in the frame:',
    defaultPrompt: 'Remove the specified elements in the frame:',
    placeholder: 'Enter the elements you want to remove'
  },
  {
    id: 'remove_border',
    label: 'Remove extra white/black/blue borders',
    defaultPrompt: 'Remove extra white/black/blue borders'
  },
  {
    id: 'custom',
    label: 'Custom instruction',
    defaultPrompt: '',
    placeholder: 'Describe the modification you want. Currently supports image-level edits only, not audio or duration changes.'
  }
];

export const STYLE_PRESETS = [];

export interface MockAgentImage {
  id: string;
  name: string;
  url: string;
}

export const MOCK_AGENT_IMAGES: MockAgentImage[] = [
  { id: 'img1', name: 'Product Front View', url: 'https://picsum.photos/seed/prod1/200/200' },
  { id: 'img2', name: 'Product Side View', url: 'https://picsum.photos/seed/prod2/200/200' },
  { id: 'img3', name: 'Product Packaging', url: 'https://picsum.photos/seed/prod3/200/200' },
  { id: 'img4', name: '图1', url: 'https://picsum.photos/seed/prod4/200/200' }, // Should be filtered out
  { id: 'img5', name: 'Lifestyle Shot', url: 'https://picsum.photos/seed/prod5/200/200' },
];