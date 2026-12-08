import { GoogleGenAI, Type } from "@google/genai";
import { Box, Truck, OptimizationParams, OptimizationResult } from '../types';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

// Log API key status (without exposing the full key)
if (!apiKey) {
  console.error("VITE_GEMINI_API_KEY is not set!");
} else {
  console.log("API Key loaded:", apiKey.substring(0, 10) + "..." + apiKey.substring(apiKey.length - 4));
}

const ai = new GoogleGenAI({ apiKey });

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        shipmentSummary: {
            type: Type.OBJECT,
            properties: {
                totalWeight: { type: Type.NUMBER },
                totalVolume: { type: Type.NUMBER },
                totalBoxes: { type: Type.INTEGER },
                totalPallets: { type: Type.INTEGER },
                limitingFactor: { 
                    type: Type.STRING,
                    description: "Indicates whether 'Weight' or 'Volume' is the primary constraint for the overall shipment, or 'Balanced'."
                },
            },
             required: ["totalWeight", "totalVolume", "totalBoxes", "totalPallets", "limitingFactor"]
        },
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
        planAnalysis: { 
            type: Type.STRING,
            description: "A very brief, simple analysis formatted as an HTML unordered list (e.g., '<ul><li>Point 1</li><li>Point 2</li></ul>'). Must be concise and use simple language."
        },
        utilization: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    truckInstanceName: { 
                        type: Type.STRING,
                        description: "A unique name for each individual truck, e.g., 'Medium Duty Truck #1'."
                    },
                    truckType: { type: Type.STRING },
                    totalWeight: { type: Type.NUMBER },
                    weightUtilizationPercentage: { type: Type.NUMBER },
                    totalVolume: { type: Type.NUMBER },
                    volumeUtilizationPercentage: { type: Type.NUMBER },
                },
                required: ["truckInstanceName", "truckType", "totalWeight", "weightUtilizationPercentage", "totalVolume", "volumeUtilizationPercentage"]
            },
        },
        economicAnalysis: { 
            type: Type.STRING,
            description: "A very brief, simple economic analysis formatted as an HTML unordered list. Must be concise and use simple language."
        },
        economicScore: {
            type: Type.NUMBER,
            description: "A score from 0 (very poor, high cost) to 100 (excellent, low cost) representing the economic efficiency of the plan."
        },
        recommendations: { 
            type: Type.STRING,
            description: "Very short, simple, actionable recommendations formatted as an HTML unordered list. Must be concise and use simple language."
        },
    },
    required: ["shipmentSummary", "trucksNeeded", "planAnalysis", "utilization", "economicAnalysis", "economicScore", "recommendations"]
};


