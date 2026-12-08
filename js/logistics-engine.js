// =============================================================================
// Enterprise Truck Load Optimizer — Core Logistics Engine (Zero-Dependency ES Module)
// Pillars 1–6:
//   1. Axle Weight Distribution & Center of Gravity (DOT Static Equilibrium)
//   2. Multi-Stop (LIFO / FILO) Sequencing & Inversion Detection
//   3. Granular Stacking (3-Axis Rotation, Max Top-Load, Max Layers), Real Pallet Tare & Obstructions
//   4. Fleet Yard Availability, Multi-Temp Reefers & Real Dollar Cost Optimization
//   5. Deeper DOT Hazmat Compliance (49 CFR §177.848 Segregation & 1,001 lb Placards)
//   6. Live Manual 3D Pallet Override Recalculation
// =============================================================================

export const IN3_PER_FT3 = 1728;
export const PALLET_L = 48;
export const PALLET_W = 40;
export const PALLET_H = 60;
export const SCALE = 1 / 12; // 1 Three.js unit = 12 inches (1 ft)

export const BOX_PALETTE = [
  '#38bdf8', '#f87171', '#fb923c', '#34d399',
  '#a78bfa', '#f472b6', '#fbbf24', '#2dd4bf',
  '#60a5fa', '#a3e635'
];

export const PALLET_TYPES = [
  'Standard 48×40 Wood',
  'Heavy-Duty Skid',
  'Hazmat Containment Pallet',
  'Plastic Hygienic Pallet'
];

export const PALLET_SPECS = {
  'Standard 48×40 Wood': {
    tareWeightLbs: 45,
    heightIn: 5.5,
    lengthIn: 48,
    widthIn: 40,
    color: '#c4955c'
  },
  'Heavy-Duty Skid': {
    tareWeightLbs: 65,
    heightIn: 6.0,
    lengthIn: 48,
    widthIn: 40,
    color: '#78563c'
  },
  'Hazmat Containment Pallet': {
    tareWeightLbs: 55,
    heightIn: 6.0,
    lengthIn: 48,
    widthIn: 40,
    color: '#facc15'
  },
  'Plastic Hygienic Pallet': {
    tareWeightLbs: 38,
    heightIn: 5.5,
    lengthIn: 48,
    widthIn: 40,
    color: '#2563eb'
  },
  'Floor-Loaded (No Pallet)': {
    tareWeightLbs: 0,
    heightIn: 0,
    lengthIn: 48,
    widthIn: 40,
    color: '#64748b'
  }
};

export const PALLET_ZONES = [
  'Mid-Deck',
  'Front-Floor',
  'Rear-Isolated',
  'Top-Layer Only',
  'Forward-Insulated'
];

export const HAZMAT_CLASSES = [
  '',
  'Class 2.1 Flammable Gas',
  'Class 3 Flammable',
  'Class 4.1 Flammable Solid',
  'Class 5.1 Oxidizer',
  'Class 6.1 Poison',
  'Class 8 Corrosive',
  'Class 9 Lithium Battery'
];

export const TEMP_ZONES = ['ambient', 'chilled', 'frozen'];

export const ORIENTATION_MODES = ['upright', 'any', 'fixed'];

export const AVAILABLE_TRUCKS = [
  {
    name: 'Small Box Truck',
    maxWeight: 7500,
    maxVolumeFt3: 500,
    maxVolumeIn3: 500 * IN3_PER_FT3,
    lengthIn: 144,
    widthIn: 84,
    heightIn: 72,
    rearDoorHeightIn: 68,
    reeferUnitDepthIn: 0,
    isReefer: false,
    multiTemp: false,
    wheelWells: [
      { xStartIn: 90, xEndIn: 126, widthIn: 8, heightIn: 10, side: 'left' },
      { xStartIn: 90, xEndIn: 126, widthIn: 8, heightIn: 10, side: 'right' }
    ],
    deckHeightFt: 2.7,
    style: 'box',
    clearanceLabel: 'Door 68"',
    costWeight: 1.0,
    costPerTruck: 320,
    costPerMile: 1.85,
    availableQty: 4,
    emptySteerLbs: 3800,
    emptyDriveLbs: 4200,
    emptyTrailerLbs: 0,
    steerXIn: -42,
    kingpinXIn: null,
    driveXIn: 108,
    trailerXIn: null,
    maxSteerLbs: 6500,
    maxDriveLbs: 11500,
    maxTrailerLbs: 0,
    maxGrossLbs: 16500,
    description: 'Local deliveries & compact loads'
  },
  {
    name: 'Medium Duty Truck',
    maxWeight: 15000,
    maxVolumeFt3: 1000,
    maxVolumeIn3: 1000 * IN3_PER_FT3,
    lengthIn: 216,
    widthIn: 92,
    heightIn: 87,
    rearDoorHeightIn: 82,
    reeferUnitDepthIn: 0,
    isReefer: false,
    multiTemp: false,
    wheelWells: [],
    deckHeightFt: 3.3,
    style: 'medium',
    clearanceLabel: 'Door 82"',
    costWeight: 1.45,
    costPerTruck: 480,
    costPerMile: 2.35,
    availableQty: 3,
    emptySteerLbs: 5200,
    emptyDriveLbs: 5800,
    emptyTrailerLbs: 0,
    steerXIn: -60,
    kingpinXIn: null,
    driveXIn: 162,
    trailerXIn: null,
    maxSteerLbs: 10000,
    maxDriveLbs: 19000,
    maxTrailerLbs: 0,
    maxGrossLbs: 26000,
    description: 'Regional shipping & moderate cargo'
  },
  {
    name: 'Refrigerated Box Truck (Reefer)',
    maxWeight: 14000,
    maxVolumeFt3: 850,
    maxVolumeIn3: 850 * IN3_PER_FT3,
    lengthIn: 204,
    widthIn: 88,
    heightIn: 82,
    rearDoorHeightIn: 77,
    reeferUnitDepthIn: 16,
    isReefer: true,
    multiTemp: true,
    wheelWells: [],
    deckHeightFt: 3.4,
    style: 'reefer-box',
    clearanceLabel: 'Door 77"',
    costWeight: 1.95,
    costPerTruck: 640,
    costPerMile: 2.95,
    availableQty: 2,
    emptySteerLbs: 5600,
    emptyDriveLbs: 6400,
    emptyTrailerLbs: 0,
    steerXIn: -60,
    kingpinXIn: null,
    driveXIn: 152,
    trailerXIn: null,
    maxSteerLbs: 10000,
    maxDriveLbs: 19000,
    maxTrailerLbs: 0,
    maxGrossLbs: 26000,
    description: 'Regional cold-chain & multi-temp deliveries'
  },
  {
    name: 'Heavy Duty Semi-Trailer',
    maxWeight: 45000,
    maxVolumeFt3: 2800,
    maxVolumeIn3: 2800 * IN3_PER_FT3,
    lengthIn: 636,
    widthIn: 98,
    heightIn: 106,
    rearDoorHeightIn: 100,
    reeferUnitDepthIn: 0,
    isReefer: false,
    multiTemp: false,
    wheelWells: [],
    deckHeightFt: 4.1,
    style: 'semi',
    clearanceLabel: 'Door 100"',
    costWeight: 2.85,
    costPerTruck: 950,
    costPerMile: 3.40,
    availableQty: 4,
    emptySteerLbs: 10200,
    emptyDriveLbs: 13800,
    emptyTrailerLbs: 10000,
    steerXIn: -168,
    kingpinXIn: 36,
    driveXIn: 48,
    trailerXIn: 528,
    maxSteerLbs: 12000,
    maxDriveLbs: 34000,
    maxTrailerLbs: 34000,
    maxGrossLbs: 80000,
    description: 'Long-haul & high-volume 53\' dry van'
  },
  {
    name: "53' Multi-Temp Reefer Trailer",
    maxWeight: 43000,
    maxVolumeFt3: 2550,
    maxVolumeIn3: 2550 * IN3_PER_FT3,
    lengthIn: 612,
    widthIn: 94,
    heightIn: 100,
    rearDoorHeightIn: 94,
    reeferUnitDepthIn: 24,
    isReefer: true,
    multiTemp: true,
    wheelWells: [],
    deckHeightFt: 4.2,
    style: 'reefer-semi',
    clearanceLabel: 'Door 94"',
    costWeight: 3.55,
    costPerTruck: 1220,
    costPerMile: 4.10,
    availableQty: 2,
    emptySteerLbs: 10500,
    emptyDriveLbs: 14800,
    emptyTrailerLbs: 10700,
    steerXIn: -168,
    kingpinXIn: 36,
    driveXIn: 48,
    trailerXIn: 508,
    maxSteerLbs: 12000,
    maxDriveLbs: 34000,
    maxTrailerLbs: 34000,
    maxGrossLbs: 80000,
    description: 'Long-haul frozen, chilled & ambient cold chain'
  },
  {
    name: 'Flatbed Truck',
    maxWeight: 48000,
    maxVolumeFt3: 2500,
    maxVolumeIn3: 2500 * IN3_PER_FT3,
    lengthIn: 576,
    widthIn: 102,
    heightIn: 74,
    rearDoorHeightIn: 102,
    reeferUnitDepthIn: 0,
    isReefer: false,
    multiTemp: false,
    wheelWells: [],
    deckHeightFt: 4.0,
    style: 'flatbed',
    clearanceLabel: 'Open Deck · 102" H',
    costWeight: 3.05,
    costPerTruck: 1050,
    costPerMile: 3.65,
    availableQty: 2,
    emptySteerLbs: 10000,
    emptyDriveLbs: 12500,
    emptyTrailerLbs: 8500,
    steerXIn: -168,
    kingpinXIn: 36,
    driveXIn: 48,
    trailerXIn: 480,
    maxSteerLbs: 12000,
    maxDriveLbs: 34000,
    maxTrailerLbs: 34000,
    maxGrossLbs: 80000,
    description: 'Heavy & oversized open-deck cargo'
  }
];

export const STARTER_BOXES = [
  {
    name: 'Electronics Cartons',
    length: 18, width: 14, height: 12, weight: 18, count: 45,
    stopNumber: 1,
    tempZone: 'ambient',
    orientationLock: 'upright',
    maxTopLoadLbs: 160,
    maxStackLayers: 4,
    category: 'Electronics',
    stackable: true, flammable: false, hazmatClass: '', fragile: false, perishable: false,
    palletType: 'Standard 48×40 Wood', palletZone: 'Mid-Deck',
    handlingNotes: 'Keep dry; cartons stack vertically up to 60" pallet limit.',
    aiClassified: true
  },
  {
    name: 'Industrial Paint Thinner',
    length: 16, width: 12, height: 14, weight: 38, count: 20,
    stopNumber: 1,
    tempZone: 'ambient',
    orientationLock: 'upright',
    maxTopLoadLbs: 0,
    maxStackLayers: 1,
    category: 'Hazmat / Chemicals',
    stackable: false, flammable: true, hazmatClass: 'Class 3 Flammable',
    unNumber: 'UN1263', packingGroup: 'PG II',
    fragile: false, perishable: false,
    palletType: 'Hazmat Containment Pallet', palletZone: 'Rear-Isolated',
    handlingNotes: 'Segregate from ignition sources & food; load on spill containment pallet near rear doors.',
    aiClassified: true
  },
  {
    name: 'Heavy Hydraulic Pumps',
    length: 36, width: 28, height: 24, weight: 220, count: 3,
    stopNumber: 2,
    tempZone: 'ambient',
    orientationLock: 'upright',
    maxTopLoadLbs: 0,
    maxStackLayers: 1,
    category: 'Industrial Machinery',
    stackable: false, flammable: false, hazmatClass: '', fragile: false, perishable: false,
    palletType: 'Heavy-Duty Skid', palletZone: 'Front-Floor',
    handlingNotes: 'High point load; anchor on reinforced floor skid with nothing stacked above.',
    aiClassified: true
  }
];

// =============================================================================
// 1. ITEM FACTORY & CLASSIFICATION HELPERS
// =============================================================================

let nextBoxId = 1;

function normalizeHazmatClass(rawClass, flammableFlag = false) {
  const s = String(rawClass || '').trim();
  if (!s || /^none$|^n\/a$|^false$/i.test(s)) {
    return flammableFlag ? 'Class 3 Flammable' : '';
  }
  const exact = HAZMAT_CLASSES.find(c => c.toLowerCase() === s.toLowerCase());
  if (exact) return exact;
  if (/2\.1|flammable\s*gas|propane|butane/i.test(s)) return 'Class 2.1 Flammable Gas';
  if (/4\.1|flammable\s*solid/i.test(s)) return 'Class 4.1 Flammable Solid';
  if (/5\.1|oxidiz/i.test(s)) return 'Class 5.1 Oxidizer';
  if (/6\.1|poison|toxic/i.test(s)) return 'Class 6.1 Poison';
  if (/\b8\b|class\s*8|corrosiv|acid/i.test(s)) return 'Class 8 Corrosive';
  if (/\b9\b|class\s*9|lithium|batter/i.test(s)) return 'Class 9 Lithium Battery';
  if (/\b3\b|class\s*3|flam/i.test(s)) return 'Class 3 Flammable';
  return flammableFlag ? 'Class 3 Flammable' : '';
}

function normalizeTempZone(rawZone, perishableFlag = false, name = '') {
  const s = String(rawZone || '').trim().toLowerCase();
  if (s === 'frozen' || s === 'freeze') return 'frozen';
  if (s === 'chilled' || s === 'refrigerated' || s === 'cold' || s === 'cooler') return 'chilled';
  if (s === 'ambient' || s === 'dry' || s === 'room') return 'ambient';
  if (perishableFlag) {
    return /(frozen|ice cream|deep freeze|cryo)/i.test(name) ? 'frozen' : 'chilled';
  }
  return 'ambient';
}

function normalizeOrientationLock(rawMode) {
  const s = String(rawMode || '').trim().toLowerCase();
  if (s === 'any' || s === 'any-axis' || s === '3-axis' || s === 'free') return 'any';
  if (s === 'fixed' || s === 'locked' || s === 'none' || s === 'no-rotate') return 'fixed';
  return 'upright';
}

function clampDim(val, fallback) {
  const n = Math.round(Number(val));
  return Number.isFinite(n) && n >= 4 && n <= 120 ? n : fallback;
}

export function createBoxItem(raw, idx = 0) {
  const name = String(raw?.name || '');
  const hazmatClass = normalizeHazmatClass(raw?.hazmatClass, Boolean(raw?.flammable));
  const flammable = Boolean(raw?.flammable) || Boolean(hazmatClass);
  const tempZone = normalizeTempZone(raw?.tempZone, Boolean(raw?.perishable), name);
  const perishable = Boolean(raw?.perishable) || tempZone === 'chilled' || tempZone === 'frozen';
  const orientationLock = normalizeOrientationLock(raw?.orientationLock);
  const rawStop = Number(raw?.stopNumber ?? raw?.stop ?? 1);
  const stopNumber = Number.isFinite(rawStop) && rawStop >= 1 ? Math.round(rawStop) : 1;

  const stackable = raw?.stackable !== undefined ? Boolean(raw.stackable) : true;
  const floorLoaded = Boolean(raw?.floorLoaded);

  let maxTopLoadLbs = null;
  if (raw?.maxTopLoadLbs !== undefined && raw?.maxTopLoadLbs !== null && raw?.maxTopLoadLbs !== '') {
    const n = Number(raw.maxTopLoadLbs);
    if (Number.isFinite(n) && n >= 0) maxTopLoadLbs = n;
  }

  let maxStackLayers = null;
  if (raw?.maxStackLayers !== undefined && raw?.maxStackLayers !== null && raw?.maxStackLayers !== '') {
    const n = Math.round(Number(raw.maxStackLayers));
    if (Number.isFinite(n) && n >= 1) maxStackLayers = n;
  }

  let defaultPalletType = 'Standard 48×40 Wood';
  if (floorLoaded) defaultPalletType = 'Floor-Loaded (No Pallet)';
  else if (flammable) defaultPalletType = 'Hazmat Containment Pallet';
  else if (Number(raw?.weight) >= 150) defaultPalletType = 'Heavy-Duty Skid';
  else if (perishable) defaultPalletType = 'Plastic Hygienic Pallet';

  let defaultZone = 'Mid-Deck';
  if (flammable) defaultZone = 'Rear-Isolated';
  else if (Number(raw?.weight) >= 150) defaultZone = 'Front-Floor';
  else if (perishable) defaultZone = 'Forward-Insulated';

  const resolvedPalletType = floorLoaded
    ? 'Floor-Loaded (No Pallet)'
    : (PALLET_TYPES.includes(raw?.palletType) ? raw.palletType : defaultPalletType);

  return {
    id: raw?.id != null ? raw.id : nextBoxId++,
    name,
    length: Number(raw?.length),
    width: Number(raw?.width),
    height: Number(raw?.height),
    weight: Number(raw?.weight),
    count: Number(raw?.count),
    stopNumber,
    tempZone,
    orientationLock,
    maxTopLoadLbs,
    maxStackLayers,
    floorLoaded,
    weatherProtected: Boolean(raw?.weatherProtected),
    unNumber: raw?.unNumber ? String(raw.unNumber).trim() : '',
    packingGroup: raw?.packingGroup ? String(raw.packingGroup).trim() : '',
    category: String(raw?.category || 'General Cargo'),
    stackable,
    flammable,
    hazmatClass,
    fragile: Boolean(raw?.fragile),
    perishable,
    palletType: resolvedPalletType,
    palletZone: PALLET_ZONES.includes(raw?.palletZone) ? raw.palletZone : defaultZone,
    handlingNotes: String(raw?.handlingNotes || ''),
    aiClassified: Boolean(raw?.aiClassified),
    color: raw?.color || BOX_PALETTE[idx % BOX_PALETTE.length]
  };
}

