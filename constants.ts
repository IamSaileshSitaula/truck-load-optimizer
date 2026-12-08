
import { Truck } from './types';

export const AVAILABLE_TRUCKS: Truck[] = [
  {
    name: 'Small Box Truck',
    maxWeight: 7500,
    maxVolume: 12 * 12 * 12 * 500, // 500 cubic feet
    description: 'Ideal for local deliveries and smaller loads.'
  },
  {
    name: 'Medium Duty Truck',
    maxWeight: 15000,
    maxVolume: 12 * 12 * 12 * 1000, // 1000 cubic feet
    description: 'Versatile for regional shipping and moderate cargo.'
  },
  {
    name: 'Heavy Duty Semi-Trailer',
    maxWeight: 45000,
    maxVolume: 12 * 12 * 12 * 2800, // 2800 cubic feet
    description: 'Best for long-haul and large volume shipments.'
  },
   {
    name: 'Flatbed Truck',
    maxWeight: 48000,
    maxVolume: 12 * 12 * 12 * 2500, // Volume is less constrained
    description: 'For oversized or irregularly shaped cargo.'
  }
];
