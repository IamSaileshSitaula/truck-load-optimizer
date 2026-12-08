export interface Box {
  id: number;
  name: string;
  length: number;
  width: number;
  height: number;
  weight: number;
  count: number;
  stackable: boolean;
}

export interface Truck {
  name: string;
  maxWeight: number;
  maxVolume: number;
  description: string;
}

export interface OptimizationParams {
  weightUtilization: number;
  volumeUtilization: number;
}

export interface ShipmentSummary {
    totalWeight: number;
    totalVolume: number;
    totalBoxes: number;
    totalPallets: number;
    limitingFactor: string;
}

export interface TruckNeed {
    truckType: string;
    count: number;
}

export interface UtilizationDetail {
    truckInstanceName: string;
    truckType: string;
    totalWeight: number;
    weightUtilizationPercentage: number;
    totalVolume: number;
    volumeUtilizationPercentage: number;
}

export interface OptimizationResult {
    shipmentSummary: ShipmentSummary;
    trucksNeeded: TruckNeed[];
    planAnalysis: string;
    utilization: UtilizationDetail[];
    economicAnalysis: string;
    economicScore: number;
    recommendations: string;
}

export interface SavedPlan {
    boxes: Box[];
    selectedTrucks: Truck[];
    optimizationParams: OptimizationParams;
    result: OptimizationResult | null;
}