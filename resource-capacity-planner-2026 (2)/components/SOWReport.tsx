
import React, { useMemo } from 'react';
import { Project, Resource, Allocation, MonthData } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface SOWReportProps {
  projects: Project[];
  resources: Resource[];
  allocations: Allocation[];
  monthlyCapacities: MonthData[];
}

const SOWReport: React.FC<SOWReportProps> = ({ projects, resources, allocations, monthlyCapacities }) => {
  const sowData = useMemo(() => {
    // Group projects by SOW/PO Number
    const groups: { [key: string]: { 
      projects: Project[], 
      totalBudget: number, 
      totalEstimatedHours: number,
      actualHours: number,
      actualCost: number,
      monthlyBurn: { [month: number]: number }
    }} = {};

    projects.forEach(p => {
      const sow = p.sowPoNumber || 'UNASSIGNED';
      if (!groups[sow]) {
        groups[sow] = { 
          projects: [], 
          totalBudget: 0, 
          totalEstimatedHours: 0, 
          actualHours: 0, 
          actualCost: 0,
          monthlyBurn: {}
        };
      }
      groups[sow].projects.push(p);
      groups[sow].totalBudget += p.totalBudget || 0;
      groups[sow].totalEstimatedHours += p.estimatedHours || 0;
    });

    // Calculate actuals from allocations
    allocations.forEach(a => {
      const project = projects.find(p => p.id === a.projectId);
      if (project) {
        const sow = project.sowPoNumber || 'UNASSIGNED';
        const resource = resources.find(r => r.id === a.resourceId);
        const rate = resource?.billRate || 0;
        
        groups[sow].actualHours += a.hours;
        groups[sow].actualCost += (a.hours * rate);
        
        if (!groups[sow].monthlyBurn[a.monthIndex]) {
          groups[sow].monthlyBurn[a.monthIndex] = 0;
        }
        groups[sow].monthlyBurn[a.monthIndex] += (a.hours * rate);
      }
    });

    return Object.entries(groups).map(([sow, data]) => ({
      sow,
      ...data,
      budgetUtilization: data.totalBudget > 0 ? (data.actualCost / data.totalBudget) * 100 : 0,
      hourUtilization: data.totalEstimatedHours > 0 ? (data.actualHours / data.totalEstimatedHours) * 100 : 0
    })).sort((a, b) => b.totalBudget - a.totalBudget);
  }, [projects, allocations, resources]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200">
            <i className="fa-solid fa-file-invoice-dollar text-xl"></i>
          </div>
          <div>
            <h3 className="font-extrabold text-slate-800 text-xl tracking-tight">SOW/PO Wise Data Hub</h3>
            <p className="text-sm text-slate-500 font-medium">Consolidated financial and capacity insights grouped by contractual identifiers.</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-6 pr-4">
          <div className="text-right">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active SOWs</p>
            <p className="text-xl font-black text-slate-800">{sowData.length}</p>
          </div>
          <div className="w-px h-10 bg-slate-100"></div>
          <div className="text-right">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total SOW Budget</p>
            <p className="text-xl font-black text-indigo-600">
              {sowData.reduce((acc, curr) => acc + curr.totalBudget, 0).toLocaleString()} <span className="text-xs">AED</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {sowData.map((data, idx) => (
          <div key={idx} className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col group hover:border-indigo-300 transition-all">
            <div className="p-8 border-b border-slate-50 bg-slate-50/30">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-indigo-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">Contract</span>
                    <h4 className="font-black text-slate-800 text-xl tracking-tight">{data.sow}</h4>
                  </div>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">
                    {data.projects.length} {data.projects.length === 1 ? 'Project' : 'Projects'} under this SOW
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Financial Health</p>
                  <span className={`text-sm font-black ${data.budgetUtilization > 100 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {data.budgetUtilization > 100 ? 'OVER BUDGET' : 'WITHIN BUDGET'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                   <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Total Budget</p>
                   <p className="text-sm font-black text-slate-800">{data.totalBudget.toLocaleString()}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                   <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Actual Spend</p>
                   <p className="text-sm font-black text-indigo-600">{data.actualCost.toLocaleString()}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                   <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Est. Effort</p>
                   <p className="text-sm font-black text-slate-800">{data.totalEstimatedHours}h</p>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                   <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Actual Hours</p>
                   <p className="text-sm font-black text-slate-800">{data.actualHours}h</p>
                </div>
              </div>
            </div>

            <div className="p-8 flex-1 flex flex-col">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                {/* Financial Burn Progress */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-black text-slate-600 uppercase tracking-widest">Budget Utilization</h5>
                    <span className="text-xs font-black text-indigo-600">{Math.round(data.budgetUtilization)}%</span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${data.budgetUtilization > 100 ? 'bg-rose-500' : 'bg-indigo-500'}`}
                      style={{ width: `${Math.min(data.budgetUtilization, 100)}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-[10px] font-bold text-slate-400 italic">
                    <span>0% Start</span>
                    <span>{data.totalBudget.toLocaleString()} AED Max</span>
                  </div>
                </div>

                {/* Effort Burn Progress */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-black text-slate-600 uppercase tracking-widest">Resource Capacity Burn</h5>
                    <span className="text-xs font-black text-emerald-600">{Math.round(data.hourUtilization)}%</span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-emerald-500 rounded-full transition-all duration-1000"
                      style={{ width: `${Math.min(data.hourUtilization, 100)}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-[10px] font-bold text-slate-400 italic">
                    <span>0h Start</span>
                    <span>{data.totalEstimatedHours}h Est.</span>
                  </div>
                </div>
              </div>

              {/* Monthly Cost Distribution Chart */}
              <div className="flex-1 min-h-[150px] mb-6">
                <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Monthly Financial Burn (AED)</h5>
                <div className="h-32 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyCapacities.map(m => ({ 
                      name: m.name.substring(0, 3), 
                      burn: data.monthlyBurn[m.index] || 0 
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                      <Tooltip 
                        cursor={{ fill: '#f8fafc' }}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '10px' }}
                      />
                      <Bar dataKey="burn" fill="#6366f1" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Sub-projects list */}
              <div className="mt-auto pt-6 border-t border-slate-50">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Linked Projects</p>
                <div className="flex flex-wrap gap-2">
                  {data.projects.map(p => (
                    <div key={p.id} className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }}></div>
                      <span className="text-[10px] font-bold text-slate-700">{p.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {sowData.length === 0 && (
        <div className="bg-white p-20 rounded-[3rem] border border-slate-200 border-dashed text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-300">
            <i className="fa-solid fa-folder-open text-4xl"></i>
          </div>
          <h4 className="text-xl font-bold text-slate-800 mb-2">No SOW/PO Data Available</h4>
          <p className="text-slate-500 max-w-sm mx-auto">Create projects and assign them SOW/PO numbers in the Projects tab to see consolidated financial reports here.</p>
        </div>
      )}
    </div>
  );
};

export default SOWReport;
