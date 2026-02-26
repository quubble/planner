import { GoogleGenAI } from "@google/genai";
import { Resource, Allocation, CapacitySnapshot, MonthData } from "../types";

export const analyzeCapacity = async (
  resources: Resource[],
  allocations: Allocation[],
  snapshots: CapacitySnapshot[],
  monthlyData: MonthData[]
) => {
  // Fix: Initialize GoogleGenAI using the correct named parameter format and direct process.env usage
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const context = JSON.stringify({
    totalResources: resources.length,
    highUtilization: snapshots.filter(s => s.utilization > 90),
    lowUtilization: snapshots.filter(s => s.utilization < 50 && s.utilization > 0),
    monthlyAverages: monthlyData.map(m => {
      const monthSnapshots = snapshots.filter(s => s.monthIndex === m.index);
      const avgUtil = monthSnapshots.reduce((acc, curr) => acc + curr.utilization, 0) / (resources.length || 1);
      return { month: m.name, avgUtil };
    })
  });

  try {
    // Fix: Use gemini-3-pro-preview for complex reasoning and data analysis tasks
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `As an expert Resource Manager, analyze this 2026 capacity planning data and provide 3 actionable insights or risks. Be brief and professional. Context: ${context}`,
    });
    // Fix: Access response.text directly (property, not a method)
    return response.text;
  } catch (error) {
    console.error("AI analysis failed", error);
    return "Could not generate AI insights at this time. Please check your capacity matrix manually.";
  }
};