export function classifyProductLocalFallback(item) {
  const name = String(item?.name || '').toLowerCase();
  const weight = Number(item?.weight) > 0 ? Number(item.weight) : 30;

  const isPoison = /(poison|pesticide|cyanide|toxic|herbicide|insecticide|arsenic|rat bait)/i.test(name);
  const isOxidizer = /(pool shock|oxidiz|peroxide|nitrate|chlorate|permanganate|calcium hypochlorite)/i.test(name);
  const isCorrosive = /(acid|bleach|corrosive|caustic|lye|sulfuric|hydrochloric|sodium hydroxide|drain cleaner)/i.test(name);
  const isFlammableGas = /(propane|butane|aerosol|cylinder|compressed gas|acetylene|lpg)/i.test(name);
  const isFlammableSolid = /(flammable solid|sulfur|magnesium|matches|firestarter|naphthalene)/i.test(name);
  const isLithium = /(lithium|li-ion|battery|batteries)/i.test(name);
  const isFlammableLiquid = /(paint|thinner|solvent|gasoline|fuel|alcohol|ethanol|acetone|kerosene|firework|flammable|chemical|hazmat|resin|varnish|sanitizer|lighter|diesel)/i.test(name);

  const isHazmat = isPoison || isOxidizer || isCorrosive || isFlammableGas || isFlammableSolid || isLithium || isFlammableLiquid;
  const isFragile = /(glass|bottle|wine|mirror|ceramic|porcelain|tv|monitor|screen|lcd|oled|egg|lamp|crystal|china|art|sculpture|vase|fragile|lens|camera|electronics|laptop|tablet|beaker|jar)/i.test(name);
  const isFrozen = /(frozen|ice cream|deep freeze|cryo)/i.test(name);
  const isChilled = !isFrozen && /(meat|chicken|beef|fish|seafood|dairy|milk|cheese|yogurt|produce|fruit|vegetable|vaccine|fresh|chilled|cold|perishable|flower|food|beverage)/i.test(name);
  const isPerishable = isFrozen || isChilled;
  const isHeavy = weight >= 150 || /(engine|motor|pump|steel|iron|machinery|machine|generator|compressor|die|anvil|hydraulic|equipment|metal|concrete|tile|transformer)/i.test(name);

  let hazmatClass = '';
  if (isPoison) hazmatClass = 'Class 6.1 Poison';
  else if (isOxidizer) hazmatClass = 'Class 5.1 Oxidizer';
  else if (isCorrosive) hazmatClass = 'Class 8 Corrosive';
  else if (isFlammableGas) hazmatClass = 'Class 2.1 Flammable Gas';
  else if (isFlammableSolid) hazmatClass = 'Class 4.1 Flammable Solid';
  else if (isLithium) hazmatClass = 'Class 9 Lithium Battery';
  else if (isFlammableLiquid) hazmatClass = 'Class 3 Flammable';

  let tempZone = 'ambient';
  if (isFrozen) tempZone = 'frozen';
  else if (isChilled) tempZone = 'chilled';

  let category = 'General Cargo';
  if (isHazmat) category = 'Hazmat / Chemicals';
  else if (isPerishable) category = isFrozen ? 'Frozen Cold Chain' : 'Chilled Cold Chain';
  else if (isHeavy) category = 'Industrial Machinery';
  else if (isFragile) category = 'Fragile / Electronics';

  let estL = Number(item?.length) > 0 ? Number(item.length) : 0;
  let estW = Number(item?.width) > 0 ? Number(item.width) : 0;
  let estH = Number(item?.height) > 0 ? Number(item.height) : 0;
  if (!estL || !estW || !estH) {
    if (weight >= 300) { estL = 42; estW = 36; estH = 32; }
    else if (weight >= 150) { estL = 36; estW = 28; estH = 24; }
    else if (weight >= 70) { estL = 26; estW = 22; estH = 20; }
    else if (weight >= 30) { estL = 20; estW = 16; estH = 14; }
    else if (weight >= 12) { estL = 16; estW = 12; estH = 12; }
    else { estL = 12; estW = 10; estH = 8; }
    if (/(cylinder|propane|drum|barrel)/i.test(name)) { estL = 14; estW = 14; estH = 26; }
    if (/(tv|monitor|panel|mirror|glass)/i.test(name)) { estL = 40; estW = 12; estH = 28; }
  }

  const stackable = !(isHazmat || isFragile || isHeavy);
  const orientationLock = (/(apparel|clothing|textile|pillow|towel|foam|linen|soft)/i.test(name) && !isFragile && !isHazmat)
    ? 'any'
    : 'upright';
  const maxTopLoadLbs = !stackable ? 0 : (isFragile ? 35 : Math.max(120, Math.round(weight * 6)));
  const maxStackLayers = !stackable ? 1 : (isFragile ? 2 : 5);

  let palletType = 'Standard 48×40 Wood';
  let palletZone = 'Mid-Deck';
  let handlingNotes = 'Standard dry-van carton; pack evenly on 48"×40" wood pallet.';

  if (isHazmat) {
    palletType = 'Hazmat Containment Pallet';
    palletZone = 'Rear-Isolated';
    handlingNotes = `${hazmatClass}: isolate on spill containment pallet per 49 CFR §177.848.`;
  } else if (isHeavy) {
    palletType = 'Heavy-Duty Skid';
    palletZone = 'Front-Floor';
    handlingNotes = 'High point load: anchor on reinforced floor skid with zero cargo stacked on top.';
  } else if (isPerishable) {
    palletType = 'Plastic Hygienic Pallet';
    palletZone = 'Forward-Insulated';
    handlingNotes = `${tempZone === 'frozen' ? 'Frozen (-10°F)' : 'Chilled (36°F)'}: route to Reefer bulkhead on washable plastic pallet.`;
  } else if (isFragile) {
    palletType = 'Standard 48×40 Wood';
    palletZone = 'Top-Layer Only';
    handlingNotes = 'Fragile goods: keep upright on top layers or dedicated cushioned pallet; do not crush.';
  }

  return {
    length: estL,
    width: estW,
    height: estH,
    category,
    stackable,
    flammable: isHazmat,
    hazmatClass,
    fragile: isFragile,
    perishable: isPerishable,
    tempZone,
    orientationLock,
    maxTopLoadLbs,
    maxStackLayers,
    palletType,
    palletZone,
    handlingNotes,
    aiClassified: true
  };
}

export function normalizeClassification(raw, fallbackItem) {
  const fb = classifyProductLocalFallback(fallbackItem);
  const hasUserL = Number(fallbackItem?.length) > 0;
  const hasUserW = Number(fallbackItem?.width) > 0;
  const hasUserH = Number(fallbackItem?.height) > 0;

  const l = hasUserL ? Number(fallbackItem.length) : clampDim(raw?.lengthIn ?? raw?.length, fb.length);
  const w = hasUserW ? Number(fallbackItem.width) : clampDim(raw?.widthIn ?? raw?.width, fb.width);
  const h = hasUserH ? Number(fallbackItem.height) : clampDim(raw?.heightIn ?? raw?.height, fb.height);

  const rawHazClass = normalizeHazmatClass(raw?.hazmatClass, Boolean(raw?.flammable));
  const hazmatClass = rawHazClass || fb.hazmatClass;
  const flammable = Boolean(raw?.flammable) || Boolean(hazmatClass) || fb.flammable;
  const fragile = (typeof raw?.fragile === 'boolean' ? raw.fragile : false) || fb.fragile;
  const tempZone = raw?.tempZone ? normalizeTempZone(raw.tempZone, Boolean(raw?.perishable), fallbackItem?.name) : fb.tempZone;
  const perishable = (typeof raw?.perishable === 'boolean' ? raw.perishable : false) || fb.perishable || tempZone !== 'ambient';
  const orientationLock = raw?.orientationLock ? normalizeOrientationLock(raw.orientationLock) : fb.orientationLock;

  let stackable = typeof raw?.stackable === 'boolean' ? raw.stackable : fb.stackable;
  if ((flammable && Number(fallbackItem?.weight) > 45) || Number(fallbackItem?.weight) >= 150) stackable = false;

  const rawTopLoad = Number(raw?.maxTopLoadLbs);
  const maxTopLoadLbs = !stackable
    ? 0
    : (Number.isFinite(rawTopLoad) && rawTopLoad > 0 ? Math.min(2500, Math.round(rawTopLoad)) : fb.maxTopLoadLbs);

  const rawMaxLayers = Math.round(Number(raw?.maxStackLayers));
  const maxStackLayers = !stackable
    ? 1
    : (Number.isFinite(rawMaxLayers) && rawMaxLayers >= 1 && rawMaxLayers <= 10 ? rawMaxLayers : fb.maxStackLayers);

  let palletType = PALLET_TYPES.find(p => p.toLowerCase() === String(raw?.palletType || '').toLowerCase());
  if (flammable) palletType = 'Hazmat Containment Pallet';
  else if (Number(fallbackItem?.weight) >= 150) palletType = 'Heavy-Duty Skid';
  else if (perishable) palletType = 'Plastic Hygienic Pallet';
  else if (!palletType) palletType = fb.palletType;

  let palletZone = PALLET_ZONES.find(z => z.toLowerCase() === String(raw?.palletZone || '').toLowerCase());
  if (flammable) palletZone = 'Rear-Isolated';
  else if (Number(fallbackItem?.weight) >= 150) palletZone = 'Front-Floor';
  else if (perishable) palletZone = 'Forward-Insulated';
  else if (fragile || !stackable) palletZone = 'Top-Layer Only';
  else if (!palletZone) palletZone = fb.palletZone;

  const rawCat = String(raw?.category || '').trim();
  const category = (!rawCat || rawCat === '...' || rawCat === 'string') ? fb.category : rawCat.slice(0, 32);

  const rawNotes = String(raw?.handlingNotes || '').trim();
  const badNotes = !rawNotes || rawNotes.length < 10 || /under\s*\d+\s*words|\.\.\.|placeholder/i.test(rawNotes);
  const handlingNotes = badNotes ? fb.handlingNotes : rawNotes.slice(0, 140);

  return {
    length: l,
    width: w,
    height: h,
    category,
    stackable,
    flammable,
    hazmatClass: flammable ? (hazmatClass || 'Class 3 Flammable') : '',
    fragile,
    perishable,
    tempZone,
    orientationLock,
    maxTopLoadLbs,
    maxStackLayers,
    palletType,
    palletZone,
    handlingNotes,
    aiClassified: true
  };
}

// =============================================================================
// 2. TRUCK FLOOR METRICS & OBSTRUCTIONS
// =============================================================================

export function getTruckFloorMetrics(truckSpec) {
  const reeferUnitDepthIn = Number(truckSpec?.reeferUnitDepthIn) > 0 ? Number(truckSpec.reeferUnitDepthIn) : 0;
  const usableStartXIn = reeferUnitDepthIn;
  const usableLengthIn = Math.max(PALLET_L, truckSpec.lengthIn - usableStartXIn);
  const palletsAlongLength = Math.max(1, Math.floor(usableLengthIn / PALLET_L));
  const palletsAlongWidth = Math.max(1, Math.floor(truckSpec.widthIn / PALLET_W));
  const maxSlots = palletsAlongLength * palletsAlongWidth;

  const interiorHeightIn = truckSpec.style === 'flatbed'
    ? Math.max(truckSpec.heightIn, 102)
    : truckSpec.heightIn;
  const rearDoorHeightIn = Number(truckSpec?.rearDoorHeightIn) > 0
    ? Number(truckSpec.rearDoorHeightIn)
    : (truckSpec.style === 'flatbed' ? interiorHeightIn : Math.max(60, truckSpec.heightIn - 5));

  // Enclosed trailers require pallets to clear the rear door header when loading
  const effectiveCeilingH = truckSpec.style === 'flatbed'
    ? interiorHeightIn
    : Math.min(interiorHeightIn, rearDoorHeightIn);

  return {
    usableStartXIn,
    usableLengthIn,
    reeferUnitDepthIn,
    palletsAlongLength,
    palletsAlongWidth,
    maxSlots,
    interiorHeightIn,
    rearDoorHeightIn,
    effectiveCeilingH,
    clearanceLabel: getTruckClearanceLabel(truckSpec),
    wheelWells: Array.isArray(truckSpec?.wheelWells) ? truckSpec.wheelWells : []
  };
}

export function getTruckClearanceLabel(truckSpec) {
  if (!truckSpec) return 'Door 82"';
  if (truckSpec.clearanceLabel) return truckSpec.clearanceLabel;
  if (truckSpec.style === 'flatbed') {
    const h = Math.max(Number(truckSpec.heightIn) || 74, 102);
    return `Open Deck · ${h}" H`;
  }
  const doorH = Number(truckSpec.rearDoorHeightIn) > 0
    ? Number(truckSpec.rearDoorHeightIn)
    : Math.max(60, (Number(truckSpec.heightIn) || 84) - 5);
  return `Door ${doorH}"`;
}

export function isPalletBlockedOnFlatbed(pallet) {
  const list = Array.isArray(pallet?.boxList)
    ? pallet.boxList
    : (Array.isArray(pallet?.items) ? pallet.items : (pallet ? [pallet] : []));
  for (const b of list) {
    if (!b) continue;
    if (b.perishable || b.tempZone === 'chilled' || b.tempZone === 'frozen') return true;
    if (b.fragile) return true;
    if (b.flammable || b.hazmatClass) return true;
    if (!b.weatherProtected && /(carton|box|electronic|paper|apparel|textile|food|medical|pharma|dry\s*goods|glass|paint|solvent|battery|batteries)/i.test(`${b.name || ''} ${b.category || ''}`)) {
      return true;
    }
  }
  return false;
}

export function getHazmatShippingDescription(itemOrName, hazmatClass = '') {
  const name = typeof itemOrName === 'object' ? String(itemOrName?.name || '') : String(itemOrName || '');
  const cls = normalizeHazmatClass(
    typeof itemOrName === 'object' ? (itemOrName?.hazmatClass || hazmatClass) : hazmatClass,
    true
  ) || 'Class 3 Flammable';
  const explicitUn = typeof itemOrName === 'object' ? String(itemOrName?.unNumber || '').trim() : '';
  const explicitPg = typeof itemOrName === 'object' ? String(itemOrName?.packingGroup || '').trim() : '';

  const low = name.toLowerCase();
  const code = extractHazmatCode(cls);
  let unNumber = explicitUn;
  let properShippingName = 'Hazardous Material, N.O.S.';
  let packingGroup = explicitPg;

  if (code === '2.1' || /(propane|butane|lpg|compressed gas)/i.test(low)) {
    unNumber = unNumber || (/aerosol/i.test(low) ? 'UN1950' : 'UN1075');
    properShippingName = /aerosol/i.test(low) ? 'Aerosols, Flammable' : 'Petroleum Gases, Liquefied';
    packingGroup = packingGroup || '';
  } else if (code === '5.1' || /(pool shock|oxidiz|hypochlorite|nitrate)/i.test(low)) {
    unNumber = unNumber || 'UN2880';
    properShippingName = /pool|hypochlorite/i.test(low) ? 'Calcium Hypochlorite, Hydrated' : 'Oxidizing Solid, N.O.S.';
    packingGroup = packingGroup || 'PG II';
  } else if (code === '6.1' || /(poison|pesticide|toxic)/i.test(low)) {
    unNumber = unNumber || 'UN2810';
    properShippingName = /pesticide/i.test(low) ? 'Pesticide, Liquid, Toxic, N.O.S.' : 'Toxic Liquid, Organic, N.O.S.';
    packingGroup = packingGroup || 'PG II';
  } else if (code === '8' || /(acid|bleach|corros|lye|caustic)/i.test(low)) {
    unNumber = unNumber || (/bleach|hypochlorite/i.test(low) ? 'UN1791' : 'UN1760');
    properShippingName = /bleach/i.test(low) ? 'Hypochlorite Solutions' : 'Corrosive Liquid, N.O.S.';
    packingGroup = packingGroup || 'PG II';
  } else if (code === '9' || /(lithium|battery|batteries)/i.test(low)) {
    unNumber = unNumber || 'UN3480';
    properShippingName = 'Lithium Ion Batteries';
    packingGroup = packingGroup || '';
  } else if (code === '4.1' || /(flammable solid|sulfur|matches)/i.test(low)) {
    unNumber = unNumber || 'UN1325';
    properShippingName = 'Flammable Solid, Organic, N.O.S.';
    packingGroup = packingGroup || 'PG II';
  } else if (/(paint|thinner|varnish|lacquer)/i.test(low)) {
    unNumber = unNumber || 'UN1263';
    properShippingName = 'Paint Related Material';
    packingGroup = packingGroup || 'PG II';
  } else if (/acetone/i.test(low)) {
    unNumber = unNumber || 'UN1090';
    properShippingName = 'Acetone';
    packingGroup = packingGroup || 'PG II';
  } else if (/(alcohol|ethanol|sanitizer)/i.test(low)) {
    unNumber = unNumber || 'UN1170';
    properShippingName = 'Ethanol Solutions';
    packingGroup = packingGroup || 'PG II';
  } else if (/(gasoline|fuel|diesel)/i.test(low)) {
    unNumber = unNumber || (/diesel/i.test(low) ? 'UN1202' : 'UN1203');
    properShippingName = /diesel/i.test(low) ? 'Diesel Fuel' : 'Gasoline';
    packingGroup = packingGroup || (/diesel/i.test(low) ? 'PG III' : 'PG II');
  } else {
    unNumber = unNumber || 'UN1993';
    properShippingName = 'Flammable Liquids, N.O.S.';
    packingGroup = packingGroup || 'PG II';
  }

  const shortClass = `Class ${code || '3'}`;
  const fullDescription = [unNumber, properShippingName, shortClass, packingGroup].filter(Boolean).join(', ');
  return {
    unNumber,
    properShippingName,
    hazardClass: shortClass,
    packingGroup,
    fullDescription
  };
}

// =============================================================================
// 3. PILLAR 5 — 49 CFR §177.848 HAZMAT COMPATIBILITY & PLACARD AUDIT
// =============================================================================

function extractHazmatCode(cls) {
  const s = String(cls || '').trim().toLowerCase();
  if (!s) return '';
  if (s === 'food' || s === 'perishable' || s === 'chilled' || s === 'frozen') return 'FOOD';
  if (s.includes('2.1')) return '2.1';
  if (s.includes('4.1')) return '4.1';
  if (s.includes('5.1')) return '5.1';
  if (s.includes('6.1') || s.includes('poison')) return '6.1';
  if (s.includes('class 8') || s === '8' || s.includes('corrosive')) return '8';
  if (s.includes('class 9') || s === '9' || s.includes('lithium')) return '9';
  if (s.includes('class 3') || s === '3' || s.includes('flammable')) return '3';
  return '';
}

const FORBIDDEN_PAIRS = new Set([
  '3|5.1', '2.1|5.1', '3|8', '2.1|8', '4.1|5.1', '5.1|8', '5.1|6.1', '6.1|FOOD'
]);

const SEPARATE_PAIRS = new Set([
  '2.1|3', '2.1|4.1', '2.1|6.1', '2.1|9', '2.1|FOOD',
  '3|4.1', '3|6.1', '3|9', '3|FOOD',
  '4.1|6.1', '4.1|8', '4.1|9', '4.1|FOOD',
  '5.1|9', '5.1|FOOD',
  '6.1|8', '6.1|9',
  '8|9', '8|FOOD',
  '9|FOOD'
]);

export function checkHazmatCompatibility(classA, classB) {
  const a = extractHazmatCode(classA);
  const b = extractHazmatCode(classB);
  if (!a || !b) return 'OK';
  if (a === b) return 'OK';
  const key = a < b ? `${a}|${b}` : `${b}|${a}`;
  if (FORBIDDEN_PAIRS.has(key)) return 'FORBIDDEN';
  if (SEPARATE_PAIRS.has(key)) return 'SEPARATE';
  return 'OK';
}

