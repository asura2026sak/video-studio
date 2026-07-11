import React from 'react';
import { 
  Maximize, 
  Award, 
  Clapperboard, 
  Sliders, 
  Video,
  Music
} from 'lucide-react';
import { ActiveTab } from '../types';

interface SidebarProps {
  activeTab: ActiveTab | null;
  setActiveTab: (tab: ActiveTab | null) => void;
  isProcessing: boolean;
}

export default function Sidebar({ activeTab, setActiveTab, isProcessing }: SidebarProps) {
  const menuItems = [
    { id: 'resize', name: 'Resize · Crop · Format', icon: Maximize },
    { id: 'watermark', name: 'Watermark Logo', icon: Award },
    { id: 'bookends', name: 'Intro · Outro · Captions', icon: Clapperboard },
    { id: 'adjust', name: 'Volume · Brightness', icon: Sliders },
    { id: 'videosong', name: 'Create Video Song', icon: Music },
  ] as const;

  return (
    <div id="Sidebar" className="w-64 bg-white border-r border-slate-100 flex flex-col h-full shrink-0 select-none">
      {/* Brand logo header */}
      <div 
        onClick={() => setActiveTab('resize')}
        className="p-6 border-b border-slate-50 flex items-center space-x-3 cursor-pointer hover:bg-slate-50/80 transition duration-200 group"
        title="Go to Home"
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-100 group-hover:scale-105 transition-transform duration-200">
          <Video className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-bold font-display text-slate-900 tracking-tight text-base leading-none">Video Studio</h1>
          <span className="text-[10px] text-indigo-600 font-extrabold tracking-widest uppercase mt-1.5 block">BATCH BUNDLER</span>
        </div>
      </div>

      {/* Navigation section */}
      <div className="p-4 flex-1 space-y-6">
        <div>
          <span id="SidebarLabel" className="text-[10px] font-extrabold text-slate-400 tracking-widest uppercase px-3 block mb-3 font-mono">
            Configuration
          </span>
          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 text-left border ${
                    isActive
                      ? 'bg-indigo-50/60 border-indigo-100/80 text-indigo-700 shadow-sm'
                      : 'border-transparent text-slate-500 hover:bg-slate-50/80 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                  <span className="truncate">{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer status */}
      <div className="p-4 border-t border-slate-50 bg-slate-50/40">
        <div className="flex items-center space-x-2.5 px-2 py-1 bg-white border border-slate-100 rounded-xl shadow-sm">
          <div className="relative flex h-2 w-2 shrink-0">
            {isProcessing && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            )}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isProcessing ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
          </div>
          <span className="text-[11px] font-semibold text-slate-600">
            {isProcessing ? 'Processing Active Queue' : 'Engine Ready'}
          </span>
        </div>
      </div>
    </div>
  );
}
