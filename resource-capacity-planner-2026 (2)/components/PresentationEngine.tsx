
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { Resource, Project, Allocation, CapacitySnapshot, MonthData } from '../types';

interface PresentationEngineProps {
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
  type: 'title' | 'summary' | 'risk' | 'finance' | 'recommendation';
  visualNote?: string;
}

const PresentationEngine: React.FC<PresentationEngineProps> = ({
  resources, projects, allocations, snapshots, monthlyData
}) => {
  const [slides, setSlides] = useState<Slide[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  const generatePresentation = async () => {
    setIsGenerating(true);
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    // Summary data for AI context
    const summary = {
      year: 2026,
      resourceCount: resources.length,
      projectCount: projects.length,
      totalBudget: projects.reduce((acc, p) => acc + (p.totalBudget || 0), 0),
      criticalOverloads: snapshots.filter(s => s.utilization > 100).length,
      regions: projects.reduce((acc: any, p) => {
        acc[p.region] = (acc[p.region] || 0) + 1;
        return acc;
      }, {}),
    };

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: `Generate a structured executive presentation for leadership based on this capacity matrix data. 
        Format as JSON with an array of "slides". Each slide must have: title, subtitle, points (array of strings), 
        and a type ('title', 'summary', 'risk', 'finance', 'recommendation').
        Data Summary: ${JSON.stringify(summary)}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              slides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    points: { type: Type.ARRAY, items: { type: Type.STRING } },
                    type: { type: Type.STRING },
                    visualNote: { type: Type.STRING }
                  },
                  required: ["title", "subtitle", "points", "type"]
                }
              }
            },
            required: ["slides"]
          }
        }
      });

      const result = JSON.parse(response.text);
      setSlides(result.slides);
      setCurrentSlideIndex(0);
    } catch (error) {
      console.error("Presentation generation failed:", error);
      alert("Failed to generate slides. Please ensure your API key is correct.");
    } finally {
      setIsGenerating(false);
    }
  };

  const nextSlide = () => setCurrentSlideIndex(prev => Math.min(prev + 1, slides.length - 1));
  const prevSlide = () => setCurrentSlideIndex(prev => Math.max(prev - 1, 0));

  if (slides.length === 0) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-8 animate-in fade-in duration-500">
        <div className="w-24 h-24 bg-indigo-100 text-indigo-600 rounded-3xl flex items-center justify-center text-4xl shadow-lg shadow-indigo-100">
          <i className="fa-solid fa-wand-magic-sparkles"></i>
        </div>
        <div className="text-center max-w-lg">
          <h3 className="text-2xl font-black text-slate-800 mb-4 uppercase tracking-tight">AI Strategy Slides</h3>
          <p className="text-slate-500 font-medium">
            Transform your complex capacity matrix and project data into a professional leadership-ready presentation. 
            Powered by Gemini 3 Pro reasoning.
          </p>
        </div>
        <button
          onClick={generatePresentation}
          disabled={isGenerating}
          className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 flex items-center gap-3 disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <i className="fa-solid fa-spinner animate-spin"></i> Analyzing Roadmap...
            </>
          ) : (
            <>
              <i className="fa-solid fa-play"></i> Generate Slides
            </>
          )}
        </button>
      </div>
    );
  }

  const currentSlide = slides[currentSlideIndex];

  return (
    <div className="space-y-8 animate-in zoom-in-95 duration-300">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Leadership Presentation</span>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
          <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Fiscal 2026 Strategy</span>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setSlides([])}
            className="text-[10px] font-black text-slate-400 hover:text-rose-500 uppercase tracking-widest transition-colors"
          >
            Discard & Restart
          </button>
          <div className="h-4 w-px bg-slate-200"></div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Slide {currentSlideIndex + 1} of {slides.length}
          </p>
        </div>
      </div>

      <div className="relative group">
        {/* Slide Canvas */}
        <div className="aspect-[16/9] bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden relative flex flex-col p-16">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-50/50 rounded-full blur-3xl -mr-48 -mt-48 opacity-50"></div>
          
          <div className="relative z-10 flex flex-col h-full">
            <div className="mb-12">
              <h2 className="text-5xl font-black text-slate-900 leading-tight mb-4 tracking-tight">
                {currentSlide.title}
              </h2>
              <p className="text-xl text-indigo-600 font-bold tracking-wide uppercase opacity-80">
                {currentSlide.subtitle}
              </p>
            </div>

            <div className="flex-1">
              <ul className="space-y-6">
                {currentSlide.points.map((point, i) => (
                  <li key={i} className="flex items-start gap-4 animate-in slide-in-from-left duration-500" style={{ animationDelay: `${i * 100}ms` }}>
                    <div className="mt-2.5 w-2 h-2 rounded-full bg-indigo-500 shrink-0 shadow-sm shadow-indigo-200"></div>
                    <span className="text-2xl text-slate-700 font-medium leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-auto border-t border-slate-100 pt-8 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-slate-900 text-white rounded-lg flex items-center justify-center text-sm font-bold">
                  26
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Confidential Strategy Document</p>
                  <p className="text-xs font-bold text-slate-800">Resource Planner Operational Insight</p>
                </div>
              </div>
              {currentSlide.visualNote && (
                <div className="text-[10px] italic text-slate-400 max-w-xs text-right">
                  Visual Note: {currentSlide.visualNote}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Controls Overlay */}
        <div className="absolute inset-y-0 -left-16 flex items-center">
          <button 
            onClick={prevSlide}
            disabled={currentSlideIndex === 0}
            className="w-12 h-12 bg-white rounded-full shadow-lg border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 disabled:opacity-0 transition-all"
          >
            <i className="fa-solid fa-chevron-left"></i>
          </button>
        </div>
        <div className="absolute inset-y-0 -right-16 flex items-center">
          <button 
            onClick={nextSlide}
            disabled={currentSlideIndex === slides.length - 1}
            className="w-12 h-12 bg-white rounded-full shadow-lg border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 disabled:opacity-0 transition-all"
          >
            <i className="fa-solid fa-chevron-right"></i>
          </button>
        </div>
      </div>

      <div className="flex justify-center gap-2">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrentSlideIndex(i)}
            className={`h-1.5 transition-all rounded-full ${i === currentSlideIndex ? 'w-8 bg-indigo-600' : 'w-2 bg-slate-200 hover:bg-slate-300'}`}
          ></button>
        ))}
      </div>
    </div>
  );
};

export default PresentationEngine;
