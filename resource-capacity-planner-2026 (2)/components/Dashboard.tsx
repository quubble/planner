
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { CapacitySnapshot, Resource, Allocation, Project, MonthData } from '../types';

interface DashboardProps {
  snapshots: CapacitySnapshot[];
  resources: Resource[];
  allocations: Allocation[];
  projects: Project[];
  monthlyCapacities: MonthData[];
  onReset: () => void;
  onExport: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  snapshots, resources, allocations, projects, monthlyCapacities, onReset, onExport 
}) => {
  const totalPlannedCost = allocations.reduce((sum, a) => {
    const res = resources.find(r => r.id === a.resourceId);
    return sum + (a.hours * (res?.billRate || 0));
  }, 0);

  const chartData = monthlyCapacities.map(m => {
    const monthSnaps = snapshots.filter(s => s.monthIndex === m.index);
    const avgUtil = monthSnaps.length ? monthSnaps.reduce((acc, curr) => acc + curr.utilization, 0) / (resources.length || 1) : 0;
    return { name: m.name.substring(0, 3), utilization: Math.round(avgUtil) };
  });

  const projectDistribution = projects.map(p => {
    const totalHours = allocations.filter(a => a.projectId === p.id).reduce((acc, curr) => acc + curr.hours, 0);
    return { name: p.name, value: totalHours };
  }).filter(p => p.value > 0);

  const stats = [
    { label: 'Total Resources', value: resources.length, icon: 'fa-users', color: 'bg-blue-500' },
    { label: 'Avg Utilization', value: `${Math.round(chartData.reduce((acc, curr) => acc + curr.utilization, 0) / 12)}%`, icon: 'fa-chart-line', color: 'bg-emerald-500' },
    { label: 'Planned Spend', value: `${(totalPlannedCost / 1000).toFixed(1)}k AED`, icon: 'fa-money-bill-trend-up', color: 'bg-indigo-600' },
    { label: 'SOW Count', value: projects.filter(p => p.sowPoNumber).length, icon: 'fa-file-contract', color: 'bg-amber-500' },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Dashboard Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight uppercase">Operational Overview</h2>
          <p className="text-sm text-slate-500 font-medium">Annual capacity health and financial burn monitoring.</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={onExport}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
          >
            <i className="fa-solid fa-download"></i> Export Data
          </button>
          <button 
            onClick={onReset}
            className="px-4 py-2 bg-white border border-rose-100 text-rose-500 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-rose-50 transition-all flex items-center gap-2 shadow-sm"
          >
            <i className="fa-solid fa-rotate-left"></i> Reset App
          </button>
        </div>
      </div>

      {/* Top Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
            <div className={`${stat.color} w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl shadow-lg`}>
              <i className={`fa-solid ${stat.icon}`}></i>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{stat.label}</p>
              <p className="text-2xl font-bold text-slate-800">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-bold text-slate-800 text-lg">Avg Team Utilization (2026)</h3>
            <div className="flex gap-2 text-xs">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-500"></span> Utilization %</span>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} unit="%" />
                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="utilization" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.utilization > 100 ? '#f43f5e' : entry.utilization > 80 ? '#fbbf24' : '#6366f1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
          <h3 className="font-bold text-slate-800 text-lg mb-4">Project Workload Mix</h3>
          {projectDistribution.length > 0 ? (
             <div className="flex-1 min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={projectDistribution} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                    {projectDistribution.map((entry, index) => {
                      const project = projects.find(p => p.name === entry.name);
                      return <Cell key={`cell-${index}`} fill={project?.color || '#cbd5e1'} />;
                    })}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-4">
                {projectDistribution.map((p, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: projects.find(proj => proj.name === p.name)?.color }}></div>
                      <span className="text-slate-600 font-medium">{p.name}</span>
                    </div>
                    <span className="text-slate-400">{p.value} hrs</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <i className="fa-solid fa-folder-open text-4xl mb-2 opacity-20"></i>
              <p className="text-sm">No allocations yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
