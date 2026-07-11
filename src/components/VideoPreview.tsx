import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, Video, Sliders, VolumeX, Volume2, Sparkles, Film, Download } from 'lucide-react';
import { BatchItem, VideoEditorSettings } from '../types';

interface VideoPreviewProps {
  item: BatchItem | null;
  settings: VideoEditorSettings;
  onDownloadTrigger?: (item: BatchItem) => void;
}

export default function VideoPreview({ item, settings, onDownloadTrigger }: VideoPreviewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [previewMode, setPreviewMode] = useState<'live' | 'processed'>('live');

  // Sync volume with settings
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = Math.min(1.0, settings.adjust.volume);
    }
  }, [settings.adjust.volume]);

  const songAudioRef = useRef<HTMLAudioElement | null>(null);

  // Synchronize custom video song preview audio
  const tracks = settings.videosong?.tracks || [];
  const isSequential = settings.videosong?.mode === 'sequential' && tracks.length > 0;
  const isVideoSongActive = !!(settings.videosong?.enabled && (settings.videosong.audioUrl || tracks.length > 0));
  const totalTracksDuration = tracks.reduce((sum, t) => sum + t.duration, 0);

  // Helper to sync track and offset for sequential playback
  const syncSequentialAudioToTime = (targetTime: number) => {
    if (!songAudioRef.current || tracks.length === 0) return;
    
    // Find which track corresponds to targetTime
    let accumulated = 0;
    let targetIndex = 0;
    let localOffset = 0;
    
    const timeToFind = targetTime % (totalTracksDuration || 1);
    
    for (let i = 0; i < tracks.length; i++) {
      if (timeToFind < accumulated + tracks[i].duration) {
        targetIndex = i;
        localOffset = timeToFind - accumulated;
        break;
      }
      accumulated += tracks[i].duration;
    }
    
    // Check if we need to switch track source
    const targetUrl = tracks[targetIndex].url;
    if (songAudioRef.current.src !== targetUrl) {
      songAudioRef.current.src = targetUrl;
    }
    
    const diff = Math.abs(songAudioRef.current.currentTime - localOffset);
    if (diff > 0.3) {
      songAudioRef.current.currentTime = localOffset;
    }
  };

  useEffect(() => {
    if (isVideoSongActive) {
      let currentTrackIndex = 0;
      
      if (!songAudioRef.current) {
        songAudioRef.current = new Audio();
      }

      if (isSequential) {
        songAudioRef.current.loop = false;
        const activeTrack = tracks[currentTrackIndex];
        if (activeTrack && songAudioRef.current.src !== activeTrack.url) {
          songAudioRef.current.src = activeTrack.url;
        }

        songAudioRef.current.onended = () => {
          currentTrackIndex = (currentTrackIndex + 1) % tracks.length;
          if (songAudioRef.current) {
            songAudioRef.current.src = tracks[currentTrackIndex].url;
            if (isPlaying) {
              songAudioRef.current.play().catch(() => {});
            }
          }
        };
      } else {
        songAudioRef.current.loop = true;
        songAudioRef.current.onended = null;
        if (settings.videosong?.audioUrl && songAudioRef.current.src !== settings.videosong.audioUrl) {
          songAudioRef.current.src = settings.videosong.audioUrl;
        }
      }

      songAudioRef.current.volume = settings.adjust.volume;

      if (isPlaying) {
        songAudioRef.current.play().catch(() => {});
      } else {
        songAudioRef.current.pause();
      }
    } else {
      if (songAudioRef.current) {
        songAudioRef.current.pause();
        songAudioRef.current = null;
      }
    }

    return () => {
      if (songAudioRef.current) {
        songAudioRef.current.pause();
      }
    };
  }, [isVideoSongActive, isSequential, tracks, isPlaying, settings.adjust.volume]);

  // Synchronize currentTime for video song preview
  useEffect(() => {
    if (isVideoSongActive && songAudioRef.current) {
      if (settings.videosong?.matchAudioDuration) {
        // Audio is master.
        if (videoRef.current && videoRef.current.duration > 0) {
          let expectedVideoTime = 0;
          if (isSequential) {
            let elapsed = 0;
            const currentSrc = songAudioRef.current.src;
            const currentIdx = tracks.findIndex(t => t.url === currentSrc);
            if (currentIdx !== -1) {
              for (let i = 0; i < currentIdx; i++) {
                elapsed += tracks[i].duration;
              }
              elapsed += songAudioRef.current.currentTime;
            }
            expectedVideoTime = elapsed % videoRef.current.duration;
          } else {
            expectedVideoTime = songAudioRef.current.currentTime % videoRef.current.duration;
          }
          
          const diff = Math.abs(videoRef.current.currentTime - expectedVideoTime);
          if (diff > 0.5) {
            videoRef.current.currentTime = expectedVideoTime;
          }
        }
      } else if (videoRef.current) {
        // Video is master.
        if (isSequential) {
          syncSequentialAudioToTime(videoRef.current.currentTime);
        } else {
          const diff = Math.abs(songAudioRef.current.currentTime - videoRef.current.currentTime);
          if (diff > 0.3) {
            songAudioRef.current.currentTime = videoRef.current.currentTime % (songAudioRef.current.duration || 1);
          }
        }
      }
    }
  }, [currentTime, isVideoSongActive, isSequential, tracks, settings.videosong?.matchAudioDuration]);

  // Mute video element if video song muteVideoAudio is enabled
  useEffect(() => {
    if (videoRef.current) {
      if (isVideoSongActive && settings.videosong?.muteVideoAudio) {
        videoRef.current.muted = true;
      } else {
        videoRef.current.muted = isMuted;
      }
    }
  }, [isVideoSongActive, settings.videosong?.muteVideoAudio, isMuted]);

  // Restart video if item ID or preview mode changes
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (item?.mediaType === 'image' && previewMode === 'live') {
      const isMatchActive = settings.videosong?.enabled && settings.videosong?.matchAudioDuration && settings.videosong?.duration;
      setDuration(isMatchActive ? settings.videosong.duration : (item.duration || 5));
    } else {
      if (videoRef.current) {
        videoRef.current.load();
      }
    }
  }, [item?.id, item?.mediaType, previewMode]);

  // Maintain preview duration state dynamically
  useEffect(() => {
    if (!item) return;
    const isMatchActive = settings.videosong?.enabled && settings.videosong?.matchAudioDuration && settings.videosong?.duration;
    if (isMatchActive && previewMode === 'live') {
      setDuration(settings.videosong.duration);
    } else if (item.mediaType === 'image' && previewMode === 'live') {
      setDuration(item.duration || 5);
    } else if (videoRef.current) {
      setDuration(videoRef.current.duration || item.duration || 0);
    }
  }, [item?.id, item?.mediaType, previewMode, settings.videosong?.enabled, settings.videosong?.matchAudioDuration, settings.videosong?.duration, item?.duration]);

  // Simulated playback timer for static images
  useEffect(() => {
    if (item?.mediaType !== 'image' || !isPlaying || previewMode !== 'live') return;

    if (settings.videosong?.enabled && settings.videosong?.matchAudioDuration && songAudioRef.current) {
      let frameId: number;
      const syncTime = () => {
        if (songAudioRef.current) {
          setCurrentTime(songAudioRef.current.currentTime);
        }
        frameId = requestAnimationFrame(syncTime);
      };
      frameId = requestAnimationFrame(syncTime);
      return () => cancelAnimationFrame(frameId);
    }

    let lastTime = performance.now();
    let frameId: number;

    const tick = () => {
      const now = performance.now();
      const delta = (now - lastTime) / 1000;
      lastTime = now;

      setCurrentTime(prev => {
        const next = prev + delta;
        if (next >= duration) {
          return 0; // Loop playback
        }
        return next;
      });

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [item?.mediaType, isPlaying, duration, previewMode, settings.videosong?.enabled, settings.videosong?.matchAudioDuration]);

  // Smoothly sync currentTime to audio track if matchAudioDuration is active and playing
  useEffect(() => {
    if (!isPlaying || !isVideoSongActive || !settings.videosong?.matchAudioDuration || previewMode !== 'live') return;

    let frameId: number;
    const syncTime = () => {
      if (songAudioRef.current) {
        setCurrentTime(songAudioRef.current.currentTime);
      }
      frameId = requestAnimationFrame(syncTime);
    };
    frameId = requestAnimationFrame(syncTime);
    return () => cancelAnimationFrame(frameId);
  }, [isPlaying, isVideoSongActive, settings.videosong?.matchAudioDuration, previewMode]);

  // If item is processed, auto-default to processed preview, otherwise default to live
  useEffect(() => {
    if (item?.status === 'done' && item.processedUrl) {
      setPreviewMode('processed');
    } else {
      setPreviewMode('live');
    }
  }, [item?.status, item?.processedUrl]);

  // Keep track of settings serialization to detect actual user configuration changes
  const settingsSignature = JSON.stringify(settings);
  const prevSettingsSignature = useRef(settingsSignature);

  useEffect(() => {
    if (prevSettingsSignature.current !== settingsSignature) {
      prevSettingsSignature.current = settingsSignature;
      if (previewMode === 'processed') {
        setPreviewMode('live');
      }
      
      // Force repaint/redraw of the paused video frame when settings change
      if (videoRef.current && videoRef.current.paused) {
        const current = videoRef.current.currentTime;
        // Re-assigning or slightly shifting currentTime forces the browser to repaint/redraw the video frame
        videoRef.current.currentTime = current;
      }
    }
  }, [settingsSignature, previewMode]);

  const togglePlay = () => {
    if (item?.mediaType === 'image' && previewMode === 'live') {
      setIsPlaying(!isPlaying);
      return;
    }
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch(() => {});
    }
  };

  const toggleMute = () => {
    if (item?.mediaType === 'image' && previewMode === 'live') {
      setIsMuted(!isMuted);
      return;
    }
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      if (settings.videosong?.enabled && settings.videosong?.matchAudioDuration && songAudioRef.current) {
        setCurrentTime(songAudioRef.current.currentTime);
      } else {
        setCurrentTime(videoRef.current.currentTime);
      }
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      const isMatchActive = settings.videosong?.enabled && settings.videosong?.matchAudioDuration && settings.videosong?.duration;
      if (isMatchActive && previewMode === 'live') {
        setDuration(settings.videosong.duration);
      } else {
        setDuration(videoRef.current.duration || item?.duration || 0);
      }
    }
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (!item) {
    return (
      <div className="bg-gray-900 aspect-video rounded-2xl flex flex-col items-center justify-center border border-gray-800 p-8 shadow-inner text-center">
        <div className="w-16 h-16 rounded-full bg-gray-800/80 flex items-center justify-center text-gray-400 mb-4 animate-pulse">
          <Video className="w-8 h-8" />
        </div>
        <h3 className="text-gray-200 font-medium text-base">No Video Selected</h3>
        <p className="text-gray-500 text-sm max-w-sm mt-1.5">
          Choose a clip from the Batch Queue below or import a file to view a real-time responsive edit preview.
        </p>
      </div>
    );
  }

  // Calculate overlay styles based on watermark positions
  const getWatermarkPositionClass = () => {
    switch (settings.watermark.position) {
      case 'Top-left': return 'top-4 left-4';
      case 'Top-right': return 'top-4 right-4';
      case 'Bottom-left': return 'bottom-4 left-4';
      case 'Bottom-right': return 'bottom-4 right-4';
      case 'Center': return 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2';
      default: return 'bottom-4 right-4';
    }
  };

  const getCaptionPositionClass = () => {
    switch (settings.bookends.captionPosition) {
      case 'top': return 'top-8 left-1/2 -translate-x-1/2';
      case 'center': return 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2';
      case 'bottom': return 'bottom-8 left-1/2 -translate-x-1/2';
      default: return 'bottom-8 left-1/2 -translate-x-1/2';
    }
  };

  // Determine aspect ratio helper class for the viewport
  const getAspectRatioStyle = () => {
    if (settings.resize.enabled) {
      const ratio = settings.resize.width / settings.resize.height;
      return { aspectRatio: `${ratio}` };
    }
    return { aspectRatio: `${item.width}/${item.height}` };
  };

  const isProcessedMode = previewMode === 'processed' && item.processedUrl;

  return (
    <div className="bg-slate-950 rounded-2xl border border-slate-900 shadow-xl overflow-hidden flex flex-col h-full">
      {/* Active Header Status */}
      <div className="px-5 py-3 border-b border-slate-900 bg-slate-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0">
        <div className="flex items-center space-x-2.5 truncate max-w-full">
          <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
          <span className="text-xs font-semibold text-slate-300 truncate">{item.name}</span>
        </div>

        {/* Dynamic Mode Switcher (Live Preview vs Processed Video) */}
        {item.processedUrl && (
          <div className="flex items-center bg-slate-900 p-0.5 rounded-lg text-[11px] self-start sm:self-auto font-medium">
            <button
              onClick={() => setPreviewMode('live')}
              className={`px-2.5 py-1 rounded-md transition ${
                previewMode === 'live'
                  ? 'bg-indigo-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Live Editor
            </button>
            <button
              onClick={() => setPreviewMode('processed')}
              className={`px-2.5 py-1 rounded-md transition flex items-center space-x-1 ${
                previewMode === 'processed'
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>Transcoded Output</span>
            </button>
          </div>
        )}

        <div className="flex items-center space-x-3 text-[11px] text-slate-400 font-mono">
          <span>{item.width} x {item.height}</span>
          <span className="text-slate-700">|</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Main Video Viewport with overlays */}
      <div className="flex-1 min-h-[320px] relative flex items-center justify-center bg-black/90 p-4">
        <div 
          className="relative max-w-full max-h-[460px] shadow-2xl overflow-hidden transition-all duration-300"
          style={getAspectRatioStyle()}
        >
          {/* Main Media Element */}
          {item.mediaType === 'image' && !isProcessedMode ? (
            <img
              src={item.url}
              alt={item.name}
              className={`w-full h-full transition-all duration-150 ${
                settings.resize.enabled && settings.resize.mode === 'stretch' ? 'object-fill' : 'object-cover'
              }`}
              style={{ 
                filter: `brightness(${settings.adjust.brightness})`,
              }}
              referrerPolicy="no-referrer"
            />
          ) : (
            <video
              ref={videoRef}
              src={isProcessedMode ? item.processedUrl || item.url : item.url}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              muted={isMuted}
              playsInline
              loop
              className={`w-full h-full transition-all duration-150 ${
                settings.resize.enabled && settings.resize.mode === 'stretch' ? 'object-fill' : 'object-cover'
              }`}
              style={{ 
                filter: isProcessedMode ? 'none' : `brightness(${settings.adjust.brightness})`,
              }}
            />
          )}

          {/* Overlays are ONLY visible in live editor mode. In processed mode they are already baked in! */}
          {!isProcessedMode && (
            <>
              {/* Interactive Watermark Overlay Layer */}
              {settings.watermark.enabled && settings.watermark.image && (
                <div 
                  className={`absolute ${getWatermarkPositionClass()} pointer-events-none transition-all duration-300`}
                  style={{ 
                    width: `${settings.watermark.scale * 100}%`,
                    opacity: settings.watermark.opacity,
                  }}
                >
                  <img 
                    src={settings.watermark.image} 
                    alt="Watermark logo" 
                    className="w-full object-contain pointer-events-none drop-shadow" 
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}

              {/* Burned-in Caption Text Overlay Layer */}
              {settings.bookends.captionEnabled && settings.bookends.captionText.trim() && (
                <div 
                  className={`absolute ${getCaptionPositionClass()} pointer-events-none text-center px-4 w-full transition-all duration-300`}
                  style={{
                    fontSize: `${Math.max(12, settings.bookends.captionSize / 2)}px`,
                    textShadow: '2px 2px 0px #000, -2px -2px 0px #000, 2px -2px 0px #000, -2px 2px 0px #000, 0px 2px 4px rgba(0,0,0,0.8)'
                  }}
                >
                  <span className="text-white font-extrabold tracking-wide leading-tight">
                    {settings.bookends.captionText}
                  </span>
                </div>
              )}

              {/* Visual Crop Guides (Show which outer parts get cropped if resize is active and fit_crop is selected) */}
              {settings.resize.enabled && settings.resize.mode === 'fit_crop' && (
                <div className="absolute inset-0 border border-indigo-500/30 pointer-events-none">
                  <div className="absolute inset-0 bg-indigo-500/5 animate-pulse" />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Control Navigation Strip */}
      <div className="px-5 py-4 border-t border-slate-900 bg-slate-950/80 flex flex-col space-y-3 select-none">
        {/* Progress Bar / Timeline */}
        <div className="flex items-center space-x-3">
          <span className="text-[11px] font-mono text-slate-400 w-10">{formatTime(currentTime)}</span>
          <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden relative group cursor-pointer">
            <div 
              className="h-full bg-indigo-500 transition-all duration-100" 
              style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
            />
          </div>
          <span className="text-[11px] font-mono text-slate-400 w-10 text-right">{formatTime(duration)}</span>
        </div>

        {/* Buttons and Mute Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <button
              onClick={togglePlay}
              className="w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center transition shadow-md shadow-indigo-950/20"
            >
              {isPlaying ? <Pause className="w-4.5 h-4.5" /> : <Play className="w-4.5 h-4.5 translate-x-0.5" />}
            </button>
            <button
              onClick={toggleMute}
              className="w-9 h-9 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-300 flex items-center justify-center transition"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center space-x-4">
            {isProcessedMode ? (
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-950/50 border border-emerald-900 rounded-full text-[11px] font-medium text-emerald-300">
                  <Film className="w-3.5 h-3.5" />
                  <span>Showing Baked Output Video</span>
                </div>
                {item.processedUrl && (
                  <button 
                    onClick={() => onDownloadTrigger && onDownloadTrigger(item)}
                    className="flex items-center space-x-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full text-[11px] font-medium transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                )}
              </div>
            ) : (
              settings.resize.enabled && (
                <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900/60 rounded-full text-[11px] font-medium text-slate-300">
                  <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Crop Preview Active</span>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
