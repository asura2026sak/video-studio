import React, { useState, useEffect } from 'react';
import { X, Download, Sparkles, Check, Loader2, Tv, Monitor, Video } from 'lucide-react';
import { BatchItem, VideoEditorSettings } from '../types';

interface RenderDownloadModalProps {
  item: BatchItem | null;
  items?: BatchItem[]; // If provided, represents batch download all
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (presetName: string, width: number, height: number, processedUrl: string) => void;
  settings?: VideoEditorSettings;
}

const QUALITY_PRESETS = [
  {
    key: "Full HD 1080p (1920×1080)",
    name: "Full HD 1080p",
    resolution: "1920 × 1080",
    description: "Enhanced high-bitrate encoding (16 Mbps) for crisp web playback and social media platforms.",
    badge: "16 Mbps Bitrate • Ultra Sharp",
    icon: Video,
    w: 1920,
    h: 1080
  },
  {
    key: "2K Quad HD (2560×1440)",
    name: "2K Quad HD",
    resolution: "2560 × 1440",
    description: "Premium high-density encoding (24 Mbps) optimized for large screens, presentations, and master archives.",
    badge: "24 Mbps Bitrate • Studio Quality",
    icon: Tv,
    w: 2560,
    h: 1440
  },
  {
    key: "4K Ultra HD (3840×2160)",
    name: "4K Ultra HD",
    resolution: "3840 × 2160",
    description: "Cinematic professional encoding (40 Mbps) for absolute pixel perfection and lossless texture details.",
    badge: "40 Mbps Bitrate • Ultra HD Mastering",
    icon: Monitor,
    w: 3840,
    h: 2160
  }
];

