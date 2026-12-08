import React from 'react';
import { Box } from '../types';
import { PlusIcon, TrashIcon } from './icons';

interface BoxInputTableProps {
  boxes: Box[];
  setBoxes: React.Dispatch<React.SetStateAction<Box[]>>;
}

const BoxInputTable: React.FC<BoxInputTableProps> = ({ boxes, setBoxes }) => {
  const handleInputChange = (id: number, field: keyof Box, value: string | number | boolean) => {
    setBoxes(boxes.map(box => box.id === id ? { ...box, [field]: value } : box));
  };

  const addBox = () => {
    const newId = boxes.length > 0 ? Math.max(...boxes.map(b => b.id)) + 1 : 1;
    setBoxes([...boxes, { id: newId, name: '', length: 0, width: 0, height: 0, weight: 0, count: 1, stackable: true }]);
  };

  const removeBox = (id: number) => {
    setBoxes(boxes.filter(box => box.id !== id));
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Box Name</th>
            <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dimensions (in)</th>
            <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Weight (lbs)</th>
            <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
            <th scope="col" className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Stackable</th>
            <th scope="col" className="relative px-3 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {boxes.map(box => (
            <tr key={box.id}>
              <td className="px-3 py-2 whitespace-nowrap">
                <input
                  type="text"
                  value={box.name}
                  onChange={(e) => handleInputChange(box.id, 'name', e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                  placeholder="e.g. Electronics"
                />
              </td>
              <td className="px-3 py-2 whitespace-nowrap">
                <div className="flex items-center space-x-1">
                  <input type="number" value={box.length} min="0" onChange={(e) => handleInputChange(box.id, 'length', Number(e.target.value))} className="w-16 mt-1 rounded-md border-gray-300 shadow-sm sm:text-sm"/>
                  <span className="text-gray-500">x</span>
                  <input type="number" value={box.width} min="0" onChange={(e) => handleInputChange(box.id, 'width', Number(e.target.value))} className="w-16 mt-1 rounded-md border-gray-300 shadow-sm sm:text-sm"/>
                  <span className="text-gray-500">x</span>
                  <input type="number" value={box.height} min="0" onChange={(e) => handleInputChange(box.id, 'height', Number(e.target.value))} className="w-16 mt-1 rounded-md border-gray-300 shadow-sm sm:text-sm"/>
                </div>
              </td>
              <td className="px-3 py-2 whitespace-nowrap">
                <input
                  type="number"
                  value={box.weight}
                  min="0"
                  onChange={(e) => handleInputChange(box.id, 'weight', Number(e.target.value))}
                  className="mt-1 block w-24 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
              </td>
              <td className="px-3 py-2 whitespace-nowrap">
                <input
                  type="number"
                  value={box.count}
                  min="0"
                  onChange={(e) => handleInputChange(box.id, 'count', Number(e.target.value))}
                  className="mt-1 block w-24 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
              </td>
              <td className="px-3 py-2 whitespace-nowrap text-center">
                 <input
                  type="checkbox"
                  checked={box.stackable}
                  onChange={(e) => handleInputChange(box.id, 'stackable', e.target.checked)}
                  className="h-5 w-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
              </td>
              <td className="px-3 py-2 whitespace-nowrap text-right text-sm font-medium">
                <button onClick={() => removeBox(box.id)} className="text-rose-600 hover:text-rose-800">
                  <TrashIcon className="h-5 w-5" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4">
        <button
          onClick={addBox}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
          Add Box Type
        </button>
      </div>
    </div>
  );
};

export default BoxInputTable;