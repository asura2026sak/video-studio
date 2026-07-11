import React from 'react';
import { 
  Play, 
  Trash2, 
  Download, 
  Film, 
  Loader2, 
  CheckCircle2, 
  XCircle,
  Clock,
  RefreshCw,
  Upload,
  Image,
  Maximize,
  Sparkles
} from 'lucide-react';
import { BatchItem, VideoEditorSettings, RESIZE_PRESETS } from '../types';

const PRESET_DESCRIPTIONS: Record<string, string> = {
  "Full HD 1080p (1920×1080)": "Ideal for standard high-definition widescreen video formats.",
  "2K Quad HD (2560×1440)": "Perfect for crisp, clear display profiles and intermediate master renders.",
  "4K Ultra HD (3840×2160)": "Provides top-tier ultra-high-definition output configurations.",
};

interface BatchQueueProps {
  queue: BatchItem[];
  selectedItemId: string | null;
  onSelectItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onRetryItem?: (id: string) => void;
  onClearQueue?: () => void;
  onImportVideo?: () => void;
  onLoadSamples?: () => void;
  settings: VideoEditorSettings;
  setSettings: React.Dispatch<React.SetStateAction<VideoEditorSettings>>;
  onDownloadTrigger?: (item: BatchItem) => void;
  onDownloadAllTrigger?: (items: BatchItem[]) => void;
}

