import { Segment } from './types';

export const TOTAL_DURATION = 24.0; // 24 seconds
export const VIDEO_ASPECT_RATIO = 9 / 16;
export const SAMPLE_VIDEO_URL = "/videos/previewvideo.mp4"; // Local preview video

// Helper to generate 10 mock segments for the demo
const generateRawSegments = (): Segment[] => {
  const count = 10;
  const durationPerSegment = TOTAL_DURATION / count;
  const segments: Segment[] = [];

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

  for (let i = 0; i < count; i++) {
    segments.push({
      id: `raw-${i}`,
      index: i + 1, // 1-based index
      startTime: i * durationPerSegment,
      endTime: (i + 1) * durationPerSegment,
      thumbnail: thumbnailMap[i + 1],
      videoUrl: SAMPLE_VIDEO_URL, // All segments use the same video for now
      status: 'pending'
    });
  }
  return segments;
};

export const MOCK_RAW_SEGMENTS: Segment[] = generateRawSegments();

export interface RemakeShortcut {
  id: string;
  label: string; // The text shown on the button
  text: string;  // The text inserted into the prompt
}

export const REMAKE_SHORTCUTS: RemakeShortcut[] = [
  {
    id: 'product_appearance',
    label: 'Fix Product Appearance',
    text: 'The product appearance in this shot does not match the real product.'
  },
  {
    id: 'fix_hand',
    label: 'Fix Hand Errors',
    text: 'Fix hand errors, correcting finger shapes or positions.'
  },
  {
    id: 'remove_text',
    label: 'Remove Subtitles/Text',
    text: 'Remove subtitles and clean textual overlays from the video.'
  },
  {
    id: 'replace_text',
    label: 'Replace Text',
    text: 'Replace the incorrect text with: '
  },
  {
    id: 'remove_elements',
    label: 'Remove Elements',
    text: 'Remove unwanted elements from the scene.'
  },
  {
    id: 'remove_border',
    label: 'Remove Borders',
    text: 'Eliminate visible frame borders.'
  },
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