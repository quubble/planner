
export interface Holiday {
  date: string; // ISO string YYYY-MM-DD
  name: string;
}

export interface MonthData {
  index: number; // 0-11
  name: string;
  totalDays: number;
  weekends: number;
  holidays: number;
  workingDays: number;
  workingHours: number; // workingDays * 8
}

export interface Resource {
  id: string;
  name: string;
  role: string;
  department: string;
  avatar: string;
  billRate: number; // Hourly rate in AED
}

export interface LeaveRequest {
  id: string;
  resourceId: string;
  date: string; // ISO string
  hours: number;
}

export interface Allocation {
  id: string;
  resourceId: string;
  projectId: string;
  monthIndex: number; // 0-11
  hours: number;
}

export interface Project {
  id: string;
  name: string;
  color: string;
  aucCode: string; // Project Number / AUC Code
  jiraId?: string; // New: JIRA ID
  status: string; // New: Project Status
  region: string; // New: Regional category
  startDate: string; // ISO Date string
  endDate: string;   // ISO Date string
  estimatedHours: number; 
  sowPoNumber: string; // New: SOW/PO Number
  totalBudget: number; // New: Total Budget in AED
}

export interface CapacitySnapshot {
  resourceId: string;
  monthIndex: number;
  totalCapacity: number;
  leaveHours: number;
  allocatedHours: number;
  availableHours: number;
  utilization: number; // percentage
}
