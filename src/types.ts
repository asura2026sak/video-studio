export interface ResizeSettings {
  enabled: boolean;
  preset: string;
  width: number;
  height: number;
  mode: 'fit_crop' | 'stretch';
  format: 'mp4' | 'mov' | 'mkv' | 'avi';
}

export interface WatermarkSettings {
  enabled: boolean;
  image: string | null; // data URL or blob URL
  fileName: string | null;
  position: 'Top-left' | 'Top-right' | 'Bottom-left' | 'Bottom-right' | 'Center';
  scale: number;
  opacity: number;
}

export interface BookendSettings {
  introEnabled: boolean;
  introFile: string | null;
  introName: string | null;
  outroEnabled: boolean;
  outroFile: string | null;
  outroName: string | null;
  captionEnabled: boolean;
  captionText: string;
  captionSize: number;
  captionPosition: 'top' | 'center' | 'bottom';
}

export interface AdjustSettings {
  volume: number;
  brightness: number;
}

export interface AudioTrack {
  id: string;
  name: string;
  url: string;
  duration: number;
  file: File | null;
}

export interface VideoSongSettings {
  enabled: boolean;
  audioFile: File | null;
  audioUrl: string | null;
  audioName: string | null;
  duration: number;
  muteVideoAudio: boolean;
  matchAudioDuration: boolean;
  tracks: AudioTrack[];
  mode: 'single' | 'sequential';
  activeTrackId: string | null;
}

export interface VideoEditorSettings {
  resize: ResizeSettings;
  watermark: WatermarkSettings;
  bookends: BookendSettings;
  adjust: AdjustSettings;
  videosong: VideoSongSettings;
}

export interface BatchItem {
  id: string;
  name: string;
  file: File | null; // null for sample videos
  url: string;
  duration: number;
  width: number;
  height: number;
  status: 'pending' | 'processing' | 'done' | 'failed';
  progress: number;
  processedUrl: string | null;
  error: string | null;
  mediaType?: 'video' | 'image';
}

export type ActiveTab = 'resize' | 'watermark' | 'bookends' | 'adjust' | 'videosong';

export const RESIZE_PRESETS: Record<string, { w: number; h: number } | null> = {
  "Custom": null,
  "Full HD 1080p (1920×1080)": { w: 1920, h: 1080 },
  "2K Quad HD (2560×1440)": { w: 2560, h: 1440 },
  "4K Ultra HD (3840×2160)": { w: 3840, h: 2160 },
  "Instagram / TikTok / Reels — 9:16 (1080×1920)": { w: 1080, h: 1920 },
  "Instagram Feed — 1:1 (1080×1080)": { w: 1080, h: 1080 },
  "Instagram Feed — 4:5 (1080×1350)": { w: 1080, h: 1350 },
  "YouTube Shorts — 9:16 (1080×1920)": { w: 1080, h: 1920 },
  "YouTube — 16:9 (1920×1080)": { w: 1920, h: 1080 },
  "Facebook Feed — 16:9 (1280×720)": { w: 1280, h: 720 },
  "Facebook Feed — 1:1 (1080×1080)": { w: 1080, h: 1080 },
  "Twitter / X — 16:9 (1280×720)": { w: 1280, h: 720 },
  "LinkedIn — 16:9 (1920×1080)": { w: 1920, h: 1080 },
  "Pinterest — 2:3 (1000×1500)": { w: 1000, h: 1500 },
};
