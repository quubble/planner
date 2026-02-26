
import { Holiday, Project } from './types';

export const YEAR = 2026;
export const HOURS_PER_DAY = 8;

export const PROJECT_STATUS_OPTIONS = [
  'Assigned',
  'Canceled',
  'Closed',
  'Code Review',
  'Development in Progress',
  'Done',
  'Draft',
  'Fixing In Progress',
  'In Progress',
  'New',
  'QA In Progress',
  'Ready For Development',
  'Ready For QA',
  'Ready For Showcase',
  'Subtask In Progress',
  'Subtask Ready For Development',
  'Task In Progress'
];

export const PROJECT_REGIONS = [
  'Regional - European Development',
  'Regional - GCC Development',
  'Regional - InfolinkPlugin',
  'Regional - MENAT & India Development',
  'Regional - SouthAfrica Development',
  'Regional - US Development'
];

// Indian Holidays 2026 as per user request
export const INDIAN_HOLIDAYS_2026: Holiday[] = [
  { date: '2026-01-01', name: "New Year's Day" },
  { date: '2026-01-14', name: 'Pongal' },
  { date: '2026-03-07', name: 'Holi' },
  { date: '2026-04-14', name: 'Good Friday' },
  { date: '2026-04-21', name: 'Ram Navami' },
  { date: '2026-05-01', name: 'May Day' },
  { date: '2026-05-10', name: 'Eid al-Fitr' },
  { date: '2026-08-15', name: 'Independence Day' },
  { date: '2026-08-22', name: 'Raksha Bandhan' },
  { date: '2026-09-18', name: 'Ganesh Chaturthi' },
  { date: '2026-10-02', name: 'Mahatma Gandhi Jayanti' },
  { date: '2026-10-24', name: 'Dussehra' },
  { date: '2026-11-12', name: 'Diwali' },
  { date: '2026-11-27', name: 'Guru Nanak Jayanti' },
  { date: '2026-12-25', name: 'Christmas' },
];

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const DEFAULT_PROJECTS: Project[] = [
  { id: 'p1', name: 'Cloud Migration', color: '#6366f1', aucCode: 'AUC-2026-001', jiraId: 'JIR-101', status: 'In Progress', region: 'Regional - GCC Development', startDate: '2026-01-01', endDate: '2026-04-30', estimatedHours: 800, sowPoNumber: 'SOW-7721-A', totalBudget: 150000 },
  { id: 'p2', name: 'Legacy Modernization', color: '#10b981', aucCode: 'AUC-2026-002', jiraId: 'JIR-102', status: 'Development in Progress', region: 'Regional - MENAT & India Development', startDate: '2026-03-01', endDate: '2026-08-31', estimatedHours: 1200, sowPoNumber: 'PO-9902-X', totalBudget: 280000 },
  { id: 'p3', name: 'AI Integration', color: '#f59e0b', aucCode: 'AUC-2026-003', jiraId: 'JIR-103', status: 'New', region: 'Regional - US Development', startDate: '2026-06-01', endDate: '2026-12-31', estimatedHours: 2500, sowPoNumber: 'SOW-AI-2026', totalBudget: 500000 },
  { id: 'p4', name: 'UI/UX Redesign', color: '#ec4899', aucCode: 'AUC-2026-004', jiraId: 'JIR-104', status: 'Draft', region: 'Regional - European Development', startDate: '2026-02-01', endDate: '2026-06-30', estimatedHours: 600, sowPoNumber: 'PO-DES-01', totalBudget: 90000 },
];

export const INITIAL_RESOURCES = [
  { id: 'r1', name: 'Arjun Sharma', role: 'Full Stack Dev', department: 'Engineering', avatar: 'https://picsum.photos/seed/arjun/100', billRate: 150 },
  { id: 'r2', name: 'Priya Patel', role: 'UI Designer', department: 'Design', avatar: 'https://picsum.photos/seed/priya/100', billRate: 120 },
  { id: 'r3', name: 'Rahul Verma', role: 'Project Manager', department: 'PMO', avatar: 'https://picsum.photos/seed/rahul/100', billRate: 180 },
  { id: 'r4', name: 'Sneha Gupta', role: 'QA Lead', department: 'QA', avatar: 'https://picsum.photos/seed/sneha/100', billRate: 100 },
  { id: 'r5', name: 'Vikram Singh', role: 'DevOps Engineer', department: 'Cloud', avatar: 'https://picsum.photos/seed/vikram/100', billRate: 160 },
];
