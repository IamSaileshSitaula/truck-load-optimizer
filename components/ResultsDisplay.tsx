import React, { useState } from 'react';
import { OptimizationResult, Box, Truck, UtilizationDetail, SavedPlan, OptimizationParams } from '../types';
import { CheckCircleIcon, LightBulbIcon, ScaleIcon, ChartBarIcon, CubeIcon, BoxesIcon, PalletIcon, WeightIcon, ConstraintIcon } from './icons';
import TruckVisualization from './TruckVisualization';

interface ResultsDisplayProps {
  result: OptimizationResult;
  setResult: React.Dispatch<React.SetStateAction<OptimizationResult | null>>;
  boxes: Box[];
  availableTrucks: Truck[];
  selectedTrucks: Truck[];
  optimizationParams: OptimizationParams;
  onPlanSaved: () => void;
}

const ProgressBar: React.FC<{ value: number; color: string }> = ({ value, color }) => (
  <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
    <div
      className={`h-4 rounded-full ${color} transition-all duration-500`}
      style={{ width: `${Math.max(value, 0)}%` }}
    ></div>
  </div>
);

const CARGO_COLORS = [
  'bg-sky-400', 'bg-teal-400', 'bg-violet-400', 'bg-fuchsia-400',
  'bg-emerald-400', 'bg-indigo-400', 'bg-rose-400', 'bg-amber-400'
];

