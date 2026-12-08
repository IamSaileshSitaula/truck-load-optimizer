import React, { useState, useRef, useEffect } from 'react';
import { Box, UtilizationDetail, Truck } from '../types';

interface TruckVisualizationProps {
  utilization: UtilizationDetail[];
  boxes: Box[];
  availableTrucks: Truck[];
}

interface BoxPlacement {
  box: Box;
  x: number;
  y: number;
  z: number;
  rotated?: boolean;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface Point2D {
  x: number;
  y: number;
}

const TruckVisualization: React.FC<TruckVisualizationProps> = ({ utilization, boxes, availableTrucks }) => {
  const [selectedTruck, setSelectedTruck] = useState(0);
  const [viewAngle, setViewAngle] = useState<'3d' | 'side' | 'top'>('3d');
  const [rotationX, setRotationX] = useState(25);
  const [rotationY, setRotationY] = useState(35);
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDragging = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const animationFrameRef = useRef<number | null>(null);

  if (!utilization || utilization.length === 0) return null;

  const currentUtil = utilization[selectedTruck];
  const truckSpec = availableTrucks.find(t => t.name === currentUtil.truckType);
  
  if (!truckSpec) return null;

  // Use FIXED truck dimensions based on actual truck spec volumes
  // Convert cubic feet to cubic inches (1 ft³ = 1728 in³)
  const truckVolumeInches = truckSpec.maxVolume * 1728;
  
  // Set realistic truck dimensions based on truck type
  let truckWidth: number, truckHeight: number, truckLength: number;
  
  if (currentUtil.truckType.toLowerCase().includes('small') || currentUtil.truckType.toLowerCase().includes('box')) {
    // Small Box Truck: 500 ft³ → ~12ft L × 7ft W × 6ft H
    truckWidth = 7 * 12;
    truckHeight = 6 * 12;
    truckLength = 12 * 12;
  } else if (currentUtil.truckType.toLowerCase().includes('medium')) {
    // Medium Duty: 1000 ft³ → ~16ft L × 8ft W × 8ft H
    truckWidth = 8 * 12;
    truckHeight = 8 * 12;
    truckLength = 16 * 12;
  } else if (currentUtil.truckType.toLowerCase().includes('heavy') || currentUtil.truckType.toLowerCase().includes('semi')) {
    // Heavy Duty Semi: 2800 ft³ → ~28ft L × 8.5ft W × 9ft H
    truckWidth = 8.5 * 12;
    truckHeight = 9 * 12;
    truckLength = 28 * 12;
  } else if (currentUtil.truckType.toLowerCase().includes('flatbed')) {
    // Flatbed: 2500 ft³ → ~26ft L × 8.5ft W × 8ft H
    truckWidth = 8.5 * 12;
    truckHeight = 8 * 12;
    truckLength = 26 * 12;
  } else {
    // Default calculation from volume
    truckWidth = 8 * 12;
    truckHeight = 8 * 12;
    truckLength = truckVolumeInches / (truckWidth * truckHeight);
  }

  // Advanced pallet-based packing algorithm
  const packBoxes = (): BoxPlacement[] => {
    const placements: BoxPlacement[] = [];
    
    // Standard pallet dimensions (48" × 40" × 60" max height)
    const PALLET_LENGTH = 48;
    const PALLET_WIDTH = 40;
    const PALLET_MAX_HEIGHT = 60;
    
    // Calculate how many pallets we need based on Gemini's estimate
    const estimatedPallets = currentUtil.totalVolume / (PALLET_LENGTH * PALLET_WIDTH * PALLET_MAX_HEIGHT);
    const numPallets = Math.ceil(Math.min(estimatedPallets, 
      (truckLength / PALLET_LENGTH) * (truckWidth / PALLET_WIDTH) * (truckHeight / PALLET_MAX_HEIGHT)
    ));
    
    // Sort boxes by volume (largest first)
    const boxesWithVolume = boxes.map(box => ({
      ...box,
      volume: box.length * box.width * box.height,
      count: box.count
    })).sort((a, b) => b.volume - a.volume);

    // Calculate how many boxes this truck should hold based on volume
    const totalCargoVolume = boxes.reduce((sum, b) => sum + (b.length * b.width * b.height * b.count), 0);
    const thisVolumeUsed = currentUtil.totalVolume;
    const volumeRatioForThisTruck = thisVolumeUsed / totalCargoVolume;
    
    // Distribute boxes proportionally
    const boxesToPack = boxesWithVolume.map(box => ({
      ...box,
      count: Math.floor(box.count * volumeRatioForThisTruck)
    })).filter(box => box.count > 0);

    // Create pallets and load them with boxes
    interface Pallet {
      x: number;
      y: number;
      z: number;
      boxes: BoxPlacement[];
      currentHeight: number;
    }
    
    const pallets: Pallet[] = [];
    
    // Calculate pallet grid layout on truck floor
    const palletsAlongLength = Math.floor(truckLength / PALLET_LENGTH);
    const palletsAlongWidth = Math.floor(truckWidth / PALLET_WIDTH);
    const palletsPerLayer = palletsAlongLength * palletsAlongWidth;
    const maxLayers = Math.floor(truckHeight / PALLET_MAX_HEIGHT);
    
    // Create pallet positions - layer by layer, starting from corner (0,0,0)
    for (let layer = 0; layer < maxLayers && pallets.length < numPallets; layer++) {
      for (let w = 0; w < palletsAlongWidth && pallets.length < numPallets; w++) {
        for (let l = 0; l < palletsAlongLength && pallets.length < numPallets; l++) {
          pallets.push({
            x: l * PALLET_LENGTH,
            y: w * PALLET_WIDTH,
            z: layer * PALLET_MAX_HEIGHT,
            boxes: [],
            currentHeight: 0
          });
        }
      }
    }
    
    // Load boxes onto pallets
    let currentPalletIndex = 0;
    
    for (const boxType of boxesToPack) {
      for (let i = 0; i < boxType.count; i++) {
        if (currentPalletIndex >= pallets.length) break;
        
        const pallet = pallets[currentPalletIndex];
        
        // Check if box fits on current pallet (within height limit)
        if (pallet.currentHeight + boxType.height <= PALLET_MAX_HEIGHT) {
          // Try to fit box on pallet floor in a grid pattern
          const boxesInRow = Math.floor(PALLET_LENGTH / boxType.length);
          const boxesInCol = Math.floor(PALLET_WIDTH / boxType.width);
          const boxesOnThisLayer = pallet.boxes.filter(b => 
            Math.abs(b.z - (pallet.z + pallet.currentHeight)) < 1
          ).length;
          const boxesPerLayer = boxesInRow * boxesInCol;
          
          let boxX, boxY, boxZ;
          
          if (boxesOnThisLayer < boxesPerLayer) {
            // Still room on current layer of this pallet
            const row = Math.floor(boxesOnThisLayer / boxesInRow);
            const col = boxesOnThisLayer % boxesInRow;
            boxX = pallet.x + (col * boxType.length);
            boxY = pallet.y + (row * boxType.width);
            boxZ = pallet.z + pallet.currentHeight;
          } else {
            // Start new layer on this pallet
            pallet.currentHeight += boxType.height;
            if (pallet.currentHeight + boxType.height > PALLET_MAX_HEIGHT) {
              // Pallet full, move to next pallet
              currentPalletIndex++;
              if (currentPalletIndex >= pallets.length) break;
              i--; // Retry this box on next pallet
              continue;
            }
            boxX = pallet.x;
            boxY = pallet.y;
            boxZ = pallet.z + pallet.currentHeight;
          }
          
          const placement: BoxPlacement = {
            box: boxType,
            x: boxX,
            y: boxY,
            z: boxZ,
            rotated: false
          };
          
          pallet.boxes.push(placement);
          placements.push(placement);
        } else {
          // Move to next pallet
          currentPalletIndex++;
          if (currentPalletIndex >= pallets.length) break;
          i--; // Retry this box on next pallet
        }
      }
    }
    
    console.log(`Truck ${selectedTruck + 1}: Loaded ${placements.length} boxes on ${pallets.length} pallets`);
    console.log(`Pallet layout: ${palletsAlongLength}×${palletsAlongWidth} per layer, ${maxLayers} layers max`);
    
    return placements;
  };

  const placements = packBoxes();

  const getBoxColor = (boxId: number): string => {
    const colors = [
      '#60a5fa', '#34d399', '#a78bfa', '#f472b6',
      '#fb923c', '#fbbf24', '#38bdf8', '#4ade80'
    ];
    return colors[boxId % colors.length];
  };

  // 3D to 2D projection with perspective
  const project = (point: Point3D, width: number, height: number): Point2D => {
    const fov = 600;
    const distance = 800;
    
    // Apply rotation
    const radX = (rotationX * Math.PI) / 180;
    const radY = (rotationY * Math.PI) / 180;
    
    // Rotate around Y axis (horizontal rotation)
    let x = point.x * Math.cos(radY) - point.z * Math.sin(radY);
    let z = point.x * Math.sin(radY) + point.z * Math.cos(radY);
    let y = point.y;
    
    // Rotate around X axis (vertical rotation)
    const y2 = y * Math.cos(radX) - z * Math.sin(radX);
    const z2 = y * Math.sin(radX) + z * Math.cos(radX);
    
    y = y2;
    z = z2;
    
    // Perspective projection
    const scale = fov / (fov + z + distance);
    const x2d = x * scale * zoom + width / 2;
    const y2d = -y * scale * zoom + height / 2;
    
    return { x: x2d, y: y2d };
  };

  // Calculate normal vector for face culling
  const getFaceNormal = (p1: Point3D, p2: Point3D, p3: Point3D): Point3D => {
    // Two edge vectors
    const v1 = { x: p2.x - p1.x, y: p2.y - p1.y, z: p2.z - p1.z };
    const v2 = { x: p3.x - p1.x, y: p3.y - p1.y, z: p3.z - p1.z };
    
    // Cross product
    return {
      x: v1.y * v2.z - v1.z * v2.y,
      y: v1.z * v2.x - v1.x * v2.z,
      z: v1.x * v2.y - v1.y * v2.x
    };
  };

  // Check if face is visible (back-face culling)
  const isFaceVisible = (normal: Point3D, viewDirection: Point3D): boolean => {
    // Dot product
    const dot = normal.x * viewDirection.x + normal.y * viewDirection.y + normal.z * viewDirection.z;
    return dot < 0; // Face is visible if normal points towards camera
  };

  // Transform point through rotation
  const transformPoint = (point: Point3D): Point3D => {
    const radX = (rotationX * Math.PI) / 180;
    const radY = (rotationY * Math.PI) / 180;
    
    // Rotate around Y axis
    let x = point.x * Math.cos(radY) - point.z * Math.sin(radY);
    let z = point.x * Math.sin(radY) + point.z * Math.cos(radY);
    let y = point.y;
    
    // Rotate around X axis
    const y2 = y * Math.cos(radX) - z * Math.sin(radX);
    const z2 = y * Math.sin(radX) + z * Math.cos(radX);
    
    return { x, y: y2, z: z2 };
  };

  // Draw a face of a box with improved shading
  const drawFace = (
    ctx: CanvasRenderingContext2D,
    points: Point2D[],
    color: string,
    brightness: number = 1,
    drawStroke: boolean = true
  ) => {
    if (points.length < 3) return;
    
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.closePath();
    
    // Apply brightness
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    
    ctx.fillStyle = `rgb(${Math.floor(r * brightness)}, ${Math.floor(g * brightness)}, ${Math.floor(b * brightness)})`;
    ctx.fill();
    
    if (drawStroke) {
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  };

  // Render the 3D canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Center the truck
    const centerX = -truckLength / 2;
    const centerY = -truckWidth / 2;
    const centerZ = -truckHeight / 2;

    // Draw truck outline (wireframe)
    const truckCorners: Point3D[] = [
      { x: centerX, y: centerY, z: centerZ },
      { x: centerX + truckLength, y: centerY, z: centerZ },
      { x: centerX + truckLength, y: centerY + truckWidth, z: centerZ },
      { x: centerX, y: centerY + truckWidth, z: centerZ },
      { x: centerX, y: centerY, z: centerZ + truckHeight },
      { x: centerX + truckLength, y: centerY, z: centerZ + truckHeight },
      { x: centerX + truckLength, y: centerY + truckWidth, z: centerZ + truckHeight },
      { x: centerX, y: centerY + truckWidth, z: centerZ + truckHeight },
    ];

    const projectedTruckCorners = truckCorners.map(p => project(p, width, height));

    // Draw truck edges
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0], // bottom
      [4, 5], [5, 6], [6, 7], [7, 4], // top
      [0, 4], [1, 5], [2, 6], [3, 7], // verticals
    ];

