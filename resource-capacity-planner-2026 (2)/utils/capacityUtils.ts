
import { YEAR, HOURS_PER_DAY, INDIAN_HOLIDAYS_2026 } from '../constants';
import { MonthData } from '../types';

export function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6; // Sunday or Saturday
}

export function isHoliday(date: Date): boolean {
  const dateStr = date.toISOString().split('T')[0];
  return INDIAN_HOLIDAYS_2026.some(h => h.date === dateStr);
}

export function getWorkingDaysInRange(startDateStr: string, endDateStr: string): Date[] {
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  const workingDays: Date[] = [];
  
  const current = new Date(start);
  while (current <= end) {
    if (!isWeekend(current) && !isHoliday(current)) {
      workingDays.push(new Date(current));
    }
    current.setDate(current.getDate() + 1);
  }
  
  return workingDays;
}

export function calculateMonthlyCapacity(monthIndex: number): MonthData {
  const firstDay = new Date(YEAR, monthIndex, 1);
  const lastDay = new Date(YEAR, monthIndex + 1, 0);
  const totalDays = lastDay.getDate();
  
  let weekends = 0;
  let holidays = 0;
  let workingDays = 0;

  for (let d = 1; d <= totalDays; d++) {
    const current = new Date(YEAR, monthIndex, d);
    if (isWeekend(current)) {
      weekends++;
    } else if (isHoliday(current)) {
      holidays++;
    } else {
      workingDays++;
    }
  }

  return {
    index: monthIndex,
    name: new Intl.DateTimeFormat('en-US', { month: 'long' }).format(firstDay),
    totalDays,
    weekends,
    holidays,
    workingDays,
    workingHours: workingDays * HOURS_PER_DAY
  };
}

export function getAllMonthlyCapacities(): MonthData[] {
  return Array.from({ length: 12 }, (_, i) => calculateMonthlyCapacity(i));
}