export function evaluateTruckHazmat(pallets) {
  const list = Array.isArray(pallets) ? pallets : [];
  let totalHazmatLbs = 0;
  let hasFood = false;
  const weightByClass = new Map();
  const presentClasses = new Set();

  for (const p of list) {
    if (p?.hasCold || p?.tempZone === 'chilled' || p?.tempZone === 'frozen') {
      hasFood = true;
    }

    if (Array.isArray(p?.boxList) && p.boxList.length > 0) {
      for (const b of p.boxList) {
        if (b.perishable || b.tempZone === 'chilled' || b.tempZone === 'frozen') {
          hasFood = true;
        }
        const cls = normalizeHazmatClass(b.hazmatClass, Boolean(b.flammable));
        if (cls) {
          const wt = Number(b.weight) || 0;
          totalHazmatLbs += wt;
          presentClasses.add(cls);
          weightByClass.set(cls, (weightByClass.get(cls) || 0) + wt);
        }
      }
    } else if (Array.isArray(p?.items) && p.items.length > 0) {
      for (const it of p.items) {
        if (it.perishable || it.tempZone === 'chilled' || it.tempZone === 'frozen') {
          hasFood = true;
        }
        const cls = normalizeHazmatClass(it.hazmatClass, Boolean(it.flammable));
        if (cls) {
          const wt = (Number(it.weight) || 0) * (Number(it.qty) || 1);
          totalHazmatLbs += wt;
          presentClasses.add(cls);
          weightByClass.set(cls, (weightByClass.get(cls) || 0) + wt);
        }
      }
    } else if (Array.isArray(p?.hazmatClasses) && p.hazmatClasses.length > 0) {
      const wt = Number(p.cargoWeight ?? p.totalWeight ?? 0);
      totalHazmatLbs += wt;
      for (const c of p.hazmatClasses) {
        const cls = normalizeHazmatClass(c, true);
        if (cls) {
          presentClasses.add(cls);
          weightByClass.set(cls, (weightByClass.get(cls) || 0) + wt / p.hazmatClasses.length);
        }
      }
    }
  }

  const classesArr = Array.from(presentClasses).sort();
  const conflicts = [];
  const separationRequired = [];

  for (let i = 0; i < classesArr.length; i++) {
    for (let j = i + 1; j < classesArr.length; j++) {
      const ca = classesArr[i];
      const cb = classesArr[j];
      const compat = checkHazmatCompatibility(ca, cb);
      if (compat === 'FORBIDDEN') {
        conflicts.push({
          classA: ca,
          classB: cb,
          severity: 'FORBIDDEN',
          rule: '49 CFR §177.848',
          message: `FORBIDDEN co-load: ${ca} cannot share a vehicle with ${cb}.`
        });
      } else if (compat === 'SEPARATE') {
        separationRequired.push({
          classA: ca,
          classB: cb,
          severity: 'SEPARATE',
          rule: '49 CFR §177.848',
          message: `Physical separation required between ${ca} and ${cb}.`
        });
      }
    }
    if (hasFood) {
      const ca = classesArr[i];
      const compat = checkHazmatCompatibility(ca, 'FOOD');
      if (compat === 'FORBIDDEN') {
        conflicts.push({
          classA: ca,
          classB: 'Perishable / Foodstuffs',
          severity: 'FORBIDDEN',
          rule: '49 CFR §177.841(e)',
          message: `FORBIDDEN co-load: ${ca} cannot be transported with food/perishables.`
        });
      } else if (compat === 'SEPARATE') {
        separationRequired.push({
          classA: ca,
          classB: 'Perishable / Foodstuffs',
          severity: 'SEPARATE',
          rule: '49 CFR §177.848',
          message: `Segregate ${ca} from perishable/food pallets.`
        });
      }
    }
  }

  // DOT Placard Rules:
  // - Table 1 (any quantity > 0 lbs): Class 6.1 Poison & Class 2.1 Flammable Gas
  // - Table 2 (>= 1,001 lbs aggregate hazmat gross weight): all present hazmat classes
  const placardSet = new Set();
  const table1Classes = classesArr.filter(c => {
    const code = extractHazmatCode(c);
    return (code === '6.1' || code === '2.1') && (weightByClass.get(c) || 0) > 0;
  });
  for (const c of table1Classes) placardSet.add(c);

  const table2Triggered = totalHazmatLbs >= 1001;
  if (table2Triggered) {
    for (const c of classesArr) placardSet.add(c);
  }

  const placardClasses = Array.from(placardSet);
  const placardRequired = placardClasses.length > 0;
  const tunnelRestricted = placardRequired && placardClasses.some(c => {
    const code = extractHazmatCode(c);
    return code === '2.1' || code === '3' || code === '4.1' || code === '5.1' || code === '6.1' || code === '8';
  });

  let summary = 'No regulated hazardous materials on this vehicle.';
  if (classesArr.length > 0) {
    if (conflicts.length > 0) {
      summary = `VIOLATION: ${conflicts.length} forbidden 49 CFR §177.848 pair(s) detected (${Math.round(totalHazmatLbs).toLocaleString()} lbs hazmat).`;
    } else if (placardRequired) {
      summary = `DOT Placard Required (${placardClasses.join(', ')}) — ${Math.round(totalHazmatLbs).toLocaleString()} lbs hazmat${tunnelRestricted ? '; Restricted Tunnel/Bridge Routing' : ''}.`;
    } else {
      summary = `Compliant hazmat (${Math.round(totalHazmatLbs).toLocaleString()} lbs < 1,001 lb Table 2 placard threshold).`;
    }
  }

  return {
    totalHazmatLbs: Number(totalHazmatLbs.toFixed(1)),
    placardRequired,
    placardClasses,
    tunnelRestricted,
    conflicts,
    separationRequired,
    compliant: conflicts.length === 0,
    summary
  };
}

// =============================================================================
// 4. PILLAR 1 — AXLE WEIGHT DISTRIBUTION & CENTER OF GRAVITY
// =============================================================================

export function calculateAxleLoadsAndCoG(truckSpec, placements = [], palletBases = []) {
  let cargoWeightLbs = 0;
  let palletTareLbs = 0;
  let sumWX = 0;
  let sumWY = 0;
  let sumWZ = 0;

  let addSteer = 0;
  let addDrive = 0;
  let addTrailer = 0;

  const isThreeAxle = truckSpec.trailerXIn != null && Number(truckSpec.maxTrailerLbs) > 0;
  const steerX = Number(truckSpec.steerXIn ?? -60);
  const driveX = Number(truckSpec.driveXIn ?? truckSpec.lengthIn * 0.75);
  const trailerX = isThreeAxle ? Number(truckSpec.trailerXIn) : null;
  const kpX = isThreeAxle ? Number(truckSpec.kingpinXIn ?? 36) : null;

  const tractorSpan = Math.max(1, driveX - steerX);
  const trailerSpan = isThreeAxle ? Math.max(1, trailerX - kpX) : 1;
  const kpToSteerFrac = isThreeAxle ? (driveX - kpX) / tractorSpan : 0;
  const kpToDriveFrac = isThreeAxle ? 1 - kpToSteerFrac : 0;

  function accumulateMass(massLbs, cx, cy, cz) {
    if (!Number.isFinite(massLbs) || massLbs <= 0) return;
    sumWX += massLbs * cx;
    sumWY += massLbs * cy;
    sumWZ += massLbs * cz;

    if (isThreeAxle) {
      const fracTrailer = (cx - kpX) / trailerSpan;
      const fracKp = 1 - fracTrailer;
      addTrailer += massLbs * fracTrailer;
      const mKp = massLbs * fracKp;
      addSteer += mKp * kpToSteerFrac;
      addDrive += mKp * kpToDriveFrac;
    } else {
      const fracDrive = (cx - steerX) / tractorSpan;
      const fracSteer = 1 - fracDrive;
      addDrive += massLbs * fracDrive;
      addSteer += massLbs * fracSteer;
    }
  }

  for (const pl of placements) {
    const wt = Number(pl?.box?.weight) || 0;
    const cx = (Number(pl.x) || 0) + (Number(pl.l) || 0) * 0.5;
    const cy = (Number(pl.y) || 0) + (Number(pl.h) || 0) * 0.5;
    const cz = (Number(pl.z) || 0) + (Number(pl.w) || 0) * 0.5;
    cargoWeightLbs += wt;
    accumulateMass(wt, cx, cy, cz);
  }

  for (const pb of palletBases) {
    const isFloor = Boolean(pb?.isFloorLoaded || pb?.palletType === 'Floor-Loaded (No Pallet)');
    const spec = PALLET_SPECS[pb?.palletType] || PALLET_SPECS['Standard 48×40 Wood'];
    const tare = isFloor
      ? 0
      : (pb?.tareWeightLbs != null && Number.isFinite(Number(pb.tareWeightLbs)) ? Number(pb.tareWeightLbs) : spec.tareWeightLbs);
    const cx = (Number(pb.x) || 0) + (Number(pb.l) || PALLET_L) * 0.5;
    const cy = (pb?.h != null && Number.isFinite(Number(pb.h)) ? Number(pb.h) : spec.heightIn) * 0.5;
    const cz = (Number(pb.z) || 0) + (Number(pb.w) || PALLET_W) * 0.5;
    palletTareLbs += tare;
    accumulateMass(tare, cx, cy, cz);
  }

  const totalLoadLbs = cargoWeightLbs + palletTareLbs;
  const cogXIn = totalLoadLbs > 0 ? sumWX / totalLoadLbs : truckSpec.lengthIn * 0.5;
  const cogYIn = totalLoadLbs > 0 ? sumWY / totalLoadLbs : 0;
  const cogZIn = totalLoadLbs > 0 ? sumWZ / totalLoadLbs : truckSpec.widthIn * 0.5;
  const cogXPct = Number(((cogXIn / Math.max(1, truckSpec.lengthIn)) * 100).toFixed(1));
  const cogZPct = Number(((cogZIn / Math.max(1, truckSpec.widthIn)) * 100).toFixed(1));
  const lateralOffsetIn = Number((cogZIn - truckSpec.widthIn * 0.5).toFixed(1));

  const emptySteer = Number(truckSpec.emptySteerLbs ?? 4500);
  const emptyDrive = Number(truckSpec.emptyDriveLbs ?? 5500);
  const emptyTrailer = isThreeAxle ? Number(truckSpec.emptyTrailerLbs ?? 10000) : 0;
  const emptyWeightLbs = emptySteer + emptyDrive + emptyTrailer;

  const steerLoad = Math.max(0, Math.round(emptySteer + addSteer));
  const driveLoad = Math.max(0, Math.round(emptyDrive + addDrive));
  const trailerLoad = isThreeAxle ? Math.max(0, Math.round(emptyTrailer + addTrailer)) : 0;
  const grossWeightLbs = Math.round(emptyWeightLbs + totalLoadLbs);

  const makeAxle = (name, loadLbs, limitLbs) => {
    const pct = Number(((loadLbs / Math.max(1, limitLbs)) * 100).toFixed(1));
    const status = loadLbs > limitLbs ? 'VIOLATION' : (pct >= 90 ? 'WARNING' : 'PASS');
    return { name, loadLbs, limitLbs, pct, status };
  };

  const axles = [
    makeAxle('Steer Axle', steerLoad, Number(truckSpec.maxSteerLbs ?? 12000)),
    makeAxle(isThreeAxle ? 'Drive Tandem' : 'Rear Drive Axle', driveLoad, Number(truckSpec.maxDriveLbs ?? 20000))
  ];
  if (isThreeAxle) {
    axles.push(makeAxle('Trailer Tandem', trailerLoad, Number(truckSpec.maxTrailerLbs ?? 34000)));
  }

  const maxGrossLbs = Number(truckSpec.maxGrossLbs ?? (emptyWeightLbs + truckSpec.maxWeight));
  const violations = [];
  for (const ax of axles) {
    if (ax.loadLbs > ax.limitLbs) {
      violations.push(`${ax.name} overloaded: ${ax.loadLbs.toLocaleString()} lbs exceeds ${ax.limitLbs.toLocaleString()} lb DOT limit (+${(ax.loadLbs - ax.limitLbs).toLocaleString()} lbs).`);
    }
  }
  if (grossWeightLbs > maxGrossLbs) {
    violations.push(`Gross Vehicle Weight ${grossWeightLbs.toLocaleString()} lbs exceeds ${maxGrossLbs.toLocaleString()} lb DOT limit.`);
  }

  const lateralThreshold = truckSpec.widthIn * 0.12;
  const lateralUnbalanced = totalLoadLbs > 500 && Math.abs(lateralOffsetIn) > lateralThreshold;

  let overallStatus = 'PASS';
  if (violations.length > 0) overallStatus = 'VIOLATION';
  else if (axles.some(a => a.status === 'WARNING') || grossWeightLbs / maxGrossLbs >= 0.92 || lateralUnbalanced) {
    overallStatus = 'WARNING';
  }

  const balanced = violations.length === 0 && !lateralUnbalanced && (totalLoadLbs === 0 || (cogXPct >= 22 && cogXPct <= 80));

  return {
    cargoWeightLbs: Math.round(cargoWeightLbs),
    palletTareLbs: Math.round(palletTareLbs),
    totalLoadLbs: Math.round(totalLoadLbs),
    emptyWeightLbs: Math.round(emptyWeightLbs),
    curbWeightLbs: Math.round(emptyWeightLbs),
    grossWeightLbs,
    maxGrossLbs,
    cogXIn: Number(cogXIn.toFixed(1)),
    cogXPct,
    cogZIn: Number(cogZIn.toFixed(1)),
    cogZPct,
    cogYIn: Number(cogYIn.toFixed(1)),
    lateralOffsetIn,
    axles,
    overallStatus,
    violations,
    balanced
  };
}

export function formatGvwEquation(axleReport) {
  if (!axleReport) return '';
  const cargo = Math.round(Number(axleReport.cargoWeightLbs) || 0);
  const tare = Math.round(Number(axleReport.palletTareLbs) || 0);
  const rawCurb = axleReport.curbWeightLbs ?? axleReport.emptyWeightLbs;
  const rawGross = Number(axleReport.grossWeightLbs);
  const curb = Number.isFinite(Number(rawCurb)) && rawCurb !== null && rawCurb !== ''
    ? Math.round(Number(rawCurb))
    : (Number.isFinite(rawGross) ? Math.max(0, Math.round(rawGross) - cargo - tare) : 0);
  const gvw = Number.isFinite(rawGross) && rawGross > 0 ? Math.round(rawGross) : (curb + cargo + tare);
  const maxGvw = Math.round(Number(axleReport.maxGrossLbs) || gvw);
  return `Curb ${curb.toLocaleString()} + Cargo ${cargo.toLocaleString()} + Tare ${tare.toLocaleString()} = GVW ${gvw.toLocaleString()} / ${maxGvw.toLocaleString()} lbs`;
}

export function computeLimitingFactor({
  weightPct = 0,
  volumePct = 0,
  slotPct = 0,
  usedSlots = 0,
  maxSlots = 1,
  weightCapPct = 80,
  volumeCapPct = 80
} = {}) {
  const wPct = Number(weightPct) || 0;
  const vPct = Number(volumePct) || 0;
  const sPct = Number(slotPct) || (maxSlots > 0 ? (usedSlots / maxSlots) * 100 : 0);
  const wPressure = wPct / Math.max(0.01, (Number(weightCapPct) || 80) / 100);
  const vPressure = vPct / Math.max(0.01, (Number(volumeCapPct) || 80) / 100);

  if (sPct >= wPct && sPct >= vPct && sPct >= Math.max(wPressure, vPressure) - 0.01) {
    return {
      key: 'slot',
      factor: 'Floor / Slot',
      label: `Floor / Slot-Limited (${usedSlots}/${maxSlots})`,
      pct: Number(sPct.toFixed(1))
    };
  }
  if (wPressure >= vPressure) {
    return {
      key: 'weight',
      factor: 'Weight',
      label: 'Weight-Limited',
      pct: Number(wPct.toFixed(1))
    };
  }
  return {
    key: 'volume',
    factor: 'Volume',
    label: 'Volume-Limited',
    pct: Number(vPct.toFixed(1))
  };
}

export function validateTempAndReeferCompliance(boxes = [], selectedTruckNames = null, fleetConfig = null, utilization = null) {
  const catalog = resolveFleetCatalog(selectedTruckNames, fleetConfig);
  const hasReeferAvailable = catalog.some(t => t.isReefer && t.availableQty > 0);
  const hasMultiTempAvailable = catalog.some(t => t.isReefer && t.multiTemp && t.availableQty > 0);
  const totalAvailableTrucks = catalog.reduce((s, t) => s + t.availableQty, 0);

  const zonesSet = new Set();
  for (const b of boxes) {
    if (!b) continue;
    zonesSet.add(normalizeTempZone(b.tempZone, Boolean(b.perishable), b.name));
  }
  const tempZonesPresent = Array.from(zonesSet);
  const hasColdCargo = zonesSet.has('frozen') || zonesSet.has('chilled');

  const warnings = [];
  const violations = [];

  if (hasColdCargo && !hasReeferAvailable) {
    const coldList = tempZonesPresent.filter(z => z === 'frozen' || z === 'chilled').map(z => z.toUpperCase()).join(' + ');
    const msg = `Cold-chain items (${coldList}) require a Refrigerated (Reefer) truck, but none is enabled with Yard Qty >= 1.`;
    warnings.push({ severity: 'critical', message: msg });
  }

  if (hasColdCargo && tempZonesPresent.length > 1 && !hasMultiTempAvailable && totalAvailableTrucks < tempZonesPresent.length) {
    const zList = tempZonesPresent.map(z => z.toUpperCase()).join(' + ');
    const msg = `Mixed temperature zones (${zList}) require a Multi-Temp Reefer with insulated bulkheads or separate vehicles.`;
    warnings.push({ severity: 'warning', message: msg });
  }

  if (Array.isArray(utilization)) {
    for (const u of utilization) {
      const zones = Array.isArray(u.tempZonesPresent) ? u.tempZonesPresent : ['ambient'];
      const hasColdOnTruck = zones.some(z => z === 'chilled' || z === 'frozen');
      if (!u.truckSpec?.isReefer && hasColdOnTruck) {
        const msg = `${u.truckInstanceName}: ${zones.filter(z => z !== 'ambient').join('/')} cargo assigned to non-reefer unit.`;
        violations.push(msg);
      } else if (u.truckSpec?.isReefer && zones.length > 1 && (!u.truckSpec.multiTemp || (u.reeferBulkheads?.length || 0) === 0)) {
        const msg = `${u.truckInstanceName}: Mixed temp zones (${zones.join(' / ')}) lack insulated bulkhead separation.`;
        violations.push(msg);
      }
    }
  }

  return {
    warnings,
    violations,
    hasColdCargo,
    tempZonesPresent,
    hasReeferAvailable,
    hasMultiTempAvailable
  };
}

