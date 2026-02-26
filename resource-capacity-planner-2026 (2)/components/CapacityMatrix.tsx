
import React, { useState, useMemo, useEffect } from 'react';
import { Resource, Project, Allocation, CapacitySnapshot, MonthData, LeaveRequest } from '../types';
import { YEAR } from '../constants';
import { getWorkingDaysInRange } from '../utils/capacityUtils';

interface CapacityMatrixProps {
  resources: Resource[];
  projects: Project[];
  allocations: Allocation[];
  leaves: LeaveRequest[];
  snapshots: CapacitySnapshot[];
  monthlyCapacities: MonthData[];
  onUpdateAllocation: (resId: string, mIdx: number, pId: string, hours: number) => void;
  onAddLeave: (resId: string, startDate: string, endDate: string) => void;
  onDeleteLeave: (leaveId: string) => void;
}

const CapacityMatrix: React.FC<CapacityMatrixProps> = ({ 
  resources, 
  projects, 
  allocations, 
  leaves,
  snapshots, 
  monthlyCapacities,
  onUpdateAllocation,
  onAddLeave,
  onDeleteLeave
}) => {
  const [selectedCell, setSelectedCell] = useState<{ resId: string, mIdx: number } | null>(null);
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [drawerSearch, setDrawerSearch] = useState<string>('');
  
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leavePreview, setLeavePreview] = useState<{ count: number, totalHours: number } | null>(null);

  useEffect(() => {
    if (leaveStart && leaveEnd) {
      const days = getWorkingDaysInRange(leaveStart, leaveEnd);
      setLeavePreview({
        count: days.length,
        totalHours: days.length * 8
      });
    } else {
      setLeavePreview(null);
    }
  }, [leaveStart, leaveEnd]);

  const getProjectAllocation = (resId: string, mIdx: number, pId: string) => {
    return allocations.find(a => 
      a.resourceId === resId && 
      a.monthIndex === mIdx && 
      a.projectId === pId
    )?.hours || 0;
  };

  const getCellColor = (value: number, isPercentage: boolean, isOutOfTimeline: boolean, isReleased?: boolean) => {
    if (isOutOfTimeline) return 'bg-slate-100/50 text-slate-300 border-slate-50 opacity-40';
    if (isReleased) return 'bg-slate-100 text-slate-400 border-dashed border-slate-200 opacity-60';
    if (value === 0) return 'bg-slate-50 text-slate-400';
    if (!isPercentage) return 'bg-indigo-50 text-indigo-700 border-indigo-100';
    
    if (value > 100) return 'bg-rose-100 text-rose-700 border-rose-200';
    if (value > 85) return 'bg-amber-100 text-amber-700 border-amber-200';
    return 'bg-emerald-50 text-emerald-700 border-emerald-100';
  };

  const filteredProjectsForDrawer = useMemo(() => {
    if (!drawerSearch) return projects;
    const search = drawerSearch.toLowerCase();
    return projects.filter(p => 
      p.name.toLowerCase().includes(search) || 
      p.aucCode.toLowerCase().includes(search)
    );
  }, [projects, drawerSearch]);

  const selectedProjectObj = useMemo(() => 
    projects.find(p => p.id === projectFilter),
    [projects, projectFilter]
  );

  const isMonthInProjectTimeline = (monthIdx: number, project?: Project) => {
    if (!project) return true;
    const startM = new Date(project.startDate).getMonth();
    const endM = new Date(project.endDate).getMonth();
    return monthIdx >= startM && monthIdx <= endM;
  };

  const handleApplyLeave = () => {
    if (selectedCell && leaveStart && leaveEnd) {
      onAddLeave(selectedCell.resId, leaveStart, leaveEnd);
      setLeaveStart('');
      setLeaveEnd('');
    }
  };

  const openDrawer = (resId: string, mIdx: number) => {
    setSelectedCell({ resId, mIdx });
    const monthStr = String(mIdx + 1).padStart(2, '0');
    setLeaveStart(`${YEAR}-${monthStr}-01`);
    setLeaveEnd(`${YEAR}-${monthStr}-01`);
  };

  const currentMonthLeaves = useMemo(() => {
    if (!selectedCell) return [];
    return leaves.filter(l => 
      l.resourceId === selectedCell.resId && 
      new Date(l.date).getMonth() === selectedCell.mIdx
    ).sort((a, b) => a.date.localeCompare(b.date));
  }, [leaves, selectedCell]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
            <i className="fa-solid fa-calendar-week text-xl"></i>
          </div>
          <div>
            <h3 className="font-black text-slate-800 tracking-tight">Capacity Matrix</h3>
            <p className="text-sm text-slate-500 font-medium">Manage monthly allocations and team availability.</p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
          <div className="flex items-center gap-2 flex-1">
            <select 
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="flex-1 h-11 px-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer min-w-[220px] text-sm"
            >
              <option value="all">Total Utilization % (All Projects)</option>
              <optgroup label="Allocated Hours by Project">
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name} [{p.aucCode}]</option>
                ))}
              </optgroup>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden relative">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1200px]">
            <thead>
              <tr className="bg-slate-50/80 backdrop-blur-sm border-b border-slate-200">
                <th className="p-5 font-black text-slate-500 text-[10px] uppercase tracking-widest sticky left-0 bg-slate-50/90 backdrop-blur-md z-10 w-72 shadow-[2px_0_5px_rgba(0,0,0,0.05)]">
                  Resource
                </th>
                {monthlyCapacities.map(m => (
                  <th key={m.index} className="p-4 text-center border-l border-slate-100">
                    <div className="text-sm font-black text-slate-800">{m.name.substring(0, 3)}</div>
                    <div className="text-[9px] text-slate-400 font-black uppercase tracking-tighter">{m.workingHours}h Net</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {resources.map(res => (
                <tr key={res.id} className="hover:bg-slate-50/30 transition-colors group">
                  <td className="p-4 sticky left-0 bg-white z-10 shadow-[2px_0_5px_rgba(0,0,0,0.02)] border-r border-slate-50">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img src={res.avatar} className="w-12 h-12 rounded-2xl border-2 border-white shadow-sm object-cover" alt={res.name} />
                      </div>
                      <div className="overflow-hidden">
                        <div className="font-black text-slate-800 text-sm truncate">{res.name}</div>
                        <div className="text-[10px] font-bold text-indigo-500 uppercase tracking-wide truncate">{res.role}</div>
                      </div>
                    </div>
                  </td>
                  {monthlyCapacities.map(m => {
                    const isTotalView = projectFilter === 'all';
                    const snap = snapshots.find(s => s.resourceId === res.id && s.monthIndex === m.index);
                    const isOutOfTimeline = !isTotalView && !isMonthInProjectTimeline(m.index, selectedProjectObj);
                    const isReleased = !isTotalView && selectedProjectObj && ['Canceled', 'Closed', 'Done'].includes(selectedProjectObj.status);
                    
                    const displayValue = isTotalView 
                      ? (snap?.utilization || 0) 
                      : getProjectAllocation(res.id, m.index, projectFilter);
                    
                    return (
                      <td 
                        key={m.index} 
                        className={`p-4 text-center border-l border-slate-100 cursor-pointer transition-all hover:scale-[1.02] hover:z-20 hover:shadow-lg active:scale-95 group/cell ${getCellColor(displayValue, isTotalView, isOutOfTimeline, isReleased)}`}
                        onClick={() => openDrawer(res.id, m.index)}
                      >
                        <div className="text-base font-black tracking-tight">
                          {isOutOfTimeline ? '—' : (isTotalView ? `${Math.round(displayValue)}%` : `${displayValue}h`)}
                        </div>
                        <div className="text-[9px] opacity-60 font-black uppercase tracking-tighter">
                          {isOutOfTimeline ? 'Inactive' : isReleased ? 'Released' : (isTotalView 
                            ? `${snap?.allocatedHours}h Load` 
                            : `${selectedProjectObj?.aucCode || 'N/A'}`)}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-[10px] font-black text-slate-400 uppercase tracking-widest bg-white p-5 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded-lg bg-slate-100 border border-slate-200"></div> No Work</div>
        {projectFilter === 'all' ? (
          <>
            <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded-lg bg-emerald-100 border border-emerald-200"></div> Healthy (0-85%)</div>
            <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded-lg bg-amber-100 border border-amber-200"></div> Optimal (85-100%)</div>
            <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded-lg bg-rose-100 border border-rose-200"></div> Overloaded (>100%)</div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded-lg bg-indigo-100 border border-indigo-200"></div> Active Project</div>
            <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded-lg bg-slate-200 opacity-40"></div> Outside Timeline</div>
            <div className="flex items-center gap-2"><div className="w-3.5 h-3.5 rounded-lg bg-slate-100 border-dashed border-slate-300"></div> Capacity Released</div>
          </>
        )}
      </div>
      
      {selectedCell && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex justify-end">
          <div className="bg-white w-full max-w-lg h-full shadow-2xl p-10 overflow-y-auto animate-in slide-in-from-right duration-500">
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-4">
                <img 
                  src={resources.find(r => r.id === selectedCell.resId)?.avatar} 
                  className="w-14 h-14 rounded-2xl border-2 border-slate-50 shadow-sm"
                  alt="Avatar"
                />
                <div>
                  <h3 className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">Allocation Settings</h3>
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">
                    {resources.find(r => r.id === selectedCell.resId)?.name} • {monthlyCapacities[selectedCell.mIdx].name} 2026
                  </p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setSelectedCell(null);
                  setDrawerSearch('');
                }}
                className="w-12 h-12 rounded-2xl hover:bg-slate-100 flex items-center justify-center transition-all hover:rotate-90"
              >
                <i className="fa-solid fa-times text-slate-400 text-2xl"></i>
              </button>
            </div>

            <div className="space-y-10">
              <div className="grid grid-cols-2 gap-6">
                <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-200">
                  <p className="text-[10px] uppercase font-black text-slate-400 mb-2 tracking-widest">Max Monthly Cap</p>
                  <p className="text-2xl font-black text-slate-800 tracking-tighter">{monthlyCapacities[selectedCell.mIdx].workingHours}h</p>
                </div>
                <div className="bg-indigo-50 p-6 rounded-[2rem] border border-indigo-100">
                  <p className="text-[10px] uppercase font-black text-indigo-400 mb-2 tracking-widest">Net Availability</p>
                  <p className="text-2xl font-black text-indigo-700 tracking-tighter">
                    {snapshots.find(s => s.resourceId === selectedCell.resId && s.monthIndex === selectedCell.mIdx)?.availableHours}h
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-6">
                  <h4 className="font-black text-slate-800 uppercase tracking-widest text-xs">Project Allocation Hub</h4>
                  <div className="relative">
                    <input 
                      type="text" 
                      placeholder="Search relevant projects..."
                      value={drawerSearch}
                      onChange={(e) => setDrawerSearch(e.target.value)}
                      className="text-xs px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none w-48 font-bold"
                    />
                  </div>
                </div>

                <div className="space-y-4 max-h-[35vh] overflow-y-auto pr-3 custom-scrollbar">
                  {filteredProjectsForDrawer.length > 0 ? (
                    filteredProjectsForDrawer.map(proj => {
                      const allocation = allocations.find(a => 
                        a.resourceId === selectedCell.resId && 
                        a.monthIndex === selectedCell.mIdx && 
                        a.projectId === proj.id
                      );
                      const isCurrentlyFiltered = projectFilter === proj.id;
                      const isInTimeline = isMonthInProjectTimeline(selectedCell.mIdx, proj);
                      const isReleased = ['Canceled', 'Closed', 'Done'].includes(proj.status);

                      return (
                        <div key={proj.id} className={`flex items-center justify-between p-5 bg-white border-2 ${isCurrentlyFiltered ? 'border-indigo-500 bg-indigo-50/20' : 'border-slate-50'} rounded-3xl ${!isInTimeline || isReleased ? 'opacity-40 grayscale' : 'hover:border-indigo-100 hover:shadow-md'} transition-all relative overflow-hidden group/item`}>
                          <div className="flex items-center gap-4">
                            <div className="w-1.5 h-10 rounded-full shrink-0" style={{ backgroundColor: proj.color }}></div>
                            <div>
                              <span className="font-black text-slate-800 text-sm block leading-none mb-1">{proj.name}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-[9px] text-slate-400 font-black uppercase tracking-tighter">
                                  {proj.aucCode}
                                </span>
                                {isReleased && <span className="text-[8px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-black uppercase tracking-tighter">{proj.status}</span>}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <input 
                              type="number" 
                              min="0"
                              max="250"
                              disabled={isReleased}
                              value={allocation?.hours || 0}
                              onChange={(e) => onUpdateAllocation(selectedCell.resId, selectedCell.mIdx, proj.id, parseInt(e.target.value) || 0)}
                              className={`w-20 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center transition-all ${isReleased ? 'bg-slate-100 text-slate-400 border-dashed' : 'hover:bg-white'}`}
                            />
                            <span className="text-[10px] font-black text-slate-300 uppercase">Hrs</span>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-12 text-center text-slate-300">
                      <i className="fa-solid fa-folder-open text-4xl mb-4 opacity-10"></i>
                      <p className="text-sm font-black uppercase tracking-widest">No matching projects found</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-3xl rounded-full -mr-16 -mt-16"></div>
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-900/40">
                    <i className="fa-solid fa-plane-departure text-sm"></i>
                  </div>
                  <h4 className="font-black tracking-tight text-lg">Leave Scheduler</h4>
                </div>
                
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Start Date</label>
                    <input 
                      type="date" 
                      value={leaveStart}
                      onChange={(e) => setLeaveStart(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white/10 border border-white/10 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-white transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">End Date</label>
                    <input 
                      type="date" 
                      value={leaveEnd}
                      onChange={(e) => setLeaveEnd(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white/10 border border-white/10 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-white transition-all"
                    />
                  </div>
                </div>

                {leavePreview && (
                  <div className="bg-white/5 border border-white/5 p-4 rounded-2xl mb-6 animate-in slide-in-from-bottom-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Net Impact:</span>
                      <span className="text-base font-black text-white">-{leavePreview.totalHours}h <span className="text-[10px] font-bold text-slate-400">Total</span></span>
                    </div>
                  </div>
                )}

                <button 
                  onClick={handleApplyLeave}
                  disabled={!leaveStart || !leaveEnd || leavePreview?.count === 0}
                  className="w-full bg-white text-slate-900 py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-50 transition-all disabled:opacity-20 shadow-xl shadow-indigo-950/20"
                >
                  Confirm Absence Period
                </button>

                {currentMonthLeaves.length > 0 && (
                  <div className="mt-8 pt-6 border-t border-white/5">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Scheduled Absences ({currentMonthLeaves.length})</p>
                    <div className="space-y-2">
                      {currentMonthLeaves.map(leave => (
                        <div key={leave.id} className="bg-white/5 border border-white/5 px-4 py-2.5 rounded-xl flex items-center justify-between group/leave">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-black text-white">
                              {new Date(leave.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">{leave.hours}h</span>
                          </div>
                          <button 
                            onClick={() => onDeleteLeave(leave.id)}
                            className="text-slate-500 hover:text-rose-400 transition-all scale-0 group-hover/leave:scale-100 p-1"
                          >
                            <i className="fa-solid fa-trash-can text-xs"></i>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  );
};

export default CapacityMatrix;
