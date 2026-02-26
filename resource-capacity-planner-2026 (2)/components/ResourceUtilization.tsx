
import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Resource, CapacitySnapshot, MonthData } from '../types';
import { MONTH_NAMES } from '../constants';

interface ResourceUtilizationProps {
  resources: Resource[];
  snapshots: CapacitySnapshot[];
  monthlyCapacities: MonthData[];
}

const ResourceUtilization: React.FC<ResourceUtilizationProps> = ({ resources, snapshots, monthlyCapacities }) => {
  const [selectedResourceId, setSelectedResourceId] = useState<string>(resources[0]?.id || '');

  const selectedResource = useMemo(() => 
    resources.find(r => r.id === selectedResourceId), 
    [resources, selectedResourceId]
  );

  const chartData = useMemo(() => {
    return monthlyCapacities.map(month => {
      const snap = snapshots.find(s => s.resourceId === selectedResourceId && s.monthIndex === month.index);
      
      return {
        name: month.name.substring(0, 3),
        allocated: snap?.allocatedHours || 0,
        leave: snap?.leaveHours || 0,
        available: Math.max(0, (snap?.availableHours || 0)),
        total: month.workingHours
      };
    });
  }, [selectedResourceId, snapshots, monthlyCapacities]);

  const stats = useMemo(() => {
    const resourceSnaps = snapshots.filter(s => s.resourceId === selectedResourceId);
    const totalAllocated = resourceSnaps.reduce((acc, curr) => acc + curr.allocatedHours, 0);
    const totalLeaves = resourceSnaps.reduce((acc, curr) => acc + curr.leaveHours, 0);
    const totalCapacity = resourceSnaps.reduce((acc, curr) => acc + curr.totalCapacity, 0);
    const avgUtil = resourceSnaps.length > 0 ? (totalAllocated / Math.max(1, (totalCapacity - totalLeaves))) * 100 : 0;
    const totalCostImpact = totalAllocated * (selectedResource?.billRate || 0);

    return { totalAllocated, totalLeaves, totalCapacity, avgUtil, totalCostImpact };
  }, [selectedResourceId, snapshots, selectedResource]);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center">
            <i className="fa-solid fa-user-gear text-xl"></i>
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-lg">Resource Utilization Deep-Dive</h3>
            <p className="text-sm text-slate-500">View annual capacity and financial impact breakdown for team members.</p>
          </div>
        </div>
        
        <select 
          value={selectedResourceId}
          onChange={(e) => setSelectedResourceId(e.target.value)}
          className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full md:w-64 cursor-pointer"
        >
          {resources.map(res => (
            <option key={res.id} value={res.id}>{res.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 text-center">
            <img src={selectedResource?.avatar} className="w-20 h-20 rounded-full mx-auto mb-4 border-4 border-slate-50 shadow-sm" alt={selectedResource?.name} />
            <h4 className="font-bold text-slate-800 text-xl leading-tight">{selectedResource?.name}</h4>
            <p className="text-indigo-600 font-semibold mb-6">{selectedResource?.role}</p>
            
            <div className="space-y-4 text-left">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Total Capacity 2026</p>
                <p className="text-lg font-bold text-slate-800">{stats.totalCapacity}h</p>
              </div>
              <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100">
                <p className="text-[10px] uppercase font-bold text-indigo-400 mb-1">Annual Cost Impact</p>
                <p className="text-lg font-bold text-indigo-700">{stats.totalCostImpact.toLocaleString()} AED</p>
              </div>
              <div className="p-3 bg-rose-50 rounded-xl border border-rose-100">
                <p className="text-[10px] uppercase font-bold text-rose-400 mb-1">Planned Time Off</p>
                <p className="text-lg font-bold text-rose-700">{stats.totalLeaves}h</p>
              </div>
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                <p className="text-[10px] uppercase font-bold text-emerald-400 mb-1">Yearly Avg Utilization</p>
                <p className="text-lg font-bold text-emerald-700">{Math.round(stats.avgUtil)}%</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-bold text-slate-800 text-lg">Monthly Breakdown (Working Hours)</h3>
            <div className="flex gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-indigo-500"></div> Allocated</div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-rose-500"></div> Leave</div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> Available</div>
            </div>
          </div>
          
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Legend iconType="circle" />
                <Bar dataKey="allocated" stackId="a" fill="#6366f1" name="Allocated Time" />
                <Bar dataKey="leave" stackId="a" fill="#f43f5e" name="Planned Leave" />
                <Bar dataKey="available" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} name="Free Capacity" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          
          <div className="mt-8 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] text-slate-500 uppercase font-bold tracking-widest border-y border-slate-100">
                  <th className="p-4">Month</th>
                  <th className="p-4">Total Cap</th>
                  <th className="p-4">Project Work</th>
                  <th className="p-4">Time Off</th>
                  <th className="p-4">Monthly Cost</th>
                  <th className="p-4 text-right">Utilization %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {chartData.map((d, i) => {
                  const util = Math.round((d.allocated / Math.max(1, (d.total - d.leave))) * 100);
                  const monthlyCost = d.allocated * (selectedResource?.billRate || 0);
                  return (
                    <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-bold text-slate-700 text-sm">{MONTH_NAMES[i]}</td>
                      <td className="p-4 text-slate-500 text-sm font-medium">{d.total}h</td>
                      <td className="p-4 text-indigo-600 text-sm font-bold">{d.allocated}h</td>
                      <td className="p-4 text-rose-500 text-sm font-bold">{d.leave}h</td>
                      <td className="p-4 text-emerald-600 text-sm font-bold">{monthlyCost.toLocaleString()} AED</td>
                      <td className={`p-4 text-sm font-bold text-right ${util > 100 ? 'text-rose-600' : 'text-slate-800'}`}>
                        {util}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResourceUtilization;