const SAVE_KEY = 'truckLoadOptimizerPlan';

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ result, setResult, boxes, availableTrucks, selectedTrucks, optimizationParams, onPlanSaved }) => {
  const [distributionError, setDistributionError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  
  const boxColorMap = new Map<string, string>();
  boxes.forEach((box, index) => {
    if (box.name) {
      boxColorMap.set(box.name, CARGO_COLORS[index % CARGO_COLORS.length]);
    }
  });

  const handleUtilizationChange = (instanceName: string, field: 'weight' | 'volume', percentage: number) => {
    if (!result || !result.shipmentSummary || result.shipmentSummary.totalVolume === 0) return;

    const newResult = JSON.parse(JSON.stringify(result)) as OptimizationResult;
    const utils = newResult.utilization;
    const averageDensity = result.shipmentSummary.totalWeight / result.shipmentSummary.totalVolume;

    const utilIndex = utils.findIndex((u) => u.truckInstanceName === instanceName);
    if (utilIndex === -1) return;

    const currentUtil = utils[utilIndex];
    const truckSpec = availableTrucks.find(t => t.name === currentUtil.truckType);
    if (!truckSpec) return;

    const oldWeight = currentUtil.totalWeight;
    let weightChange = 0;
    let volumeChange = 0;

    if (field === 'weight') {
        const potentialNewWeight = (percentage / 100) * truckSpec.maxWeight;
        weightChange = potentialNewWeight - oldWeight;
        volumeChange = averageDensity > 0 ? weightChange / averageDensity : 0;
    } else {
        const potentialNewVolume = (percentage / 100) * truckSpec.maxVolume;
        volumeChange = potentialNewVolume - currentUtil.totalVolume;
        weightChange = volumeChange * averageDensity;
    }
    
    // Clamp the change based on the truck's own limits
    const newTentativeWeight = currentUtil.totalWeight + weightChange;
    const newTentativeVolume = currentUtil.totalVolume + volumeChange;

    if (newTentativeWeight > truckSpec.maxWeight) {
        weightChange = truckSpec.maxWeight - currentUtil.totalWeight;
        volumeChange = averageDensity > 0 ? weightChange / averageDensity : 0;
    }
    if (newTentativeWeight < 0) {
        weightChange = -currentUtil.totalWeight;
        volumeChange = averageDensity > 0 ? weightChange / averageDensity : 0;
    }
    if (newTentativeVolume > truckSpec.maxVolume) {
        volumeChange = truckSpec.maxVolume - currentUtil.totalVolume;
        weightChange = volumeChange * averageDensity;
    }
    if (newTentativeVolume < 0) {
        volumeChange = -currentUtil.totalVolume;
        weightChange = volumeChange * averageDensity;
    }

    // Distribute the change among other trucks
    const otherUtils = utils.filter((_, i) => i !== utilIndex);
    if (otherUtils.length > 0) {
        let remainingWeightToDistribute = -weightChange;
        let remainingVolumeToDistribute = -volumeChange;
        
        let totalAbsorbableWeight = 0;
        let totalRemovableWeight = 0;
        let totalAbsorbableVolume = 0;
        let totalRemovableVolume = 0;

        otherUtils.forEach(u => {
            const spec = availableTrucks.find(t => t.name === u.truckType);
            if(spec) {
                totalAbsorbableWeight += spec.maxWeight - u.totalWeight;
                totalRemovableWeight += u.totalWeight;
                totalAbsorbableVolume += spec.maxVolume - u.totalVolume;
                totalRemovableVolume += u.totalVolume;
            }
        });

        if (remainingWeightToDistribute > 0 && totalAbsorbableWeight < remainingWeightToDistribute) {
             // Not enough capacity in other trucks, scale down the change
             const scale = totalAbsorbableWeight / remainingWeightToDistribute;
             weightChange *= scale;
             volumeChange *= scale;
             remainingWeightToDistribute = -weightChange;
             remainingVolumeToDistribute = -volumeChange;
        } else if (remainingWeightToDistribute < 0 && totalRemovableWeight < Math.abs(remainingWeightToDistribute)) {
            // Not enough load in other trucks to remove, scale down
            const scale = totalRemovableWeight / Math.abs(remainingWeightToDistribute);
            weightChange *= scale;
            volumeChange *= scale;
            remainingWeightToDistribute = -weightChange;
            remainingVolumeToDistribute = -volumeChange;
        }


        // Apply final change to current truck
        currentUtil.totalWeight += weightChange;
        currentUtil.totalVolume += volumeChange;

        // Distribute to others
        for (const otherUtil of otherUtils) {
            const otherSpec = availableTrucks.find(t => t.name === otherUtil.truckType);
            if (!otherSpec) continue;

            if (remainingWeightToDistribute > 0) {
                const capacity = otherSpec.maxWeight - otherUtil.totalWeight;
                const share = (capacity / totalAbsorbableWeight) * remainingWeightToDistribute;
                otherUtil.totalWeight += share;
            } else if (remainingWeightToDistribute < 0) {
                const share = (otherUtil.totalWeight / totalRemovableWeight) * remainingWeightToDistribute;
                otherUtil.totalWeight += share;
            }

            if (remainingVolumeToDistribute > 0) {
                const capacity = otherSpec.maxVolume - otherUtil.totalVolume;
                const share = (capacity / totalAbsorbableVolume) * remainingWeightToDistribute;
                otherUtil.totalVolume += share;
            } else if (remainingVolumeToDistribute < 0) {
                const share = (otherUtil.totalVolume / totalRemovableVolume) * remainingVolumeToDistribute;
                otherUtil.totalVolume += share;
            }
        }
    } else {
        // No other trucks to balance with, just apply clamped change
        currentUtil.totalWeight += weightChange;
        currentUtil.totalVolume += volumeChange;
    }
    
    // Final recalculation of percentages
    utils.forEach(util => {
        const spec = availableTrucks.find(t => t.name === util.truckType);
        if (spec) {
            util.weightUtilizationPercentage = spec.maxWeight > 0 ? (util.totalWeight / spec.maxWeight) * 100 : 0;
            util.volumeUtilizationPercentage = spec.maxVolume > 0 ? (util.totalVolume / spec.maxVolume) * 100 : 0;
        }
    });

    setResult(newResult);
  };
  
  const handleDistributeEvenly = () => {
    if (!result || result.utilization.length <= 1) return;
    setDistributionError(null);

    const newResult = JSON.parse(JSON.stringify(result)) as OptimizationResult;
    const numTrucks = newResult.utilization.length;
    
    const totalCargoWeight = newResult.utilization.reduce((sum, util) => sum + util.totalWeight, 0);
    const evenWeight = totalCargoWeight / numTrucks;
    const totalCargoVolume = newResult.utilization.reduce((sum, util) => sum + util.totalVolume, 0);
    const evenVolume = totalCargoVolume / numTrucks;

    const validationErrors: string[] = [];

    for (const util of newResult.utilization) {
        const truckSpec = availableTrucks.find(t => t.name === util.truckType);
        if (!truckSpec) continue;
        
        const overloadedMessages: string[] = [];
        if (evenWeight > truckSpec.maxWeight) {
            overloadedMessages.push(`weight (requires ${Math.round(evenWeight).toLocaleString()} lbs, limit is ${truckSpec.maxWeight.toLocaleString()} lbs)`);
        }
        if (evenVolume > truckSpec.maxVolume) {
            const evenVolumeFt3 = Math.round(evenVolume / (12*12*12));
            const maxVolumeFt3 = Math.round(truckSpec.maxVolume / (12*12*12));
            overloadedMessages.push(`volume (requires ${evenVolumeFt3.toLocaleString()} ft³, limit is ${maxVolumeFt3.toLocaleString()} ft³)`);
        }
        
        if (overloadedMessages.length > 0) {
            validationErrors.push(`'${util.truckInstanceName}' would be overloaded by ${overloadedMessages.join(' and ')}.`);
        }
    }

    if (validationErrors.length > 0) {
        setDistributionError(`Cannot distribute evenly. ${validationErrors.join(' ')}`);
        setTimeout(() => setDistributionError(null), 8000);
        return;
    }

    newResult.utilization.forEach(util => {
        const truckSpec = availableTrucks.find(t => t.name === util.truckType);
        if (!truckSpec) return;
        
        util.totalWeight = evenWeight;
        util.weightUtilizationPercentage = (evenWeight / truckSpec.maxWeight) * 100;
        
        util.totalVolume = evenVolume;
        util.volumeUtilizationPercentage = (evenVolume / truckSpec.maxVolume) * 100;
    });

    setResult(newResult);
  };
  
  const getMeterColor = (score: number) => {
    if (score < 40) return 'bg-rose-500';
    if (score < 75) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  const getLimitingFactor = (util: UtilizationDetail): string => {
    const delta = util.weightUtilizationPercentage - util.volumeUtilizationPercentage;
    if (delta > 5) return 'Weight';
    if (delta < -5) return 'Volume';
    return 'Balanced';
  };

  const handleSavePlan = () => {
    setSaveStatus('saving');
    try {
        const planToSave: SavedPlan = {
            boxes,
            selectedTrucks,
            optimizationParams,
            result,
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(planToSave));
        onPlanSaved();
        setSaveStatus('saved');
    } catch (error) {
        console.error("Failed to save plan:", error);
        setSaveStatus('idle');
    } finally {
        setTimeout(() => setSaveStatus('idle'), 2000);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200 animate-fade-in">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Optimal Shipping Plan</h2>
            <div className="flex items-center space-x-2 mt-2 sm:mt-0">
                <button
                  onClick={handleSavePlan}
                  disabled={saveStatus !== 'idle'}
                  className="px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
                >
                  {saveStatus === 'saved' ? 'Plan Saved!' : 'Save Plan'}
                </button>
            </div>
        </div>
      
       {result.shipmentSummary && (
        <div className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-gray-800">Shipment Summary</h3>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="bg-white border border-slate-300 p-4 rounded-lg flex items-center">
                    <WeightIcon className="h-8 w-8 text-gray-500 mr-4 flex-shrink-0" />
                    <div>
                        <p className="text-sm text-gray-600">Total Weight</p>
                        <p className="text-xl font-bold text-gray-800">{result.shipmentSummary.totalWeight.toLocaleString()} lbs</p>
                    </div>
                </div>
                <div className="bg-white border border-slate-300 p-4 rounded-lg flex items-center">
                    <CubeIcon className="h-8 w-8 text-gray-500 mr-4 flex-shrink-0" />
                    <div>
                        <p className="text-sm text-gray-600">Total Volume</p>
                        <p className="text-xl font-bold text-gray-800">{(result.shipmentSummary.totalVolume / (12*12*12)).toLocaleString(undefined, {maximumFractionDigits: 0})} ft³</p>
                    </div>
                </div>
                <div className="bg-white border border-slate-300 p-4 rounded-lg flex items-center">
                    <BoxesIcon className="h-8 w-8 text-gray-500 mr-4 flex-shrink-0" />
                    <div>
                        <p className="text-sm text-gray-600">Total Boxes</p>
                        <p className="text-xl font-bold text-gray-800">{result.shipmentSummary.totalBoxes.toLocaleString()}</p>
                    </div>
                </div>
                <div className="bg-white border border-slate-300 p-4 rounded-lg flex items-center">
                    <PalletIcon className="h-8 w-8 text-gray-500 mr-4 flex-shrink-0" />
                    <div>
                        <p className="text-sm text-gray-600">Est. Pallets</p>
                        <p className="text-xl font-bold text-gray-800">{result.shipmentSummary.totalPallets.toLocaleString()}</p>
                    </div>
                </div>
                 <div className="bg-white border border-slate-300 p-4 rounded-lg flex items-center">
                    <ConstraintIcon className="h-8 w-8 text-gray-500 mr-4 flex-shrink-0" />
                    <div>
                        <p className="text-sm text-gray-600">Limiting Factor</p>
                        <p className="text-xl font-bold text-gray-800">{result.shipmentSummary.limitingFactor}</p>
                    </div>
                </div>
            </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {result.trucksNeeded.map((truckNeed, index) => (
          <div key={index} className="bg-indigo-50 p-4 rounded-lg text-center">
            <p className="text-lg font-medium text-indigo-800">{truckNeed.truckType}</p>
            <p className="text-4xl font-bold text-indigo-600">{truckNeed.count}</p>
            <p className="text-sm text-indigo-700">Truck(s) required</p>
          </div>
        ))}
      </div>

      {result.utilization.length > 0 && (
        <div className="mb-8 p-4 border rounded-lg bg-slate-100">
          <h3 className="text-xl font-semibold mb-4 text-gray-800">Visual Load Summary</h3>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {result.utilization.map((util) => (
              <div key={util.truckInstanceName} className="bg-white p-4 rounded-lg border">
                <h4 className="font-semibold text-lg mb-3 text-gray-800">{util.truckInstanceName}</h4>
                <div className="flex items-center gap-2 sm:gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-16 sm:w-12 sm:h-20 bg-gray-300 rounded-l-md border-r-2 border-gray-500 flex items-center justify-center">
                        <div className="w-2 h-4 border-2 border-gray-600 rounded-sm -mr-1"></div>
                    </div>
                  </div>
                  <div className="w-full h-16 sm:h-20 bg-gray-200 border-2 border-gray-400 relative rounded-r-md overflow-hidden">
                    <div 
                      style={{ width: `${Math.max(util.volumeUtilizationPercentage, 0)}%` }} 
                      className="h-full bg-violet-500 opacity-75 absolute top-0 left-0 flex items-center justify-center transition-all duration-500"
                    >
                       <span className="text-white font-bold text-sm sm:text-base">{util.volumeUtilizationPercentage.toFixed(1)}%</span>
                    </div>
                    <div className="absolute inset-0 border-t-2 border-b-2 border-gray-400/50 my-3"></div>
                  </div>
                </div>
                <div className="mt-3">
                    <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium text-gray-700">Weight Utilization</span>
                        <span className="text-sm font-medium text-gray-700">{util.weightUtilizationPercentage.toFixed(1)}%</span>
                    </div>
                    <ProgressBar value={util.weightUtilizationPercentage} color="bg-teal-500" />
                </div>
                 <div className="text-xs text-gray-600 mt-2 text-right">
                  <strong>Limiting Factor:</strong> <span className="font-semibold">{getLimitingFactor(util)}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6">
              <h4 className="font-semibold text-md mb-2 text-gray-700">Cargo Legend</h4>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {boxes.map((box) => box.name && (
                   <div key={box.id} className="flex items-center text-sm text-gray-600">
                      <span className={`w-4 h-4 rounded-sm mr-2 ${boxColorMap.get(box.name)}`}></span>
                      {box.name}
                   </div>
                ))}
              </div>
          </div>
        </div>
      )}

      {/* 3D Box Loading Visualization */}
      <TruckVisualization 
        utilization={result.utilization}
        boxes={boxes}
        availableTrucks={availableTrucks}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold mb-3 flex items-center text-gray-800"><ChartBarIcon className="h-6 w-6 mr-2 text-gray-500" /> Plan Analysis</h3>
            <div className="text-gray-600 leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: result.planAnalysis }}></div>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-3 flex items-center text-gray-800"><ScaleIcon className="h-6 w-6 mr-2 text-gray-500" /> Economic Analysis</h3>
            <div className="mb-2">
                <div className="flex justify-between text-xs font-medium text-gray-600 mb-1">
                    <span>Poor</span>
                    <span>Fair</span>
                    <span>Excellent</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
                    <div
                        className={`h-4 rounded-full transition-all duration-500 ${getMeterColor(result.economicScore)}`}
                        style={{ width: `${result.economicScore}%` }}
                    />
                </div>
            </div>
            <div className="text-gray-600 leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: result.economicAnalysis }}></div>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-3 flex items-center text-gray-800"><LightBulbIcon className="h-6 w-6 mr-2 text-gray-500" /> Recommendations</h3>
            <div className="text-gray-600 leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: result.recommendations }}></div>
          </div>
        </div>
        
        <div className="bg-slate-100 p-6 rounded-lg">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-800">Utilization Details</h3>
              <div className="flex items-center space-x-2 mt-2 sm:mt-0" role="group">
                  <button
                    onClick={handleDistributeEvenly}
                    disabled={!result || result.utilization.length <= 1}
                    className="px-4 py-2 border border-gray-400 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 disabled:bg-gray-200 disabled:cursor-not-allowed"
                    title="Distribute Cargo Evenly"
                  >
                    Distribute Cargo Evenly
                  </button>
              </div>
            </div>
            {distributionError && <div className="bg-red-100 border border-red-200 text-red-700 text-sm p-3 rounded-md mb-4" role="alert">{distributionError}</div>}
            <div className="space-y-6">
            {result.utilization.map((util) => {
                return (
                <div key={util.truckInstanceName}>
                    <h4 className="font-semibold text-lg mb-2">{util.truckInstanceName}</h4>
                    <div className="space-y-3">
                        <div>
                            <div className="flex justify-between mb-1">
                                <span className="text-sm font-medium text-gray-700">Weight Utilization</span>
                                <span className="text-sm font-medium text-gray-700">{util.weightUtilizationPercentage.toFixed(1)}%</span>
                            </div>
                            <div className="flex items-center mt-1 space-x-2">
                                <input
                                    type="range"
                                    value={util.weightUtilizationPercentage}
                                    onChange={(e) => handleUtilizationChange(util.truckInstanceName, 'weight', Number(e.target.value))}
                                    min="0"
                                    max="100"
                                    step="0.1"
                                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
                                    aria-label={`${util.truckInstanceName} weight slider`}
                                />
                                <span className="text-sm text-gray-600 w-28 text-right">{Math.round(util.totalWeight).toLocaleString()} lbs</span>
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between mb-1">
                                <span className="text-sm font-medium text-gray-700">Volume Utilization</span>
                                <span className="text-sm font-medium text-gray-700">{util.volumeUtilizationPercentage.toFixed(1)}%</span>
                            </div>
                             <div className="flex items-center mt-1 space-x-2">
                                <input
                                    type="range"
                                    value={util.volumeUtilizationPercentage}
                                    onChange={(e) => handleUtilizationChange(util.truckInstanceName, 'volume', Number(e.target.value))}
                                    min="0"
                                    max="100"
                                    step="0.1"
                                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-violet-600"
                                    aria-label={`${util.truckInstanceName} volume slider`}
                                />
                                <span className="text-sm text-gray-600 w-28 text-right">{Math.round(util.totalVolume / (12*12*12)).toLocaleString()} ft³</span>
                            </div>
                        </div>
                    </div>
                </div>
                );
            })}
            </div>
        </div>
      </div>
    </div>
  );
};

export default ResultsDisplay;