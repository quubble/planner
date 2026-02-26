
import { Resource, Project, Allocation, LeaveRequest } from '../types';
import { INITIAL_RESOURCES, DEFAULT_PROJECTS } from '../constants';

const STORAGE_KEYS = {
  RESOURCES: 'pm_planner_resources',
  PROJECTS: 'pm_planner_projects',
  ALLOCATIONS: 'pm_planner_allocations',
  LEAVES: 'pm_planner_leaves',
};

// Simulated network latency
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const api = {
  async getAppData() {
    await delay(600);
    const resources = JSON.parse(localStorage.getItem(STORAGE_KEYS.RESOURCES) || JSON.stringify(INITIAL_RESOURCES));
    const projects = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROJECTS) || JSON.stringify(DEFAULT_PROJECTS));
    const allocations = JSON.parse(localStorage.getItem(STORAGE_KEYS.ALLOCATIONS) || '[]');
    const leaves = JSON.parse(localStorage.getItem(STORAGE_KEYS.LEAVES) || '[]');
    
    return { resources, projects, allocations, leaves };
  },

  async saveResources(resources: Resource[]) {
    await delay(300);
    localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(resources));
  },

  async saveProjects(projects: Project[]) {
    await delay(300);
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
  },

  async saveAllocations(allocations: Allocation[]) {
    await delay(400);
    localStorage.setItem(STORAGE_KEYS.ALLOCATIONS, JSON.stringify(allocations));
  },

  async saveLeaves(leaves: LeaveRequest[]) {
    await delay(400);
    localStorage.setItem(STORAGE_KEYS.LEAVES, JSON.stringify(leaves));
  },

  async resetDatabase() {
    await delay(800);
    localStorage.removeItem(STORAGE_KEYS.RESOURCES);
    localStorage.removeItem(STORAGE_KEYS.PROJECTS);
    localStorage.removeItem(STORAGE_KEYS.ALLOCATIONS);
    localStorage.removeItem(STORAGE_KEYS.LEAVES);
    return this.getAppData();
  },

  exportData() {
    const data = {
      resources: JSON.parse(localStorage.getItem(STORAGE_KEYS.RESOURCES) || '[]'),
      projects: JSON.parse(localStorage.getItem(STORAGE_KEYS.PROJECTS) || '[]'),
      allocations: JSON.parse(localStorage.getItem(STORAGE_KEYS.ALLOCATIONS) || '[]'),
      leaves: JSON.parse(localStorage.getItem(STORAGE_KEYS.LEAVES) || '[]'),
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `capacity-plan-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  }
};
