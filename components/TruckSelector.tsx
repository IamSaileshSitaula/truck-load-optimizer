import React from 'react';
import { Truck } from '../types';

interface TruckSelectorProps {
  availableTrucks: Truck[];
  selectedTrucks: Truck[];
  setSelectedTrucks: React.Dispatch<React.SetStateAction<Truck[]>>;
}

const TruckSelector: React.FC<TruckSelectorProps> = ({ availableTrucks, selectedTrucks, setSelectedTrucks }) => {
  const handleToggleTruck = (truck: Truck) => {
    setSelectedTrucks(prev => {
      const isSelected = prev.some(t => t.name === truck.name);
      if (isSelected) {
        return prev.filter(t => t.name !== truck.name);
      } else {
        return [...prev, truck];
      }
    });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">Select one or more truck types to consider for the plan.</p>
      {availableTrucks.map(truck => {
        const isSelected = selectedTrucks.some(t => t.name === truck.name);
        return (
          <div
            key={truck.name}
            onClick={() => handleToggleTruck(truck)}
            className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${isSelected ? 'bg-indigo-50 border-indigo-500 shadow-sm' : 'bg-white border-gray-300 hover:border-indigo-400'}`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-gray-800">{truck.name}</h4>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center border-2 ${isSelected ? 'bg-indigo-600 border-indigo-600' : 'border-gray-400'}`}>
                {isSelected && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>}
              </div>
            </div>
            <p className="text-sm text-gray-500 mt-1">{truck.description}</p>
            <div className="text-xs text-gray-600 mt-2 space-x-4">
              <span><strong>Weight:</strong> {truck.maxWeight.toLocaleString()} lbs</span>
              <span><strong>Volume:</strong> {(truck.maxVolume / (12*12*12)).toLocaleString()} ft³</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TruckSelector;