export function buildGroundedSafetyFacts(optResult) {
  if (!optResult) {
    return {
      hazmat_total_lbs: 0,
      placards_required: false,
      hazmat_class_conflicts: [],
      axle_overloads: [],
      temp_zone_violations: [],
      flatbed_restrictions: [],
      door_clearance_violations: [],
      lifo_violations: [],
      slot_utilization_pct: 0,
      weight_utilization_pct: 0,
      volume_utilization_pct: 0
    };
  }
  const s = optResult.shipmentSummary || {};
  const util = Array.isArray(optResult.utilization) ? optResult.utilization : [];

  let hazmatTotal = 0;
  const hazmatConflicts = [];
  const axleOverloads = [];
  const tempViolations = [];
  const flatbedRestrictions = [];
  const doorClearanceViolations = [];
  const lifoViolations = [];

  for (const u of util) {
    if (u.hazmatReport) {
      hazmatTotal += Number(u.hazmatReport.totalHazmatLbs) || 0;
      for (const c of (u.hazmatReport.conflicts || [])) {
        hazmatConflicts.push(`${u.truckInstanceName}: ${c.message || c}`);
      }
    }
    if (u.axleReport?.violations?.length > 0) {
      for (const v of u.axleReport.violations) {
        axleOverloads.push(`${u.truckInstanceName}: ${v}`);
      }
    }
    if (u.reeferMismatch) {
      tempViolations.push(`${u.truckInstanceName}: Chilled/Frozen cargo loaded on non-reefer truck.`);
    } else if (u.truckSpec?.isReefer && (u.tempZonesPresent?.length || 0) > 1 && (!u.truckSpec.multiTemp || (u.reeferBulkheads?.length || 0) === 0)) {
      tempViolations.push(`${u.truckInstanceName}: Mixed temperature zones lack insulated bulkhead separation.`);
    }
    if (u.flatbedViolation) {
      flatbedRestrictions.push(`${u.truckInstanceName}: Weather-sensitive/cold/un-tarped cargo assigned to open Flatbed.`);
    }
    for (const dcv of (u.packing?.doorClearanceViolations || [])) {
      doorClearanceViolations.push(`${u.truckInstanceName}: ${dcv}`);
    }
    if (u.lifoReport?.status === 'VIOLATION') {
      for (const inv of (u.lifoReport.inversions || [])) {
        lifoViolations.push(`${u.truckInstanceName}: ${inv.message}`);
      }
    }
  }

  return {
    hazmat_total_lbs: Number((s.totalHazmatLbs ?? hazmatTotal).toFixed(1)),
    placards_required: Boolean(s.placardRequired),
    hazmat_class_conflicts: hazmatConflicts,
    axle_overloads: axleOverloads,
    temp_zone_violations: tempViolations,
    flatbed_restrictions: flatbedRestrictions,
    door_clearance_violations: doorClearanceViolations,
    lifo_violations: lifoViolations,
    slot_utilization_pct: Number((s.slotUtilizationPct ?? 0).toFixed(1)),
    weight_utilization_pct: Number((s.weightUtilizationPct ?? 0).toFixed(1)),
    volume_utilization_pct: Number((s.volumeUtilizationPct ?? 0).toFixed(1))
  };
}

// =============================================================================
// 5. PILLAR 2 — MULTI-STOP LIFO / FILO VERIFICATION
// =============================================================================

export function checkLifoSequence(palletBases = [], palletManifest = [], routeOrder = 'LIFO') {
  const mode = String(routeOrder || 'LIFO').toUpperCase();
  if (mode === 'NONE' || mode === 'OFF' || !Array.isArray(palletBases) || palletBases.length === 0) {
    return { status: 'NA', inversions: [], routeOrder: mode === 'OFF' ? 'NONE' : mode, stopCount: 0 };
  }

  const manifestByIndex = new Map();
  if (Array.isArray(palletManifest)) {
    for (const pm of palletManifest) {
      manifestByIndex.set(pm.palletIndex, pm);
    }
  }

  const nodes = palletBases.map((pb, idx) => {
    const pm = manifestByIndex.get(pb.index) || palletManifest?.[idx];
    const stopNumber = Number(pb.stopNumber ?? pm?.stopNumber ?? 1);
    return {
      index: pb.index ?? (idx + 1),
      x: Number(pb.x) || 0,
      z: Number(pb.z) || 0,
      stopNumber
    };
  });

  const distinctStops = new Set(nodes.map(n => n.stopNumber));
  const inversions = [];

  for (let i = 0; i < nodes.length; i++) {
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      const front = nodes[i];
      const rear = nodes[j];
      // Strictly closer to front bulkhead (different longitudinal row)
      if (front.x + 1.0 < rear.x) {
        if (mode === 'LIFO' && front.stopNumber < rear.stopNumber) {
          inversions.push({
            frontPalletIndex: front.index,
            frontStop: front.stopNumber,
            rearPalletIndex: rear.index,
            rearStop: rear.stopNumber,
            message: `LIFO violation: Pallet #${front.index} (Stop ${front.stopNumber}) is loaded in front of Pallet #${rear.index} (Stop ${rear.stopNumber}).`
          });
        } else if (mode === 'FILO' && front.stopNumber > rear.stopNumber) {
          inversions.push({
            frontPalletIndex: front.index,
            frontStop: front.stopNumber,
            rearPalletIndex: rear.index,
            rearStop: rear.stopNumber,
            message: `FILO violation: Pallet #${front.index} (Stop ${front.stopNumber}) is loaded in front of Pallet #${rear.index} (Stop ${rear.stopNumber}).`
          });
        }
      }
    }
  }

  return {
    status: inversions.length === 0 ? 'VERIFIED' : 'VIOLATION',
    inversions,
    routeOrder: mode,
    stopCount: distinctStops.size
  };
}

// =============================================================================
// 6. PALLET-FIRST 48"×40"×60" 3D BUILDER (PILLARS 2, 3, 4, 5)
// =============================================================================

function getBoxSegregationGroup(box, rules) {
  const hazClass = normalizeHazmatClass(box.hazmatClass, Boolean(box.flammable));
  if (hazClass && rules.segregateHazmat !== false) return `hazmat:${extractHazmatCode(hazClass)}`;
  if (rules.heavyFloor !== false && (box.weight >= 150 || box.palletType === 'Heavy-Duty Skid')) return 'heavy';
  if (!hazClass && (box.tempZone === 'frozen' || box.tempZone === 'chilled' || box.perishable)) {
    return box.tempZone === 'frozen' ? 'cold:frozen' : 'cold:chilled';
  }
  return 'standard';
}

function resolvePalletTypeFromBoxes(boxList) {
  if (boxList.length > 0 && boxList.every(b => b.floorLoaded)) return 'Floor-Loaded (No Pallet)';
  if (boxList.some(b => Boolean(b.flammable || b.hazmatClass))) return 'Hazmat Containment Pallet';
  if (boxList.some(b => b.weight >= 150 || b.palletType === 'Heavy-Duty Skid')) return 'Heavy-Duty Skid';
  if (boxList.some(b => b.perishable || b.tempZone === 'chilled' || b.tempZone === 'frozen')) return 'Plastic Hygienic Pallet';
  return 'Standard 48×40 Wood';
}

function resolvePalletZoneFromBoxes(boxList, pType, rules) {
  if (pType === 'Hazmat Containment Pallet') return (rules && rules.segregateHazmat === false) ? 'Mid-Deck' : 'Rear-Isolated';
  if (pType === 'Heavy-Duty Skid') return 'Front-Floor';
  if (pType === 'Plastic Hygienic Pallet') return 'Forward-Insulated';
  if (boxList.length > 0 && boxList.every(b => b.fragile || !b.stackable)) return 'Top-Layer Only';
  return 'Mid-Deck';
}

function resolvePalletTempZone(boxList) {
  if (boxList.some(b => b.tempZone === 'frozen')) return 'frozen';
  if (boxList.some(b => b.tempZone === 'chilled' || b.perishable)) return 'chilled';
  return 'ambient';
}