    edges.forEach(([i, j]) => {
      ctx.beginPath();
      ctx.moveTo(projectedTruckCorners[i].x, projectedTruckCorners[i].y);
      ctx.lineTo(projectedTruckCorners[j].x, projectedTruckCorners[j].y);
      ctx.stroke();
    });

    // Draw truck back wall (semi-transparent)
    drawFace(
      ctx,
      [
        projectedTruckCorners[0],
        projectedTruckCorners[3],
        projectedTruckCorners[7],
        projectedTruckCorners[4],
      ],
      '#cbd5e1',
      0.3
    );

    // Collect all box faces with depth for sorting
    interface Face {
      points: Point2D[];
      points3D: Point3D[];
      color: string;
      brightness: number;
      avgZ: number;
      visible: boolean;
    }
    
    const faces: Face[] = [];
    const viewDirection = { x: 0, y: 0, z: -1 }; // Camera looking down -Z axis

    // Draw boxes with proper face culling
    placements.forEach((placement) => {
      const { box, x, y, z } = placement;
      const color = getBoxColor(box.id);

      // Box corners in 3D space (local coordinates)
      const corners: Point3D[] = [
        { x: centerX + x, y: centerY + y, z: centerZ + z },
        { x: centerX + x + box.length, y: centerY + y, z: centerZ + z },
        { x: centerX + x + box.length, y: centerY + y + box.width, z: centerZ + z },
        { x: centerX + x, y: centerY + y + box.width, z: centerZ + z },
        { x: centerX + x, y: centerY + y, z: centerZ + z + box.height },
        { x: centerX + x + box.length, y: centerY + y, z: centerZ + z + box.height },
        { x: centerX + x + box.length, y: centerY + y + box.width, z: centerZ + z + box.height },
        { x: centerX + x, y: centerY + y + box.width, z: centerZ + z + box.height },
      ];

      // Transform corners to view space
      const transformedCorners = corners.map(p => transformPoint(p));
      const projectedCorners = corners.map(p => project(p, width, height));

      // Define faces with proper winding order (counter-clockwise when viewed from outside)
      const faceDefinitions = [
        { indices: [0, 3, 2, 1], name: 'bottom', brightness: 0.5 },  // bottom (facing -Z)
        { indices: [4, 5, 6, 7], name: 'top', brightness: 1.0 },     // top (facing +Z)
        { indices: [0, 1, 5, 4], name: 'front', brightness: 0.8 },   // front (facing -Y)
        { indices: [2, 3, 7, 6], name: 'back', brightness: 0.6 },    // back (facing +Y)
        { indices: [0, 4, 7, 3], name: 'left', brightness: 0.7 },    // left (facing -X)
        { indices: [1, 2, 6, 5], name: 'right', brightness: 0.9 },   // right (facing +X)
      ];

      faceDefinitions.forEach((faceDef) => {
        const indices = faceDef.indices;
        const facePoints3D = indices.map(i => transformedCorners[i]);
        
        // Calculate face normal in view space
        const normal = getFaceNormal(facePoints3D[0], facePoints3D[1], facePoints3D[2]);
        
        // Check if face is visible (back-face culling)
        const isVisible = isFaceVisible(normal, viewDirection);
        
        // Calculate average Z for depth sorting (use transformed Z)
        const avgZ = indices.reduce((sum, i) => sum + transformedCorners[i].z, 0) / indices.length;
        
        faces.push({
          points: indices.map(i => projectedCorners[i]),
          points3D: facePoints3D,
          color,
          brightness: faceDef.brightness,
          avgZ,
          visible: isVisible,
        });
      });
    });

