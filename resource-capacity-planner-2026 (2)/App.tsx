
import React, { useState, useEffect, useMemo } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import CapacityMatrix from './components/CapacityMatrix';
import ResourceList from './components/ResourceList';
import ProjectList from './components/ProjectList';
import ResourceUtilization from './components/ResourceUtilization';
import SOWReport from './components/SOWReport';
import { Resource, Project, Allocation, LeaveRequest, CapacitySnapshot } from './types';
import { getAllMonthlyCapacities, getWorkingDaysInRange } from './utils/capacityUtils';
import { api } from './services/api';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  const [resources, setResources] = useState<Resource[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);

  // Initialize data from "Backend"
  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await api.getAppData();
        setResources(data.resources);
        setProjects(data.projects);
        setAllocations(data.allocations);
        setLeaves(data.leaves);
      } catch (err) {
        console.error("Failed to load initial data", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  // Sync state changes to "Backend"
  useEffect(() => {
    if (isLoading) return;
    const syncData = async () => {
      setIsSaving(true);
      await Promise.all([
        api.saveResources(resources),
        api.saveProjects(projects),
        api.saveAllocations(allocations),
        api.saveLeaves(leaves),
      ]);
      setIsSaving(false);
    };
    const timeout = setTimeout(syncData, 500); // Debounce saves
    return () => clearTimeout(timeout);
  }, [resources, projects, allocations, leaves, isLoading]);

  const monthlyCapacities = useMemo(() => getAllMonthlyCapacities(), []);

  const snapshots: CapacitySnapshot[] = useMemo(() => {
    return resources.flatMap(res => {
      return monthlyCapacities.map(month => {
        const monthLeaves = leaves
          .filter(l => l.resourceId === res.id && new Date(l.date).getMonth() === month.index)
          .reduce((acc, curr) => acc + curr.hours, 0);

        const monthAllocations = allocations
          .filter(a => {
            if (a.resourceId !== res.id || a.monthIndex !== month.index) return false;
            const project = projects.find(p => p.id === a.projectId);
            if (!project) return false;
            const isReleased = ['Canceled', 'Closed', 'Done'].includes(project.status);
            return !isReleased;
          })
          .reduce((acc, curr) => acc + curr.hours, 0);

        const effectiveCapacity = month.workingHours - monthLeaves;
        const availableHours = effectiveCapacity - monthAllocations;
        const utilization = effectiveCapacity > 0 ? (monthAllocations / effectiveCapacity) * 100 : 0;

        return {
          resourceId: res.id,
          monthIndex: month.index,
          totalCapacity: month.workingHours,
          leaveHours: monthLeaves,
          allocatedHours: monthAllocations,
          availableHours,
          utilization
        };
      });
    });
  }, [resources, monthlyCapacities, leaves, allocations, projects]);

  const handleUpdateAllocation = (resourceId: string, monthIndex: number, projectId: string, hours: number) => {
    setAllocations(prev => {
      const filtered = prev.filter(a => !(a.resourceId === resourceId && a.monthIndex === monthIndex && a.projectId === projectId));
      if (hours === 0) return filtered;
      return [...filtered, { id: Math.random().toString(), resourceId, monthIndex, projectId, hours }];
    });
  };

  const handleBulkUpdateAllocations = (resourceId: string, projectId: string, monthlyBreakdown: { [monthIndex: number]: number }) => {
    setAllocations(prev => {
      let filtered = prev.filter(a => !(a.resourceId === resourceId && a.projectId === projectId));
      const newAllocations: Allocation[] = Object.entries(monthlyBreakdown).map(([mIdx, hours]) => ({
        id: Math.random().toString(36).substr(2, 9),
        resourceId,
        projectId,
        monthIndex: parseInt(mIdx),
        hours
      })).filter(a => a.hours > 0);
      return [...filtered, ...newAllocations];
    });
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects(prev => prev.filter(p => p.id !== projectId));
    setAllocations(prev => prev.filter(a => a.projectId !== projectId));
  };

  const handleBulkDeleteProjects = (projectIds: string[]) => {
    setProjects(prev => prev.filter(p => !projectIds.includes(p.id)));
    setAllocations(prev => prev.filter(a => !projectIds.includes(a.projectId)));
  };

  const handleAddLeaveRange = (resourceId: string, startDate: string, endDate: string) => {
    const workingDays = getWorkingDaysInRange(startDate, endDate);
    const newLeaves: LeaveRequest[] = workingDays.map(date => ({
      id: Math.random().toString(36).substr(2, 9),
      resourceId,
      date: date.toISOString().split('T')[0],
      hours: 8
    }));
    
    setLeaves(prev => {
      const existingDates = new Set(prev.filter(l => l.resourceId === resourceId).map(l => l.date));
      const filteredNewLeaves = newLeaves.filter(nl => !existingDates.has(nl.date));
      return [...prev, ...filteredNewLeaves];
    });
  };

  const handleDeleteLeave = (leaveId: string) => {
    setLeaves(prev => prev.filter(l => l.id !== leaveId));
  };

  const handleResetData = async () => {
    if (!confirm("Are you sure? This will wipe all 2026 data and reset to defaults.")) return;
    setIsLoading(true);
    const data = await api.resetDatabase();
    setResources(data.resources);
    setProjects(data.projects);
    setAllocations(data.allocations);
    setLeaves(data.leaves);
    setIsLoading(false);
  };

  const renderContent = () => {
    if (isLoading) return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400">
        <i className="fa-solid fa-spinner animate-spin text-4xl mb-4 text-indigo-500"></i>
        <p className="font-bold animate-pulse">Initializing Roadmap 2026...</p>
      </div>
    );

    switch (activeTab) {
      case 'dashboard':
        return <Dashboard 
          snapshots={snapshots} 
          resources={resources} 
          allocations={allocations} 
          projects={projects}
          monthlyCapacities={monthlyCapacities}
          onReset={handleResetData}
          onExport={api.exportData}
        />;
      case 'utilization':
        return <ResourceUtilization 
          resources={resources} 
          snapshots={snapshots}
          monthlyCapacities={monthlyCapacities}
        />;
      case 'planner':
        return <CapacityMatrix 
          resources={resources} 
          projects={projects}
          allocations={allocations}
          leaves={leaves}
          snapshots={snapshots}
          monthlyCapacities={monthlyCapacities}
          onUpdateAllocation={handleUpdateAllocation}
          onAddLeave={handleAddLeaveRange}
          onDeleteLeave={handleDeleteLeave}
        />;
      case 'sow-report':
        return <SOWReport 
          projects={projects}
          resources={resources}
          allocations={allocations}
          monthlyCapacities={monthlyCapacities}
        />;
      case 'resources':
        return <ResourceList resources={resources} setResources={setResources} />;
      case 'projects':
        return <ProjectList 
          projects={projects} 
          setProjects={setProjects} 
          resources={resources}
          snapshots={snapshots}
          allocations={allocations}
          onDeleteProject={handleDeleteProject}
          onBulkDeleteProjects={handleBulkDeleteProjects}
          onBulkUpdateAllocations={handleBulkUpdateAllocations}
        />;
      default:
        return <div>Select a tab</div>;
    }
  };

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab} isSaving={isSaving}>
      {renderContent()}
    </Layout>
  );
};

export default App;
