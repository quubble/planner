
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Project, Resource, CapacitySnapshot, Allocation } from '../types';
import { MONTH_NAMES, PROJECT_STATUS_OPTIONS, PROJECT_REGIONS } from '../constants';

interface ProjectListProps {
  projects: Project[];
  setProjects: React.Dispatch<React.SetStateAction<Project[]>>;
  resources: Resource[];
  snapshots: CapacitySnapshot[];
  allocations: Allocation[];
  onDeleteProject?: (id: string) => void;
  onBulkDeleteProjects?: (ids: string[]) => void;
  onBulkUpdateAllocations?: (resId: string, projId: string, breakdown: { [m: number]: number }) => void;
}

const ProjectList: React.FC<ProjectListProps> = ({ 
  projects, setProjects, resources, snapshots, allocations, onDeleteProject, onBulkDeleteProjects, onBulkUpdateAllocations 
}) => {
  const [modalMode, setModalMode] = useState<'add' | 'edit' | 'bulk' | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [showStatusFilterPanel, setShowStatusFilterPanel] = useState(false);
  
  // Selection & Filter State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [statusFilters, setStatusFilters] = useState<Set<string>>(new Set());
  const [staffingFilter, setStaffingFilter] = useState<'All' | 'Staffed' | 'Unstaffed'>('All');
  const [regionFilter, setRegionFilter] = useState<string>('All Regions');

  // Bulk Upload States
  const [bulkRows, setBulkRows] = useState<any[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form states
  const [projectName, setProjectName] = useState('');
  const [projectColor, setProjectColor] = useState('#6366f1');
  const [aucCode, setAucCode] = useState('');
  const [jiraId, setJiraId] = useState('');
  const [projectStatus, setProjectStatus] = useState(PROJECT_STATUS_OPTIONS[9]); 
  const [projectRegion, setProjectRegion] = useState(PROJECT_REGIONS[0]);
  const [sowPoNumber, setSowPoNumber] = useState('');
  const [totalBudget, setTotalBudget] = useState<number>(0);
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [estimatedHours, setEstimatedHours] = useState<number>(0);

  // Local state for allocations being edited in modal
  const [modalAllocations, setModalAllocations] = useState<{ [resId: string]: { [m: number]: number } }>({});

  // Helper to get project term months
  const getProjectMonths = (start: string, end: string) => {
    const s = new Date(start).getMonth();
    const e = new Date(end).getMonth();
    const months: number[] = [];
    for (let i = s; i <= e; i++) months.push(i);
    return months;
  };

  const projectMonths = useMemo(() => getProjectMonths(startDate, endDate), [startDate, endDate]);

  const calculateResourceStats = (resId: string) => {
    const relevantSnaps = snapshots.filter(s => s.resourceId === resId && projectMonths.includes(s.monthIndex));
    const otherAllocations = allocations
      .filter(a => a.resourceId === resId && projectMonths.includes(a.monthIndex) && a.projectId !== editingProject?.id)
      .reduce((sum, a) => sum + a.hours, 0);

    const totalCapacityWindow = relevantSnaps.reduce((sum, s) => sum + s.totalCapacity, 0);
    const leaveHoursWindow = relevantSnaps.reduce((sum, s) => sum + s.leaveHours, 0);
    
    const netAvailableHours = totalCapacityWindow - leaveHoursWindow - otherAllocations;
    const avgUtilization = relevantSnaps.length > 0 ? (relevantSnaps.reduce((acc, s) => acc + s.utilization, 0) / relevantSnaps.length) : 0;
    
    return {
      netAvailableHours: Math.max(0, netAvailableHours),
      avgAvailabilityPct: Math.max(0, 100 - avgUtilization)
    };
  };

  const calculateProjectFinancials = () => {
    let totalAssignedHours = 0;
    let totalProjectedCost = 0;

    Object.entries(modalAllocations).forEach(([resId, mHours]) => {
      const res = resources.find(r => r.id === resId);
      const resRate = res?.billRate || 0;
      const resHours = Object.values(mHours).reduce((sum, h) => sum + h, 0);
      
      totalAssignedHours += resHours;
      totalProjectedCost += (resHours * resRate);
    });

    return { totalAssignedHours, totalProjectedCost };
  };

  const { totalAssignedHours, totalProjectedCost } = calculateProjectFinancials();
  const budgetUtilization = totalBudget > 0 ? (totalProjectedCost / totalBudget) * 100 : 0;

  const handleModalAllocationChange = (resId: string, monthIdx: number, hours: number) => {
    setModalAllocations(prev => ({
      ...prev,
      [resId]: {
        ...prev[resId],
        [monthIdx]: hours
      }
    }));
  };

  const handlePercentApply = (resId: string, percent: number) => {
    const nextHours = { ...modalAllocations[resId] };
    projectMonths.forEach(m => {
      const snap = snapshots.find(s => s.resourceId === resId && s.monthIndex === m);
      const totalCap = snap?.totalCapacity || 160; 
      nextHours[m] = Math.round((totalCap * percent) / 100);
    });
    setModalAllocations(prev => ({ ...prev, [resId]: nextHours }));
  };

  const handleSingleMonthPercentChange = (resId: string, monthIdx: number, percent: number) => {
    const snap = snapshots.find(s => s.resourceId === resId && s.monthIndex === monthIdx);
    const totalCap = snap?.totalCapacity || 160;
    const hours = Math.round((totalCap * percent) / 100);
    handleModalAllocationChange(resId, monthIdx, hours);
  };

  const addResourceToProject = (resId: string) => {
    if (resId === "") return;
    if (modalAllocations[resId]) return;
    const initialHours: { [m: number]: number } = {};
    projectMonths.forEach(m => initialHours[m] = 0);
    setModalAllocations(prev => ({
      ...prev,
      [resId]: initialHours
    }));
  };

  const removeResourceFromModal = (resId: string) => {
    setModalAllocations(prev => {
      const next = { ...prev };
      delete next[resId];
      return next;
    });
  };

  const handleSave = () => {
    if (!projectName) return;
    let savedProjectId = '';
    
    if (modalMode === 'add') {
      const newProjId = `p-${Math.random().toString(36).substr(2, 9)}`;
      const newProject: Project = {
        id: newProjId,
        name: projectName,
        color: projectColor,
        aucCode: aucCode || 'N/A',
        jiraId: jiraId || '',
        status: projectStatus,
        region: projectRegion,
        sowPoNumber: sowPoNumber || 'TBD',
        totalBudget: Number(totalBudget) || 0,
        startDate,
        endDate,
        estimatedHours: Number(estimatedHours) || 0
      };
      setProjects([...projects, newProject]);
      savedProjectId = newProjId;
    } else if (modalMode === 'edit' && editingProject) {
      setProjects(projects.map(p => 
        p.id === editingProject.id 
          ? { ...p, name: projectName, color: projectColor, aucCode: aucCode || 'N/A', jiraId, status: projectStatus, region: projectRegion, sowPoNumber, totalBudget: Number(totalBudget) || 0, startDate, endDate, estimatedHours: Number(estimatedHours) || 0 } 
          : p
      ));
      savedProjectId = editingProject.id;
    }

    Object.entries(modalAllocations).forEach(([resId, breakdown]) => {
      onBulkUpdateAllocations?.(resId, savedProjectId, breakdown);
    });

    closeModal();
  };

  const openAddModal = () => {
    setProjectName('');
    setProjectColor('#6366f1');
    setAucCode('');
    setJiraId('');
    setProjectStatus('New');
    setProjectRegion(PROJECT_REGIONS[0]);
    setSowPoNumber('');
    setTotalBudget(0);
    setStartDate('2026-01-01');
    setEndDate('2026-12-31');
    setEstimatedHours(0);
    setModalAllocations({});
    setModalMode('add');
  };

  const openEditModal = (project: Project) => {
    setEditingProject(project);
    setProjectName(project.name);
    setProjectColor(project.color);
    setAucCode(project.aucCode || '');
    setJiraId(project.jiraId || '');
    setProjectStatus(project.status || 'New');
    setProjectRegion(project.region || PROJECT_REGIONS[0]);
    setSowPoNumber(project.sowPoNumber || '');
    setTotalBudget(project.totalBudget || 0);
    setStartDate(project.startDate || '2026-01-01');
    setEndDate(project.endDate || '2026-12-31');
    setEstimatedHours(project.estimatedHours || 0);

    const currentAllocations = allocations.filter(a => a.projectId === project.id);
    const initialMap: { [resId: string]: { [m: number]: number } } = {};
    currentAllocations.forEach(a => {
      if (!initialMap[a.resourceId]) initialMap[a.resourceId] = {};
      initialMap[a.resourceId][a.monthIndex] = a.hours;
    });
    setModalAllocations(initialMap);
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingProject(null);
    setBulkRows([]);
    setModalAllocations({});
  };

  const removeProject = (id: string) => {
    if (confirm('Are you sure you want to delete this project?')) {
      if (onDeleteProject) onDeleteProject(id);
      else setProjects(prev => prev.filter(p => p.id !== id));
    }
  };

  const downloadTemplate = () => {
    const CSV_HEADERS = ['Project Name', 'AUC Code', 'Jira ID', 'Status', 'Region', 'SOW/PO Number', 'Total Budget', 'Estimated Hours', 'Start Date', 'End Date'];
    const csvContent = [
      CSV_HEADERS.join(','),
      `Example Project,AUC-2026-123,JIR-001,New,${PROJECT_REGIONS[0]},SOW-123,50000,400,2026-01-01,2026-06-30`
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'Project_Import_Template.csv');
    link.click();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsParsing(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split(/\r?\n/);
      const headers = lines[0].split(',').map(h => h.trim());
      const parsedRows = lines.slice(1).filter(l => l.trim()).map(line => {
        const values = line.split(',').map(v => v.trim());
        const obj: any = {};
        headers.forEach((header, i) => { obj[header] = values[i]; });
        const statusValid = PROJECT_STATUS_OPTIONS.includes(obj['Status']);
        const regionValid = PROJECT_REGIONS.includes(obj['Region']);
        const nameValid = !!obj['Project Name'];
        return { ...obj, id: `bulk-${Math.random()}`, isValid: statusValid && regionValid && nameValid, errors: { status: !statusValid, region: !regionValid, name: !nameValid } };
      });
      setBulkRows(parsedRows);
      setIsParsing(false);
    };
    reader.readAsText(file);
  };

  const importBulkProjects = () => {
    const validProjects: Project[] = bulkRows.filter(row => row.isValid).map(row => ({
      id: `p-${Math.random()}`, name: row['Project Name'], color: '#6366f1', aucCode: row['AUC Code'] || 'N/A', jiraId: row['Jira ID'] || '', status: row['Status'] || 'New', region: row['Region'] || PROJECT_REGIONS[0], sowPoNumber: row['SOW/PO Number'] || 'TBD', totalBudget: Number(row['Total Budget']) || 0, startDate: row['Start Date'] || '2026-01-01', endDate: row['End Date'] || '2026-12-31', estimatedHours: Number(row['Estimated Hours']) || 0
    }));
    setProjects(prev => [...prev, ...validProjects]);
    closeModal();
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredProjects.length && filteredProjects.length > 0) setSelectedIds(new Set());
    else setSelectedIds(new Set(filteredProjects.map(p => p.id)));
  };

  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      const passStatus = statusFilters.size === 0 || statusFilters.has(p.status);
      const passRegion = regionFilter === 'All Regions' || p.region === regionFilter;
      const teamCount = allocations.filter(a => a.projectId === p.id && a.hours > 0).length;
      let passStaffing = true;
      if (staffingFilter === 'Staffed') passStaffing = teamCount > 0;
      else if (staffingFilter === 'Unstaffed') passStaffing = teamCount === 0;
      return passStatus && passRegion && passStaffing;
    });
  }, [projects, statusFilters, staffingFilter, regionFilter, allocations]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-black text-slate-800 text-lg uppercase tracking-tight">Project Hub 2026</h3>
          <p className="text-sm text-slate-500 font-medium">Lifecycle tracking and contractual budget oversight.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {selectedIds.size > 0 && (
            <button onClick={() => onBulkDeleteProjects?.(Array.from(selectedIds))} className="bg-rose-50 text-rose-600 border border-rose-200 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all shadow-sm">
              <i className="fa-solid fa-trash-can mr-2"></i> Delete {selectedIds.size}
            </button>
          )}
          <button onClick={() => setModalMode('bulk')} className="bg-white text-slate-700 border border-slate-200 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 hover:bg-slate-50 transition-all shadow-sm">
            <i className="fa-solid fa-file-import text-indigo-500"></i> Bulk Upload
          </button>
          <button onClick={openAddModal} className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200">
            <i className="fa-solid fa-calendar-plus"></i> New Project
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
          <input type="checkbox" checked={selectedIds.size === filteredProjects.length && filteredProjects.length > 0} onChange={toggleSelectAll} className="w-5 h-5 rounded border-slate-300 text-indigo-600 cursor-pointer" />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Visible</span>
        </div>
        <select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="h-14 px-4 bg-white rounded-2xl border border-slate-100 shadow-sm font-black text-[10px] uppercase tracking-widest text-slate-500">
          <option>All Regions</option>
          {PROJECT_REGIONS.map(reg => <option key={reg} value={reg}>{reg}</option>)}
        </select>
        <select value={staffingFilter} onChange={(e) => setStaffingFilter(e.target.value as any)} className="h-14 px-4 bg-white rounded-2xl border border-slate-100 shadow-sm font-black text-[10px] uppercase tracking-widest text-slate-500">
          <option value="All">All Staffing</option>
          <option value="Staffed">Staffed</option>
          <option value="Unstaffed">Unstaffed</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProjects.map(proj => {
          const isSelected = selectedIds.has(proj.id);
          const projectAllocations = allocations.filter(a => a.projectId === proj.id);
          const totalHours = projectAllocations.reduce((sum, a) => sum + a.hours, 0);
          const hourPercentage = proj.estimatedHours > 0 ? Math.min(Math.round((totalHours / proj.estimatedHours) * 100), 100) : 0;
          const assignedTeam = resources.filter(r => projectAllocations.some(a => a.resourceId === r.id && a.hours > 0));

          return (
            <div key={proj.id} className={`bg-white p-6 rounded-3xl shadow-sm border transition-all relative overflow-hidden group ${isSelected ? 'border-indigo-500 ring-4 ring-indigo-50' : 'border-slate-200 hover:border-indigo-300'}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center text-white text-lg shadow-lg" style={{ backgroundColor: proj.color }}>
                    <i className="fa-solid fa-diagram-project"></i>
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="font-black text-slate-800 leading-tight truncate text-base">{proj.name}</h4>
                    <span className={`text-[8px] font-black px-1.5 py-0.5 rounded border uppercase tracking-widest bg-indigo-50 text-indigo-600`}>{proj.status}</span>
                  </div>
                </div>
                <input type="checkbox" checked={isSelected} onChange={() => {
                  const next = new Set(selectedIds);
                  if (isSelected) next.delete(proj.id); else next.add(proj.id);
                  setSelectedIds(next);
                }} className="w-5 h-5 rounded border-slate-300 text-indigo-600 cursor-pointer" />
              </div>

              <div className="space-y-4 mb-6">
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1">
                  <div className="flex justify-between items-center"><span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Region</span><span className="text-[10px] font-bold text-slate-700">{proj.region}</span></div>
                  <div className="flex justify-between items-center"><span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">AUC Code</span><span className="text-[10px] font-bold text-slate-700">{proj.aucCode}</span></div>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Assigned Team</span>
                  <div className="flex -space-x-2">
                    {assignedTeam.slice(0, 4).map(r => (
                      <img key={r.id} src={r.avatar} className="w-6 h-6 rounded-full border-2 border-white shadow-sm" alt={r.name} title={r.name} />
                    ))}
                    {assignedTeam.length > 4 && <div className="w-6 h-6 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-[8px] font-black text-slate-400">+{assignedTeam.length - 4}</div>}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] font-black text-slate-400 uppercase tracking-widest"><span>Capacity Burn</span><span>{hourPercentage}%</span></div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${hourPercentage}%` }}></div></div>
                </div>
              </div>

              <div className="flex gap-2">
                <button onClick={() => openEditModal(proj)} className="flex-1 bg-indigo-50 text-indigo-600 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all">Staffing & Edit</button>
                <button onClick={() => removeProject(proj.id)} className="w-12 h-10 flex items-center justify-center bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all"><i className="fa-solid fa-trash-can"></i></button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Edit/Staffing Modal */}
      {(modalMode === 'add' || modalMode === 'edit') && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[3rem] w-full max-w-6xl shadow-2xl animate-in zoom-in duration-200 overflow-hidden flex flex-col lg:flex-row max-h-[90vh]">
            
            {/* Left Column: Metadata */}
            <div className="lg:w-1/3 bg-slate-50 border-r border-slate-100 p-10 overflow-y-auto custom-scrollbar">
              <h3 className="text-xl font-black text-slate-800 mb-8 uppercase tracking-tight leading-none">
                {modalMode === 'add' ? 'Initiate Project' : 'Project Intel'}
              </h3>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Primary Identity</label>
                  <input type="text" value={projectName} onChange={(e) => setProjectName(e.target.value)} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-bold text-slate-700" placeholder="e.g. Infolink Portal" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Regional Hub</label>
                    <select value={projectRegion} onChange={(e) => setProjectRegion(e.target.value)} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-tight cursor-pointer">
                      {PROJECT_REGIONS.map(reg => <option key={reg} value={reg}>{reg}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Current Lifecycle</label>
                    <select value={projectStatus} onChange={(e) => setProjectStatus(e.target.value)} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-tight cursor-pointer">
                      {PROJECT_STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Start Date</label>
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">End Date</label>
                    <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm space-y-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Target SOW Budget (AED)</label>
                    <input type="number" value={totalBudget} onChange={(e) => setTotalBudget(parseInt(e.target.value) || 0)} className="w-full text-2xl font-black text-emerald-600 bg-transparent outline-none" />
                  </div>
                  <div className="h-px bg-slate-100"></div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Effort Estimation (Hrs)</label>
                    <input type="number" value={estimatedHours} onChange={(e) => setEstimatedHours(parseInt(e.target.value) || 0)} className="w-full text-2xl font-black text-indigo-600 bg-transparent outline-none" />
                  </div>
                </div>

                <div className={`p-6 rounded-[2rem] border transition-all ${budgetUtilization > 100 ? 'bg-rose-50 border-rose-200' : 'bg-indigo-50 border-indigo-200'}`}>
                  <h4 className={`text-[10px] font-black uppercase tracking-widest mb-4 ${budgetUtilization > 100 ? 'text-rose-600' : 'text-indigo-600'}`}>Financial Forecast</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-end">
                      <span className="text-[10px] font-bold text-slate-400">Projected Spend</span>
                      <span className="text-xl font-black text-slate-800">{totalProjectedCost.toLocaleString()} <span className="text-xs">AED</span></span>
                    </div>
                    <div className="h-2 w-full bg-white/50 rounded-full overflow-hidden">
                      <div className={`h-full transition-all duration-500 ${budgetUtilization > 100 ? 'bg-rose-500' : 'bg-indigo-500'}`} style={{ width: `${Math.min(budgetUtilization, 100)}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Staffing & Allocations */}
            <div className="lg:w-2/3 p-10 flex flex-col">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight leading-none mb-1">Staffing Intelligence Hub</h3>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Assign team members via hours or allocation percentage.</p>
                </div>
                <button onClick={closeModal} className="w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-400 transition-all"><i className="fa-solid fa-times text-xl"></i></button>
              </div>

              <div className="mb-8 p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Assign Resources (Viewing Net Availability for Project Term)</label>
                <div className="flex gap-3">
                  <select onChange={(e) => addResourceToProject(e.target.value)} value="" className="flex-1 px-5 py-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 cursor-pointer text-sm shadow-sm">
                    <option value="" disabled>Select team member to evaluate availability...</option>
                    {resources.map(res => {
                      const { netAvailableHours, avgAvailabilityPct } = calculateResourceStats(res.id);
                      const isAssigned = !!modalAllocations[res.id];
                      return <option key={res.id} value={res.id} disabled={isAssigned}>{res.name} | Avail: {Math.round(netAvailableHours)}h ({Math.round(avgAvailabilityPct)}%) {isAssigned ? '• Staffed' : ''}</option>;
                    })}
                  </select>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-6">
                {Object.entries(modalAllocations).map(([resId, mHours]) => {
                  const res = resources.find(r => r.id === resId);
                  if (!res) return null;
                  const { netAvailableHours, avgAvailabilityPct } = calculateResourceStats(resId);
                  const resTotalAssigned = Object.values(mHours).reduce((sum, h) => sum + h, 0);
                  const resCost = resTotalAssigned * res.billRate;
                  
                  return (
                    <div key={resId} className="bg-white border-2 border-slate-50 rounded-[2.5rem] p-6 shadow-sm hover:border-indigo-100 transition-all">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div className="flex items-center gap-4">
                          <img src={res.avatar} className="w-14 h-14 rounded-2xl object-cover shadow-md" alt={res.name} />
                          <div>
                            <p className="font-black text-slate-800 leading-none mb-1">{res.name}</p>
                            <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">{res.role} • {res.billRate} AED/hr</p>
                          </div>
                        </div>

                        {/* Percent Allocation Toggle */}
                        <div className="flex items-center gap-4 bg-indigo-50 px-4 py-2 rounded-2xl border border-indigo-100">
                          <label className="text-[9px] font-black text-indigo-600 uppercase tracking-widest">Global Allocation</label>
                          <div className="flex items-center gap-2">
                            <input 
                              type="number" 
                              placeholder="0-100" 
                              className="w-14 p-1 rounded-lg border-indigo-200 text-center text-xs font-black outline-none focus:ring-1 focus:ring-indigo-500" 
                              onChange={(e) => handlePercentApply(resId, parseInt(e.target.value) || 0)}
                            />
                            <span className="text-xs font-black text-indigo-700">%</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Planned Cost</p>
                            <p className="text-sm font-black text-indigo-600">{resCost.toLocaleString()} AED</p>
                          </div>
                          <button onClick={() => removeResourceFromModal(resId)} className="w-10 h-10 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all"><i className="fa-solid fa-user-minus"></i></button>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-4">
                        {projectMonths.map(m => {
                          const snap = snapshots.find(s => s.resourceId === resId && s.monthIndex === m);
                          const totalCap = snap?.totalCapacity || 1;
                          const currentPct = Math.round((mHours[m] / totalCap) * 100);
                          
                          return (
                            <div key={m} className="space-y-2 p-3 bg-slate-50/50 rounded-2xl border border-slate-100">
                              <label className="block text-[8px] font-black text-slate-400 uppercase text-center">{MONTH_NAMES[m].substring(0, 3)}</label>
                              <div className="space-y-1">
                                <div className="relative">
                                  <input 
                                    type="number" 
                                    value={mHours[m] || 0}
                                    onChange={(e) => handleModalAllocationChange(resId, m, parseInt(e.target.value) || 0)}
                                    className="w-full p-1.5 bg-white border border-slate-100 rounded-lg text-center text-[10px] font-black text-indigo-600 outline-none"
                                  />
                                  <span className="absolute -top-3 right-0 text-[7px] font-black text-slate-300">HRS</span>
                                </div>
                                <div className="relative">
                                  <input 
                                    type="number" 
                                    value={currentPct}
                                    onChange={(e) => handleSingleMonthPercentChange(resId, m, parseInt(e.target.value) || 0)}
                                    className="w-full p-1.5 bg-indigo-50/50 border border-indigo-100 rounded-lg text-center text-[10px] font-black text-indigo-500 outline-none"
                                  />
                                  <span className="absolute -top-3 right-0 text-[7px] font-black text-indigo-300">%</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 flex items-center justify-between p-8 bg-slate-900 rounded-[2.5rem] text-white">
                <div className="flex gap-10">
                  <div><p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Total Effort</p><p className="text-2xl font-black">{totalAssignedHours}h</p></div>
                  <div><p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Financial Load</p><p className="text-2xl font-black text-indigo-400">{totalProjectedCost.toLocaleString()} <span className="text-xs">AED</span></p></div>
                </div>
                <div className="flex gap-4">
                  <button onClick={closeModal} className="px-8 py-4 text-slate-400 font-black uppercase text-xs tracking-widest hover:text-white">Cancel</button>
                  <button onClick={handleSave} className="px-10 py-4 bg-indigo-600 text-white font-black uppercase text-xs tracking-widest rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-900/50 transition-all">Save Staffing Matrix</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <style>{`.custom-scrollbar::-webkit-scrollbar { width: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }`}</style>
    </div>
  );
};

export default ProjectList;
