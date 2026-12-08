import React from 'react';
import { OptimizationParams } from '../types';

interface OptimizationSlidersProps {
  params: OptimizationParams;
  setParams: React.Dispatch<React.SetStateAction<OptimizationParams>>;
}

const OptimizationSliders: React.FC<OptimizationSlidersProps> = ({ params, setParams }) => {
  const handleSliderChange = (param: keyof OptimizationParams, value: number) => {
    setParams(prev => ({ ...prev, [param]: value }));
  };

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="weight" className="block text-sm font-medium text-gray-700">
          Max Weight Utilization: <span className="font-semibold">{params.weightUtilization}%</span>
        </label>
        <input
          id="weight"
          type="range"
          min="0"
          max="100"
          value={params.weightUtilization}
          onChange={(e) => handleSliderChange('weightUtilization', parseInt(e.target.value))}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
        />
        <p className="text-xs text-gray-500 mt-1">Set a maximum weight capacity limit for each truck.</p>
      </div>
      <div>
        <label htmlFor="volume" className="block text-sm font-medium text-gray-700">
          Max Volume Utilization: <span className="font-semibold">{params.volumeUtilization}%</span>
        </label>
        <input
          id="volume"
          type="range"
          min="0"
          max="100"
          value={params.volumeUtilization}
          onChange={(e) => handleSliderChange('volumeUtilization', parseInt(e.target.value))}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
        />
        <p className="text-xs text-gray-500 mt-1">Set a maximum space limit for each truck.</p>
      </div>
    </div>
  );
};

export default OptimizationSliders;