export default function BatchQueue({
  queue,
  selectedItemId,
  onSelectItem,
  onRemoveItem,
  onRetryItem,
  onClearQueue,
  onImportVideo,
  onLoadSamples,
  settings,
  setSettings,
  onDownloadTrigger,
  onDownloadAllTrigger
}: BatchQueueProps) {
  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remaining = Math.floor(secs % 60);
    return `${mins}:${remaining < 10 ? '0' : ''}${remaining}`;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm flex flex-col h-full">
      {/* Header section */}
      <div className="px-6 py-4.5 border-b border-slate-100 bg-slate-50/30 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-800 tracking-tight">Batch Editing Queue</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">Select a clip to adjust overlays and preview modifications.</p>
        </div>
        <div className="flex items-center space-x-2.5">
          {onImportVideo && (
            <button
              onClick={onImportVideo}
              className="flex items-center space-x-1.5 px-2.5 py-1 bg-white hover:bg-indigo-50/50 border border-slate-250 hover:border-indigo-200 text-slate-700 hover:text-indigo-700 text-[11px] font-bold rounded-xl transition shadow-sm cursor-pointer"
              title="Import local video or image files"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Media</span>
            </button>
          )}
          {queue.length > 0 && onClearQueue && (
            <button
              onClick={onClearQueue}
              className="text-[11px] font-bold text-red-600 hover:text-red-700 hover:bg-red-50/80 px-2.5 py-1 rounded-xl transition cursor-pointer"
              title="Clear entire queue"
            >
              Clear All
            </button>
          )}
          <div className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full text-[10px] font-extrabold tracking-wider uppercase font-mono">
            {queue.length} {queue.length === 1 ? 'Clip' : 'Clips'}
          </div>
        </div>
      </div>

      {/* Batch Resolution Option Selector Panel */}
      {queue.length > 0 && (
        <div className="border-b border-slate-100 bg-slate-50/30 select-none">
          <div className="px-6 py-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-700 tracking-wide">
                <Maximize className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>Batch Output Resolution</span>
              </div>
              {settings.resize.enabled && (
                <span className="text-[9px] font-extrabold uppercase bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded tracking-wider animate-pulse">
                  Resize Active
                </span>
              )}
            </div>
            
            <div className="flex flex-col gap-2 w-full">
              <select
                value={settings.resize.enabled ? settings.resize.preset : 'Original'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'Original') {
                    setSettings(prev => ({
                      ...prev,
                      resize: {
                        ...prev.resize,
                        enabled: false,
                        preset: 'Original'
                      }
                    }));
                  } else {
                    const dims = RESIZE_PRESETS[val];
                    setSettings(prev => ({
                      ...prev,
                      resize: {
                        ...prev.resize,
                        enabled: true,
                        preset: val,
                        width: dims ? dims.w : prev.resize.width,
                        height: dims ? dims.h : prev.resize.height
                      }
                    }));
                  }
                }}
                className="text-xs bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-3 py-2 text-slate-700 font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition w-full truncate shadow-sm cursor-pointer"
              >
                <option value="Original">Original Clip Resolution (No Resize)</option>
                {Object.keys(RESIZE_PRESETS).map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>

              {queue.some(item => item.processedUrl) && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const processed = queue.filter(item => item.processedUrl);
                    if (onDownloadAllTrigger) {
                      onDownloadAllTrigger(processed);
                    }
                  }}
                  className="flex items-center justify-center space-x-2 w-full px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold rounded-lg shadow-sm hover:shadow-md transition-all duration-200 shrink-0 cursor-pointer active:scale-95"
                  title="Download all processed videos with selected quality"
                >
                  <Download className="w-4 h-4" />
                  <span>Download All Processed ({queue.filter(item => item.processedUrl).length})</span>
                </button>
              )}
            </div>
          </div>
          {settings.resize.enabled && PRESET_DESCRIPTIONS[settings.resize.preset] && (
            <div className="px-6 pb-4 pt-0 text-[11px] text-indigo-600 font-medium leading-relaxed flex items-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span>{PRESET_DESCRIPTIONS[settings.resize.preset]}</span>
            </div>
          )}
        </div>
      )}

      {/* Queue Listing */}
      {queue.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-[260px] bg-slate-50/40 rounded-b-2xl border-t border-slate-100 select-none">
          <div className="w-12 h-12 bg-indigo-50 border border-indigo-100/50 rounded-2xl flex items-center justify-center text-indigo-500 mb-3.5 shadow-sm shadow-indigo-100">
            <Film className="w-5.5 h-5.5" />
          </div>
          <h4 className="text-xs font-bold text-gray-900 tracking-tight">Your Batch Workspace is Ready</h4>
          <p className="text-[11px] text-gray-400 max-w-xs mt-1.5 leading-relaxed">
            Import video files (MP4, MOV) or images to get started, or immediately preview with our premium sample clip.
          </p>
          <div className="flex items-center gap-2 mt-5">
            {onImportVideo && (
              <button
                onClick={onImportVideo}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold rounded-lg shadow-sm shadow-indigo-100 transition duration-150"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Media</span>
              </button>
            )}
            {onLoadSamples && (
              <button
                onClick={onLoadSamples}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-semibold rounded-lg shadow-sm transition duration-150"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Load Sample Video</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className={`flex-1 divide-y divide-gray-50 ${
          queue.length > 10 ? 'max-h-[560px] overflow-y-auto' : ''
        }`}>
          {queue.map((item) => {
            const isSelected = item.id === selectedItemId;
            return (
              <div 
                key={item.id}
                onClick={() => onSelectItem(item.id)}
                className={`flex items-center justify-between px-6 py-4.5 cursor-pointer transition-all duration-200 border-b border-slate-50 last:border-b-0 ${
                  isSelected 
                    ? 'bg-gradient-to-r from-indigo-50/40 via-indigo-50/20 to-transparent border-l-4 border-l-indigo-600' 
                    : 'hover:bg-slate-50/40 border-l-4 border-l-transparent'
                }`}
              >
                {/* Media details info */}
                <div className="flex items-center space-x-3.5 truncate flex-1 mr-4">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform ${
                    isSelected ? 'bg-indigo-100/80 text-indigo-600 scale-102 shadow-sm' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {item.mediaType === 'image' ? (
                      <Image className="w-4.5 h-4.5" />
                    ) : (
                      <Film className="w-4.5 h-4.5" />
                    )}
                  </div>
                  <div className="truncate space-y-0.5">
                    <p className={`text-xs font-bold truncate ${isSelected ? 'text-indigo-955 font-display' : 'text-slate-800'}`}>
                      {item.name}
                    </p>
                    <div className="flex items-center space-x-2 text-[10px] text-slate-400 font-mono">
                      <span className="flex items-center space-x-0.5">
                        <Clock className="w-3 h-3 text-slate-300" />
                        <span>{formatDuration(item.duration)}</span>
                      </span>
                      <span>•</span>
                      <span>{item.width}×{item.height}</span>
                      {settings.resize.enabled && (
                        <>
                          <span className="text-indigo-400 font-bold">➔</span>
                          <span className="text-indigo-600 font-bold bg-indigo-50/50 px-1 py-0.2 rounded border border-indigo-100/40">
                            {settings.resize.preset === 'Custom'
                              ? `${settings.resize.width}×${settings.resize.height}`
                              : (RESIZE_PRESETS[settings.resize.preset]
                                  ? `${RESIZE_PRESETS[settings.resize.preset]!.w}×${RESIZE_PRESETS[settings.resize.preset]!.h}`
                                  : `${settings.resize.width}×${settings.resize.height}`
                                )
                            }
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Status elements & action controls */}
                <div className="flex items-center space-x-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {/* Status Indicator Badges */}
                  {item.status === 'pending' && (
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-[10px] font-medium font-mono">
                      In Queue
                    </span>
                  )}

                  {item.status === 'processing' && (
                    <div className="flex items-center space-x-1.5 px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[10px] font-semibold font-mono animate-pulse">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>{item.progress}%</span>
                    </div>
                  )}

                  {item.status === 'done' && (
                    <div className="flex items-center space-x-1">
                      <span className="flex items-center space-x-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[10px] font-semibold font-mono">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Success</span>
                      </span>
                      {item.processedUrl && (
                        <button 
                          onClick={() => onDownloadTrigger && onDownloadTrigger(item)}
                          className="p-1 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded transition cursor-pointer"
                          title="Download Transcoded Video"
                        >
                          <Download className="w-4.5 h-4.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {item.status === 'failed' && (
                    <div className="flex items-center space-x-1">
                      <span className="flex items-center space-x-1 px-2 py-0.5 bg-red-50 text-red-700 rounded text-[10px] font-semibold font-mono">
                        <XCircle className="w-3 h-3 text-red-600" />
                        <span>Failed</span>
                      </span>
                      {onRetryItem && (
                        <button
                          onClick={() => onRetryItem(item.id)}
                          className="p-1 text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded transition"
                          title="Retry Processing Clip"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Action buttons (Delete / Play Selection) */}
                  <div className="flex items-center space-x-1 border-l border-gray-100 pl-3">
                    <button
                      onClick={() => onSelectItem(item.id)}
                      className={`p-1 rounded transition ${
                        isSelected ? 'text-indigo-600 bg-indigo-50/50' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                      }`}
                      title="Preview Clip"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onRemoveItem(item.id)}
                      className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition"
                      title="Remove Clip"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