function getBoxOrientationsForPallet(box, maxCargoH) {
  const mode = normalizeOrientationLock(box.orientationLock);
  const L = box.length;
  const W = box.width;
  const H = box.height;

  let rawCandidates = [];
  if (mode === 'fixed') {
    rawCandidates = [{ l: L, w: W, h: H, rotated: false, axisMode: 'LWH' }];
  } else if (mode === 'upright') {
    rawCandidates = [
      { l: L, w: W, h: H, rotated: false, axisMode: 'LWH' },
      { l: W, w: L, h: H, rotated: true, axisMode: 'WLH' }
    ];
  } else {
    // 'any': all 6 unique 3-axis orientations
    rawCandidates = [
      { l: L, w: W, h: H, rotated: false, axisMode: 'LWH' },
      { l: W, w: L, h: H, rotated: true, axisMode: 'WLH' },
      { l: L, w: H, h: W, rotated: true, axisMode: 'LHW' },
      { l: H, w: L, h: W, rotated: true, axisMode: 'HLW' },
      { l: W, w: H, h: L, rotated: true, axisMode: 'WHL' },
      { l: H, w: W, h: L, rotated: true, axisMode: 'HWL' }
    ];
  }

  // Deduplicate identical (l, w, h)
  const seen = new Set();
  const unique = [];
  for (const c of rawCandidates) {
    const key = `${c.l.toFixed(2)}_${c.w.toFixed(2)}_${c.h.toFixed(2)}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(c);
    }
  }

  const fitting = unique.filter(c => c.l <= PALLET_L + 1e-4 && c.w <= PALLET_W + 1e-4);
  if (fitting.length === 0) {
    return { fitsStandard: false, primary: null, altOrient: null };
  }

  const maxLayersAllowed = (!box.stackable)
    ? 1
    : (box.maxStackLayers != null ? Math.max(1, box.maxStackLayers) : 99);
  const topLoadLayerCap = (box.maxTopLoadLbs != null && box.weight > 0)
    ? Math.max(1, 1 + Math.floor(box.maxTopLoadLbs / box.weight))
    : 99;
  const effLayerCap = Math.min(maxLayersAllowed, topLoadLayerCap);

  const scored = fitting.map(c => {
    const perLayer = Math.floor(PALLET_L / c.l) * Math.floor(PALLET_W / c.w);
    const fitsH = c.h <= maxCargoH + 0.01;
    const layers = fitsH ? Math.min(effLayerCap, Math.max(1, Math.floor(maxCargoH / c.h))) : 1;
    const totalPerPallet = perLayer * layers;
    const areaFill = (perLayer * c.l * c.w) / (PALLET_L * PALLET_W);
    return { ...c, fitsH, perLayer, layers, totalPerPallet, areaFill };
  });

  scored.sort((a, b) => {
    if (a.fitsH !== b.fitsH) return a.fitsH ? -1 : 1;
    if (b.totalPerPallet !== a.totalPerPallet) return b.totalPerPallet - a.totalPerPallet;
    if (Math.abs(b.areaFill - a.areaFill) > 0.01) return b.areaFill - a.areaFill;
    return a.h - b.h;
  });

  const primary = scored[0];
  // Find an alternative orientation with the same vertical height (for tight mixed-layer packing)
  const alt = scored.find(c =>
    c !== primary &&
    Math.abs(c.h - primary.h) < 0.05 &&
    (Math.abs(c.l - primary.l) > 0.05 || Math.abs(c.w - primary.w) > 0.05)
  ) || null;

  return {
    fitsStandard: true,
    primary: { effL: primary.l, effW: primary.w, effH: primary.h, rotated: primary.rotated },
    altOrient: alt ? { effL: alt.l, effW: alt.w, effH: alt.h, rotated: alt.rotated } : null
  };
}

function buildPalletManifestEntry(palletIndex, pallet, rearDoorHeightIn = 100) {
  const counts = new Map();
  let cargoWeight = 0;
  let hasFlammable = false;
  let hasFragile = false;
  let hasCold = false;
  let hasNonStack = false;
  const hazmatSet = new Set();

  for (const b of pallet.boxList) {
    cargoWeight += b.weight;
    const cls = normalizeHazmatClass(b.hazmatClass, Boolean(b.flammable));
    if (cls || b.flammable) {
      hasFlammable = true;
      if (cls) hazmatSet.add(cls);
    }
    if (b.fragile) hasFragile = true;
    if (b.perishable || b.tempZone === 'chilled' || b.tempZone === 'frozen') hasCold = true;
    if (!b.stackable) hasNonStack = true;

    const hazMeta = (cls || b.flammable) ? getHazmatShippingDescription(b, cls) : null;
    const prev = counts.get(b.id) || {
      id: b.id,
      name: b.name,
      color: b.color,
      qty: 0,
      weight: b.weight,
      hazmatClass: cls,
      unNumber: hazMeta ? hazMeta.unNumber : '',
      packingGroup: hazMeta ? hazMeta.packingGroup : '',
      shippingDescription: hazMeta ? hazMeta.fullDescription : '',
      flammable: Boolean(cls || b.flammable),
      perishable: Boolean(b.perishable || b.tempZone !== 'ambient'),
      tempZone: b.tempZone || 'ambient',
      stopNumber: b.stopNumber || 1,
      floorLoaded: Boolean(b.floorLoaded)
    };
    prev.qty += 1;
    counts.set(b.id, prev);
  }

  const tareWeightLbs = pallet.tareWeightLbs;
  const totalWeight = cargoWeight + tareWeightLbs;
  const rearDoorCleared = pallet.totalH <= rearDoorHeightIn + 0.05;

  return {
    palletIndex,
    palletType: pallet.palletType,
    isFloorLoaded: Boolean(pallet.isFloorLoaded),
    zone: pallet.zone,
    stopNumber: pallet.stopNumber,
    tempZone: pallet.tempZone,
    cargoWeight: Math.round(cargoWeight),
    tareWeightLbs,
    totalWeight: Math.round(totalWeight),
    palletBaseH: pallet.palletBaseH,
    cargoH: Number(pallet.cargoH.toFixed(1)),
    totalH: Number(pallet.totalH.toFixed(1)),
    rearDoorCleared,
    hasFlammable,
    hazmatClasses: Array.from(hazmatSet),
    hasFragile,
    hasCold,
    hasNonStack,
    items: Array.from(counts.values())
  };
}

export function buildShipmentPallets(boxes, rules = {}) {
  const effectiveRules = {
    segregateHazmat: rules.segregateHazmat !== false,
    protectFragile: rules.protectFragile !== false,
    heavyFloor: rules.heavyFloor !== false,
    routeOrder: rules.routeOrder || 'LIFO'
  };

  const enforceStopIsolation = effectiveRules.routeOrder !== 'NONE';

  function getPalletSpecForGroup(groupName) {
    if (groupName.startsWith('hazmat')) return { type: 'Hazmat Containment Pallet', ...PALLET_SPECS['Hazmat Containment Pallet'] };
    if (groupName === 'heavy') return { type: 'Heavy-Duty Skid', ...PALLET_SPECS['Heavy-Duty Skid'] };
    if (groupName.startsWith('cold')) return { type: 'Plastic Hygienic Pallet', ...PALLET_SPECS['Plastic Hygienic Pallet'] };
    return { type: 'Standard 48×40 Wood', ...PALLET_SPECS['Standard 48×40 Wood'] };
  }

  const standardByBucket = new Map();
  const oversizedItems = [];

  for (const rawBox of boxes) {
    const box = rawBox.id != null && rawBox.tempZone !== undefined ? rawBox : createBoxItem(rawBox);
    const grp = getBoxSegregationGroup(box, effectiveRules);
    const isFloorLoaded = Boolean(box.floorLoaded);
    const pSpec = isFloorLoaded
      ? { type: 'Floor-Loaded (No Pallet)', ...PALLET_SPECS['Floor-Loaded (No Pallet)'] }
      : getPalletSpecForGroup(grp);
    const maxCargoH = PALLET_H - pSpec.heightIn; // 60" full cargo height for floor-loaded, else 60" - pallet height
    const orient = getBoxOrientationsForPallet(box, maxCargoH);

    const stopKey = enforceStopIsolation ? `S${box.stopNumber || 1}` : 'SALL';
    const floorKey = isFloorLoaded ? 'FL' : 'PL';
    const bucketKey = `${stopKey}|${grp}|${floorKey}`;

    if (orient.fitsStandard) {
      if (!standardByBucket.has(bucketKey)) {
        standardByBucket.set(bucketKey, {
          group: grp,
          stopNumber: box.stopNumber || 1,
          isFloorLoaded,
          pSpec,
          stackableItems: [],
          nonStackableItems: []
        });
      }
      const bkt = standardByBucket.get(bucketKey);
      for (let i = 0; i < box.count; i++) {
        const entry = {
          box,
          effL: orient.primary.effL,
          effW: orient.primary.effW,
          effH: orient.primary.effH,
          rotated: orient.primary.rotated,
          altOrient: orient.altOrient
        };
        if (box.stackable && grp === 'standard') {
          bkt.stackableItems.push(entry);
        } else if (!box.stackable && grp === 'standard') {
          bkt.nonStackableItems.push(entry);
        } else {
          bkt.stackableItems.push(entry);
        }
      }
    } else {
      const mode = normalizeOrientationLock(box.orientationLock);
      const placeRot = mode !== 'fixed' && box.width > box.length;
      const effL = placeRot ? box.width : box.length;
      const effW = placeRot ? box.length : box.width;
      for (let i = 0; i < box.count; i++) {
        oversizedItems.push({ box, grp, pSpec, effL, effW, effH: box.height, rotated: placeRot });
      }
    }
  }

  function overlaps2D(a, b) {
    return a.x < b.x + b.l - 0.01 && a.x + a.l > b.x + 0.01 && a.z < b.z + b.w - 0.01 && a.z + a.w > b.z + 0.01;
  }

  function overlapArea2D(a, b) {
    const ox = Math.max(0, Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x));
    const oz = Math.max(0, Math.min(a.z + a.w, b.z + b.w) - Math.max(a.z, b.z));
    return ox > 0.01 && oz > 0.01 ? ox * oz : 0;
  }

  function findSpotWithDims(pallet, layerIdx, itemL, itemW, itemBox, rotatedFlag) {
    const layer = pallet.layers[layerIdx];
    const prevLayer = layerIdx > 0 ? pallet.layers[layerIdx - 1] : null;

    // Enforce candidate's own maxStackLayers (1-based layerIdx + 1)
    if (itemBox.maxStackLayers != null && (layerIdx + 1) > itemBox.maxStackLayers) {
      return null;
    }

    const xCandidates = [0];
    const zCandidates = [0];
    for (const placed of layer.items) {
      if (placed.x + placed.l + itemL <= pallet.pL + 0.01) xCandidates.push(placed.x + placed.l);
      if (placed.z + placed.w + itemW <= pallet.pW + 0.01) zCandidates.push(placed.z + placed.w);
    }
    xCandidates.sort((a, b) => a - b);
    zCandidates.sort((a, b) => a - b);

    const itemArea = Math.max(0.01, itemL * itemW);

    for (const cx of xCandidates) {
      for (const cz of zCandidates) {
        if (cx + itemL > pallet.pL + 0.01 || cz + itemW > pallet.pW + 0.01) continue;
        const rect = { x: cx, z: cz, l: itemL, w: itemW };
        if (layer.items.some(p => overlaps2D(rect, p))) continue;

        // Enforce stackability, fragile crush protection, maxStackLayers & cumulative maxTopLoadLbs on all lower layers
        let blocked = false;
        const loadTransfers = [];
        for (let li = 0; li < layerIdx; li++) {
          for (const below of pallet.layers[li].items) {
            const ovArea = overlapArea2D(rect, below);
            if (ovArea > 0) {
              if (!below.allowAbove) {
                blocked = true;
                break;
              }
              if (below.maxStackLayers != null && (layerIdx - li) >= below.maxStackLayers) {
                blocked = true;
                break;
              }
              if (effectiveRules.protectFragile && below.fragile && itemBox.weight > below.weight * 1.15) {
                blocked = true;
                break;
              }
              const addedShare = itemBox.weight * Math.min(1, ovArea / itemArea);
              if (below.maxTopLoadLbs != null && (below.currentTopLoadLbs + addedShare) > below.maxTopLoadLbs + 1e-6) {
                blocked = true;
                break;
              }
              loadTransfers.push({ below, addedShare });
            }
          }
          if (blocked) break;
        }
        if (blocked) continue;

        // Require >= 65% direct flat support from immediately preceding layer + CoM inside support bounds
        if (prevLayer) {
          let overlapArea = 0;
          let supMinX = Infinity, supMaxX = -Infinity, supMinZ = Infinity, supMaxZ = -Infinity;
          for (const below of prevLayer.items) {
            const ov = overlapArea2D(rect, below);
            if (ov > 0) {
              overlapArea += ov;
              supMinX = Math.min(supMinX, below.x);
              supMaxX = Math.max(supMaxX, below.x + below.l);
              supMinZ = Math.min(supMinZ, below.z);
              supMaxZ = Math.max(supMaxZ, below.z + below.w);
            }
          }
          if (overlapArea < itemArea * 0.65) continue;
          const midX = rect.x + itemL * 0.5;
          const midZ = rect.z + itemW * 0.5;
          if (midX < supMinX - 0.05 || midX > supMaxX + 0.05 || midZ < supMinZ - 0.05 || midZ > supMaxZ + 0.05) continue;
        }

        return { x: cx, z: cz, l: itemL, w: itemW, rotated: rotatedFlag, loadTransfers };
      }
    }
    return null;
  }

  function findSpotInLayer(pallet, layerIdx, item) {
    const primary = findSpotWithDims(pallet, layerIdx, item.effL, item.effW, item.box, item.rotated);
    if (primary) return primary;
    if (item.altOrient) {
      return findSpotWithDims(pallet, layerIdx, item.altOrient.effL, item.altOrient.effW, item.box, item.altOrient.rotated);
    }
    return null;
  }

  function createEmptyPallet(group, stopNumber, pSpec, pL = PALLET_L, pW = PALLET_W, isFloorLoaded = false) {
    return {
      group,
      stopNumber,
      isFloorLoaded,
      pL,
      pW,
      palletType: pSpec.type,
      palletBaseH: pSpec.heightIn,
      tareWeightLbs: pSpec.tareWeightLbs,
      maxCargoH: PALLET_H - pSpec.heightIn,
      layers: [],
      localPlacements: [],
      boxList: [],
      locked: false
    };
  }

  function commitSpot(pallet, layerIdx, spot, item) {
    for (const tr of spot.loadTransfers) {
      tr.below.currentTopLoadLbs += tr.addedShare;
    }
    const allowAbove = Boolean(item.box.stackable) &&
      (item.box.maxStackLayers == null || item.box.maxStackLayers > 1) &&
      (item.box.maxTopLoadLbs == null || item.box.maxTopLoadLbs > 0);
    pallet.layers[layerIdx].items.push({
      x: spot.x,
      z: spot.z,
      l: spot.l,
      w: spot.w,
      h: item.effH,
      allowAbove,
      fragile: Boolean(item.box.fragile),
      weight: item.box.weight,
      maxTopLoadLbs: item.box.maxTopLoadLbs,
      maxStackLayers: item.box.maxStackLayers,
      currentTopLoadLbs: 0
    });
    pallet.localPlacements.push({
      box: item.box,
      localX: spot.x,
      localY: pallet.layers[layerIdx].y,
      localZ: spot.z,
      l: spot.l,
      w: spot.w,
      h: item.effH,
      rotated: spot.rotated,
      layer: layerIdx + 1
    });
    pallet.boxList.push(item.box);
  }

  function tryPlaceItemOnPallet(pallet, item, floorOnly = false, minLayerIdx = 0) {
    if (pallet.locked) return false;
    const isTallSolo = item.effH > pallet.maxCargoH + 0.01;

    if (isTallSolo) {
      if (pallet.layers.length > 0 || minLayerIdx > 0) return false;
      pallet.layers.push({ y: 0, height: item.effH, items: [] });
      const spot = findSpotInLayer(pallet, 0, item);
      if (!spot) {
        pallet.layers.pop();
        return false;
      }
      commitSpot(pallet, 0, spot, item);
      pallet.layers[0].items[0].allowAbove = false;
      pallet.locked = true;
      return true;
    }

    const maxLayerExclusive = floorOnly ? 1 : (pallet.layers.length + 1);
    for (let layerIdx = minLayerIdx; layerIdx < maxLayerExclusive; layerIdx++) {
      if (layerIdx < pallet.layers.length) {
        const layer = pallet.layers[layerIdx];
        if (Math.abs(item.effH - layer.height) > 0.25) continue;
        if (layer.y + item.effH > pallet.maxCargoH + 0.01) continue;

        const spot = findSpotInLayer(pallet, layerIdx, item);
        if (!spot) continue;
        commitSpot(pallet, layerIdx, spot, item);
        return true;
      } else if (layerIdx === pallet.layers.length) {
        if (layerIdx > 0) {
          const prev = pallet.layers[layerIdx - 1];
          if (!prev.items.some(it => it.allowAbove)) continue;
        }
        const baseY = pallet.layers.reduce((s, ly) => s + ly.height, 0);
        if (baseY + item.effH > pallet.maxCargoH + 0.01) continue;

        pallet.layers.push({ y: baseY, height: item.effH, items: [] });
        const spot = findSpotInLayer(pallet, layerIdx, item);
        if (spot) {
          commitSpot(pallet, layerIdx, spot, item);
          return true;
        }
        pallet.layers.pop();
      }
    }
    return false;
  }

  const sortGroupItems = (a, b) => {
    if (a.box.stackable !== b.box.stackable) return a.box.stackable ? -1 : 1;
    if (a.box.fragile !== b.box.fragile) return a.box.fragile ? 1 : -1;
    // Higher top-load capacity boxes go on bottom layers first
    const capA = a.box.maxTopLoadLbs ?? 999999;
    const capB = b.box.maxTopLoadLbs ?? 999999;
    if (capA !== capB) return capB - capA;
    const areaDiff = (b.effL * b.effW) - (a.effL * a.effW);
    if (Math.abs(areaDiff) > 0.01) return areaDiff;
    if (Math.abs(b.effH - a.effH) > 0.01) return b.effH - a.effH;
    return b.box.weight - a.box.weight;
  };

  const builtPallets = [];

  for (const bkt of standardByBucket.values()) {
    bkt.stackableItems.sort(sortGroupItems);
    bkt.nonStackableItems.sort(sortGroupItems);

    const pool = [];
    const packList = (items, preferUpperCapFirst) => {
      for (const it of items) {
        const floorOnly = (bkt.group === 'heavy' && !it.box.stackable);
        let placed = false;

        if (preferUpperCapFirst && !floorOnly) {
          for (const p of pool) {
            if (p.layers.length > 0 && tryPlaceItemOnPallet(p, it, false, 1)) {
              placed = true;
              break;
            }
          }
        }
        if (!placed) {
          for (const p of pool) {
            if (tryPlaceItemOnPallet(p, it, floorOnly, 0)) {
              placed = true;
              break;
            }
          }
        }
        if (!placed) {
          const fresh = createEmptyPallet(bkt.group, bkt.stopNumber, bkt.pSpec, PALLET_L, PALLET_W, Boolean(bkt.isFloorLoaded));
          tryPlaceItemOnPallet(fresh, it, floorOnly, 0);
          pool.push(fresh);
        }
      }
    };

    packList(bkt.stackableItems, false);
    if (bkt.nonStackableItems.length > 0) {
      packList(bkt.nonStackableItems, true);
    }
    builtPallets.push(...pool);
  }

  // Oversized items (> 48"×40"): pack onto custom heavy/hazmat skids
  if (oversizedItems.length > 0) {
    oversizedItems.sort(sortGroupItems);
    const overPool = [];
    for (const it of oversizedItems) {
      const stopNum = it.box.stopNumber || 1;
      let placed = false;
      if (it.box.stackable) {
        for (const p of overPool) {
          const sameStop = !enforceStopIsolation || p.stopNumber === stopNum;
          if (sameStop && p.group === it.grp && Math.abs(p.pL - it.effL) < 0.1 && Math.abs(p.pW - it.effW) < 0.1) {
            if (tryPlaceItemOnPallet(p, it, false, 0)) {
              placed = true;
              break;
            }
          }
        }
      }
      if (!placed) {
        const isFl = Boolean(it.box.floorLoaded);
        const skidSpec = isFl
          ? { type: 'Floor-Loaded (No Pallet)', ...PALLET_SPECS['Floor-Loaded (No Pallet)'] }
          : (it.grp.startsWith('hazmat')
            ? { type: 'Hazmat Containment Pallet', ...PALLET_SPECS['Hazmat Containment Pallet'] }
            : { type: 'Heavy-Duty Skid', ...PALLET_SPECS['Heavy-Duty Skid'] });
        const skid = createEmptyPallet(it.grp.startsWith('hazmat') ? it.grp : 'heavy', stopNum, skidSpec, it.effL, it.effW, isFl);
        tryPlaceItemOnPallet(skid, it, !it.box.stackable, 0);
        overPool.push(skid);
      }
    }
    builtPallets.push(...overPool);
  }

  // Finalize each pallet: rigidly center cargo stack on pallet deck & compute physical totals
  return builtPallets.filter(p => p.boxList.length > 0).map((p, idx) => {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, maxY = 0;
    for (const lp of p.localPlacements) {
      minX = Math.min(minX, lp.localX);
      maxX = Math.max(maxX, lp.localX + lp.l);
      minZ = Math.min(minZ, lp.localZ);
      maxZ = Math.max(maxZ, lp.localZ + lp.w);
      maxY = Math.max(maxY, lp.localY + lp.h);
    }
    const spanX = Math.max(0, maxX - minX);
    const spanZ = Math.max(0, maxZ - minZ);
    const dx = Math.max(0, (p.pL - spanX) * 0.5) - minX;
    const dz = Math.max(0, (p.pW - spanZ) * 0.5) - minZ;

    for (const lp of p.localPlacements) {
      lp.localX += dx;
      lp.localZ += dz;
    }

    const cargoWeight = p.boxList.reduce((s, b) => s + b.weight, 0);
    const totalVolIn3 = p.boxList.reduce((s, b) => s + b.length * b.width * b.height, 0);
    const palletType = resolvePalletTypeFromBoxes(p.boxList);
    const spec = PALLET_SPECS[palletType] || PALLET_SPECS['Standard 48×40 Wood'];
    const isFloorLoaded = Boolean(p.isFloorLoaded || palletType === 'Floor-Loaded (No Pallet)');
    const palletBaseH = spec.heightIn;
    const tareWeightLbs = spec.tareWeightLbs;
    const totalWeight = cargoWeight + tareWeightLbs;
    const zone = resolvePalletZoneFromBoxes(p.boxList, palletType, effectiveRules);
    const tempZone = resolvePalletTempZone(p.boxList);
    const hazmatClasses = Array.from(new Set(
      p.boxList.map(b => normalizeHazmatClass(b.hazmatClass, Boolean(b.flammable))).filter(Boolean)
    ));
    const isOversized = p.pL > PALLET_L + 0.01 || p.pW > PALLET_W + 0.01;
    const slotsL = Math.max(1, Math.ceil((p.pL - 0.01) / PALLET_L));
    const slotsW = Math.max(1, Math.ceil((p.pW - 0.01) / PALLET_W));

    return {
      uid: idx + 1,
      group: p.group,
      stopNumber: p.stopNumber || 1,
      tempZone,
      hazmatClasses,
      palletType,
      isFloorLoaded,
      zone,
      pL: p.pL,
      pW: p.pW,
      palletBaseH,
      tareWeightLbs,
      cargoH: maxY,
      totalH: palletBaseH + maxY,
      cargoWeight,
      totalWeight,
      totalVolIn3,
      isOversized,
      slotsL,
      slotsW,
      slotsNeeded: slotsL * slotsW,
      boxList: p.boxList,
      localPlacements: p.localPlacements
    };
  });
}

// =============================================================================
// 7. TRUCK DECK LAYOUT, REEFER BULKHEADS & AXLE-BALANCING PASS
// =============================================================================

function computeReeferBulkheads(truckSpec, palletBases) {
  if (!truckSpec?.isReefer || !Array.isArray(palletBases) || palletBases.length < 2) {
    return [];
  }
  const byX = palletBases.slice().sort((a, b) => a.x - b.x);
  // Group contiguous longitudinal bands by tempZone
  const rows = [];
  for (const pb of byX) {
    const zone = pb.tempZone || 'ambient';
    const last = rows[rows.length - 1];
    if (last && Math.abs(last.x - pb.x) < 1.0) {
      last.zones.add(zone);
      last.maxXEnd = Math.max(last.maxXEnd, pb.x + pb.l);
    } else {
      rows.push({ x: pb.x, maxXEnd: pb.x + pb.l, zones: new Set([zone]) });
    }
  }

  const bulkheads = [];
  const tempPriority = { frozen: 0, chilled: 1, ambient: 2 };
  const dominantZone = (zoneSet) => Array.from(zoneSet).sort((a, b) => (tempPriority[a] ?? 2) - (tempPriority[b] ?? 2))[0];

  for (let i = 0; i < rows.length - 1; i++) {
    const frontZone = dominantZone(rows[i].zones);
    const rearZone = dominantZone(rows[i + 1].zones);
    if (frontZone !== rearZone) {
      const gapMid = (rows[i].maxXEnd + rows[i + 1].x) * 0.5;
      bulkheads.push({
        xIn: Number(gapMid.toFixed(1)),
        frontZone,
        rearZone
      });
    }
  }
  return bulkheads;
}

function buildPlacementsAndBases(truckSpec, positionedPallets, rearDoorHeightIn) {
  const truckL = truckSpec.lengthIn;
  const truckW = truckSpec.widthIn;
  const fm = getTruckFloorMetrics(truckSpec);
  const placements = [];
  const palletBases = [];
  const palletManifest = [];

  positionedPallets.forEach((entry, idx) => {
    const palletIndex = idx + 1;
    const p = entry.pallet;
    const isFloor = Boolean(p.isFloorLoaded || p.palletType === 'Floor-Loaded (No Pallet)');
    const fallbackSpec = PALLET_SPECS[p.palletType] || PALLET_SPECS['Standard 48×40 Wood'];
    const palletBaseH = isFloor ? 0 : (p.palletBaseH ?? fallbackSpec.heightIn);
    const tareWeightLbs = isFloor ? 0 : (p.tareWeightLbs ?? fallbackSpec.tareWeightLbs);

    palletBases.push({
      index: palletIndex,
      x: entry.x,
      z: entry.z,
      l: entry.effL,
      w: entry.effW,
      h: palletBaseH,
      cargoH: p.cargoH,
      totalH: p.totalH,
      gridL: entry.gridL ?? null,
      gridW: entry.gridW ?? null,
      palletType: p.palletType,
      isFloorLoaded: isFloor,
      tareWeightLbs,
      cargoWeight: Math.round(p.cargoWeight ?? (p.totalWeight - tareWeightLbs)),
      totalWeight: Math.round(p.totalWeight),
      stopNumber: p.stopNumber || 1,
      tempZone: p.tempZone || 'ambient',
      zone: p.zone,
      isOversized: Boolean(p.isOversized)
    });

    for (const lp of p.localPlacements) {
      const minX = fm.usableStartXIn;
      const clampX = Math.min(Math.max(minX, entry.x + lp.localX), Math.max(minX, truckL - lp.l));
      const clampZ = Math.min(Math.max(0, entry.z + lp.localZ), Math.max(0, truckW - lp.w));
      placements.push({
        box: lp.box,
        x: clampX,
        y: palletBaseH + lp.localY,
        z: clampZ,
        l: lp.l,
        w: lp.w,
        h: lp.h,
        rotated: lp.rotated,
        palletIndex,
        palletType: p.palletType,
        zone: p.zone,
        stopNumber: p.stopNumber || 1,
        tempZone: p.tempZone || 'ambient',
        layer: lp.layer
      });
    }

    palletManifest.push(buildPalletManifestEntry(palletIndex, p, rearDoorHeightIn));
  });

  return { placements, palletBases, palletManifest };
}

export function layoutPalletsOnTruck(truckSpec, assignedPallets, rules = {}) {
  const effectiveRules = {
    segregateHazmat: rules.segregateHazmat !== false,
    protectFragile: rules.protectFragile !== false,
    heavyFloor: rules.heavyFloor !== false,
    routeOrder: rules.routeOrder || 'LIFO'
  };

  const truckL = truckSpec.lengthIn;
  const truckW = truckSpec.widthIn;
  const fm = getTruckFloorMetrics(truckSpec);
  const { usableStartXIn, palletsAlongLength, palletsAlongWidth, effectiveCeilingH, rearDoorHeightIn } = fm;
  const maxLayers = Math.max(1, Math.floor(effectiveCeilingH / PALLET_H));

  if (!assignedPallets || assignedPallets.length === 0) {
    const emptyAxle = calculateAxleLoadsAndCoG(truckSpec, [], []);
    const emptyLifo = checkLifoSequence([], [], effectiveRules.routeOrder);
    const emptyHazmat = evaluateTruckHazmat([]);
    return {
      placements: [],
      palletBases: [],
      palletManifest: [],
      palletCount: 0,
      palletsAlongLength,
      palletsAlongWidth,
      maxLayers,
      unpackedCount: 0,
      reeferBulkheads: [],
      axleReport: emptyAxle,
      lifoReport: emptyLifo,
      hazmatReport: emptyHazmat,
      axleBalancedAdjusted: false,
      doorClearanceViolations: []
    };
  }

  const zoneRank = {
    'Front-Floor': 0,
    'Forward-Insulated': 1,
    'Mid-Deck': 2,
    'Top-Layer Only': 3,
    'Rear-Isolated': 4
  };
  const tempRank = { frozen: 0, chilled: 1, ambient: 2 };

  const distinctStops = new Set(assignedPallets.map(p => p.stopNumber || 1));
  const multiStopActive = effectiveRules.routeOrder !== 'NONE' && distinctStops.size > 1;
  const distinctTemps = new Set(assignedPallets.map(p => p.tempZone || 'ambient'));
  const multiTempReeferActive = Boolean(truckSpec.isReefer && distinctTemps.size > 1);

  const oversized = assignedPallets.filter(p => p.isOversized);
  const standard = assignedPallets.filter(p => !p.isOversized);

  let positionedPallets = [];
  let unpackedCount = 0;
  let xCursor = usableStartXIn;

  // 1. Oversized skids
  if (oversized.length > 0) {
    oversized.sort((a, b) => {
      if (multiStopActive && a.stopNumber !== b.stopNumber) {
        return effectiveRules.routeOrder === 'LIFO' ? (b.stopNumber - a.stopNumber) : (a.stopNumber - b.stopNumber);
      }
      return ((zoneRank[a.zone] ?? 2) - (zoneRank[b.zone] ?? 2)) || (b.totalWeight - a.totalWeight);
    });
    let shelfItems = [];
    let shelfUsedW = 0;
    let shelfMaxL = 0;

    const flushShelf = () => {
      if (shelfItems.length === 0) return;
      const zStart = Math.max(0, (truckW - shelfUsedW) * 0.5);
      let zCur = zStart;
      for (const sp of shelfItems) {
        positionedPallets.push({ pallet: sp.p, x: xCursor, z: zCur, effL: sp.effL, effW: sp.effW, gridL: null, gridW: null });
        zCur += sp.effW;
      }
      xCursor += shelfMaxL;
      shelfItems = [];
      shelfUsedW = 0;
      shelfMaxL = 0;
    };

    for (const p of oversized) {
      const effL = Math.min(p.pL, truckL - usableStartXIn);
      const effW = Math.min(p.pW, truckW);
      if (p.totalH > effectiveCeilingH + 0.5) {
        unpackedCount += p.boxList.length;
        continue;
      }
      if (shelfItems.length > 0 && shelfUsedW + effW > truckW + 0.01) {
        flushShelf();
      }
      if (xCursor + effL > truckL + 0.01) {
        unpackedCount += p.boxList.length;
        continue;
      }
      shelfItems.push({ p, effL, effW });
      shelfUsedW += effW;
      shelfMaxL = Math.max(shelfMaxL, effL);
    }
    flushShelf();
  }

  // 2. Standard 48"×40" pallets
  const zMargin = Math.max(0, (truckW - palletsAlongWidth * PALLET_W) * 0.5);
  const gridStartRow = xCursor > usableStartXIn + 0.01 ? Math.ceil((xCursor - usableStartXIn - 0.01) / PALLET_L) : 0;
  const availRows = Math.max(0, palletsAlongLength - gridStartRow);

  if (standard.length > 0) {
    const comparePallets = (a, b) => {
      if (multiTempReeferActive && !multiStopActive) {
        const ta = tempRank[a.tempZone || 'ambient'] ?? 2;
        const tb = tempRank[b.tempZone || 'ambient'] ?? 2;
        if (ta !== tb) return ta - tb;
      }
      if (multiStopActive && a.stopNumber !== b.stopNumber) {
        return effectiveRules.routeOrder === 'LIFO' ? (b.stopNumber - a.stopNumber) : (a.stopNumber - b.stopNumber);
      }
      if (multiTempReeferActive) {
        const ta = tempRank[a.tempZone || 'ambient'] ?? 2;
        const tb = tempRank[b.tempZone || 'ambient'] ?? 2;
        if (ta !== tb) return ta - tb;
      }
      const za = zoneRank[a.zone] ?? 2;
      const zb = zoneRank[b.zone] ?? 2;
      if (za !== zb) return za - zb;
      return b.totalWeight - a.totalWeight;
    };

    const isRearHazmat = p => Boolean(effectiveRules.segregateHazmat && p.palletType === 'Hazmat Containment Pallet');

    if (multiStopActive || multiTempReeferActive) {
      // Group strictly by longitudinal band (Stop # or TempZone) so different stops/temp zones don't share a row when rows allow
      const sorted = standard.slice().sort(comparePallets);
      const bands = [];
      for (const p of sorted) {
        const key = multiStopActive
          ? `S${p.stopNumber}`
          : `T${p.tempZone || 'ambient'}`;
        const last = bands[bands.length - 1];
        if (last && last.key === key) last.items.push(p);
        else bands.push({ key, items: [p] });
      }

      const rowsIfSeparated = bands.reduce((s, b) => s + Math.ceil(b.items.length / palletsAlongWidth), 0);
      const separateBandsByRow = rowsIfSeparated <= availRows;

      let cursorRow = gridStartRow;
      let linearSlot = 0;

      // Track left/right cumulative weight for lateral balance
      let leftWeight = 0;
      let rightWeight = 0;

      if (separateBandsByRow) {
        for (const band of bands) {
          for (let i = 0; i < band.items.length; i += palletsAlongWidth) {
            const pair = band.items.slice(i, i + palletsAlongWidth);
            // Balance heavier pallet in pair to lighter lateral side
            if (pair.length === 2 && palletsAlongWidth === 2) {
              const heavyFirst = pair[0].totalWeight >= pair[1].totalWeight;
              if ((leftWeight > rightWeight && heavyFirst) || (rightWeight > leftWeight && !heavyFirst)) {
                pair.reverse();
              }
            }
            for (let gw = 0; gw < pair.length; gw++) {
              const p = pair[gw];
              if (cursorRow >= palletsAlongLength || p.totalH > effectiveCeilingH + 0.5) {
                unpackedCount += p.boxList.length;
                continue;
              }
              if (gw === 0) leftWeight += p.totalWeight;
              else rightWeight += p.totalWeight;
              positionedPallets.push({
                pallet: p,
                x: usableStartXIn + cursorRow * PALLET_L,
                z: zMargin + gw * PALLET_W,
                effL: PALLET_L,
                effW: PALLET_W,
                gridL: cursorRow,
                gridW: gw
              });
            }
            cursorRow++;
          }
        }
      } else {
        for (const p of sorted) {
          const gridL = gridStartRow + Math.floor(linearSlot / palletsAlongWidth);
          const gridW = linearSlot % palletsAlongWidth;
          linearSlot++;
          if (gridL >= palletsAlongLength || p.totalH > effectiveCeilingH + 0.5) {
            unpackedCount += p.boxList.length;
            continue;
          }
          positionedPallets.push({
            pallet: p,
            x: usableStartXIn + gridL * PALLET_L,
            z: zMargin + gridW * PALLET_W,
            effL: PALLET_L,
            effW: PALLET_W,
            gridL,
            gridW
          });
        }
      }
    } else {
      // Single-stop, single-temp standard zone layout with DOT hazmat rear separation buffer
      const nonHazmat = standard.filter(p => !isRearHazmat(p)).sort(comparePallets);
      const hazmat = standard.filter(p => isRearHazmat(p)).sort((a, b) => b.totalWeight - a.totalWeight);

      let leftWeight = 0;
      let rightWeight = 0;
      let rowIdx = gridStartRow;

      for (let i = 0; i < nonHazmat.length; i += palletsAlongWidth) {
        const pair = nonHazmat.slice(i, i + palletsAlongWidth);
        if (pair.length === 2 && palletsAlongWidth === 2) {
          const heavyFirst = pair[0].totalWeight >= pair[1].totalWeight;
          if ((leftWeight > rightWeight && heavyFirst) || (rightWeight > leftWeight && !heavyFirst)) {
            pair.reverse();
          }
        }
        for (let gw = 0; gw < pair.length; gw++) {
          const p = pair[gw];
          if (rowIdx >= palletsAlongLength || p.totalH > effectiveCeilingH + 0.5) {
            unpackedCount += p.boxList.length;
            continue;
          }
          if (gw === 0) leftWeight += p.totalWeight;
          else rightWeight += p.totalWeight;
          positionedPallets.push({
            pallet: p,
            x: usableStartXIn + rowIdx * PALLET_L,
            z: zMargin + gw * PALLET_W,
            effL: PALLET_L,
            effW: PALLET_W,
            gridL: rowIdx,
            gridW: gw
          });
        }
        rowIdx++;
      }

      if (hazmat.length > 0) {
        const usedNonHazRows = Math.ceil(nonHazmat.length / palletsAlongWidth);
        const hazRowsNeeded = Math.ceil(hazmat.length / palletsAlongWidth);

        let useLinearSlotFallback = false;
        let hazStartRow = gridStartRow;

        if (nonHazmat.length === 0) {
          hazStartRow = gridStartRow;
        } else if (usedNonHazRows + 1 + hazRowsNeeded <= availRows) {
          hazStartRow = gridStartRow + usedNonHazRows + 1;
        } else if (usedNonHazRows + hazRowsNeeded <= availRows) {
          hazStartRow = gridStartRow + usedNonHazRows;
        } else {
          useLinearSlotFallback = true;
        }

        for (let i = 0; i < hazmat.length; i++) {
          const p = hazmat[i];
          let gridL, gridW;
          if (useLinearSlotFallback) {
            const slotIdx = nonHazmat.length + i;
            gridL = gridStartRow + Math.floor(slotIdx / palletsAlongWidth);
            gridW = slotIdx % palletsAlongWidth;
          } else {
            gridL = hazStartRow + Math.floor(i / palletsAlongWidth);
            gridW = i % palletsAlongWidth;
          }
          if (gridL >= palletsAlongLength || p.totalH > effectiveCeilingH + 0.5) {
            unpackedCount += p.boxList.length;
            continue;
          }
          positionedPallets.push({
            pallet: p,
            x: usableStartXIn + gridL * PALLET_L,
            z: zMargin + gridW * PALLET_W,
            effL: PALLET_L,
            effW: PALLET_W,
            gridL,
            gridW
          });
        }
      }
    }
  }

  // 3. Pillar 1B: Axle-Weight Front-Overload Balancing Pass (preserves Stop & Reefer order!)
  let axleBalancedAdjusted = false;
  const standardPositioned = positionedPallets.filter(e => e.gridL != null);
  const hasHeavyPallet = positionedPallets.some(e => e.pallet.totalWeight >= 150 || e.pallet.boxList.some(b => b.weight >= 150));

  function evaluateAxleExcess(entries) {
    const built = buildPlacementsAndBases(truckSpec, entries, rearDoorHeightIn);
    const rep = calculateAxleLoadsAndCoG(truckSpec, built.placements, built.palletBases);
    const frontOver = rep.axles.slice(0, 2).reduce((s, a) => s + Math.max(0, a.loadLbs - a.limitLbs), 0);
    const totalOver = rep.axles.reduce((s, a) => s + Math.max(0, a.loadLbs - a.limitLbs), 0);
    const peakPct = Math.max(...rep.axles.map(a => a.pct));
    return { rep, frontOver, totalOver, peakPct };
  }

  if (hasHeavyPallet && standardPositioned.length > 0 && oversized.length === 0) {
    let curEval = evaluateAxleExcess(positionedPallets);
    if (curEval.frontOver > 0) {
      // Pass A: Try shifting the entire standard pallet block rearward by s rows (preserves exact Stop & Temp order!)
      const maxUsedRow = Math.max(...standardPositioned.map(e => e.gridL));
      const maxShift = (palletsAlongLength - 1) - maxUsedRow;
      let bestShift = 0;
      let bestEval = curEval;

      for (let shift = 1; shift <= maxShift; shift++) {
        const shifted = positionedPallets.map(e => ({
          ...e,
          gridL: e.gridL + shift,
          x: usableStartXIn + (e.gridL + shift) * PALLET_L
        }));
        const ev = evaluateAxleExcess(shifted);
        if (ev.totalOver < bestEval.totalOver - 1 || (ev.totalOver === bestEval.totalOver && ev.peakPct < bestEval.peakPct - 0.5)) {
          bestEval = ev;
          bestShift = shift;
        }
      }

      if (bestShift > 0) {
        positionedPallets = positionedPallets.map(e => ({
          ...e,
          gridL: e.gridL + bestShift,
          x: usableStartXIn + (e.gridL + bestShift) * PALLET_L
        }));
        curEval = bestEval;
        axleBalancedAdjusted = true;
      }

      // Pass B: If front axles are still overloaded, try swapping heavy pallets rearward with lighter pallets of same stop & tempZone
      if (curEval.frontOver > 0) {
        let improved = true;
        let guard = 0;
        while (improved && guard < 20 && curEval.frontOver > 0) {
          improved = false;
          guard++;
          for (let i = 0; i < positionedPallets.length; i++) {
            for (let j = i + 1; j < positionedPallets.length; j++) {
              const a = positionedPallets[i];
              const b = positionedPallets[j];
              if (a.x >= b.x - 0.5) continue;
              if (a.pallet.totalWeight <= b.pallet.totalWeight + 50) continue;
              if (multiStopActive && a.pallet.stopNumber !== b.pallet.stopNumber) continue;
              if (multiTempReeferActive && a.pallet.tempZone !== b.pallet.tempZone) continue;
              if (effectiveRules.segregateHazmat && a.pallet.palletType !== b.pallet.palletType &&
                (a.pallet.palletType === 'Hazmat Containment Pallet' || b.pallet.palletType === 'Hazmat Containment Pallet')) continue;

              const swapped = positionedPallets.map((e, idx) => {
                if (idx === i) return { ...e, x: b.x, z: b.z, gridL: b.gridL, gridW: b.gridW };
                if (idx === j) return { ...e, x: a.x, z: a.z, gridL: a.gridL, gridW: a.gridW };
                return e;
              });
              const ev = evaluateAxleExcess(swapped);
              if (ev.totalOver < curEval.totalOver - 1 || (ev.totalOver === curEval.totalOver && ev.frontOver < curEval.frontOver - 1)) {
                positionedPallets = swapped;
                curEval = ev;
                axleBalancedAdjusted = true;
                improved = true;
                break;
              }
            }
            if (improved) break;
          }
        }
      }
    }
  }

  // Emit sequential 1-based pallet indices from front to rear
  positionedPallets.sort((a, b) => (a.x - b.x) || (a.z - b.z));

  const { placements, palletBases, palletManifest } = buildPlacementsAndBases(truckSpec, positionedPallets, rearDoorHeightIn);
  const reeferBulkheads = computeReeferBulkheads(truckSpec, palletBases);
  const axleReport = calculateAxleLoadsAndCoG(truckSpec, placements, palletBases);
  const lifoReport = checkLifoSequence(palletBases, palletManifest, effectiveRules.routeOrder);
  const hazmatReport = evaluateTruckHazmat(palletManifest);
  const doorClearanceViolations = palletManifest
    .filter(pm => !pm.rearDoorCleared)
    .map(pm => `Pallet #${pm.palletIndex} (${pm.totalH}") exceeds ${rearDoorHeightIn}" rear door clearance.`);

  return {
    placements,
    palletBases,
    palletManifest,
    palletCount: palletBases.length,
    palletsAlongLength,
    palletsAlongWidth,
    maxLayers,
    unpackedCount,
    reeferBulkheads,
    axleReport,
    lifoReport,
    hazmatReport,
    axleBalancedAdjusted,
    doorClearanceViolations
  };
}

// =============================================================================
// 8. PILLAR 6 — LIVE MANUAL 3D PALLET MOVE / SWAP RECALCULATION
// =============================================================================

export function recalculateTruckAfterManualMove(truckUtil, palletIndex, targetGridL, targetGridW, rules = {}) {
  if (!truckUtil || !truckUtil.packing || !truckUtil.truckSpec) return truckUtil;
  const truckSpec = truckUtil.truckSpec;
  const packing = truckUtil.packing;
  const fm = getTruckFloorMetrics(truckSpec);

  const gL = Math.round(Number(targetGridL));
  const gW = Math.round(Number(targetGridW));
  if (gL < 0 || gL >= fm.palletsAlongLength || gW < 0 || gW >= fm.palletsAlongWidth) {
    return truckUtil;
  }

  const movingPb = packing.palletBases.find(pb => pb.index === palletIndex);
  if (!movingPb) return truckUtil;

  const zMargin = Math.max(0, (truckSpec.widthIn - fm.palletsAlongWidth * PALLET_W) * 0.5);
  const targetX = fm.usableStartXIn + gL * PALLET_L;
  const targetZ = zMargin + gW * PALLET_W;

  const origX = movingPb.x;
  const origZ = movingPb.z;
  const origGridL = movingPb.gridL;
  const origGridW = movingPb.gridW;

  if (Math.abs(targetX - origX) < 0.01 && Math.abs(targetZ - origZ) < 0.01) {
    return truckUtil;
  }

  // Check if another pallet occupies target slot -> swap cleanly
  const occupant = packing.palletBases.find(pb =>
    pb.index !== palletIndex &&
    Math.abs(pb.x - targetX) < PALLET_L * 0.5 &&
    Math.abs(pb.z - targetZ) < PALLET_W * 0.5
  );

  const shiftPalletPlacements = (pIdx, dx, dz) => {
    for (const pl of packing.placements) {
      if (pl.palletIndex === pIdx) {
        pl.x = Math.min(Math.max(fm.usableStartXIn, pl.x + dx), Math.max(fm.usableStartXIn, truckSpec.lengthIn - pl.l));
        pl.z = Math.min(Math.max(0, pl.z + dz), Math.max(0, truckSpec.widthIn - pl.w));
      }
    }
  };

  if (occupant) {
    const occOrigX = occupant.x;
    const occOrigZ = occupant.z;
    occupant.x = origX;
    occupant.z = origZ;
    occupant.gridL = origGridL;
    occupant.gridW = origGridW;
    shiftPalletPlacements(occupant.index, origX - occOrigX, origZ - occOrigZ);
  }

  movingPb.x = targetX;
  movingPb.z = targetZ;
  movingPb.gridL = gL;
  movingPb.gridW = gW;
  shiftPalletPlacements(movingPb.index, targetX - origX, targetZ - origZ);

  const routeOrder = rules?.routeOrder || truckUtil.lifoReport?.routeOrder || 'LIFO';
  const axleReport = calculateAxleLoadsAndCoG(truckSpec, packing.placements, packing.palletBases);
  const lifoReport = checkLifoSequence(packing.palletBases, packing.palletManifest, routeOrder);
  const hazmatReport = evaluateTruckHazmat(packing.palletManifest);
  const reeferBulkheads = computeReeferBulkheads(truckSpec, packing.palletBases);

  packing.axleReport = axleReport;
  packing.lifoReport = lifoReport;
  packing.hazmatReport = hazmatReport;
  packing.reeferBulkheads = reeferBulkheads;

  truckUtil.axleReport = axleReport;
  truckUtil.lifoReport = lifoReport;
  truckUtil.hazmatReport = hazmatReport;
  truckUtil.reeferBulkheads = reeferBulkheads;
  truckUtil.cargoWeightLbs = axleReport.cargoWeightLbs;
  truckUtil.palletTareLbs = axleReport.palletTareLbs;
  truckUtil.totalWeight = axleReport.totalLoadLbs;
  truckUtil.weightUtilizationPercentage = (truckUtil.totalWeight / truckSpec.maxWeight) * 100;
  truckUtil.manualOverride = true;

  return truckUtil;
}

// =============================================================================
// 9. PILLARS 4 & 5 — FLEET OPTIMIZER (YARD QTY, REEFERS, HAZMAT SPLIT & COST)
// =============================================================================

function enumerateTruckCombosWithQty(trucks, k) {
  const results = [];
  const current = [];
  function helper(startIdx, remaining) {
    if (remaining === 0) {
      results.push(current.slice());
      return;
    }
    for (let i = startIdx; i < trucks.length; i++) {
      const t = trucks[i];
      const maxAdd = Math.min(remaining, t.availableQty);
      for (let cnt = 1; cnt <= maxAdd; cnt++) {
        for (let c = 0; c < cnt; c++) current.push(t);
        helper(i + 1, remaining - cnt);
        for (let c = 0; c < cnt; c++) current.pop();
      }
    }
  }
  helper(0, k);
  return results;
}

function isPalletCompatibleWithBucket(pallet, bk) {
  const pHaz = pallet.hazmatClasses || [];
  const pHasFood = pallet.tempZone === 'chilled' || pallet.tempZone === 'frozen' ||
    pallet.boxList.some(b => b.perishable);

  // Check every hazmat class on pallet against existing hazmat classes & food in bucket
  for (const hc of pHaz) {
    for (const existingHc of bk.hazmatClasses) {
      if (checkHazmatCompatibility(hc, existingHc) === 'FORBIDDEN') return false;
    }
    if (bk.hasFood && checkHazmatCompatibility(hc, 'FOOD') === 'FORBIDDEN') return false;
  }
  if (pHasFood) {
    for (const existingHc of bk.hazmatClasses) {
      if (checkHazmatCompatibility(existingHc, 'FOOD') === 'FORBIDDEN') return false;
    }
  }
  return true;
}

function assignPalletsToFleet(pallets, candidateFleet, weightCapPct, volumeCapPct, rules, relaxCaps = false, hasReeferInFleet = false) {
  const wCap = weightCapPct / 100;
  const vCap = volumeCapPct / 100;

  // Sort fleet: reefers first if cold cargo present, then largest-to-smallest
  const sortedFleet = candidateFleet.slice().sort((a, b) => {
    const ma = getTruckFloorMetrics(a).maxSlots;
    const mb = getTruckFloorMetrics(b).maxSlots;
    return (mb - ma) || (b.maxVolumeFt3 - a.maxVolumeFt3) || (b.maxWeight - a.maxWeight);
  });

  const buckets = sortedFleet.map(truck => {
    const fm = getTruckFloorMetrics(truck);
    return {
      truck,
      effW: truck.maxWeight * wCap,
      effVIn3: truck.maxVolumeIn3 * vCap,
      maxSlots: fm.maxSlots,
      palletsAlongLength: fm.palletsAlongLength,
      palletsAlongWidth: fm.palletsAlongWidth,
      effectiveCeilingH: fm.effectiveCeilingH,
      usedW: 0,
      usedCargoW: 0,
      usedTareW: 0,
      usedVIn3: 0,
      usedSlots: 0,
      pallets: [],
      groups: new Set(),
      hazmatClasses: new Set(),
      hasFood: false
    };
  });

  const groupPriority = (g) => {
    if (g === 'heavy') return 0;
    if (g.startsWith('cold')) return 1;
    if (g.startsWith('hazmat')) return 2; // Route hazmat early so forbidden pairs cleanly claim separate trucks
    return 3;
  };

  const orderedPallets = pallets.slice().sort((a, b) => {
    if (a.isOversized !== b.isOversized) return a.isOversized ? -1 : 1;
    if (b.slotsNeeded !== a.slotsNeeded) return b.slotsNeeded - a.slotsNeeded;
    const ga = groupPriority(a.group);
    const gb = groupPriority(b.group);
    if (ga !== gb) return ga - gb;
    return (b.totalWeight - a.totalWeight) || (b.totalVolIn3 - a.totalVolIn3);
  });

  const unplaced = [];

  for (const p of orderedPallets) {
    const needsReefer = p.tempZone === 'chilled' || p.tempZone === 'frozen';
    let bestIdx = -1;
    let bestScore = Infinity;

    for (let i = 0; i < buckets.length; i++) {
      const bk = buckets[i];
      const fm = getTruckFloorMetrics(bk.truck);

      // Mandatory 49 CFR §177.848 forbidden hazmat segregation (never co-load forbidden pairs unless relaxCaps)
      if (!relaxCaps && !isPalletCompatibleWithBucket(p, bk)) continue;

      // Mandatory cold-chain routing onto Reefer trucks when a Reefer exists in this candidate fleet
      if (!relaxCaps && needsReefer && hasReeferInFleet && !bk.truck.isReefer) continue;

      // Mandatory Flatbed cargo restriction: block weather-sensitive, chilled/frozen, fragile, hazmat, or un-tarped cartons
      if (!relaxCaps && bk.truck.style === 'flatbed' && isPalletBlockedOnFlatbed(p)) continue;

      const fitsDims = p.pL <= fm.usableLengthIn + 0.01 && p.pW <= bk.truck.widthIn + 0.01 && p.totalH <= bk.effectiveCeilingH + 0.5;
      const fitsSlots = bk.usedSlots + p.slotsNeeded <= bk.maxSlots;
      const fitsWeight = relaxCaps
        ? (bk.usedW + p.totalWeight <= Math.max(bk.truck.maxWeight, p.totalWeight) + 1e-6)
        : (bk.usedW + p.totalWeight <= bk.effW + 1e-6);
      const fitsVol = relaxCaps
        ? (bk.usedVIn3 + p.totalVolIn3 <= Math.max(bk.truck.maxVolumeIn3, p.totalVolIn3) + 1e-3)
        : (bk.usedVIn3 + p.totalVolIn3 <= bk.effVIn3 + 1e-3);

      if (!fitsDims || !fitsSlots || !fitsWeight || !fitsVol) continue;

      const slotLoad = (bk.usedSlots + p.slotsNeeded) / Math.max(1, bk.maxSlots);
      const wtLoad = (bk.usedW + p.totalWeight) / Math.max(1, bk.effW);
      const volLoad = (bk.usedVIn3 + p.totalVolIn3) / Math.max(1, bk.effVIn3);

      let bonus = 0;
      if (needsReefer && bk.truck.isReefer) bonus -= 2.2;
      if (!needsReefer && bk.truck.isReefer && buckets.some(other => !other.truck.isReefer)) bonus += 0.6;
      if (bk.groups.has(p.group)) bonus -= 1.4;
      else if (bk.pallets.length > 0 && !p.group.startsWith('hazmat')) bonus -= 0.75;
      else if (p.group.startsWith('hazmat') && bk.pallets.length > 0 && !bk.groups.has(p.group)) bonus += 0.55;

      const score = i * 0.18 + Math.max(slotLoad, wtLoad, volLoad) * 0.45 + bonus;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    if (bestIdx !== -1) {
      const bk = buckets[bestIdx];
      bk.usedW += p.totalWeight;
      bk.usedCargoW += p.cargoWeight;
      bk.usedTareW += p.tareWeightLbs;
      bk.usedVIn3 += p.totalVolIn3;
      bk.usedSlots += p.slotsNeeded;
      bk.pallets.push(p);
      bk.groups.add(p.group);
      for (const hc of (p.hazmatClasses || [])) bk.hazmatClasses.add(hc);
      if (p.tempZone === 'chilled' || p.tempZone === 'frozen' || p.boxList.some(b => b.perishable)) {
        bk.hasFood = true;
      }
    } else {
      unplaced.push(p);
    }
  }

  return { buckets, unplaced };
}

function resolveFleetCatalog(selectedTruckNames, fleetConfig) {
  const selectedSet = selectedTruckNames instanceof Set
    ? selectedTruckNames
    : (Array.isArray(selectedTruckNames) ? new Set(selectedTruckNames) : new Set(AVAILABLE_TRUCKS.map(t => t.name)));

  const cfgMap = new Map();
  if (Array.isArray(fleetConfig)) {
    for (const entry of fleetConfig) {
      if (entry?.name) cfgMap.set(entry.name, entry);
    }
  } else if (fleetConfig && typeof fleetConfig === 'object') {
    for (const [k, v] of Object.entries(fleetConfig)) {
      cfgMap.set(k, v);
    }
  }

  const catalog = [];
  for (const base of AVAILABLE_TRUCKS) {
    const ov = cfgMap.get(base.name) || {};
    const isSelected = ov.selected !== undefined ? Boolean(ov.selected) : selectedSet.has(base.name);
    if (!isSelected) continue;

    const availableQty = ov.availableQty !== undefined ? Math.max(0, Math.round(Number(ov.availableQty))) : base.availableQty;
    if (availableQty <= 0) continue;

    const costPerTruck = ov.costPerTruck !== undefined && Number(ov.costPerTruck) >= 0
      ? Number(ov.costPerTruck) : base.costPerTruck;
    const costPerMile = ov.costPerMile !== undefined && Number(ov.costPerMile) >= 0
      ? Number(ov.costPerMile) : base.costPerMile;

    catalog.push({
      ...base,
      availableQty,
      costPerTruck,
      costPerMile
    });
  }
  return catalog;
}

function estimateMinHazmatTrucks(pallets) {
  const classes = new Set();
  let hasFood = false;
  for (const p of pallets) {
    for (const hc of (p.hazmatClasses || [])) classes.add(hc);
    if (p.tempZone === 'chilled' || p.tempZone === 'frozen' || p.boxList.some(b => b.perishable)) hasFood = true;
  }
  const nodes = Array.from(classes);
  if (hasFood) nodes.push('FOOD');
  if (nodes.length <= 1) return 1;

  // Greedy graph coloring on FORBIDDEN conflict graph
  const colors = [];
  for (const n of nodes) {
    let placed = false;
    for (const bucket of colors) {
      if (bucket.every(existing => checkHazmatCompatibility(n, existing) !== 'FORBIDDEN')) {
        bucket.push(n);
        placed = true;
        break;
      }
    }
    if (!placed) colors.push([n]);
  }
  return Math.max(1, colors.length);
}

export function runOptimization(input = {}) {
  const rawBoxes = Array.isArray(input.boxes) ? input.boxes : [];
  const boxes = rawBoxes.map((b, i) => (b && b.id != null && b.tempZone !== undefined ? b : createBoxItem(b, i)));
  const weightUtilization = Number(input.weightUtilization) > 0 ? Number(input.weightUtilization) : 80;
  const volumeUtilization = Number(input.volumeUtilization) > 0 ? Number(input.volumeUtilization) : 80;
  const routeMiles = Number(input.routeMiles) >= 0 ? Number(input.routeMiles) : 150;
  const rules = {
    segregateHazmat: input.rules?.segregateHazmat !== false,
    protectFragile: input.rules?.protectFragile !== false,
    heavyFloor: input.rules?.heavyFloor !== false,
    routeOrder: input.rules?.routeOrder || 'LIFO'
  };

  const selectedTrucks = resolveFleetCatalog(input.selectedTruckNames, input.fleetConfig);
  if (selectedTrucks.length === 0) {
    throw new Error('No available trucks selected (check truck selection and yard availableQty > 0).');
  }

  const totalCargoWeightLbs = boxes.reduce((s, b) => s + b.weight * b.count, 0);
  const totalVolumeIn3 = boxes.reduce((s, b) => s + b.length * b.width * b.height * b.count, 0);
  const totalVolumeFt3 = totalVolumeIn3 / IN3_PER_FT3;
  const totalBoxes = boxes.reduce((s, b) => s + b.count, 0);

  // Phase A: Build physical 48"×40"×60" pallets with real tare weight & height
  const allPallets = buildShipmentPallets(boxes, rules);
  const totalPalletTareLbs = allPallets.reduce((s, p) => s + p.tareWeightLbs, 0);
  const totalGrossLoadLbs = totalCargoWeightLbs + totalPalletTareLbs;
  const totalSlotsNeeded = Math.max(1, allPallets.reduce((s, p) => s + p.slotsNeeded, 0));

  const wCap = weightUtilization / 100;
  const vCap = volumeUtilization / 100;

  const hasColdCargo = allPallets.some(p => p.tempZone === 'chilled' || p.tempZone === 'frozen');
  const yardHasReefer = selectedTrucks.some(t => t.isReefer && t.availableQty > 0);
  const totalYardTrucks = selectedTrucks.reduce((s, t) => s + t.availableQty, 0);

  const enrichedTrucks = selectedTrucks.map(t => {
    const fm = getTruckFloorMetrics(t);
    return {
      ...t,
      effW: t.maxWeight * wCap,
      effVFt3: t.maxVolumeFt3 * vCap,
      effVIn3: t.maxVolumeIn3 * vCap,
      maxSlots: fm.maxSlots,
      effectiveCeilingH: fm.effectiveCeilingH,
      tripCost: Number((t.costPerTruck + t.costPerMile * routeMiles).toFixed(2))
    };
  });

  const maxEffW = Math.max(...enrichedTrucks.map(t => t.effW));
  const maxEffVFt3 = Math.max(...enrichedTrucks.map(t => t.effVFt3));
  const maxTruckSlots = Math.max(...enrichedTrucks.map(t => t.maxSlots));

  const minByWeightVol = Math.max(
    1,
    Math.ceil(totalGrossLoadLbs / Math.max(1e-6, maxEffW)),
    Math.ceil(totalVolumeFt3 / Math.max(1e-6, maxEffVFt3))
  );
  const minByHazmat = estimateMinHazmatTrucks(allPallets);
  const minTrucks = Math.min(
    totalYardTrucks,
    Math.max(minByWeightVol, Math.ceil(totalSlotsNeeded / Math.max(1, maxTruckSlots)), minByHazmat)
  );

  const hasEnclosedOption = enrichedTrucks.some(t => t.style !== 'flatbed');
  const needsWideDeck = boxes.some(b => Math.min(b.length, b.width) > 96);
  const hasWeatherSensitiveCargo = boxes.some(b => b.fragile || b.perishable || b.flammable);

  function buildUtilizationFromBuckets(bks) {
    const nonEmpty = bks.filter(bk => bk.pallets.length > 0);
    const typeCounters = new Map();
    return nonEmpty.map((bk, idx) => {
      const t = bk.truck;
      const typeNum = (typeCounters.get(t.name) || 0) + 1;
      typeCounters.set(t.name, typeNum);

      const countsByBoxId = new Map();
      for (const p of bk.pallets) {
        for (const b of p.boxList) {
          countsByBoxId.set(b.id, (countsByBoxId.get(b.id) || 0) + 1);
        }
      }

      const assignedBoxes = [];
      for (const box of boxes) {
        const cnt = countsByBoxId.get(box.id) || 0;
        if (cnt > 0) assignedBoxes.push({ ...box, count: cnt });
      }

      const packing = layoutPalletsOnTruck(t, bk.pallets, rules);
      const totalVolFt3 = bk.usedVIn3 / IN3_PER_FT3;
      const cargoWeightLbs = packing.axleReport.cargoWeightLbs;
      const palletTareLbs = packing.axleReport.palletTareLbs;
      const totalLoadW = packing.axleReport.totalLoadLbs;
      const wtPct = (totalLoadW / t.maxWeight) * 100;
      const volPct = (totalVolFt3 / t.maxVolumeFt3) * 100;
      const tripCost = Number((t.costPerTruck + t.costPerMile * routeMiles).toFixed(2));
      const tempZonesPresent = Array.from(new Set(bk.pallets.map(p => p.tempZone || 'ambient')));
      const reeferMismatch = !t.isReefer && tempZonesPresent.some(z => z === 'chilled' || z === 'frozen');
      const flatbedViolation = Boolean(t.style === 'flatbed' && bk.pallets.some(p => isPalletBlockedOnFlatbed(p)));

      return {
        index: idx,
        truckInstanceName: `${t.name} #${typeNum}`,
        truckType: t.name,
        truckSpec: t,
        yardUnitNumber: typeNum,
        yardAvailableQty: t.availableQty,
        routeMiles,
        tripCost,
        cargoWeightLbs,
        palletTareLbs,
        totalWeight: totalLoadW,
        weightUtilizationPercentage: wtPct,
        totalVolumeIn3: bk.usedVIn3,
        totalVolumeFt3,
        volumeUtilizationPercentage: volPct,
        slotUtilizationPercentage: (bk.usedSlots / Math.max(1, bk.maxSlots)) * 100,
        boxCount: assignedBoxes.reduce((s, b) => s + b.count, 0),
        palletCount: packing.palletCount,
        usedSlots: bk.usedSlots,
        maxSlots: bk.maxSlots,
        assignedBoxes,
        packing,
        axleReport: packing.axleReport,
        lifoReport: packing.lifoReport,
        hazmatReport: packing.hazmatReport,
        reeferBulkheads: packing.reeferBulkheads,
        tempZonesPresent,
        reeferMismatch,
        flatbedViolation,
        manualOverride: false
      };
    });
  }

  function scoreCandidateFleet(fleet, buckets, util = null) {
    const activeBks = buckets.filter(bk => bk.pallets.length > 0);
    if (activeBks.length !== fleet.length) return Infinity;

    let totalDollars = 0;
    let sumSlots = 0;
    let sumEffW = 0;
    let sumEffV = 0;
    let penalties = 0;

    for (const bk of activeBks) {
      const t = bk.truck;
      totalDollars += t.tripCost;
      sumSlots += bk.maxSlots;
      sumEffW += t.maxWeight * wCap;
      sumEffV += t.maxVolumeFt3 * vCap;

      const bkHasCold = bk.pallets.some(p => p.tempZone === 'chilled' || p.tempZone === 'frozen');
      if (bkHasCold && !t.isReefer && yardHasReefer) {
        penalties += 50000;
      }
      if (t.style === 'flatbed' && hasEnclosedOption && !needsWideDeck && bk.usedW <= 45000 * wCap) {
        penalties += hasWeatherSensitiveCargo ? 240 : 120;
      }
    }

    const wastedSlotRatio = Math.max(0, (sumSlots - totalSlotsNeeded) / Math.max(1, sumSlots));
    const wastedW = Math.max(0, (sumEffW - totalGrossLoadLbs) / Math.max(1, sumEffW));
    const wastedV = Math.max(0, (sumEffV - totalVolumeFt3) / Math.max(1, sumEffV));
    const wastedCapRatio = (wastedW + wastedV) * 0.5;

    // Modest utilization tie-breaker (scaled in dollars so real trip cost always dominates!)
    let score = totalDollars + wastedSlotRatio * 85 + wastedCapRatio * 45 + penalties;

    if (util) {
      for (const u of util) {
        if (u.axleReport?.overallStatus === 'VIOLATION') score += 4500;
        if (u.hazmatReport && !u.hazmatReport.compliant) score += 25000;
        if (u.flatbedViolation) score += 30000;
        if (u.packing.doorClearanceViolations.length > 0) score += 6000;
      }
    }

    return score;
  }

  // Phase B: Search candidate truck combinations respecting per-truck yard availableQty
  let bestScore = Infinity;
  let bestUtil = null;
  let capExceededWarning = false;

  const maxSearchK = Math.min(totalYardTrucks, minTrucks + 3, 14);
  for (let k = minTrucks; k <= maxSearchK; k++) {
    const candidateCombos = enumerateTruckCombosWithQty(enrichedTrucks, k);

    for (const combo of candidateCombos) {
      const comboHasReefer = combo.some(t => t.isReefer);
      if (hasColdCargo && yardHasReefer && !comboHasReefer) continue;

      const comboMaxSlots = combo.reduce((s, t) => s + t.maxSlots, 0);
      if (comboMaxSlots < totalSlotsNeeded) continue;
      const comboEffW = combo.reduce((s, t) => s + t.effW, 0);
      if (comboEffW + 1e-6 < totalGrossLoadLbs) continue;
      const comboEffV = combo.reduce((s, t) => s + t.effVFt3, 0);
      if (comboEffV + 1e-6 < totalVolumeFt3) continue;

      const attempt = assignPalletsToFleet(allPallets, combo, weightUtilization, volumeUtilization, rules, false, comboHasReefer);
      if (attempt.unplaced.length > 0) continue;

      const prelimScore = scoreCandidateFleet(combo, attempt.buckets, null);
      if (prelimScore >= bestScore) continue;

      const util = buildUtilizationFromBuckets(attempt.buckets);
      if (util.every(u => u.packing.unpackedCount === 0)) {
        const finalScore = scoreCandidateFleet(combo, attempt.buckets, util);
        if (finalScore < bestScore) {
          bestScore = finalScore;
          bestUtil = util;
        }
      }
    }
  }

  // Graceful fallback respecting yard inventory when sliders are tight or yard only has 1 truck
  if (!bestUtil) {
    capExceededWarning = true;
    const yardPool = [];
    const sortedTypes = enrichedTrucks.slice().sort((a, b) => {
      if (hasColdCargo && a.isReefer !== b.isReefer) return a.isReefer ? -1 : 1;
      return (b.maxSlots - a.maxSlots) || (b.maxWeight - a.maxWeight);
    });
    for (const t of sortedTypes) {
      for (let q = 0; q < t.availableQty; q++) yardPool.push(t);
    }

    let fallbackCount = Math.min(yardPool.length, Math.max(1, minTrucks));
    let fallbackFleet = yardPool.slice(0, fallbackCount);
    let fallbackAttempt = assignPalletsToFleet(
      allPallets, fallbackFleet, weightUtilization, volumeUtilization, rules, true, fallbackFleet.some(t => t.isReefer)
    );
    while (fallbackAttempt.unplaced.length > 0 && fallbackCount < yardPool.length) {
      fallbackCount++;
      fallbackFleet = yardPool.slice(0, fallbackCount);
      fallbackAttempt = assignPalletsToFleet(
        allPallets, fallbackFleet, weightUtilization, volumeUtilization, rules, true, fallbackFleet.some(t => t.isReefer)
      );
    }
    if (fallbackAttempt.unplaced.length > 0 && fallbackAttempt.buckets.length > 0) {
      for (const p of fallbackAttempt.unplaced) {
        const targetBk = fallbackAttempt.buckets[fallbackAttempt.buckets.length - 1];
        targetBk.usedW += p.totalWeight;
        targetBk.usedCargoW += p.cargoWeight;
        targetBk.usedTareW += p.tareWeightLbs;
        targetBk.usedVIn3 += p.totalVolIn3;
        targetBk.usedSlots += p.slotsNeeded;
        targetBk.pallets.push(p);
      }
    }
    bestUtil = buildUtilizationFromBuckets(fallbackAttempt.buckets);
  }

  const utilization = bestUtil;
  const palletExpanded = utilization.length > minByWeightVol;

  const needsMap = new Map();
  for (const u of utilization) {
    needsMap.set(u.truckType, (needsMap.get(u.truckType) || 0) + 1);
  }
  const trucksNeeded = Array.from(needsMap.entries()).map(([truckType, count]) => ({ truckType, count }));

  const yardUsage = {};
  for (const t of enrichedTrucks) {
    yardUsage[t.name] = {
      used: needsMap.get(t.name) || 0,
      available: t.availableQty
    };
  }

  const totalPallets = Math.max(1, utilization.reduce((s, u) => s + u.palletCount, 0));
  const totalDispatchCost = Number(utilization.reduce((s, u) => s + u.tripCost, 0).toFixed(2));
  const stopCount = new Set(boxes.map(b => b.stopNumber || 1)).size;

  const totalUsedSlots = utilization.reduce((s, u) => s + u.usedSlots, 0);
  const totalMaxSlots = Math.max(1, utilization.reduce((s, u) => s + u.maxSlots, 0));
  const fleetRawMaxWeight = Math.max(1, utilization.reduce((s, u) => s + u.truckSpec.maxWeight, 0));
  const fleetRawMaxVolFt3 = Math.max(1, utilization.reduce((s, u) => s + u.truckSpec.maxVolumeFt3, 0));
  const fleetWeightPct = (totalGrossLoadLbs / fleetRawMaxWeight) * 100;
  const fleetVolumePct = (totalVolumeFt3 / fleetRawMaxVolFt3) * 100;
  const fleetSlotPct = (totalUsedSlots / totalMaxSlots) * 100;

  const limInfo = computeLimitingFactor({
    weightPct: fleetWeightPct,
    volumePct: fleetVolumePct,
    slotPct: fleetSlotPct,
    usedSlots: totalUsedSlots,
    maxSlots: totalMaxSlots,
    weightCapPct: weightUtilization,
    volumeCapPct: volumeUtilization
  });
  const limitingFactor = limInfo.factor;
  const limitingFactorKey = limInfo.key;
  const limitingFactorLabel = limInfo.label;

  const avgWtUtil = utilization.reduce((s, u) => s + u.weightUtilizationPercentage, 0) / utilization.length;
  const avgVolUtil = utilization.reduce((s, u) => s + u.volumeUtilizationPercentage, 0) / utilization.length;
  const perTruckPeak = utilization.map(u => Math.max(u.weightUtilizationPercentage, u.volumeUtilizationPercentage));
  const avgPeakUtil = perTruckPeak.reduce((s, v) => s + v, 0) / perTruckPeak.length;

  const perTruckSlotPct = utilization.map(u => Math.min(100, (u.usedSlots / Math.max(1, u.maxSlots)) * 100));
  const avgSlotUtil = perTruckSlotPct.reduce((s, v) => s + v, 0) / perTruckSlotPct.length;
  const targetCap = limitingFactor === 'Weight' ? weightUtilization : (limitingFactor === 'Volume' ? volumeUtilization : 100);
  const capFillRatio = Math.min(1, avgPeakUtil / Math.max(1, targetCap));
  const slotFillRatio = Math.min(1, avgSlotUtil / 100);
  const blendedFillRatio = Math.max(capFillRatio, slotFillRatio * 0.72 + capFillRatio * 0.28);

  const utilPoints = Math.min(55, blendedFillRatio * 44 + (Math.min(100, Math.max(avgWtUtil, avgVolUtil)) / 100) * 11);
  const fleetFitPoints = Math.min(25, blendedFillRatio * 20 + (utilization.length === 1 ? 5 : Math.max(1, 5 - (utilization.length - 1) * 0.6)));

  const perTruckEffectiveFill = utilization.map((u, idx) => Math.max(perTruckPeak[idx], perTruckSlotPct[idx]));
  const avgEffectiveFill = perTruckEffectiveFill.reduce((s, v) => s + v, 0) / perTruckEffectiveFill.length;
  let balancePoints = 20;
  if (utilization.length > 1) {
    const variance = perTruckEffectiveFill.reduce((s, v) => s + Math.pow(v - avgEffectiveFill, 2), 0) / utilization.length;
    const stdDev = Math.sqrt(variance);
    balancePoints = Math.max(2, Math.min(20, 20 - stdDev * 0.45));
  }

  const tempCheck = validateTempAndReeferCompliance(boxes, input.selectedTruckNames, input.fleetConfig, utilization);
  const anyAxleViolation = utilization.some(u => u.axleReport?.overallStatus === 'VIOLATION');
  const anyHazmatViolation = utilization.some(u => u.hazmatReport && !u.hazmatReport.compliant);
  const anyReeferMismatch = utilization.some(u => u.reeferMismatch) || tempCheck.violations.length > 0;
  const anyFlatbedViolation = utilization.some(u => u.flatbedViolation);
  const placardRequired = utilization.some(u => u.hazmatReport?.placardRequired);
  const tunnelRestricted = utilization.some(u => u.hazmatReport?.tunnelRestricted);
  const totalHazmatLbs = Number(utilization.reduce((s, u) => s + (Number(u.hazmatReport?.totalHazmatLbs) || 0), 0).toFixed(1));
  const hazmatSplitCount = utilization.filter(u => (u.hazmatReport?.totalHazmatLbs || 0) > 0).length;
  const costPerMile = routeMiles > 0 ? Number((totalDispatchCost / routeMiles).toFixed(2)) : totalDispatchCost;

  const penaltyPoints = (capExceededWarning ? 12 : 0) + (anyAxleViolation ? 12 : 0) + (anyHazmatViolation ? 18 : 0) + (anyReeferMismatch ? 10 : 0) + (anyFlatbedViolation ? 12 : 0);
  const economicScore = Math.max(12, Math.min(100, Math.round(utilPoints + fleetFitPoints + balancePoints - penaltyPoints)));

  // Insights & Compliance Alerts
  const flammableCount = boxes.filter(b => b.flammable || b.hazmatClass).reduce((s, b) => s + b.count, 0);
  const fragileCount = boxes.filter(b => b.fragile).reduce((s, b) => s + b.count, 0);
  const perishableCount = boxes.filter(b => b.perishable || b.tempZone !== 'ambient').reduce((s, b) => s + b.count, 0);
  const nonStackableCount = boxes.filter(b => !b.stackable).reduce((s, b) => s + b.count, 0);
  const oversizedBoxes = boxes.filter(b => Math.min(b.length, b.width) > PALLET_W || Math.max(b.length, b.width) > PALLET_L);

  const safetyAlerts = [];
  for (const u of utilization) {
    if (u.reeferMismatch) {
      safetyAlerts.push(`<strong>Reefer Mismatch (${u.truckInstanceName}):</strong> Chilled/Frozen cargo assigned to non-refrigerated truck — enable a Reefer truck in Fleet Yard.`);
    } else if (u.truckSpec?.isReefer && (u.tempZonesPresent?.length || 0) > 1 && (!u.truckSpec.multiTemp || (u.reeferBulkheads?.length || 0) === 0)) {
      safetyAlerts.push(`<strong>Multi-Temp Separation (${u.truckInstanceName}):</strong> Mixed temperature zones require insulated bulkheads.`);
    }
    if (u.flatbedViolation) {
      safetyAlerts.push(`<strong>Flatbed Weather Restriction (${u.truckInstanceName}):</strong> Weather-sensitive, cold, fragile, or hazmat cartons cannot ship open-deck without enclosed/tarped van.`);
    }
    if (u.axleReport?.violations?.length > 0) {
      for (const v of u.axleReport.violations) {
        safetyAlerts.push(`<strong>DOT Axle Limit (${u.truckInstanceName}):</strong> ${v}`);
      }
    }
    if (u.hazmatReport?.conflicts?.length > 0) {
      for (const c of u.hazmatReport.conflicts) {
        safetyAlerts.push(`<strong>49 CFR §177.848 Violation (${u.truckInstanceName}):</strong> ${c.message}`);
      }
    }
    if (u.hazmatReport?.placardRequired) {
      safetyAlerts.push(`<strong>DOT Placard Required (${u.truckInstanceName}):</strong> ${u.hazmatReport.placardClasses.join(', ')} (${u.hazmatReport.totalHazmatLbs.toLocaleString()} lbs)${u.hazmatReport.tunnelRestricted ? ' — Tunnel/Bridge Restricted Route.' : '.'}`);
    }
    if (u.packing.doorClearanceViolations.length > 0) {
      for (const dcv of u.packing.doorClearanceViolations) {
        safetyAlerts.push(`<strong>Rear Door Clearance (${u.truckInstanceName}):</strong> ${dcv}`);
      }
    }
    if (u.lifoReport?.status === 'VIOLATION') {
      safetyAlerts.push(`<strong>Stop Sequence Violation (${u.truckInstanceName}):</strong> ${u.lifoReport.inversions[0]?.message}`);
    }
  }

  if (flammableCount > 0 && !anyHazmatViolation) {
    const classes = Array.from(new Set(boxes.filter(b => b.flammable || b.hazmatClass).map(b => b.hazmatClass || 'Class 3 Flammable'))).join(', ');
    safetyAlerts.push(
      rules.segregateHazmat
        ? `<strong>Hazmat Compliant (${flammableCount} units):</strong> ${classes} segregated per 49 CFR §177.848 across ${hazmatSplitCount} vehicle${hazmatSplitCount !== 1 ? 's' : ''}.`
        : `<strong>Hazmat Warning (${flammableCount} units):</strong> ${classes} present — enable "Segregate Flammable Pallets" to isolate.`
    );
  }
  if (fragileCount > 0) {
    safetyAlerts.push(`<strong>Fragile Protection (${fragileCount} units):</strong> Fragile cargo routed to protected layers with top-load limits enforced.`);
  }

  const planAnalysis = [
    `Assigned <strong>${totalBoxes.toLocaleString()} boxes</strong> (${Math.round(totalCargoWeightLbs).toLocaleString()} lbs cargo + ${Math.round(totalPalletTareLbs).toLocaleString()} lbs pallet tare = <strong>${Math.round(totalGrossLoadLbs).toLocaleString()} lbs load</strong>, ${totalVolumeFt3.toFixed(1)} ft&sup3;) across <strong>${utilization.length} truck${utilization.length > 1 ? 's' : ''}</strong>.`,
    `<strong>${limitingFactorLabel}</strong> governs this load (${avgWtUtil.toFixed(1)}% weight, ${avgVolUtil.toFixed(1)}% volume, <strong>${avgSlotUtil.toFixed(0)}%</strong> floor-slot occupancy).`,
    `Built <strong>${totalPallets} pallet/floor position${totalPallets !== 1 ? 's' : ''}</strong> across <strong>${stopCount} delivery stop${stopCount !== 1 ? 's' : ''}</strong> (${rules.routeOrder} sequence)${nonStackableCount > 0 ? ` with <strong>${nonStackableCount} non-stackable</strong> units kept single-tier` : ''}.`
  ];
  if (capExceededWarning) {
    planAnalysis.push(`<strong>Cap notice:</strong> Yard inventory or tight utilization caps required relaxed packing on at least one vehicle.`);
  }
  if (palletExpanded) {
    planAnalysis.push(`<strong>Deck-slot sizing:</strong> Fleet sized to fit all ${totalPallets} physical 48"&times;40" pallet footprints within 60" height & rear-door limits.`);
  }

  const econTier =
    economicScore >= 90 ? 'Excellent' :
    economicScore >= 70 ? 'Good' :
    economicScore >= 50 ? 'Moderate' : 'Low';

  const economicAnalysis = [
    `<strong>Estimated Dispatch Cost: $${totalDispatchCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> for ${routeMiles} mi across ${trucksNeeded.map(n => `${n.count}&times; ${n.truckType}`).join(' + ')}.`,
    `<strong>${econTier} efficiency (${economicScore}/100):</strong> Deck pallet-slot fill averages <strong>${avgSlotUtil.toFixed(0)}%</strong> with ${avgPeakUtil.toFixed(1)}% peak weight/cube load.`
  ];
  if (avgSlotUtil < 55 && avgPeakUtil < 55) {
    economicAnalysis.push(`Unused floor slots (${(100 - avgSlotUtil).toFixed(0)}% spare) leave room to consolidate additional orders.`);
  }

  const recommendations = [];
  if (anyReeferMismatch) {
    recommendations.push(`Increase <strong>Reefer</strong> yard availability so chilled/frozen SKUs ship under active temperature control.`);
  }
  if (anyAxleViolation) {
    recommendations.push(`Use <strong>Move Pallets</strong> in 3D view or split heavy pallets across a larger/additional truck to clear DOT axle overloads.`);
  }
  if (nonStackableCount > 0) {
    recommendations.push(`<strong>${nonStackableCount} non-stackable</strong> items consume dedicated floor pallets; rigid crating could unlock vertical stacking.`);
  }
  if (oversizedBoxes.length > 0) {
    recommendations.push(`Oversized items exceeding 48"&times;40" are anchored on custom skids; verify forklift aisle width.`);
  }
  if (recommendations.length === 0) {
    recommendations.push(`Fleet cost, DOT axle balance, ${rules.routeOrder} stop sequencing, and 49 CFR compliance are all optimal.`);
  }

  return {
    shipmentSummary: {
      totalWeight: Math.round(totalCargoWeightLbs),
      totalCargoWeightLbs: Math.round(totalCargoWeightLbs),
      totalPalletTareLbs: Math.round(totalPalletTareLbs),
      totalGrossLoadLbs: Math.round(totalGrossLoadLbs),
      totalVolumeFt3,
      totalVolumeIn3,
      totalBoxes,
      totalPallets,
      totalUsedSlots,
      totalMaxSlots,
      slotUtilizationPct: Number(fleetSlotPct.toFixed(1)),
      weightUtilizationPct: Number(fleetWeightPct.toFixed(1)),
      volumeUtilizationPct: Number(fleetVolumePct.toFixed(1)),
      limitingFactor,
      limitingFactorKey,
      limitingFactorLabel,
      flammableCount,
      fragileCount,
      perishableCount,
      nonStackableCount,
      stopCount,
      routeMiles,
      routeOrder: rules.routeOrder,
      totalDispatchCost,
      costPerMile,
      totalHazmatLbs,
      placardRequired,
      tunnelRestricted,
      hazmatSplitCount,
      tempZoneViolations: tempCheck.violations
    },
    routeMiles,
    routeOrder: rules.routeOrder,
    totalDispatchCost,
    costPerMile,
    yardUsage,
    trucksNeeded,
    utilization,
    economicScore,
    safetyAlerts,
    planAnalysis,
    economicAnalysis,
    recommendations
  };
}
