
import React, { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { Resource, Project, Allocation, CapacitySnapshot, MonthData } from '../types';

interface AIInsightsHubProps {
  resources: Resource[];
  projects: Project[];
  allocations: Allocation[];
  snapshots: CapacitySnapshot[];
  monthlyData: MonthData[];
}

interface Slide {
  title: string;
  subtitle: string;
  points: string[];
  visualMetric?: string;
}

interface AIResult {
  report: string;
  slides: Slide[];
}

type AnalysisLens = 'executive' | 'resource-optimization' | 'risk-mitigation' | 'financial-foresight';

const AIInsightsHub: React.FC<AIInsightsHubProps> = ({ resources, projects, allocations, snapshots, monthlyData }) => {
  const [result, setResult] = useState<AIResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeLens, setActiveLens] = useState<AnalysisLens>('executive');
  const [viewMode, setViewMode] = useState<'report' | 'slides'>('report');
  const [currentSlide, setCurrentSlide] = useState(0);

  const runAnalysis = async (lens: AnalysisLens = 'executive') => {
    setIsAnalyzing(true);
    setActiveLens(lens);
    setResult(null);

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const dataContext = {
      planYear: 2026,
      summary: {
        totalResources: resources.length,
        totalProjects: projects.length,
        totalPlannedHours: allocations.reduce((acc, a) => acc + a.hours, 0),
        totalSpend: allocations.reduce((acc, a) => {
          const res = resources.find(r => r.id === a.resourceId);
          return acc + (a.hours * (res?.billRate || 0));
        }, 0),
      },
      overloads: snapshots.filter(s => s.utilization > 100).map(s => ({
        resource: resources.find(r => r.id === s.resourceId)?.name,
        month: monthlyData[s.monthIndex].name,
        util: Math.round(s.utilization)
      })).slice(0, 10),
      regionalLoad: projects.reduce((acc: any, p) => {
        acc[p.region] = (acc[p.region] || 0) + 1;
        return acc;
      }, {}),
    };

    let lensPrompt = "";
    switch (lens) {
      case 'resource-optimization':
        lensPrompt = "Focus on resource rebalancing. Identify specific talent pools that are bottlenecks and recommend shifting workloads or hiring needs.";
        break;
      case 'risk-mitigation':
        lensPrompt = "Focus on critical path risks. Identify months where capacity is dangerously thin and project overlap might cause delivery failure.";
        break;
      case 'financial-foresight':
        lensPrompt = "Focus on ROI and SOW burn. Analyze billable efficiency and highlight projects with high cost-to-benefit ratios.";
        break;
      default:
        lensPrompt = "Provide a high-level strategic overview of the 2026 roadmap. Focus on overall stability and readiness for growth.";
    }

    const fullPrompt = `As a Senior Resource Strategist, analyze the 2026 PM capacity matrix data provided. 
    1. Create a detailed written report (Executive Write-up) in Markdown.
    2. Create a 5-slide Executive Presentation (Slides) summarizing the core takeaways.
    
    Data: ${JSON.stringify(dataContext)}
    Focus: ${lensPrompt}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: fullPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              report: { type: Type.STRING, description: "Detailed markdown write-up" },
              slides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    points: { type: Type.ARRAY, items: { type: Type.STRING } },
                    visualMetric: { type: Type.STRING, description: "A key data point for the slide like '140% Util' or '$200k Gap'" }
                  },
                  required: ["title", "subtitle", "points"]
                }
              }
            },
            required: ["report", "slides"]
          }
        }
      });

      const parsed = JSON.parse(response.text);
      setResult(parsed);
      setCurrentSlide(0);
    } catch (err) {
      console.error("AI Analysis Error:", err);
      alert("Failed to analyze data. Please verify your connection and API key.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    runAnalysis('executive');
  }, []);

  const lenses = [
    { id: 'executive', label: 'Exec Summary', icon: 'fa-chess-king', color: 'bg-indigo-600' },
    { id: 'resource-optimization', label: 'Resource Ops', icon: 'fa-people-group', color: 'bg-emerald-600' },
    { id: 'risk-mitigation', label: 'Risk Shield', icon: 'fa-shield-halved', color: 'bg-amber-600' },
    { id: 'financial-foresight', label: 'Finance Lens', icon: 'fa-coins', color: 'bg-rose-600' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header Panel */}
      <div className="bg-slate-900 rounded-[2rem] p-8 text-white relative overflow-hidden shadow-xl border border-white/5">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 blur-[120px] rounded-full -mr-48 -mt-48"></div>
        
        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg ring-1 ring-white/20">
              <i className="fa-solid fa-brain-circuit text-2xl"></i>
            </div>
            <div>
              <h2 className="text-2xl font-black tracking-tight mb-1">Strategic AI Hub <span className="text-indigo-400">2026</span></h2>
              <p className="text-slate-400 text-xs font-medium max-w-sm">Generating leadership-grade presentations and detailed capacity write-ups instantly.</p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {lenses.map((lens) => (
              <button
                key={lens.id}
                onClick={() => runAnalysis(lens.id as AnalysisLens)}
                disabled={isAnalyzing}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border flex items-center gap-2 ${
                  activeLens === lens.id 
                    ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg' 
                    : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                <i className={`fa-solid ${lens.icon}`}></i> {lens.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm min-h-[600px] flex flex-col overflow-hidden">
        {/* Toggle Bar */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex bg-slate-200/50 p-1 rounded-xl">
            <button 
              onClick={() => setViewMode('report')}
              className={`px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'report' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <i className="fa-solid fa-file-lines mr-2"></i> Detailed Write-up
            </button>
            <button 
              onClick={() => setViewMode('slides')}
              className={`px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'slides' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <i className="fa-solid fa-presentation-screen mr-2"></i> Executive Slides
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors" title="Download as PDF">
              <i className="fa-solid fa-file-pdf"></i>
            </button>
            <div className="h-4 w-px bg-slate-200 mx-2"></div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Model: Gemini 3 Pro</span>
          </div>
        </div>

        <div className="flex-1 p-8 relative">
          {isAnalyzing && (
            <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-30 flex flex-col items-center justify-center animate-in fade-in duration-300">
              <div className="w-20 h-20 relative mb-4">
                <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-t-indigo-600 rounded-full animate-spin"></div>
              </div>
              <h3 className="text-xl font-black text-slate-800">Synthesizing Intelligence...</h3>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">Aggregating 2026 Matrix Deltas</p>
            </div>
          )}

          {!result && !isAnalyzing && (
            <div className="h-full flex flex-col items-center justify-center text-slate-300">
              <i className="fa-solid fa-wand-sparkles text-6xl mb-4 opacity-20"></i>
              <p className="text-sm font-bold">Select a lens to start analysis</p>
            </div>
          )}

          {result && viewMode === 'report' && (
            <div className="prose prose-slate max-w-none animate-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                  <i className="fa-solid fa-file-pen"></i>
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-800 m-0">Leadership Write-up</h3>
                  <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest m-0">Strategic Report for Fiscal 2026</p>
                </div>
              </div>
              <div className="text-slate-700 font-medium text-lg leading-relaxed whitespace-pre-wrap pb-12">
                {result.report}
              </div>
            </div>
          )}

          {result && viewMode === 'slides' && (
            <div className="h-full flex flex-col animate-in zoom-in-95 duration-500">
              <div className="flex-1 relative group">
                {/* Slide View */}
                <div className="aspect-[16/9] bg-slate-50 border border-slate-100 rounded-[2rem] shadow-2xl p-16 flex flex-col relative overflow-hidden transition-all hover:border-indigo-200">
                  <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 blur-[80px] rounded-full -mr-40 -mt-40"></div>
                  
                  <div className="relative z-10 flex flex-col h-full">
                    <div className="mb-10">
                      <h4 className="text-4xl font-black text-slate-900 mb-2 leading-tight tracking-tight">
                        {result.slides[currentSlide].title}
                      </h4>
                      <p className="text-lg font-bold text-indigo-500 uppercase tracking-widest opacity-80">
                        {result.slides[currentSlide].subtitle}
                      </p>
                    </div>

                    <div className="flex-1">
                      <ul className="space-y-6">
                        {result.slides[currentSlide].points.map((p, i) => (
                          <li key={i} className="flex items-start gap-4 animate-in slide-in-from-left duration-500" style={{ animationDelay: `${i * 100}ms` }}>
                            <div className="w-2 h-2 rounded-full bg-indigo-600 mt-2 shrink-0"></div>
                            <span className="text-xl text-slate-700 font-medium leading-relaxed">{p}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-auto flex items-end justify-between border-t border-slate-200/50 pt-8">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-slate-900 text-white rounded-lg flex items-center justify-center font-black">26</div>
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          Confidential Leadership Briefing<br/>Project Management Office
                        </div>
                      </div>
                      {result.slides[currentSlide].visualMetric && (
                        <div className="bg-white px-6 py-3 rounded-2xl shadow-sm border border-slate-100 text-center">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Key Insight</p>
                          <p className="text-2xl font-black text-indigo-600">{result.slides[currentSlide].visualMetric}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Controls */}
                <div className="absolute inset-y-0 -left-6 flex items-center">
                  <button 
                    onClick={() => setCurrentSlide(s => Math.max(0, s - 1))}
                    disabled={currentSlide === 0}
                    className="w-12 h-12 bg-white rounded-full shadow-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-indigo-600 disabled:opacity-0 transition-all hover:scale-110 active:scale-95"
                  >
                    <i className="fa-solid fa-chevron-left"></i>
                  </button>
                </div>
                <div className="absolute inset-y-0 -right-6 flex items-center">
                  <button 
                    onClick={() => setCurrentSlide(s => Math.min(result.slides.length - 1, s + 1))}
                    disabled={currentSlide === result.slides.length - 1}
                    className="w-12 h-12 bg-white rounded-full shadow-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-indigo-600 disabled:opacity-0 transition-all hover:scale-110 active:scale-95"
                  >
                    <i className="fa-solid fa-chevron-right"></i>
                  </button>
                </div>
              </div>

              <div className="mt-8 flex items-center justify-center gap-3">
                {result.slides.map((_, i) => (
                  <button 
                    key={i} 
                    onClick={() => setCurrentSlide(i)}
                    className={`h-1.5 transition-all rounded-full ${i === currentSlide ? 'w-10 bg-indigo-600' : 'w-2 bg-slate-200 hover:bg-slate-300'}`}
                  ></button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Info */}
      {result && (
        <div className="bg-indigo-50 border border-indigo-100 p-6 rounded-3xl flex items-start gap-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-indigo-500 shrink-0 ring-4 ring-white">
            <i className="fa-solid fa-lightbulb"></i>
          </div>
          <div>
            <h5 className="text-[10px] font-black text-indigo-900 uppercase tracking-widest mb-1">Analyst Recommendation</h5>
            <p className="text-xs text-indigo-700 font-bold leading-relaxed">
              These insights are generated by analyzing the current {projects.length} project lifecycles and {resources.length} active resource streams. Use the "Executive Slides" for leadership syncs and the "Detailed Write-up" for operational deep-dives.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIInsightsHub;