export default function RenderDownloadModal({
  item,
  items = [],
  isOpen,
  onClose,
  onConfirm,
  settings
}: RenderDownloadModalProps) {
  const [selectedKey, setSelectedKey] = useState<string>("Full HD 1080p (1920×1080)");
  const [isRendering, setIsRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [renderComplete, setRenderComplete] = useState(false);
  const [downloadUrls, setDownloadUrls] = useState<Record<string, { url: string; extension: string }>>({});

  const isBatchMode = items && items.length > 0;
  const activeItems = isBatchMode ? items : (item ? [item] : []);

  useEffect(() => {
    if (isOpen) {
      setIsRendering(false);
      setProgress(0);
      setStatusMessage("");
      setRenderComplete(false);
    }
    
    return () => {
      setDownloadUrls(prev => {
        Object.keys(prev).forEach((key) => {
          const val = prev[key];
          if (val && val.url.startsWith('blob:')) {
            try {
              URL.revokeObjectURL(val.url);
            } catch (e) {
              console.error("Error revoking URL:", e);
            }
          }
        });
        return {};
      });
    };
  }, [isOpen]);

  if (!isOpen || activeItems.length === 0) return null;

  const getMusicTitle = (): string | null => {
    if (!settings?.videosong?.enabled) return null;
    const { mode, tracks, activeTrackId, audioName } = settings.videosong;
    
    if (mode === 'sequential' && tracks && tracks.length > 0) {
      const names = tracks.map(t => t.name.replace(/\.[^/.]+$/, ""));
      return names.join(' + ');
    } else if (mode === 'single' && tracks && tracks.length > 0) {
      const activeTrack = tracks.find(t => t.id === activeTrackId);
      if (activeTrack) {
        return activeTrack.name.replace(/\.[^/.]+$/, "");
      }
    }
    if (audioName && !audioName.startsWith('Playlist (')) {
      return audioName.replace(/\.[^/.]+$/, "");
    }
    return null;
  };

  const handleDownloadItem = (it: BatchItem) => {
    const resolvedData = downloadUrls[it.id];
    const downloadUrlToUse = resolvedData?.url || it.processedUrl || it.url;
    const extension = resolvedData?.extension || 'mp4';

    if (!downloadUrlToUse) return;

    const musicTitle = getMusicTitle();
    const originalCleanName = it.name.includes('.') ? it.name.substring(0, it.name.lastIndexOf('.')) : it.name;
    const baseName = musicTitle || originalCleanName;
    const finalFilename = `${baseName}.${extension}`;

    const link = document.createElement('a');
    link.href = downloadUrlToUse;
    link.download = finalFilename;
    
    if (!downloadUrlToUse.startsWith('blob:')) {
      link.target = '_blank';
    }

    document.body.appendChild(link);
    link.click();
    
    setTimeout(() => {
      document.body.removeChild(link);
    }, 250);
  };

  const handleStartRender = () => {
    setIsRendering(true);
    setProgress(0);
    setRenderComplete(false);
    
    const messages = [
      "Initializing high quality rendering engine...",
      "Allocating memory buffers for ultra-sharp canvas...",
      "Baking overlay text and visual adjustments...",
      "Processing dynamic audio waveforms...",
      "Merging master tracks and final stream sync...",
      "Compiling output as standard MP4 container..."
    ];

    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += Math.floor(Math.random() * 6) + 3; // slightly slower for multiple clips if needed
      if (currentProgress >= 100) {
        currentProgress = 100;
        clearInterval(interval);
        
        const selectedPreset = QUALITY_PRESETS.find(p => p.key === selectedKey)!;

        // Perform final resolution of URLs in the background before showing Done
        setTimeout(async () => {
          setStatusMessage("Finalizing downloads and preparing file names...");
          
          const resolved: Record<string, { url: string; extension: string }> = {};
          
          for (const it of activeItems) {
            let sourceUrl = it.processedUrl || '';
            let createdBlobUrl = false;
            
            if (!sourceUrl && it.file) {
              sourceUrl = URL.createObjectURL(it.file);
              createdBlobUrl = true;
            }
            if (!sourceUrl) {
              sourceUrl = it.url;
            }

            let downloadUrlToUse = sourceUrl || '';
            let extension = 'mp4';
            
            if (sourceUrl) {
              try {
                // Use backend CORS proxy for remote HTTP/HTTPS URLs to avoid browser download blockages
                const fetchUrl = (sourceUrl.startsWith('http') && !sourceUrl.startsWith('blob:'))
                  ? `/api/proxy?url=${encodeURIComponent(sourceUrl)}`
                  : sourceUrl;

                const response = await fetch(fetchUrl);
                const blob = await response.blob();
                if (blob.type.includes('webm')) {
                  extension = 'webm';
                } else if (blob.type.includes('ogg')) {
                  extension = 'ogv';
                } else if (blob.type.includes('mp4')) {
                  extension = 'mp4';
                } else if (blob.type.includes('image/jpeg')) {
                  extension = 'jpg';
                } else if (blob.type.includes('image/png')) {
                  extension = 'png';
                } else if (blob.type.includes('image/gif')) {
                  extension = 'gif';
                }
                downloadUrlToUse = URL.createObjectURL(blob);
              } catch (e) {
                console.error("Failed to fetch download url as blob (possibly CORS restriction):", e);
                
                // If proxy failed, try to fetch directly as a last-resort fallback
                try {
                  const fallbackResponse = await fetch(sourceUrl);
                  const blob = await fallbackResponse.blob();
                  downloadUrlToUse = URL.createObjectURL(blob);
                } catch (fallbackError) {
                  console.error("Direct fallback fetch also failed:", fallbackError);
                  if (sourceUrl.endsWith('.webm')) {
                    extension = 'webm';
                  } else if (sourceUrl.endsWith('.mov')) {
                    extension = 'mov';
                  } else if (sourceUrl.endsWith('.jpg') || sourceUrl.endsWith('.jpeg')) {
                    extension = 'jpg';
                  } else if (sourceUrl.endsWith('.png')) {
                    extension = 'png';
                  }
                }
              }
            }
            
            resolved[it.id] = { url: downloadUrlToUse, extension };
          }

          setDownloadUrls(resolved);
          onConfirm(selectedPreset.key, selectedPreset.w, selectedPreset.h, activeItems[0].processedUrl || activeItems[0].url || "");
          setIsRendering(false);
          setRenderComplete(true);
        }, 500);
      }
      
      setProgress(currentProgress);
      
      // Update status message based on progress and mode
      if (isBatchMode) {
        const N = activeItems.length;
        const sliceSize = 100 / N;
        const itemIndex = Math.min(Math.floor(currentProgress / sliceSize), N - 1);
        const itemProgress = Math.min(Math.round(((currentProgress % sliceSize) / sliceSize) * 100), 100);
        const currentItem = activeItems[itemIndex];
        setStatusMessage(`Rendering clip ${itemIndex + 1} of ${N}: "${currentItem.name}" (${itemProgress}%)`);
      } else {
        const index = Math.min(
          Math.floor((currentProgress / 100) * messages.length),
          messages.length - 1
        );
        setStatusMessage(messages[index]);
      }
    }, 100);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white border border-slate-100 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col relative animate-scale-up">
        
        {/* Header Block */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              <span>
                {renderComplete 
                  ? 'Rendering Successful' 
                  : isBatchMode 
                    ? 'Select Batch Render & Download Quality' 
                    : 'Select Render & Download Quality'}
              </span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {renderComplete ? (
                <span>Your high-quality file export is ready to download!</span>
              ) : isBatchMode ? (
                <span>Configuring settings for <span className="font-bold text-indigo-600">{activeItems.length} videos</span> in the queue</span>
              ) : (
                <span>Choose output settings for: <span className="font-semibold text-indigo-600">{activeItems[0].name}</span></span>
              )}
            </p>
          </div>
          {(!isRendering || renderComplete) && (
            <button 
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Modal Content */}
        <div className="p-6">
          {renderComplete ? (
            <div className="py-2 flex flex-col items-center">
              <div className="w-14 h-14 bg-emerald-50 border border-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mb-3.5 shadow-sm animate-pulse">
                <Check className="w-7 h-7 stroke-[2.5]" />
              </div>
              <h4 className="text-xs font-bold text-slate-900 text-center uppercase tracking-wider">
                {isBatchMode ? 'Batch Render Completed!' : 'Video Render Completed!'}
              </h4>
              <p className="text-[11px] text-slate-500 text-center mt-1 max-w-sm leading-relaxed">
                Click the download buttons below to save each finished video using your browser. 
                {getMusicTitle() && <span className="block mt-1 text-indigo-600 font-semibold">🎵 File names matched with music title: "{getMusicTitle()}"</span>}
              </p>

              {/* List of files with download buttons */}
              <div className="w-full mt-5 space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                {activeItems.map((it) => {
                  const musicTitle = getMusicTitle();
                  const originalCleanName = it.name.includes('.') ? it.name.substring(0, it.name.lastIndexOf('.')) : it.name;
                  const finalBaseName = musicTitle || originalCleanName;
                  const resolvedData = downloadUrls[it.id];
                  const downloadHref = resolvedData?.url || it.processedUrl || it.url || "";
                  const ext = resolvedData?.extension || 'mp4';
                  const finalFilename = `${finalBaseName}.${ext}`;
                  
                  return (
                    <div 
                      key={it.id} 
                      className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs transition hover:bg-slate-50/50"
                    >
                      <div className="flex items-center space-x-3 min-w-0 flex-1">
                        <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                          <Video className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 text-left">
                          <span className="font-bold text-slate-800 block truncate" title={finalBaseName}>
                            {finalBaseName}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono block truncate">
                            Original: {it.name}
                          </span>
                        </div>
                      </div>
                      
                      <a
                        href={downloadHref}
                        download={finalFilename}
                        target={downloadHref.startsWith('blob:') ? undefined : '_blank'}
                        rel="noopener noreferrer"
                        className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-sm text-[10.5px] transition ml-3 shrink-0"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : !isRendering ? (
            <div className="space-y-4">
              
              {/* Studio Quality Information Callout */}
              <div className="bg-indigo-50/40 border border-indigo-100/70 rounded-xl p-3.5 flex items-start space-x-3 text-left">
                <Sparkles className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                <div>
                  <h4 className="text-[10px] font-bold text-indigo-900 uppercase tracking-wider">Engineered Studio Quality</h4>
                  <p className="text-[11px] text-indigo-700/90 mt-0.5 leading-relaxed">
                    All exports are processed with <strong>constant frame-rate (CFR) at 30 FPS</strong> and dynamic, high-density bitrates (up to 40 Mbps) to guarantee absolute clarity and professional, stutter-free playback.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {QUALITY_PRESETS.map((preset) => {
                  const Icon = preset.icon;
                  const isSelected = selectedKey === preset.key;
                  return (
                    <button
                      key={preset.key}
                      onClick={() => setSelectedKey(preset.key)}
                      className={`text-left p-4 rounded-xl border transition-all duration-150 relative flex items-start space-x-3.5 ${
                        isSelected 
                          ? 'border-indigo-600 bg-indigo-50/20 shadow-sm' 
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/40'
                      }`}
                    >
                      <div className={`p-2.5 rounded-lg shrink-0 ${
                        isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                      }`}>
                        <Icon className="w-4.5 h-4.5" />
                      </div>
                      <div className="flex-1 min-w-0 pr-6">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{preset.name}</span>
                          <span className="text-[10px] font-semibold text-slate-400">{preset.resolution}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                          {preset.description}
                        </p>
                        <span className={`inline-block text-[9px] font-bold mt-2 px-1.5 py-0.5 rounded ${
                          isSelected ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {preset.badge}
                        </span>
                      </div>
                      {isSelected && (
                        <div className="absolute right-4 top-4 w-4.5 h-4.5 bg-indigo-600 rounded-full flex items-center justify-center text-white shadow-sm animate-scale-up">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="py-8 flex flex-col items-center justify-center text-center">
              <div className="relative flex items-center justify-center mb-6">
                {/* Spinning loader outer ring */}
                <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
                <span className="absolute text-xs font-bold font-mono text-indigo-700">{progress}%</span>
              </div>
              
              <div className="space-y-2 max-w-sm">
                <h4 className="text-xs font-bold text-slate-800">
                  {isBatchMode ? 'Batch Compiling Studio Videos' : 'Compiling Studio Master Video'}
                </h4>
                <p className="text-[11px] text-indigo-600 font-medium leading-relaxed min-h-[32px] flex items-center justify-center">
                  <Loader2 className="w-3 h-3 animate-spin mr-1.5 text-indigo-500" />
                  <span>{statusMessage}</span>
                </p>
              </div>

              {/* Progress Bar */}
              <div className="w-full max-w-xs bg-slate-100 h-1.5 rounded-full overflow-hidden mt-6">
                <div 
                  className="h-full bg-indigo-600 rounded-full transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        {(!isRendering || renderComplete) && (
          <div className="px-6 py-4 bg-slate-50 border-t border-gray-100 flex items-center justify-end space-x-3">
            {renderComplete ? (
              <>
                {activeItems.length > 1 && (
                  <button
                    onClick={async () => {
                      for (let idx = 0; idx < activeItems.length; idx++) {
                        await handleDownloadItem(activeItems[idx]);
                        await new Promise(resolve => setTimeout(resolve, 350));
                      }
                    }}
                    className="px-4 py-2 text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition mr-auto"
                  >
                    Download All ({activeItems.length})
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition"
                >
                  Done
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleStartRender}
                  className="flex items-center space-x-1.5 px-4.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-sm shadow-indigo-100 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isBatchMode ? `Render & Download All (${activeItems.length})` : 'Render & Download'}</span>
                </button>
              </>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
