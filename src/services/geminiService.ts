
import { GoogleGenAI, Type } from "@google/genai";
import { Box, Truck, OptimizationParams, OptimizationResult } from '../types';

// FIX: Initialize the GoogleGenAI client directly with the environment variable as per guidelines, assuming it's always available.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        trucksNeeded: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    truckType: { type: Type.STRING },
                    count: { type: Type.INTEGER },
                },
                required: ["truckType", "count"]
            },
        },
        planAnalysis: { type: Type.STRING },
        utilization: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    truckType: { type: Type.STRING },
                    totalWeight: { type: Type.NUMBER },
                    weightUtilizationPercentage: { type: Type.NUMBER },
                    totalVolume: { type: Type.NUMBER },
                    volumeUtilizationPercentage: { type: Type.NUMBER },
                },
                required: ["truckType", "totalWeight", "weightUtilizationPercentage", "totalVolume", "volumeUtilizationPercentage"]
            },
        },
        economicAnalysis: { type: Type.STRING },
        recommendations: { type: Type.STRING },
    },
    required: ["trucksNeeded", "planAnalysis", "utilization", "economicAnalysis", "recommendations"]
};


export const generateShippingPlan = async (
  boxes: Box[],
  trucks: Truck[],
  params: OptimizationParams
): Promise<OptimizationResult> => {
  const prompt = `
    You are an expert logistics and shipping planner. Your task is to create an optimal truck loading plan.

    **Cargo Details:**
    ${boxes.map(b => `- ${b.count} boxes of "${b.name}" | Dimensions: ${b.length}x${b.width}x${b.height} inches | Weight: ${b.weight} lbs | Stackable: ${b.stackable}`).join('\n')}

    **Available Trucks:**
    ${trucks.map(t => `- ${t.name} | Max Weight: ${t.maxWeight} lbs | Max Volume: ${t.maxVolume} cubic inches`).join('\n')}

    **Optimization Priorities:**
    - Economy Focus: ${params.economy}/100
    - Weight Utilization: ${params.weightUtilization}/100
    - Volume Utilization: ${params.volumeUtilization}/100

    **Instructions:**
    1.  Calculate the most efficient way to load the cargo into the available trucks, considering the specified priorities.
    2.  Determine the number of each truck type needed. The goal is to use the fewest trucks possible while respecting the priorities.
    3.  Provide a clear, professional analysis of your proposed plan. Explain why it's optimal.
    4.  For each truck used, calculate the total weight and volume of the cargo loaded. Then, calculate the percentage of weight and volume capacity utilized.
    5.  Offer an economic analysis, discussing the cost-effectiveness of the plan.
    6.  Provide actionable recommendations. For example, suggest if using a different truck type would be more efficient or if the load could be consolidated further.

    Return the result in JSON format according to the provided schema.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    // FIX: Simplified the JSON parsing logic. The `response.text` property contains the JSON string, which is then parsed. This removes convoluted and unreachable code.
    const jsonText = response.text.trim();
    try {
      return JSON.parse(jsonText);
    } catch (e) {
      console.error("Failed to parse Gemini response as JSON", e);
      console.error("Raw response from API:", jsonText);
      throw new Error("The AI returned an invalid response format.");
    }
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to generate shipping plan. Please check your inputs or try again later.");
  }
};
