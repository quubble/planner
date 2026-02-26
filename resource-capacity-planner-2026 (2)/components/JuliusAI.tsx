
import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Resource, Allocation, CapacitySnapshot, Project, MonthData } from "../types";

interface JuliusAIProps {
  resources: Resource[];
  projects: Project[];
  allocations: Allocation[];
  snapshots: CapacitySnapshot[];
  monthlyData: MonthData[];
}

const JuliusAI: React.FC<JuliusAIProps> = ({ resources, projects, allocations, snapshots, monthlyData }) => {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedLens, setSelectedLens] = useState<'overall' | 'risk' | 'financial' | 'regional'>('overall');

  const runAnalysis = async (lens: typeof selectedLens = 'overall') => {
    setIsAnalyzing(true);
    setSelectedLens(lens);
    
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Prepare a structured data summary for the AI
    const dataSummary = {
      planYear: 2026,
      resourceCount: resources.length,
      projectCount: projects.length,
      totalBudget: projects.reduce((acc, p) => acc + (p.totalBudget || 0), 0),
      overallUtilization: Math.round(snapshots.reduce((acc, s) => acc + s.utilization, 0) / (snapshots.length || 1)),
      regionalDistribution: projects.reduce((acc: any, p) => {
        acc[p.region] = (acc[p.region] || 0) + 1;
        return acc;
      }, {}),
      criticalOverloads: snapshots.filter(s => s.utilization > 105).map(s => ({
        resource: resources.find(r => r.id === s.resourceId)?.name,
        month: monthlyData[s.monthIndex].name,
        util: Math.round(s.utilization)
      })).slice(0, 10),
      unstaffedProjects: projects.filter(p => !allocations.some(a => a.projectId === p.id)).map(p => p.name)
    };

    let prompt = "";
    switch (lens) {
      case 'risk':
        prompt = `Analyze the 2026 Resource Plan for potential operational risks. Look for bottleneck resources (those with utilization > 100%), gaps in staffing, and months where project timelines clash. Provide 3-4 specific warnings. Data: ${JSON.stringify(dataSummary)}`;
        break;
      case 'financial':
        prompt = `Perform a financial audit of the 2026 Portfolio. Evaluate the SOW budgets vs the planned resource hours. Identify if any projects look under-budgeted for the required effort. Suggest where cost optimization might be needed. Data: ${JSON.stringify(dataSummary)}`;
        break;
      case 'regional':
        prompt = `Analyze the regional distribution of projects and resources. Is the load balanced across GCC, European, MENAT, etc. hubs? Identify hubs that are over-leveraged and those with spare capacity. Data: ${JSON.stringify(dataSummary)}`;
        break;
      default:
        prompt = `Act as Julius AI, a senior strategic analyst. Provide a high-level executive summary of the 2026 capacity matrix. Identify the top 3 strengths and top 3 areas for leadership intervention. Be concise, insightful, and professional. Data: ${JSON.stringify(dataSummary)}`;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt,
        config: {
          temperature: 0.7,
          topP: 0.95,
          topK: 40,
        }
      });
      setAnalysis(response.text || "I was unable to process the data insights at this moment.");
    } catch (err) {
      console.error("Julius AI failed:", err);
      setAnalysis("Analysis failed due to a processing error. Please ensure your API key is valid.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    runAnalysis('overall');
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Julius AI Header */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 blur-[100px] rounded-full -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 blur-[80px] rounded-full -ml-10 -mb-10"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl flex items-center justify-center shadow-xl ring-4 ring-white/10">
              <i className="fa-solid fa-wand-magic-sparkles text-3xl"></i>
            </div>
            <div>
              <h2 className="text-3xl font-black tracking-tight mb-2">Julius AI <span className="text-indigo-400">Analyst</span></h2>
              <p className="text-slate-400 text-sm max-w-md font-medium leading-relaxed">
                Strategic decision support powered by Gemini 3 Pro. Julius evaluates your 2026 capacity matrix to identify risks and growth opportunities.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-2xl flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">System Ready</span>
            </div>
            <button 
              onClick={() => runAnalysis(selectedLens)}
              disabled={isAnalyzing}
              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-lg shadow-indigo-900/50 disabled:opacity-50"
            >
              {isAnalyzing ? <i className="fa-solid fa-circle-notch animate-spin mr-2"></i> : <i className="fa-solid fa-bolt mr-2"></i>}
              Refresh Lens
            </button>
          </div>
        </div>
      </div>

      {/* Analysis Controls */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { id: 'overall', label: 'Exec Summary', icon: 'fa-chess-king' },
          { id: 'risk', label: 'Risk Audit', icon: 'fa-shield-halved' },
          { id: 'financial', label: 'Finance Lens', icon: 'fa-vault' },
          { id: 'regional', label: 'Regional View', icon: 'fa-earth-asia' },
        ].map((lens) => (
          <button
            key={lens.id}
            onClick={() => runAnalysis(lens.id as any)}
            className={`p-4 rounded-3xl border transition-all flex flex-col items-center gap-2 ${
              selectedLens === lens.id 
                ? 'bg-white border-indigo-500 shadow-md ring-2 ring-indigo-50' 
                : 'bg-white border-slate-200 hover:border-indigo-300 text-slate-500'
            }`}
          >
            <i className={`fa-solid ${lens.icon} text-lg ${selectedLens === lens.id ? 'text-indigo-600' : 'text-slate-400'}`}></i>
            <span className="text-[10px] font-black uppercase tracking-widest">{lens.label}</span>
          </button>
        ))}
      </div>

      {/* Main Report Area */}
      <div className="bg-white rounded-[2.5rem] p-10 border border-slate-200 shadow-sm relative min-h-[400px]">
        {isAnalyzing ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm z-10 rounded-[2.5rem]">
            <div className="relative w-24 h-24 mb-6">
              <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-t-indigo-600 rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <i className="fa-solid fa-brain text-2xl text-indigo-600 animate-pulse"></i>
              </div>
            </div>
            <p className="font-bold text-slate-800 text-lg">Julius is calculating...</p>
            <p className="text-sm text-slate-500 font-medium mt-1">Parsing {resources.length} team members and {projects.length} project lifecycles.</p>
          </div>
        ) : null}

        <div className="prose prose-slate max-w-none">
          <div className="flex items-center gap-2 mb-8 border-b border-slate-100 pb-4">
            <span className="text-xs font-black text-indigo-600 uppercase tracking-widest">Report Output</span>
            <div className="h-px flex-1 bg-slate-100"></div>
          </div>
          
          <div className="text-slate-700 font-medium leading-relaxed whitespace-pre-wrap text-lg">
            {analysis || "Click on a lens to begin the strategic analysis."}
          </div>
          
          {!isAnalyzing && analysis && (
            <div className="mt-12 p-6 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-4">
              <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-indigo-500 shrink-0">
                <i className="fa-solid fa-lightbulb"></i>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 mb-1 uppercase tracking-wide">Julius's Disclaimer</p>
                <p className="text-[10px] text-slate-500 leading-tight">
                  This analysis is based on current snapshot data for 2026. AI insights should be used to support leadership judgment, not replace it. Verify all budget figures before committing resources.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default JuliusAI;
