import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Square, 
  Loader2, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle,
  Upload,
  HelpCircle,
  X
} from 'lucide-react';
import { ActiveTab, VideoEditorSettings, BatchItem } from './types';
import Sidebar from './components/Sidebar';
import VideoPreview from './components/VideoPreview';
import ConfigPanel from './components/ConfigPanel';
import BatchQueue from './components/BatchQueue';
import ConsoleLogPopover from './components/ConsoleLogPopover';
import { SAMPLE_VIDEOS } from './components/SampleVideos';
import { processVideoClientSide } from './utils/videoProcessor';
import RenderDownloadModal from './components/RenderDownloadModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab | null>('resize');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showHelp, setShowHelp] = useState(true);
  const [logs, setLogs] = useState<string[]>([]);
  const [globalProgress, setGlobalProgress] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [downloadingItem, setDownloadingItem] = useState<BatchItem | null>(null);
  const [downloadingItems, setDownloadingItems] = useState<BatchItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Initialize with empty array by default
  const [queue, setQueue] = useState<BatchItem[]>([]);

  const [settings, setSettings] = useState<VideoEditorSettings>({
    resize: {
      enabled: false,
      preset: 'Custom',
      width: 1080,
      height: 1920,
      mode: 'fit_crop',
      format: 'mp4',
    },
    watermark: {
      enabled: false,
      image: null,
      fileName: null,
      position: 'Bottom-right',
      scale: 0.15,
      opacity: 0.8,
    },
    bookends: {
      introEnabled: false,
      introFile: null,
      introName: null,
      outroEnabled: false,
      outroFile: null,
      outroName: null,
      captionEnabled: false,
      captionText: 'CHAMPION OF CREATORS',
      captionSize: 36,
      captionPosition: 'bottom',
    },
    adjust: {
      volume: 1.0,
      brightness: 1.0,
    },
    videosong: {
      enabled: false,
      audioFile: null,
      audioUrl: null,
      audioName: null,
      duration: 0,
      muteVideoAudio: true,
      matchAudioDuration: false,
      tracks: [],
      mode: 'single',
      activeTrackId: null,
    }
  });

  // Automatically select first item if present
  useEffect(() => {
    if (queue.length > 0 && !selectedItemId) {
      setSelectedItemId(queue[0].id);
    }
  }, [queue, selectedItemId]);

  const addLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${msg}`]);
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  const handleAddFiles = (files: FileList) => {
    Array.from(files).forEach((file) => {
      const url = URL.createObjectURL(file);
      const isImage = file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(file.name);

      if (isImage) {
        addLog(`[QUEUE] Loading image file "${file.name}"...`);
        const img = new Image();
        img.src = url;
        img.onload = () => {
          const item: BatchItem = {
            id: Math.random().toString(36).substring(2, 9),
            name: file.name,
            file: file,
            url: url,
            duration: 5, // Default image duration: 5s
            width: img.naturalWidth || 1920,
            height: img.naturalHeight || 1080,
            status: 'pending',
            progress: 0,
            processedUrl: null,
            error: null,
            mediaType: 'image'
          };

          setQueue(prev => {
            const containsSamples = prev.some(p => p.id.startsWith('sample-'));
            if (containsSamples) {
              return [item];
            }
            return [...prev, item];
          });

          addLog(`[QUEUE] Added image "${file.name}" (${item.width}x${item.height}) to processing queue (simulated 5s duration).`);

          setSelectedItemId(prev => {
            if (!prev || prev.startsWith('sample-')) {
              return item.id;
            }
            return prev;
          });
        };
        img.onerror = () => {
          addLog(`[QUEUE] ERROR: Image "${file.name}" failed to load.`);
        };
      } else {
        const video = document.createElement('video');
        video.src = url;
        video.muted = true;
        video.playsInline = true;

        addLog(`[QUEUE] Loading file headers for "${file.name}"...`);

        video.onloadedmetadata = () => {
          const item: BatchItem = {
            id: Math.random().toString(36).substring(2, 9),
            name: file.name,
            file: file,
            url: url,
            duration: video.duration || 10,
            width: video.videoWidth || 1920,
            height: video.videoHeight || 1080,
            status: 'pending',
            progress: 0,
            processedUrl: null,
            error: null,
            mediaType: 'video'
          };
          
          setQueue(prev => {
            // If the queue has default sample videos, clear them out and start fresh with user's video
            const containsSamples = prev.some(p => p.id.startsWith('sample-'));
            if (containsSamples) {
              return [item];
            }
            return [...prev, item];
          });

          addLog(`[QUEUE] Added clip "${file.name}" (${item.width}x${item.height}) to processing queue.`);
          
          setSelectedItemId(prev => {
            if (!prev || prev.startsWith('sample-')) {
              return item.id;
            }
            return prev;
          });
        };

        video.onerror = () => {
          addLog(`[QUEUE] ERROR: File "${file.name}" failed load tests. Unsupported codec.`);
        };
      }
    });
  };

  const handleRemoveItem = (id: string) => {
    setQueue(prev => {
      const filtered = prev.filter(item => item.id !== id);
      if (selectedItemId === id) {
        setSelectedItemId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
    addLog(`[QUEUE] Removed clip with reference ID "${id}"`);
  };

  const handleClearQueue = () => {
    setQueue([]);
    setSelectedItemId(null);
    addLog('[QUEUE] Cleaned all entries in queue workspace.');
  };

  const handleLoadSamples = () => {
    setQueue(SAMPLE_VIDEOS);
    setSelectedItemId(SAMPLE_VIDEOS[0].id);
    addLog('[QUEUE] Loaded premium studio stock nature loops.');
  };

  const startBatchProcess = async () => {
    if (queue.length === 0) {
      addLog('[ERROR] Execution blocked: Queue is empty.');
      return;
    }

    setIsProcessing(true);
    setLogs([]);
    addLog('[SYSTEM] Starting Batch Video Rendering Queue (Max 2 Parallel Workers)...');
    
    // Reset all progress values
    setQueue(prev => prev.map(item => ({
      ...item,
      status: 'pending',
      progress: 0,
      processedUrl: null,
      error: null
    })));

    const itemsToProcess = [...queue];
    let nextIndex = 0;

    const runWorker = async (): Promise<void> => {
      while (nextIndex < itemsToProcess.length) {
        const i = nextIndex++;
        const currentItem = itemsToProcess[i];

        // Update item status to processing
        setQueue(prev => prev.map(item => 
          item.id === currentItem.id 
            ? { ...item, status: 'processing' } 
            : item
        ));

        addLog(`[SYSTEM] [Worker] Started rendering [${i + 1}/${itemsToProcess.length}]: "${currentItem.name}"`);

        try {
          const resultUrl = await processVideoClientSide(
            currentItem,
            settings,
            (msg) => addLog(`[${currentItem.name}] ${msg}`),
            (progress) => {
              // Update item progress
              setQueue(prev => {
                const updated = prev.map(item => 
                  item.id === currentItem.id 
                    ? { ...item, progress } 
                    : item
                );
                // Calculate global progress dynamically
                const totalProgressSum = updated.reduce((sum, item) => {
                  if (item.status === 'done') return sum + 100;
                  return sum + (item.progress || 0);
                }, 0);
                const overall = Math.round(totalProgressSum / updated.length);
                setGlobalProgress(overall);
                return updated;
              });
            }
          );

          // Update item status to done
          setQueue(prev => {
            const updated = prev.map(item => 
              item.id === currentItem.id 
                ? { ...item, status: 'done', progress: 100, processedUrl: resultUrl } 
                : item
            );
            // Recalculate global progress
            const totalProgressSum = updated.reduce((sum, item) => {
              if (item.status === 'done') return sum + 100;
              return sum + (item.progress || 0);
            }, 0);
            const overall = Math.round(totalProgressSum / updated.length);
            setGlobalProgress(overall);
            return updated;
          });
          
          addLog(`[SUCCESS] Finished processing [${i + 1}/${itemsToProcess.length}]: "${currentItem.name}"`);

        } catch (error: any) {
          addLog(`[ERROR] Failed processing "${currentItem.name}": ${error.message || error}`);
          setQueue(prev => prev.map(item => 
            item.id === currentItem.id 
              ? { ...item, status: 'failed', error: error.message || 'Processing error' } 
              : item
          ));
        }
      }
    };

    // Spawn up to 2 parallel workers with a staggered 10-second delay for the second thread
    const workerPromises: Promise<void>[] = [];
    const maxConcurrency = Math.min(2, queue.length);
    for (let w = 0; w < maxConcurrency; w++) {
      if (w > 0) {
        addLog(`[SYSTEM] Staggering active threads: Waiting 10 seconds before launching worker thread #${w + 1}...`);
        await new Promise(resolve => setTimeout(resolve, 10000));
      }
      workerPromises.push(runWorker());
    }

    await Promise.all(workerPromises);

    setGlobalProgress(100);
    setIsProcessing(false);
    addLog('[SYSTEM] Batch execution completed. Ready to export.');
  };

  const handleRetryItem = async (id: string) => {
    const currentItem = queue.find(item => item.id === id);
    if (!currentItem) return;

    addLog(`[SYSTEM] Retrying clip: "${currentItem.name}"...`);
    
    // Update item status to processing
    setQueue(prev => prev.map(item => 
      item.id === id 
        ? { ...item, status: 'processing', progress: 0, error: null } 
        : item
    ));

    try {
      const resultUrl = await processVideoClientSide(
        currentItem,
        settings,
        (msg) => addLog(`[RETRY - ${currentItem.name}] ${msg}`),
        (progress) => {
          setQueue(prev => prev.map(item => 
            item.id === id 
              ? { ...item, progress } 
              : item
          ));
        }
      );

      // Update item status to done
      setQueue(prev => prev.map(item => 
        item.id === id 
          ? { ...item, status: 'done', progress: 100, processedUrl: resultUrl } 
          : item
      ));
      
      addLog(`[SUCCESS] Finished retrying: "${currentItem.name}"`);

    } catch (error: any) {
      addLog(`[ERROR] Retry failed for "${currentItem.name}": ${error.message || error}`);
      setQueue(prev => prev.map(item => 
        item.id === id 
          ? { ...item, status: 'failed', error: error.message || 'Processing error' } 
          : item
      ));
    }
  };

  const stopBatchProcess = () => {
    // MediaRecorder and processing is client-based; we reload current queue item and reset states
    setIsProcessing(false);
    addLog('[SYSTEM] Batch rendering canceled by operator.');
    setQueue(prev => prev.map(item => 
      item.status === 'processing' 
        ? { ...item, status: 'pending', progress: 0 } 
        : item
    ));
  };

  const selectedItem = queue.find(item => item.id === selectedItemId) || null;

  return (
    <div className="flex h-screen bg-slate-50 text-gray-800 overflow-hidden font-sans">
      
      {/* Sidebar Section */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isProcessing={isProcessing} 
      />

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* Header Action Strip */}
        <header id="HeaderBar" className="h-16 bg-white border-b border-slate-100 flex items-center justify-between px-8 shrink-0 select-none">
          <div className="flex items-center space-x-4">
            <h2 id="HeaderTitle" className="font-bold font-display text-slate-900 tracking-tight text-sm">
              Video Studio <span className="text-indigo-600 font-extrabold font-mono text-xs px-1.5 py-0.5 bg-indigo-50 border border-indigo-100 rounded-md">PRO</span>
            </h2>
            {isProcessing && (
              <div className="flex items-center space-x-2 px-3 py-1 bg-amber-50 border border-amber-100 rounded-full text-[11px] font-semibold text-amber-700 animate-pulse">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Processing Queue...</span>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {/* Global progress meter */}
            {isProcessing && (
              <div className="w-48 space-y-1 select-none mr-2">
                <div className="flex justify-between text-[10px] text-slate-400 font-extrabold uppercase tracking-widest font-mono">
                  <span>Batch Rendering</span>
                  <span>{globalProgress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-600 to-violet-500 rounded-full transition-all duration-300"
                    style={{ width: `${globalProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Hidden Input File to Support Header Import Media */}
            <input 
              ref={fileInputRef}
              type="file" 
              multiple 
              accept="video/*,image/*" 
              className="hidden" 
              onChange={(e) => {
                if (e.target.files) handleAddFiles(e.target.files);
              }}
            />

            {/* Import Media Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center space-x-2 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 text-xs font-bold rounded-xl shadow-sm hover:shadow transition duration-150 cursor-pointer active:scale-95"
              title="Import local videos or static images"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span>Import Media</span>
            </button>

            {/* System Console Logs Popover */}
            <ConsoleLogPopover 
              logs={logs}
              isProcessing={isProcessing}
              onClearLogs={handleClearLogs}
            />

            {/* Render buttons */}
            {!isProcessing ? (
              <button
                onClick={startBatchProcess}
                disabled={queue.length === 0}
                className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:opacity-45 text-white text-xs font-bold rounded-xl shadow-sm shadow-indigo-100 hover:shadow-md hover:shadow-indigo-100/50 transition duration-150 cursor-pointer active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Batch Render</span>
              </button>
            ) : (
              <button
                onClick={stopBatchProcess}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl shadow-sm hover:shadow-md transition duration-150 cursor-pointer active:scale-95"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Cancel Processing</span>
              </button>
            )}
          </div>
        </header>

        {/* Dynamic Studio Split Layout */}
        <main className="flex-1 p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto space-y-6">
            
            {showHelp && (
              <div className="bg-gradient-to-br from-indigo-50/80 via-white to-purple-50/40 border border-indigo-100/80 rounded-2xl p-6 shadow-sm relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-5 select-none transition-all hover:shadow-md">
                <button 
                  onClick={() => setShowHelp(false)}
                  className="absolute top-4 right-4 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
                  title="Hide guide"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <div className="flex items-start space-x-5 w-full">
                  <div className="w-11 h-11 rounded-xl bg-indigo-600 flex items-center justify-center text-white shrink-0 shadow-md shadow-indigo-200">
                    <HelpCircle className="w-5.5 h-5.5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xs font-bold text-slate-900 tracking-wider uppercase">Quick Start Batch Video Guide</h3>
                    <p className="text-[11px] text-slate-500 mt-1 max-w-2xl leading-relaxed">
                      Transform your video clips and images at scale with this easy three-step workflow:
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-5 pt-4 border-t border-indigo-100/30">
                      <div className="flex items-start space-x-3">
                        <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-[10.5px] font-bold shrink-0 shadow-sm shadow-indigo-100">1</span>
                        <div className="text-[11.5px] space-y-0.5">
                          <span className="font-bold text-slate-800 block">Populate Queue</span>
                          <span className="text-slate-500 text-[11px] leading-relaxed block">Import your clips or select a pre-loaded Nature sample.</span>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-[10.5px] font-bold shrink-0 shadow-sm shadow-indigo-100">2</span>
                        <div className="text-[11.5px] space-y-0.5">
                          <span className="font-bold text-slate-800 block">Customize Settings</span>
                          <span className="text-slate-500 text-[11px] leading-relaxed block">Select any configuration tab on the left to set active overlays.</span>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-[10.5px] font-bold shrink-0 shadow-sm shadow-indigo-100">3</span>
                        <div className="text-[11.5px] space-y-0.5">
                          <span className="font-bold text-slate-800 block">Render & Export</span>
                          <span className="text-slate-500 text-[11px] leading-relaxed block">Press 'Start Batch Render' and easily download your results!</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Split Left: Configurations Panel and Listing */}
              <div className="lg:col-span-5 space-y-8">
                <BatchQueue 
                  queue={queue}
                  selectedItemId={selectedItemId}
                  onSelectItem={setSelectedItemId}
                  onRemoveItem={handleRemoveItem}
                  onRetryItem={handleRetryItem}
                  onClearQueue={handleClearQueue}
                  onImportVideo={() => fileInputRef.current?.click()}
                  onLoadSamples={handleLoadSamples}
                  settings={settings}
                  setSettings={setSettings}
                  onDownloadTrigger={setDownloadingItem}
                  onDownloadAllTrigger={setDownloadingItems}
                />
                {activeTab && (
                  <ConfigPanel 
                    activeTab={activeTab}
                    settings={settings}
                    setSettings={setSettings}
                  />
                )}
              </div>

              {/* Split Right: Video Live Preview */}
              <div className="lg:col-span-7 space-y-8">
                <VideoPreview 
                  item={selectedItem}
                  settings={settings}
                  onDownloadTrigger={setDownloadingItem}
                />
              </div>

            </div>
          </div>
        </main>

      </div>

      <RenderDownloadModal
        item={downloadingItem}
        items={downloadingItems}
        settings={settings}
        isOpen={downloadingItem !== null || downloadingItems.length > 0}
        onClose={() => {
          setDownloadingItem(null);
          setDownloadingItems([]);
        }}
        onConfirm={(presetName, width, height) => {
          if (downloadingItems.length > 0) {
            addLog(`[EXPORT] Configured batch output resolution to "${presetName}" (${width}x${height}) for all ${downloadingItems.length} videos`);
          } else if (downloadingItem) {
            addLog(`[EXPORT] Configured high-quality output render settings to "${presetName}" (${width}x${height}) for "${downloadingItem.name}"`);
          }
          setSettings(prev => ({
            ...prev,
            resize: {
              ...prev.resize,
              enabled: true,
              preset: presetName,
              width: width,
              height: height
            }
          }));
        }}
      />
    </div>
  );
}
