
import React, { useState, useEffect } from 'react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isSaving?: boolean;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab, isSaving }) => {
  const [zoom, setZoom] = useState(() => {
    const saved = localStorage.getItem('app_zoom_level');
    return saved ? parseFloat(saved) : 1;
  });

  useEffect(() => {
    localStorage.setItem('app_zoom_level', zoom.toString());
  }, [zoom]);

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.1, 1.5));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.1, 0.5));
  const handleZoomReset = () => setZoom(1);

  const tabs = [
    { id: 'dashboard', icon: 'fa-chart-pie', label: 'Dashboard' },
    { id: 'utilization', icon: 'fa-chart-column', label: 'Utilization' },
    { id: 'planner', icon: 'fa-calendar-days', label: 'Capacity Matrix' },
    { id: 'sow-report', icon: 'fa-file-invoice-dollar', label: 'SOW/PO Report' },
    { id: 'resources', icon: 'fa-users', label: 'Team Members' },
    { id: 'projects', icon: 'fa-diagram-project', label: 'Projects' },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 transition-all duration-300" style={{ zoom: zoom }}>
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white fixed h-full z-20 transition-transform -translate-x-full md:translate-x-0">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
              <i className="fa-solid fa-briefcase text-white text-xl"></i>
            </div>
            <h1 className="font-bold text-lg leading-tight">PM capacity<br/><span className="text-indigo-400">2026 Planner</span></h1>
          </div>

          <nav className="space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <i className={`fa-solid ${tab.icon} w-5`}></i>
                <span className="font-medium text-sm">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center overflow-hidden">
              <img src="https://picsum.photos/seed/pm/100" alt="PM" />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate">Lead Project Manager</p>
              <p className="text-xs text-slate-400 truncate text-emerald-400">Online</p>
            </div>
          </div>
          <button className="w-full text-xs text-slate-500 hover:text-white transition-colors">
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 transition-all">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-bold text-slate-800 capitalize">
              {activeTab.replace('-', ' ')}
            </h2>
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all duration-500 ${isSaving ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
              <i className={`fa-solid ${isSaving ? 'fa-spinner animate-spin' : 'fa-cloud-arrow-up'}`}></i>
              {isSaving ? 'Saving' : 'Synced'}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Zoom Controls */}
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 mr-2">
              <button 
                onClick={handleZoomOut}
                title="Zoom Out"
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all"
              >
                <i className="fa-solid fa-minus text-xs"></i>
              </button>
              <button 
                onClick={handleZoomReset}
                title="Reset Zoom (100%)"
                className="px-2 h-8 flex items-center justify-center text-[10px] font-black text-slate-500 hover:text-indigo-600 hover:bg-white rounded-lg transition-all uppercase tracking-tighter"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button 
                onClick={handleZoomIn}
                title="Zoom In"
                className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all"
              >
                <i className="fa-solid fa-plus text-xs"></i>
              </button>
            </div>

            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-slate-500 uppercase">Current Year</p>
              <p className="text-sm font-bold text-slate-900">2026 Fiscal</p>
            </div>
            <div className="w-px h-8 bg-slate-200 mx-2"></div>
            <button className="relative p-2 text-slate-400 hover:text-indigo-600 transition-colors">
              <i className="fa-solid fa-bell text-xl"></i>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
          </div>
        </header>
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
