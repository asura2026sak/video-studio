import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Copy, Trash2, Check, X } from 'lucide-react';

interface ConsoleLogPopoverProps {
  logs: string[];
  isProcessing: boolean;
  onClearLogs: () => void;
}

export default function ConsoleLogPopover({ logs, isProcessing, onClearLogs }: ConsoleLogPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of logs on new entry
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, isOpen]);

  // Handle click outside to close popover
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleCopyLogs = () => {
    navigator.clipboard.writeText(logs.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const parseLogLine = (log: string) => {
    // Expected format: "[12:34:56] [TAG] Message content"
    const regex = /^\[([\d:]+)\]\s+\[([^\]]+)\]\s+(.*)$/;
    const match = log.match(regex);

    if (match) {
      const [_, timestamp, tag, message] = match;
      let tagStyle = 'bg-gray-100 text-gray-600';
      
      const upperTag = tag.toUpperCase();
      if (upperTag.includes('SUCCESS') || upperTag.includes('REAL-TIME')) {
        tagStyle = 'bg-emerald-50 text-emerald-700 border border-emerald-100';
      } else if (upperTag.includes('ERROR') || upperTag.includes('FAILED')) {
        tagStyle = 'bg-rose-50 text-rose-700 border border-rose-100';
      } else if (upperTag.includes('WARN') || upperTag.includes('OPTIMIZATION')) {
        tagStyle = 'bg-amber-50 text-amber-700 border border-amber-100';
      } else if (upperTag.includes('SYSTEM') || upperTag.includes('QUEUE') || upperTag.includes('TRANSCODE') || upperTag.includes('BOOKENDS')) {
        tagStyle = 'bg-indigo-50 text-indigo-700 border border-indigo-100';
      }

      return (
        <div className="flex items-start space-x-2 py-1 border-b border-gray-50/50 last:border-0 hover:bg-slate-50/50 transition duration-75">
          <span className="text-gray-400 select-none flex-shrink-0 text-[10px] pt-0.5">{timestamp}</span>
          <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold tracking-wider uppercase flex-shrink-0 ${tagStyle}`}>
            {tag}
          </span>
          <span className="text-gray-700 break-words leading-relaxed">{message}</span>
        </div>
      );
    }

    // Fallback if formatting doesn't match
    return <div className="py-1 text-gray-600">{log}</div>;
  };

  return (
    <div className="relative" ref={popoverRef}>
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-all duration-150 relative ${
          isOpen
            ? 'bg-slate-100 border-slate-300 text-slate-800 shadow-sm'
            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-800'
        }`}
        title="View system processing logs"
      >
        <div className="relative">
          <Terminal className={`w-4 h-4 ${isProcessing ? 'text-indigo-600' : 'text-slate-500'}`} />
          {isProcessing && (
            <span className="absolute -top-1.5 -right-1.5 w-2 h-2 bg-indigo-600 rounded-full animate-ping" />
          )}
        </div>
        <span className="hidden sm:inline">System Logs</span>
        {logs.length > 0 && (
          <span className="ml-1 px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold">
            {logs.length}
          </span>
        )}
      </button>

      {/* Popover Card */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-slate-200/80 overflow-hidden z-50 flex flex-col h-[400px]">
          {/* Popover Header */}
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between select-none">
            <div className="flex items-center space-x-2">
              <Terminal className="w-4 h-4 text-slate-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">System Processing Logs</h3>
            </div>
            
            <div className="flex items-center space-x-1.5">
              {/* Copy logs */}
              <button
                onClick={handleCopyLogs}
                disabled={logs.length === 0}
                className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-md disabled:opacity-40 transition"
                title="Copy all logs to clipboard"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>

              {/* Clear logs */}
              <button
                onClick={onClearLogs}
                disabled={logs.length === 0}
                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md disabled:opacity-40 transition"
                title="Clear logs"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              {/* Divider */}
              <span className="w-[1px] h-4 bg-slate-200" />

              {/* Close */}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Logs scrollable container */}
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 font-mono text-[11px] leading-relaxed bg-slate-50/30 scrollbar-thin scrollbar-thumb-slate-200"
          >
            {logs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 space-y-2 select-none">
                <Terminal className="w-8 h-8 text-slate-200 stroke-[1.5]" />
                <div>
                  <p className="font-semibold text-xs text-slate-500">No logs generated yet</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Start batch rendering to see processes</p>
                </div>
              </div>
            ) : (
              <div className="space-y-0.5">
                {logs.map((log, index) => (
                  <div key={index}>
                    {parseLogLine(log)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
