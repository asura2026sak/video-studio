import React, { useRef, useState, useEffect } from 'react';
import { 
  Upload, 
  Trash2, 
  Video, 
  Sparkles, 
  Layers, 
  Volume2, 
  Sun,
  Eye,
  Type,
  Music,
  Play,
  Pause,
  ArrowUp,
  ArrowDown,
  Plus
} from 'lucide-react';
import { VideoEditorSettings, ActiveTab, BatchItem, RESIZE_PRESETS, AudioTrack } from '../types';

interface ConfigPanelProps {
  activeTab: ActiveTab;
  settings: VideoEditorSettings;
  setSettings: React.Dispatch<React.SetStateAction<VideoEditorSettings>>;
}

const PRESET_DESCRIPTIONS: Record<string, string> = {
  "Full HD 1080p (1920×1080)": "Ideal for standard high-definition widescreen video formats.",
  "2K Quad HD (2560×1440)": "Perfect for crisp, clear display profiles and intermediate master renders.",
  "4K Ultra HD (3840×2160)": "Provides top-tier ultra-high-definition output configurations.",
};

export default function ConfigPanel({
  activeTab,
  settings,
  setSettings
}: ConfigPanelProps) {
  const watermarkInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const togglePreviewTrack = (track: AudioTrack) => {
    if (playingTrackId === track.id) {
      previewAudioRef.current?.pause();
      setPlayingTrackId(null);
    } else {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      previewAudioRef.current = new Audio(track.url);
      previewAudioRef.current.play().catch(() => {});
      setPlayingTrackId(track.id);
      previewAudioRef.current.onended = () => {
        setPlayingTrackId(null);
      };
    }
  };

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
    };
  }, [activeTab]);

  const syncAudioSettings = (
    tracks: AudioTrack[],
    mode: 'single' | 'sequential',
    activeId: string | null
  ) => {
    const isSequential = mode === 'sequential';
    const activeTrack = tracks.find(t => t.id === activeId) || (tracks.length > 0 ? tracks[0] : null);
    const finalActiveId = activeTrack ? activeTrack.id : null;

    let totalDuration = 0;
    if (isSequential) {
      totalDuration = tracks.reduce((sum, t) => sum + t.duration, 0);
    } else {
      totalDuration = activeTrack ? activeTrack.duration : 0;
    }

    setSettings(prev => ({
      ...prev,
      videosong: {
        ...prev.videosong,
        enabled: true,
        tracks: tracks,
        mode: mode,
        activeTrackId: finalActiveId,
        audioFile: activeTrack ? activeTrack.file : null,
        audioUrl: isSequential ? (tracks.length > 0 ? tracks[0].url : null) : (activeTrack ? activeTrack.url : null),
        audioName: isSequential 
          ? `Playlist (${tracks.length} track${tracks.length > 1 ? 's' : ''})` 
          : (activeTrack ? activeTrack.name : null),
        duration: totalDuration
      }
    }));
  };

  const handlePresetChange = (presetName: string) => {
    const dims = RESIZE_PRESETS[presetName];
    setSettings(prev => ({
      ...prev,
      resize: {
        ...prev.resize,
        preset: presetName,
        enabled: dims !== null ? true : prev.resize.enabled,
        width: dims ? dims.w : prev.resize.width,
        height: dims ? dims.h : prev.resize.height,
      }
    }));
  };

  const handleWatermarkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setSettings(prev => ({
        ...prev,
        watermark: {
          ...prev.watermark,
          enabled: true,
          image: url,
          fileName: file.name
        }
      }));
    }
  };

  const triggerWatermarkUpload = () => {
    watermarkInputRef.current?.click();
  };

  const removeWatermark = () => {
    setSettings(prev => ({
      ...prev,
      watermark: {
        ...prev.watermark,
        image: null,
        fileName: null
      }
    }));
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col h-full min-h-[420px]">
      {/* Tab: Resize, Crop & Format */}
      {activeTab === 'resize' && (
        <div className="space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight font-display">Dimensions & Aspect Ratio</h2>
            <p className="text-xs text-slate-500 mt-0.5">Scale or fit video frames onto professional social specifications.</p>
          </div>

          <label className="flex items-center space-x-2.5 p-3.5 bg-slate-50/60 rounded-xl border border-slate-100 cursor-pointer transition-colors hover:bg-slate-50">
            <input 
              type="checkbox"
              checked={settings.resize.enabled}
              onChange={(e) => setSettings(prev => ({
                ...prev,
                resize: { ...prev.resize, enabled: e.target.checked }
              }))}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-700">Enable Frame Resize & Crop Overlay</span>
          </label>

          <div className={`space-y-4 transition-opacity duration-200 ${!settings.resize.enabled ? 'opacity-40 pointer-events-none' : ''}`}>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-mono">Specifications Preset</label>
              <select 
                value={settings.resize.preset}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="w-full bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 font-semibold transition outline-none shadow-sm cursor-pointer"
              >
                {Object.keys(RESIZE_PRESETS).map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              {PRESET_DESCRIPTIONS[settings.resize.preset] && (
                <p className="mt-2 text-[11px] text-indigo-600 font-semibold bg-indigo-50/40 p-2.5 rounded-xl border border-indigo-100/40 leading-relaxed">
                  {PRESET_DESCRIPTIONS[settings.resize.preset]}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-mono">Width (px)</label>
                <input 
                  type="number"
                  value={settings.resize.width}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    resize: { ...prev.resize, width: parseInt(e.target.value) || 1080 }
                  }))}
                  className="w-full bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 font-semibold transition outline-none shadow-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-mono">Height (px)</label>
                <input 
                  type="number"
                  value={settings.resize.height}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    resize: { ...prev.resize, height: parseInt(e.target.value) || 1920 }
                  }))}
                  className="w-full bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 font-semibold transition outline-none shadow-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-mono">Fit Mode</label>
              <select 
                value={settings.resize.mode}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  resize: { ...prev.resize, mode: e.target.value as 'fit_crop' | 'stretch' }
                }))}
                className="w-full bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 font-semibold transition outline-none shadow-sm cursor-pointer"
              >
                <option value="fit_crop">Fit Crop (Center crop, preserve quality)</option>
                <option value="stretch">Stretch (Force fit bounding box)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-mono">Output Format Wrapper</label>
              <select 
                value={settings.resize.format}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  resize: { ...prev.resize, format: e.target.value as 'mp4' | 'mov' | 'mkv' | 'avi' }
                }))}
                className="w-full bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 font-semibold transition outline-none shadow-sm cursor-pointer"
              >
                <option value="mp4">MP4 (.mp4 Container)</option>
                <option value="mov">MOV (QuickTime Movie)</option>
                <option value="mkv">MKV (Matroska Wrapper)</option>
                <option value="avi">AVI (Audio Video Interleave)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Watermark */}
      {activeTab === 'watermark' && (
        <div className="space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight font-display">Watermark Logo Overlay</h2>
            <p className="text-xs text-slate-500 mt-0.5">Overlay branding labels or company logo files.</p>
          </div>

          <label className="flex items-center space-x-2.5 p-3.5 bg-slate-50/60 rounded-xl border border-slate-100 cursor-pointer transition-colors hover:bg-slate-50">
            <input 
              type="checkbox"
              checked={settings.watermark.enabled}
              onChange={(e) => setSettings(prev => ({
                ...prev,
                watermark: { ...prev.watermark, enabled: e.target.checked }
              }))}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-700">Enable Watermark Overlay</span>
          </label>

          <div className={`space-y-4 transition-opacity duration-200 ${!settings.watermark.enabled ? 'opacity-40 pointer-events-none' : ''}`}>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-mono">Branding Image Source</label>
              <input 
                ref={watermarkInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleWatermarkUpload}
              />
              {settings.watermark.image ? (
                <div className="flex items-center justify-between p-3.5 bg-indigo-50/40 border border-indigo-100 rounded-xl text-xs">
                  <div className="flex items-center space-x-2.5 truncate">
                    <Layers className="w-4 h-4 text-indigo-500" />
                    <span className="font-bold text-slate-700 truncate">{settings.watermark.fileName}</span>
                  </div>
                  <button 
                    onClick={removeWatermark}
                    className="text-red-500 hover:text-red-700 font-bold text-[10px] uppercase tracking-wider cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={triggerWatermarkUpload}
                  className="w-full border-2 border-dashed border-slate-200 hover:border-slate-300 p-4 text-center rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 transition cursor-pointer bg-slate-50/30"
                >
                  Browse Logo PNG/JPG
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-mono">Anchor Position</label>
              <select 
                value={settings.watermark.position}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  watermark: { ...prev.watermark, position: e.target.value as any }
                }))}
                className="w-full bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-2.5 text-xs text-slate-700 focus:indigo-500 focus:ring-2 focus:ring-indigo-100 font-semibold transition outline-none shadow-sm cursor-pointer"
              >
                <option value="Bottom-right">Bottom Right Corner</option>
                <option value="Bottom-left">Bottom Left Corner</option>
                <option value="Top-right">Top Right Corner</option>
                <option value="Top-left">Top Left Corner</option>
                <option value="Center">Center Screen</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Logo Scale</label>
                <span className="text-[11px] font-semibold text-indigo-600 font-mono">{(settings.watermark.scale * 100).toFixed(0)}%</span>
              </div>
              <input 
                type="range"
                min="0.05"
                max="0.5"
                step="0.01"
                value={settings.watermark.scale}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  watermark: { ...prev.watermark, scale: parseFloat(e.target.value) }
                }))}
                className="w-full accent-indigo-600 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Opacity Level</label>
                <span className="text-[11px] font-semibold text-indigo-600 font-mono">{(settings.watermark.opacity * 100).toFixed(0)}%</span>
              </div>
              <input 
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={settings.watermark.opacity}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  watermark: { ...prev.watermark, opacity: parseFloat(e.target.value) }
                }))}
                className="w-full accent-indigo-600"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab: Intro / Outro / Captions */}
      {activeTab === 'bookends' && (
        <div className="space-y-5">
          <div>
            <h2 className="text-base font-semibold text-gray-900 tracking-tight">Clips & Text Captions</h2>
            <p className="text-xs text-gray-500 mt-0.5">Burn intro slides, end card segments, and subtitle phrases.</p>
          </div>

          <div className="bg-gray-50/60 p-4 border border-gray-100 rounded-xl space-y-3.5">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center space-x-1.5">
              <Eye className="w-4 h-4 text-indigo-500" />
              <span>Bookend segments</span>
            </h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input 
                    type="checkbox"
                    checked={settings.bookends.introEnabled}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      bookends: { ...prev.bookends, introEnabled: e.target.checked }
                    }))}
                    className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-xs text-gray-700">Add Pre-pended Intro Clip (Mute Segment)</span>
                </label>
                {settings.bookends.introEnabled && (
                  <div className="pl-6.5 space-y-2">
                    <input 
                      type="file" 
                      accept="video/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setSettings(prev => ({
                            ...prev,
                            bookends: {
                              ...prev.bookends,
                              introFile: URL.createObjectURL(file),
                              introName: file.name
                            }
                          }));
                        }
                      }}
                      className="hidden"
                      id="intro-upload"
                    />
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => document.getElementById('intro-upload')?.click()}
                        className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-[11px] font-medium text-gray-600 transition"
                      >
                        {settings.bookends.introName ? 'Change Video' : 'Upload Intro Video'}
                      </button>
                      {settings.bookends.introName && (
                        <span className="text-xs text-gray-500 truncate max-w-[180px]">{settings.bookends.introName}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input 
                    type="checkbox"
                    checked={settings.bookends.outroEnabled}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      bookends: { ...prev.bookends, outroEnabled: e.target.checked }
                    }))}
                    className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-xs text-gray-700">Add Post-pended Outro Clip (Credits Segment)</span>
                </label>
                {settings.bookends.outroEnabled && (
                  <div className="pl-6.5 space-y-2">
                    <input 
                      type="file" 
                      accept="video/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setSettings(prev => ({
                            ...prev,
                            bookends: {
                              ...prev.bookends,
                              outroFile: URL.createObjectURL(file),
                              outroName: file.name
                            }
                          }));
                        }
                      }}
                      className="hidden"
                      id="outro-upload"
                    />
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => document.getElementById('outro-upload')?.click()}
                        className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-[11px] font-medium text-gray-600 transition"
                      >
                        {settings.bookends.outroName ? 'Change Video' : 'Upload Outro Video'}
                      </button>
                      {settings.bookends.outroName && (
                        <span className="text-xs text-gray-500 truncate max-w-[180px]">{settings.bookends.outroName}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-gray-50 pt-4 space-y-4">
            <label className="flex items-center space-x-2.5 p-3 bg-gray-50/60 rounded-xl border border-gray-100 cursor-pointer">
              <input 
                type="checkbox"
                checked={settings.bookends.captionEnabled}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  bookends: { ...prev.bookends, captionEnabled: e.target.checked }
                }))}
                className="w-4 h-4 rounded border-gray-300 text-indigo-600"
              />
              <span className="text-xs font-semibold text-gray-700 flex items-center space-x-1.5">
                <Type className="w-4 h-4 text-indigo-500" />
                <span>Burn In Text Caption Overlay</span>
              </span>
            </label>

            <div className={`space-y-4 ${!settings.bookends.captionEnabled ? 'opacity-40 pointer-events-none' : ''}`}>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Caption Text Phrase</label>
                <input 
                  type="text"
                  placeholder="Type subtitle caption text here..."
                  value={settings.bookends.captionText}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    bookends: { ...prev.bookends, captionText: e.target.value }
                  }))}
                  className="w-full bg-white border border-gray-200 rounded-lg p-2.5 text-xs text-gray-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Font Scale Size</label>
                  <input 
                    type="number"
                    min="10"
                    max="150"
                    value={settings.bookends.captionSize}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      bookends: { ...prev.bookends, captionSize: parseInt(e.target.value) || 30 }
                    }))}
                    className="w-full bg-white border border-gray-200 rounded-lg p-2.5 text-xs text-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Screen Alignment</label>
                  <select 
                    value={settings.bookends.captionPosition}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      bookends: { ...prev.bookends, captionPosition: e.target.value as any }
                    }))}
                    className="w-full bg-white border border-gray-200 rounded-lg p-2.5 text-xs text-gray-700 focus:border-indigo-500"
                  >
                    <option value="bottom">Lower (Bottom Area)</option>
                    <option value="center">Middle (Center Frame)</option>
                    <option value="top">Upper (Top Area)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Volume & Brightness */}
      {activeTab === 'adjust' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-base font-semibold text-gray-900 tracking-tight">Audio & Visual Adjustments</h2>
            <p className="text-xs text-gray-500 mt-0.5">Control gain multipliers and color filters sequentially.</p>
          </div>

          <div className="space-y-5">
            <div className="bg-gray-50/60 p-4 border border-gray-100 rounded-xl">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold text-gray-700 flex items-center space-x-1.5">
                  <Volume2 className="w-4 h-4 text-indigo-500" />
                  <span>Audio Gain Multiplier</span>
                </span>
                <span className="text-xs font-bold text-indigo-600 font-mono">{settings.adjust.volume.toFixed(2)}x</span>
              </div>
              <input 
                type="range"
                min="0.0"
                max="3.0"
                step="0.05"
                value={settings.adjust.volume}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  adjust: { ...prev.adjust, volume: parseFloat(e.target.value) }
                }))}
                className="w-full accent-indigo-600"
              />
              <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                <span>Mute (0x)</span>
                <span>Default (1x)</span>
                <span>Max Loudness (3x)</span>
              </div>
            </div>

            <div className="bg-gray-50/60 p-4 border border-gray-100 rounded-xl">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold text-gray-700 flex items-center space-x-1.5">
                  <Sun className="w-4 h-4 text-indigo-500" />
                  <span>Brightness Exposure</span>
                </span>
                <span className="text-xs font-bold text-indigo-600 font-mono">{settings.adjust.brightness.toFixed(2)}x</span>
              </div>
              <input 
                type="range"
                min="0.2"
                max="3.0"
                step="0.05"
                value={settings.adjust.brightness}
                onChange={(e) => setSettings(prev => ({
                  ...prev,
                  adjust: { ...prev.adjust, brightness: parseFloat(e.target.value) }
                }))}
                className="w-full accent-indigo-600"
              />
              <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                <span>Dark Exposure (0.2x)</span>
                <span>Standard (1.0x)</span>
                <span>High Exposure (3.0x)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Create Video Song / Audio Waveform */}
      {activeTab === 'videosong' && (
        <div className="space-y-5">
          <div>
            <h2 className="text-base font-semibold text-gray-900 tracking-tight flex items-center space-x-1.5">
              <Music className="w-5 h-5 text-indigo-600" />
              <span>Create Video Song / Audio Waveform</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">Layer reactive audio wave visualizers and single or multiple sequential music tracks on top of your video.</p>
          </div>

          <label className="flex items-center space-x-2.5 p-3 bg-gray-50/60 rounded-xl border border-gray-100 cursor-pointer">
            <input 
              type="checkbox"
              checked={settings.videosong?.enabled || false}
              onChange={(e) => setSettings(prev => ({
                ...prev,
                videosong: { ...prev.videosong, enabled: e.target.checked }
              }))}
              className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs font-semibold text-gray-700">Enable Song Visualizer & Audio Overlay</span>
          </label>

          <div className={`space-y-4 ${!settings.videosong?.enabled ? 'opacity-40 pointer-events-none' : ''}`}>
            
            {/* Multi-Track Upload & Management Section */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide">Audio Track Playlist</label>
                {settings.videosong?.tracks && settings.videosong.tracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className="flex items-center space-x-1 text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Track</span>
                  </button>
                )}
              </div>

              <input 
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  const files = e.target.files;
                  if (files && files.length > 0) {
                    const loadedTracks: AudioTrack[] = [];
                    let processed = 0;
                    const fileArray = Array.from(files) as File[];

                    fileArray.forEach((file) => {
                      const url = URL.createObjectURL(file);
                      const audio = new Audio(url);
                      audio.onloadedmetadata = () => {
                        loadedTracks.push({
                          id: Math.random().toString(36).substring(2, 9),
                          name: file.name,
                          url: url,
                          duration: audio.duration || 0,
                          file: file
                        });
                        processed++;
                        if (processed === fileArray.length) {
                          const currentTracks = settings.videosong?.tracks || [];
                          const currentMode = settings.videosong?.mode || 'single';
                          const activeId = settings.videosong?.activeTrackId;
                          syncAudioSettings([...currentTracks, ...loadedTracks], currentMode, activeId);
                        }
                      };
                      audio.onerror = () => {
                        processed++;
                        if (processed === fileArray.length) {
                          const currentTracks = settings.videosong?.tracks || [];
                          const currentMode = settings.videosong?.mode || 'single';
                          const activeId = settings.videosong?.activeTrackId;
                          if (loadedTracks.length > 0) {
                            syncAudioSettings([...currentTracks, ...loadedTracks], currentMode, activeId);
                          }
                        }
                      };
                    });
                  }
                }}
              />

              {settings.videosong?.tracks && settings.videosong.tracks.length > 0 ? (
                <div className="space-y-3">
                  
                  {/* Playlist Mode Selector */}
                  <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-100">
                    <button
                      type="button"
                      onClick={() => syncAudioSettings(settings.videosong.tracks, 'single', settings.videosong.activeTrackId)}
                      className={`flex-1 text-center py-1.5 rounded-lg text-xs font-semibold transition ${
                        settings.videosong.mode === 'single'
                          ? 'bg-white text-gray-900 shadow-sm border border-gray-150'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Single Track Selection
                    </button>
                    <button
                      type="button"
                      onClick={() => syncAudioSettings(settings.videosong.tracks, 'sequential', settings.videosong.activeTrackId)}
                      className={`flex-1 text-center py-1.5 rounded-lg text-xs font-semibold transition ${
                        settings.videosong.mode === 'sequential'
                          ? 'bg-white text-gray-900 shadow-sm border border-gray-150'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Sequential Playlist (Merge)
                    </button>
                  </div>

                  {/* Tracks list */}
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {settings.videosong.tracks.map((track, idx) => {
                      const isPlayingPreview = playingTrackId === track.id;
                      const isTrackSelected = settings.videosong.mode === 'single' && settings.videosong.activeTrackId === track.id;

                      return (
                        <div 
                          key={track.id}
                          className={`flex items-center justify-between p-2.5 rounded-xl border text-xs transition ${
                            isTrackSelected
                              ? 'bg-indigo-50/50 border-indigo-200'
                              : 'bg-white border-gray-100 hover:border-gray-200'
                          }`}
                        >
                          <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                            {/* Play/Pause individual track preview */}
                            <button
                              type="button"
                              onClick={() => togglePreviewTrack(track)}
                              className={`p-1.5 rounded-lg transition shrink-0 ${
                                isPlayingPreview 
                                  ? 'bg-indigo-600 text-white' 
                                  : 'bg-gray-50 hover:bg-gray-100 text-gray-600'
                              }`}
                            >
                              {isPlayingPreview ? (
                                <Pause className="w-3.5 h-3.5" />
                              ) : (
                                <Play className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <div className="min-w-0 text-left">
                              <span className="font-medium text-gray-700 block truncate max-w-[160px]">{track.name}</span>
                              <span className="text-[10px] text-gray-400 font-mono block">#{idx + 1} • {Math.floor(track.duration)}s</span>
                            </div>
                          </div>

                          <div className="flex items-center space-x-1.5 shrink-0 ml-2">
                            {/* In single mode: Radio selector to choose active background music */}
                            {settings.videosong.mode === 'single' && (
                              <button
                                type="button"
                                onClick={() => syncAudioSettings(settings.videosong.tracks, 'single', track.id)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                                  isTrackSelected
                                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                }`}
                              >
                                {isTrackSelected ? 'Selected' : 'Use'}
                              </button>
                            )}

                            {/* Move up / down for ordering */}
                            {settings.videosong.mode === 'sequential' && (
                              <div className="flex flex-col">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => {
                                    const updated = [...settings.videosong.tracks];
                                    const temp = updated[idx];
                                    updated[idx] = updated[idx - 1];
                                    updated[idx - 1] = temp;
                                    syncAudioSettings(updated, 'sequential', settings.videosong.activeTrackId);
                                  }}
                                  className="text-gray-400 hover:text-gray-600 disabled:opacity-20"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === settings.videosong.tracks.length - 1}
                                  onClick={() => {
                                    const updated = [...settings.videosong.tracks];
                                    const temp = updated[idx];
                                    updated[idx] = updated[idx + 1];
                                    updated[idx + 1] = temp;
                                    syncAudioSettings(updated, 'sequential', settings.videosong.activeTrackId);
                                  }}
                                  className="text-gray-400 hover:text-gray-600 disabled:opacity-20"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}

                            {/* Delete track button */}
                            <button
                              type="button"
                              onClick={() => {
                                if (playingTrackId === track.id) {
                                  previewAudioRef.current?.pause();
                                  setPlayingTrackId(null);
                                }
                                const filtered = settings.videosong.tracks.filter(t => t.id !== track.id);
                                syncAudioSettings(filtered, settings.videosong.mode, settings.videosong.activeTrackId);
                              }}
                              className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-gray-200 hover:border-indigo-400 p-6 text-center rounded-xl text-xs font-medium text-gray-500 hover:text-indigo-600 transition bg-gray-50/30"
                >
                  <Upload className="w-5 h-5 mx-auto mb-2 text-gray-400" />
                  <span>Upload single or multiple songs</span>
                  <span className="block text-[10px] text-gray-400 mt-1">Supports MP3, WAV, FLAC, AAC</span>
                </button>
              )}
            </div>

            {/* Sync Media/Video Duration to Music Track */}
            {settings.videosong?.tracks && settings.videosong.tracks.length > 0 && (
              <label className="flex items-center space-x-2.5 p-3.5 bg-indigo-50/40 rounded-xl border border-indigo-100 cursor-pointer">
                <input 
                  type="checkbox"
                  checked={settings.videosong?.matchAudioDuration || false}
                  onChange={(e) => setSettings(prev => ({
                    ...prev,
                    videosong: { ...prev.videosong, matchAudioDuration: e.target.checked }
                  }))}
                  className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <div className="text-left">
                  <span className="text-xs font-semibold text-indigo-950 block">Match Video/Image Duration to Music</span>
                  <span className="text-[10px] text-indigo-600/80 block">
                    Output duration will match the {settings.videosong.mode === 'sequential' ? 'playlist' : 'selected track'}'s total duration ({Math.floor(settings.videosong.duration)}s)
                  </span>
                </div>
              </label>
            )}

            {/* Mute Original Video Audio */}
            <div className="flex items-center justify-between p-3.5 bg-gray-50/60 rounded-xl border border-gray-100">
              <span className="text-xs font-semibold text-gray-700 flex items-center space-x-1.5">
                <Video className="w-4 h-4 text-slate-500" />
                <span>Mute original clip audio</span>
              </span>
              <button
                type="button"
                onClick={() => setSettings(prev => ({
                  ...prev,
                  videosong: { ...prev.videosong, muteVideoAudio: !prev.videosong.muteVideoAudio }
                }))}
                className={`w-10 h-6 rounded-full p-1 transition-colors duration-200 focus:outline-none ${
                  settings.videosong?.muteVideoAudio ? 'bg-indigo-600' : 'bg-gray-200'
                }`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                  settings.videosong?.muteVideoAudio ? 'translate-x-4' : 'translate-x-0'
                }`} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