export const generateShippingPlan = async (
  boxes: Box[],
  trucks: Truck[],
  params: OptimizationParams
): Promise<OptimizationResult> => {
  const prompt = `
    You are an expert logistics and shipping planner. Your task is to create an optimal truck loading plan that respects user-defined constraints.

    **Cargo Details:**
    ${boxes.map(b => `- ${b.count} boxes of "${b.name}" | Dimensions: ${b.length}x${b.width}x${b.height} inches | Weight: ${b.weight} lbs | Stackable: ${b.stackable}`).join('\n')}

    **Available Trucks:**
    ${trucks.map(t => `- ${t.name} | Max Weight: ${t.maxWeight} lbs | Max Volume: ${t.maxVolume} cubic inches`).join('\n')}

    **User-Defined Constraints:**
    - Maximum Weight Utilization Per Truck: ${params.weightUtilization}%
    - Maximum Volume Utilization Per Truck: ${params.volumeUtilization}%

    **Instructions:**
    1.  First, calculate the overall shipment summary:
        - \`totalWeight\`: Sum of (weight * count) for all boxes.
        - \`totalVolume\`: Sum of (length * width * height * count) for all boxes, in cubic inches.
        - \`totalBoxes\`: Sum of 'count' for all boxes.
        - \`totalPallets\`: Estimate the number of standard 48x40 inch pallets needed. Assume stackable items can be stacked up to 60 inches high on a pallet. Be intelligent in this estimation.
        - \`limitingFactor\`: Analyze the total cargo's density against the capacity of the available trucks. Determine if the shipment is primarily constrained by 'Weight' (dense cargo) or 'Volume' (bulky cargo). If they are close, return 'Balanced'.
    2.  Devise a loading plan to ship all cargo using the available trucks.
    3.  **CRITICAL RULE:** Your plan MUST NOT load any single truck beyond the "Maximum Utilization" percentages defined above. For example, if "Maximum Volume Utilization" is 50%, no truck in your plan can be more than 50% full by volume.
    4.  Your primary goal is to use the **minimum number of trucks** possible to transport all the cargo while strictly adhering to the utilization constraints.
    5.  Determine the final number of each truck type needed for the \`trucksNeeded\` array. **BE ACCURATE - count carefully!**
    6.  **CRITICAL:** For the \`utilization\` array, you must provide a separate entry for **each individual truck instance**. The total count in the \`utilization\` array MUST exactly match the sum of all counts in \`trucksNeeded\`. For example:
        - If \`trucksNeeded\` shows "Medium Duty Truck: 2" and "Heavy Duty Truck: 1", then \`utilization\` must have exactly 3 entries total (2 medium + 1 heavy).
        - Create unique names like 'Medium Duty Truck #1', 'Medium Duty Truck #2', 'Heavy Duty Truck #1'.
    7.  For each individual truck instance in \`utilization\`, calculate the total loaded weight and volume, and the corresponding utilization percentages. These calculated percentages MUST be at or below the user-defined maximums.
    8.  Provide a very brief and simple analysis of the plan. **Format this as an HTML unordered list (\`<ul><li>...</li></ul>\`).**
    9.  Offer a very brief and simple economic analysis. **Format this as an HTML unordered list.**
    10. **Calculate an \`economicScore\` from 0 (very poor) to 100 (excellent) based on cost-effectiveness.** A plan using fewer, more utilized trucks is more economical.
    11. Provide very short, simple, and actionable recommendations. **Format this as an HTML unordered list.**
    12. All text for analysis, economics, and recommendations must be extremely concise and easy to understand. Use simple language.
    
    **FINAL VALIDATION:** Before returning, verify that the number of entries in \`utilization\` exactly equals the sum of all \`count\` values in \`trucksNeeded\`.

    Return the result in JSON format according to the provided schema.
  `;

  // Retry logic with exponential backoff
  const maxRetries = 3;
  const baseDelay = 2000; // 2 seconds
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: responseSchema,
        },
      });

      const jsonText = response.text.trim();
      try {
        const result = JSON.parse(jsonText);
        
        // Validate that utilization count matches trucksNeeded
        const expectedTruckCount = result.trucksNeeded.reduce((sum: number, tn: any) => sum + tn.count, 0);
        const actualTruckCount = result.utilization.length;
        
        if (expectedTruckCount !== actualTruckCount) {
          console.warn(`Truck count mismatch! Expected ${expectedTruckCount} trucks from trucksNeeded, but got ${actualTruckCount} in utilization array.`);
          console.warn('TrucksNeeded:', result.trucksNeeded);
          console.warn('Utilization count:', actualTruckCount);
        }
        
        return result;
      } catch (e) {
        console.error("Failed to parse Gemini response as JSON", e);
        console.error("Raw response from API:", jsonText);
        throw new Error("The AI returned an invalid response format.");
      }
    } catch (error: any) {
      const isLastAttempt = attempt === maxRetries - 1;
      const isRetryableError = error?.status === 503 || error?.message?.includes('overloaded') || error?.message?.includes('unavailable');
      
      console.error(`Attempt ${attempt + 1}/${maxRetries} failed:`, error?.message);
      
      // Only retry on 503/overloaded errors
      if (isRetryableError && !isLastAttempt) {
        const delay = baseDelay * Math.pow(2, attempt); // Exponential backoff: 2s, 4s, 8s
        console.log(`Retrying in ${delay/1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue; // Retry
      }
      
      // If not retryable or last attempt, throw detailed error
      console.error("Error calling Gemini API:", error);
      console.error("Error details:", {
        message: error?.message,
        status: error?.status,
        statusText: error?.statusText,
        name: error?.name,
      });
      
      // Check for specific API errors
      if (error?.message?.includes('expired') || error?.message?.includes('API_KEY_INVALID')) {
        throw new Error("❌ API key expired! Please get a new key from https://aistudio.google.com/app/apikey and update .env.local");
      }
      if (error?.message?.includes('API key')) {
        throw new Error("Invalid API key. Please check your VITE_GEMINI_API_KEY in .env.local");
      }
      if (error?.status === 400 && error?.message?.includes('API key')) {
        throw new Error("❌ API key invalid or expired! Get a new key from https://aistudio.google.com/app/apikey");
      }
      if (error?.status === 401 || error?.status === 403) {
        throw new Error("Authentication failed. Please verify your Gemini API key.");
      }
      if (error?.status === 429) {
        throw new Error("Rate limit exceeded. Please try again in a few moments.");
      }
      if (error?.status === 503 || error?.message?.includes('overloaded')) {
        throw new Error("The Gemini API is currently overloaded. Please try again in a moment.");
      }
      if (error?.message?.includes('fetch')) {
        throw new Error("Network error. Please check your internet connection.");
      }
      
      throw new Error(`API Error: ${error?.message || 'Failed to generate shipping plan. Please check your inputs or try again later.'}`);
    }
  }
  
  throw new Error("Maximum retry attempts reached. Please try again later.");
};