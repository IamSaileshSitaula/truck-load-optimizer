import React, { useState, useEffect } from 'react';
import { Box, Truck, OptimizationParams, OptimizationResult, SavedPlan } from './types';
import { AVAILABLE_TRUCKS } from './constants';
import { generateShippingPlan } from './services/geminiService';
import BoxInputTable from './components/BoxInputTable';
import TruckSelector from './components/TruckSelector';
import OptimizationSliders from './components/OptimizationSliders';
import ResultsDisplay from './components/ResultsDisplay';
import { TruckIcon } from './components/icons';

const SAVE_KEY = 'truckLoadOptimizerPlan';

const App: React.FC = () => {
  const [boxes, setBoxes] = useState<Box[]>([
    { id: 1, name: 'Small Gadgets', length: 12, width: 8, height: 6, weight: 5, count: 100, stackable: true },
    { id: 2, name: 'Medium Parts', length: 24, width: 18, height: 12, weight: 25, count: 50, stackable: true },
    { id: 3, name: 'Large Equipment', length: 48, width: 40, height: 36, weight: 200, count: 10, stackable: false },
  ]);

  const [selectedTrucks, setSelectedTrucks] = useState<Truck[]>([AVAILABLE_TRUCKS[0]]);

  const [optimizationParams, setOptimizationParams] = useState<OptimizationParams>({
    weightUtilization: 80,
    volumeUtilization: 90,
  });

  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [savedPlanExists, setSavedPlanExists] = useState<boolean>(false);

  useEffect(() => {
    // Check for a saved plan on initial load
    if (localStorage.getItem(SAVE_KEY)) {
      setSavedPlanExists(true);
    }
  }, []);
  
  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      if (selectedTrucks.length === 0) {
        throw new Error("Please select at least one truck type.");
      }
       if (boxes.some(b => b.count <= 0 || b.length <= 0 || b.width <= 0 || b.height <= 0 || b.weight <= 0)) {
        throw new Error("Please ensure all box dimensions, weights, and counts are positive numbers.");
      }
      const generatedResult = await generateShippingPlan(boxes, selectedTrucks, optimizationParams);
      setResult(generatedResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleLoadPlan = () => {
    try {
      const savedDataString = localStorage.getItem(SAVE_KEY);
      if (savedDataString) {
        const savedData: SavedPlan = JSON.parse(savedDataString);
        setBoxes(savedData.boxes);
        setSelectedTrucks(savedData.selectedTrucks);
        setOptimizationParams(savedData.optimizationParams);
        setResult(savedData.result);
        setError(null);
      }
    } catch (e) {
      setError("Failed to load saved plan. The data may be corrupted.");
      localStorage.removeItem(SAVE_KEY);
      setSavedPlanExists(false);
    }
  };


  return (
    <div className="min-h-screen bg-slate-200 text-gray-800">
      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center space-x-3">
            <TruckIcon className="h-8 w-8 text-indigo-600" />
            <h1 className="text-2xl font-bold text-gray-900">Intelligent Truck Load Optimizer</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-md border border-gray-200">
              <h2 className="text-xl font-semibold mb-4 text-gray-800">1. Define Your Cargo</h2>
              <BoxInputTable boxes={boxes} setBoxes={setBoxes} />
            </div>
            <div className="space-y-8">
              <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                <h2 className="text-xl font-semibold mb-4 text-gray-800">2. Select Trucks</h2>
                <TruckSelector 
                  availableTrucks={AVAILABLE_TRUCKS} 
                  selectedTrucks={selectedTrucks} 
                  setSelectedTrucks={setSelectedTrucks} 
                />
              </div>
              <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                <h2 className="text-xl font-semibold mb-4 text-gray-800">3. Set Priorities</h2>
                <OptimizationSliders params={optimizationParams} setParams={setOptimizationParams} />
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-4">
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full md:w-auto inline-flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generating Plan...
                </>
              ) : 'Generate Optimal Loading Plan'}
            </button>
            <button
              onClick={handleLoadPlan}
              disabled={!savedPlanExists || loading}
              className="w-full md:w-auto inline-flex items-center justify-center px-8 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:bg-gray-200 disabled:cursor-not-allowed disabled:text-gray-400 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
             Load Saved Plan
            </button>
          </div>

          {error && (
            <div className="bg-rose-50 border-l-4 border-rose-500 text-rose-700 p-4 rounded-md" role="alert">
              <p className="font-bold">Error</p>
              <p>{error}</p>
            </div>
          )}

          {result && !loading && (
             <ResultsDisplay 
                result={result} 
                setResult={setResult}
                boxes={boxes} 
                availableTrucks={AVAILABLE_TRUCKS}
                selectedTrucks={selectedTrucks}
                optimizationParams={optimizationParams}
                onPlanSaved={() => setSavedPlanExists(true)}
             />
          )}
        </div>
      </main>
    </div>
  );
};

export default App;