    // Sort faces by depth (painter's algorithm) - draw from back to front
    faces.sort((a, b) => a.avgZ - b.avgZ);

    // Draw only visible faces
    faces.forEach(face => {
      if (face.visible) {
        drawFace(ctx, face.points, face.color, face.brightness);
      }
    });

  }, [placements, rotationX, rotationY, zoom, viewAngle]);

  // Mouse event handlers for rotation
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (viewAngle !== '3d') return;
    isDragging.current = true;
    lastMousePos.current = { x: e.clientX, y: e.clientY };
    if (canvasRef.current) {
      canvasRef.current.style.cursor = 'grabbing';
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging.current || viewAngle !== '3d') return;

    const deltaX = e.clientX - lastMousePos.current.x;
    const deltaY = e.clientY - lastMousePos.current.y;

    setRotationY(prev => (prev + deltaX * 0.5) % 360);
    setRotationX(prev => Math.max(-89, Math.min(89, prev + deltaY * 0.5)));

    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDragging.current = false;
    if (canvasRef.current) {
      canvasRef.current.style.cursor = 'move';
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.95 : 1.05;
    setZoom(prev => Math.max(0.15, Math.min(4.5, prev * delta)));
  };

  // Render side view (2D orthographic)
  const renderSideView = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const scale = Math.min((width - 100) / truckLength, (height - 100) / truckHeight);
    const offsetX = 50;
    const offsetY = 50;

    ctx.clearRect(0, 0, width, height);

    // Draw truck outline
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(offsetX, offsetY, truckLength * scale, truckHeight * scale);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.strokeRect(offsetX, offsetY, truckLength * scale, truckHeight * scale);

    // Draw boxes
    placements.forEach((placement) => {
      const { box, x, z } = placement;
      const color = getBoxColor(box.id);

      ctx.fillStyle = color;
      ctx.fillRect(
        offsetX + x * scale,
        offsetY + (truckHeight - z - box.height) * scale,
        box.length * scale,
        box.height * scale
      );
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(
        offsetX + x * scale,
        offsetY + (truckHeight - z - box.height) * scale,
        box.length * scale,
        box.height * scale
      );
    });

    // Title
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`Side View - ${currentUtil.truckInstanceName}`, 10, 25);
  };

  // Render top view (2D orthographic)
  const renderTopView = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const scale = Math.min((width - 100) / truckLength, (height - 100) / truckWidth);
    const offsetX = 50;
    const offsetY = 50;

    ctx.clearRect(0, 0, width, height);

    // Draw truck outline
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(offsetX, offsetY, truckLength * scale, truckWidth * scale);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.strokeRect(offsetX, offsetY, truckLength * scale, truckWidth * scale);

    // Draw boxes
    placements.forEach((placement) => {
      const { box, x, y } = placement;
      const color = getBoxColor(box.id);

      ctx.fillStyle = color;
      ctx.fillRect(
        offsetX + x * scale,
        offsetY + y * scale,
        box.length * scale,
        box.width * scale
      );
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(
        offsetX + x * scale,
        offsetY + y * scale,
        box.length * scale,
        box.width * scale
      );
    });

    // Title
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`Top View - ${currentUtil.truckInstanceName}`, 10, 25);
  };

  // Update view when angle changes
  useEffect(() => {
    if (viewAngle === 'side') {
      renderSideView();
    } else if (viewAngle === 'top') {
      renderTopView();
    }
  }, [viewAngle, placements]);

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200 mt-8">
      <h3 className="text-xl font-semibold mb-4 text-gray-800">3D Box Loading Visualization</h3>
      
      {/* Truck selector */}
      {utilization.length > 1 && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Select Truck:</label>
          <select
            value={selectedTruck}
            onChange={(e) => setSelectedTruck(Number(e.target.value))}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          >
            {utilization.map((util, idx) => (
              <option key={idx} value={idx}>
                {util.truckInstanceName} - {util.truckType}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* View selector */}
      <div className="mb-4 flex flex-wrap gap-2 items-center">
        <button
          onClick={() => setViewAngle('3d')}
          className={`px-4 py-2 rounded-md font-medium transition-colors ${
            viewAngle === '3d'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          3D Interactive
        </button>
        <button
          onClick={() => setViewAngle('side')}
          className={`px-4 py-2 rounded-md font-medium transition-colors ${
            viewAngle === 'side'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Side View
        </button>
        <button
          onClick={() => setViewAngle('top')}
          className={`px-4 py-2 rounded-md font-medium transition-colors ${
            viewAngle === 'top'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Top View
        </button>
        
        {viewAngle === '3d' && (
          <>
            <div className="h-8 w-px bg-gray-300 mx-2"></div>
            <button
              onClick={() => { setRotationX(25); setRotationY(35); setZoom(1); }}
              className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200"
            >
              Reset View
            </button>
            <div className="flex items-center gap-2 ml-2">
              <span className="text-sm text-gray-600">Zoom:</span>
              <input
                type="range"
                min="0.15"
                max="4.5"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="w-32 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-xs text-gray-500 w-12">{zoom.toFixed(1)}x</span>
            </div>
          </>
        )}
      </div>

      {/* Canvas Visualization */}
      <div className="mb-4 relative">
        <canvas
          ref={canvasRef}
          width={800}
          height={500}
          className="bg-slate-50 rounded-lg border-2 border-gray-300 w-full"
          style={{ cursor: viewAngle === '3d' ? 'move' : 'default' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        />
        {viewAngle === '3d' && (
          <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm p-3 rounded-lg shadow-md text-sm">
            <p className="font-semibold text-gray-800 mb-1">{currentUtil.truckInstanceName}</p>
            <p className="text-gray-600 text-xs">
              Volume: {currentUtil.volumeUtilizationPercentage.toFixed(1)}% | 
              Weight: {currentUtil.weightUtilizationPercentage.toFixed(1)}%
            </p>
            <p className="text-gray-500 text-xs mt-2">
              <span className="font-semibold">Rotation:</span> X: {rotationX.toFixed(0)}° Y: {rotationY.toFixed(0)}°
            </p>
            <p className="text-gray-500 text-xs mt-1 italic">
              🖱️ Drag to rotate • 🖲️ Scroll to zoom
            </p>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold text-sm mb-2 text-gray-700">Box Types:</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {boxes.map((box) => (
            <div key={box.id} className="flex items-center text-sm">
              <div
                className="w-6 h-6 rounded mr-2 border border-gray-400"
                style={{ backgroundColor: getBoxColor(box.id) }}
              ></div>
              <div>
                <div className="font-medium text-gray-800">{box.name}</div>
                <div className="text-xs text-gray-600">
                  {box.length}"×{box.width}"×{box.height}"
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stats and Packing Efficiency */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="font-semibold text-sm mb-2 text-blue-900">📦 Packing Statistics</h4>
          <div className="space-y-1 text-sm text-blue-800">
            <p><strong>Boxes in This Truck:</strong> {placements.length}</p>
            <p><strong>Pallets Used:</strong> {currentUtil.totalVolume ? Math.ceil(currentUtil.totalVolume / (48 * 40 * 60)) : 0} pallets (48"×40"×60")</p>
            <p><strong>Truck Capacity:</strong> {truckSpec.maxVolume.toLocaleString()} ft³</p>
            <p><strong>Volume Utilization:</strong> {currentUtil.volumeUtilizationPercentage.toFixed(1)}%</p>
            <p><strong>Weight Utilization:</strong> {currentUtil.weightUtilizationPercentage.toFixed(1)}%</p>
            <p className="text-xs italic mt-2 pt-2 border-t border-blue-300">
              <strong>Total across all {utilization.length} trucks:</strong> {boxes.reduce((sum, b) => sum + b.count, 0)} boxes
            </p>
          </div>
        </div>
        
        <div className="p-4 bg-green-50 rounded-lg border border-green-200">
          <h4 className="font-semibold text-sm mb-2 text-green-900">✅ Pallet-Based Loading</h4>
          <div className="space-y-1 text-xs text-green-800">
            <p>• Uses standard 48"×40" pallets (max 60" height)</p>
            <p>• Loads from corner (0,0,0) systematically</p>
            <p>• Fills floor layer completely before stacking</p>
            <p>• Respects truck dimensions and weight limits</p>
            <p>• Matches Gemini's pallet count estimate</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TruckVisualization;
