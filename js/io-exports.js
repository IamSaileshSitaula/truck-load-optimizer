/**
 * js/io-exports.js
 * Zero-dependency browser ES module implementing Pillar 6:
 * Warehouse & Dispatch Workflow Integration
 * - Bulk CSV / TSV / Excel-Paste & WMS JSON Import
 * - Full Dispatch Plan WMS JSON Export
 * - Dock-Ready Printable PDF Load Sheet & Bill of Lading (BOL)
 */

import {
  getTruckClearanceLabel,
  computeLimitingFactor,
  formatGvwEquation,
  getHazmatShippingDescription
} from './logistics-engine.js';

// ============================================================================
// 1. CONSTANTS & NORMALIZATION TABLES
// ============================================================================

export const CSV_TEMPLATE_HEADERS = [
  'Name',
  'Weight (lbs)',
  'Qty',
  'Length (in)',
  'Width (in)',
  'Height (in)',
  'Stop #',
  'Stackable',
  'Max Top Load (lbs)',
  'Max Stack Layers',
  'Orientation',
  'Hazmat Class',
  'Fragile',
  'Temp Zone'
];

const PALLET_L = 48;
const PALLET_W = 40;

const DEFAULT_PALLET_SPECS = {
  'Standard 48×40 Wood': { tareLbs: 45, heightIn: 5.5, fill: '#c4955c', stroke: '#7c582b', text: '#1e140a' },
  'Heavy-Duty Skid': { tareLbs: 65, heightIn: 6.0, fill: '#78563c', stroke: '#f59e0b', text: '#ffffff' },
  'Hazmat Containment Pallet': { tareLbs: 55, heightIn: 6.0, fill: '#facc15', stroke: '#dc2626', text: '#1f1900' },
  'Plastic Hygienic Pallet': { tareLbs: 38, heightIn: 5.5, fill: '#2563eb', stroke: '#22d3ee', text: '#ffffff' },
  'Floor-Loaded (No Pallet)': { tareLbs: 0, heightIn: 0, fill: '#94a3b8', stroke: '#475569', text: '#0f172a' }
};

const HEADER_ALIAS_MAP = new Map([
  // Name
  ['name', 'name'],
  ['sku', 'name'],
  ['skuname', 'name'],
  ['product', 'name'],
  ['productname', 'name'],
  ['item', 'name'],
  ['itemname', 'name'],
  ['description', 'name'],
  ['desc', 'name'],
  ['cargo', 'name'],
  ['commodity', 'name'],
  ['title', 'name'],
  // Weight
  ['weight', 'weight'],
  ['wt', 'weight'],
  ['lbs', 'weight'],
  ['lb', 'weight'],
  ['weightlbs', 'weight'],
  ['weightlb', 'weight'],
  ['wtlbs', 'weight'],
  ['unitweight', 'weight'],
  ['unitwt', 'weight'],
  ['boxweight', 'weight'],
  ['mass', 'weight'],
  // Qty / Count
  ['qty', 'count'],
  ['quantity', 'count'],
  ['count', 'count'],
  ['units', 'count'],
  ['pcs', 'count'],
  ['pieces', 'count'],
  ['boxes', 'count'],
  ['cartons', 'count'],
  ['cases', 'count'],
  // Length
  ['l', 'length'],
  ['len', 'length'],
  ['length', 'length'],
  ['lin', 'length'],
  ['lenin', 'length'],
  ['lengthin', 'length'],
  ['lengthinches', 'length'],
  ['depth', 'length'],
  // Width
  ['w', 'width'],
  ['wid', 'width'],
  ['width', 'width'],
  ['win', 'width'],
  ['widin', 'width'],
  ['widthin', 'width'],
  ['widthinches', 'width'],
  // Height
  ['h', 'height'],
  ['ht', 'height'],
  ['height', 'height'],
  ['hin', 'height'],
  ['htin', 'height'],
  ['heightin', 'height'],
  ['heightinches', 'height'],
  // Stop #
  ['stop', 'stopNumber'],
  ['stopno', 'stopNumber'],
  ['stopnum', 'stopNumber'],
  ['stopnumber', 'stopNumber'],
  ['delivery', 'stopNumber'],
  ['deliverystop', 'stopNumber'],
  ['drop', 'stopNumber'],
  ['dropno', 'stopNumber'],
  ['routestop', 'stopNumber'],
  ['stopseq', 'stopNumber'],
  // Stackable
  ['stack', 'stackable'],
  ['stackable', 'stackable'],
  ['canstack', 'stackable'],
  ['allowstack', 'stackable'],
  ['isstackable', 'stackable'],
  // Max Top Load
  ['topload', 'maxTopLoadLbs'],
  ['toploadlbs', 'maxTopLoadLbs'],
  ['maxtopload', 'maxTopLoadLbs'],
  ['maxtoploadlbs', 'maxTopLoadLbs'],
  ['crushlimit', 'maxTopLoadLbs'],
  ['maxloadabove', 'maxTopLoadLbs'],
  // Max Stack Layers
  ['maxlayers', 'maxStackLayers'],
  ['maxstack', 'maxStackLayers'],
  ['maxstacklayers', 'maxStackLayers'],
  ['stacklayers', 'maxStackLayers'],
  ['layers', 'maxStackLayers'],
  ['maxtiers', 'maxStackLayers'],
  // Orientation
  ['orient', 'orientationLock'],
  ['orientation', 'orientationLock'],
  ['orientationlock', 'orientationLock'],
  ['rotation', 'orientationLock'],
  ['rotate', 'orientationLock'],
  ['axislock', 'orientationLock'],
  // Hazmat
  ['hazmat', 'hazmatClass'],
  ['hazmatclass', 'hazmatClass'],
  ['flammable', 'flammable'],
  ['dotclass', 'hazmatClass'],
  ['dgclass', 'hazmatClass'],
  ['dangerousgoods', 'hazmatClass'],
  ['unclass', 'hazmatClass'],
  // Fragile
  ['fragile', 'fragile'],
  ['breakable', 'fragile'],
  ['delicate', 'fragile'],
  // Temp Zone
  ['temp', 'tempZone'],
  ['tempzone', 'tempZone'],
  ['temperature', 'tempZone'],
  ['temperaturezone', 'tempZone'],
  ['cold', 'perishable'],
  ['perishable', 'perishable'],
  ['coldchain', 'tempZone'],
  ['reefer', 'tempZone'],
  ['climate', 'tempZone'],
  // Floor-Loaded
  ['floorloaded', 'floorLoaded'],
  ['floorload', 'floorLoaded'],
  ['nopallet', 'floorLoaded'],
  // Optional metadata columns
  ['category', 'category'],
  ['pallettype', 'palletType'],
  ['palletzone', 'palletZone'],
  ['handlingnotes', 'handlingNotes'],
  ['notes', 'handlingNotes'],
  ['color', 'color']
]);

// ============================================================================
// 2. INTERNAL HELPERS
// ============================================================================

function normalizeHeaderToken(header) {
  return String(header || '')
    .replace(/^\uFEFF/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function csvEscape(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\r\n\t]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtNum(n, decimals = 0) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0';
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function fmtMoney(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '$0.00';
  return '$' + num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function parseNumericValue(raw) {
  if (raw === null || raw === undefined) return NaN;
  if (typeof raw === 'number') return raw;
  const cleaned = String(raw)
    .trim()
    .replace(/,/g, '')
    .replace(/^\$/, '')
    .replace(/\s*(lbs?|in|inches|"|ft|mi|miles|layers?)$/i, '')
    .trim();
  if (!cleaned) return NaN;
  return Number(cleaned);
}

function parseBoolValue(raw, defaultVal = false) {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') return raw !== 0;
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return defaultVal;
  if (['yes', 'y', 'true', '1', 'on', 'stackable', 'fragile', 'flammable', 'cold', 'perishable'].includes(s)) {
    return true;
  }
  if (['no', 'n', 'false', '0', 'off', 'none', 'na', 'n/a', 'non-stackable', 'nonstackable'].includes(s)) {
    return false;
  }
  return defaultVal;
}

function normalizeOrientation(raw, rowLabel, warnings) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s || ['upright', 'yaw', 'vertical', 'up', 'this side up', 'default'].includes(s)) {
    return 'upright';
  }
  if (['any', 'any-axis', 'anyaxis', '3d', 'free', 'all', 'rotate', 'unrestricted'].includes(s)) {
    return 'any';
  }
  if (['fixed', 'locked', 'lock', 'none', 'no-rotate', 'norotate', 'no rotation'].includes(s)) {
    return 'fixed';
  }
  warnings.push(`${rowLabel}: Unrecognized orientation "${raw}"; defaulted to "upright".`);
  return 'upright';
}

function normalizeHazmatClass(raw, fallbackFlammable = false) {
  if (typeof raw === 'boolean') {
    return raw ? 'Class 3 Flammable' : '';
  }
  const s = String(raw ?? '').trim();
  if (!s) return fallbackFlammable ? 'Class 3 Flammable' : '';
  const low = s.toLowerCase();
  if (['none', 'no', 'n', 'false', '0', 'na', 'n/a', 'non-hazmat', 'nonhazmat', '-'].includes(low)) {
    return '';
  }
  if (/2\.1|class\s*2|flammable\s*gas|propane|butane|aerosol/i.test(low)) {
    return 'Class 2.1 Flammable Gas';
  }
  if (/4\.1|class\s*4|flammable\s*solid/i.test(low)) {
    return 'Class 4.1 Flammable Solid';
  }
  if (/5\.1|class\s*5|oxidiz|pool\s*shock/i.test(low)) {
    return 'Class 5.1 Oxidizer';
  }
  if (/6\.1|class\s*6|poison|toxic/i.test(low)) {
    return 'Class 6.1 Poison';
  }
  if (/\b8\b|class\s*8|corros|acid|bleach/i.test(low)) {
    return 'Class 8 Corrosive';
  }
  if (/\b9\b|class\s*9|lithium|batter|misc/i.test(low)) {
    return 'Class 9 Lithium Battery';
  }
  if (/\b3\b|class\s*3|flamm|yes|y|true|1|hazmat|solvent|thinner|fuel/i.test(low)) {
    return 'Class 3 Flammable';
  }
  return s.slice(0, 32);
}

function normalizeTempZone(raw, fallbackPerishable = false) {
  if (typeof raw === 'boolean') {
    return raw ? 'chilled' : 'ambient';
  }
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return fallbackPerishable ? 'chilled' : 'ambient';
  if (['frozen', 'freeze', 'freezer', 'deep freeze', 'deepfreeze', 'subzero', '-10', '0f'].includes(s) || /froz|freez/i.test(s)) {
    return 'frozen';
  }
  if (
    ['chilled', 'chill', 'cold', 'refrigerated', 'reefer', 'cooler', 'cool', 'fresh', 'perishable', 'yes', 'y', 'true', '1'].includes(s) ||
    /chill|cold|refrig|perish/i.test(s)
  ) {
    return 'chilled';
  }
  if (['ambient', 'dry', 'room', 'normal', 'none', 'no', 'n', 'false', '0', 'na', 'n/a', '-'].includes(s)) {
    return 'ambient';
  }
  return fallbackPerishable ? 'chilled' : 'ambient';
}

function inferPalletMeta(item) {
  let palletType = item.palletType;
  let palletZone = item.palletZone;

  if (item.floorLoaded) {
    palletType = 'Floor-Loaded (No Pallet)';
  } else if (!palletType) {
    if (item.hazmatClass || item.flammable) palletType = 'Hazmat Containment Pallet';
    else if (item.weight >= 150) palletType = 'Heavy-Duty Skid';
    else if (item.perishable || item.tempZone === 'chilled' || item.tempZone === 'frozen') palletType = 'Plastic Hygienic Pallet';
    else palletType = 'Standard 48×40 Wood';
  }

  if (!palletZone) {
    if (item.hazmatClass || item.flammable) palletZone = 'Rear-Isolated';
    else if (item.weight >= 150) palletZone = 'Front-Floor';
    else if (item.perishable || item.tempZone === 'chilled' || item.tempZone === 'frozen') palletZone = 'Forward-Insulated';
    else if (item.fragile || !item.stackable) palletZone = 'Top-Layer Only';
    else palletZone = 'Mid-Deck';
  }

  return { palletType, palletZone };
}

function normalizeRawBoxSpec(rawObj, rowLabel, warnings, errors) {
  const name = String(rawObj.name ?? '').trim();
  if (!name) {
    errors.push(`${rowLabel}: Missing required product Name.`);
    return null;
  }

  // Weight (required > 0)
  const weightRaw = rawObj.weight;
  const weight = parseNumericValue(weightRaw);
  if (!Number.isFinite(weight) || weight <= 0) {
    errors.push(`${rowLabel} ("${name}"): Invalid Weight "${weightRaw ?? ''}" (must be > 0 lbs).`);
    return null;
  }

  // Qty / Count (required positive integer; default 1 with warning if omitted)
  const countRaw = rawObj.count;
  let count = 1;
  if (countRaw === undefined || countRaw === null || String(countRaw).trim() === '') {
    warnings.push(`${rowLabel} ("${name}"): Qty omitted; defaulted to 1.`);
  } else {
    const parsedCount = parseNumericValue(countRaw);
    if (!Number.isFinite(parsedCount) || parsedCount < 1 || !Number.isInteger(parsedCount)) {
      errors.push(`${rowLabel} ("${name}"): Invalid Qty "${countRaw}" (must be an integer >= 1).`);
      return null;
    }
    count = parsedCount;
  }

  // Dimensions (optional: blank -> 0 for auto-estimation; invalid negative/NaN -> error)
  const dims = {};
  const missingDims = [];
  for (const dimKey of ['length', 'width', 'height']) {
    const rawVal = rawObj[dimKey];
    if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') {
      dims[dimKey] = 0;
      missingDims.push(dimKey[0].toUpperCase());
    } else {
      const parsed = parseNumericValue(rawVal);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        errors.push(`${rowLabel} ("${name}"): Invalid ${dimKey} "${rawVal}" (must be > 0 in).`);
        return null;
      }
      dims[dimKey] = parsed;
    }
  }
  if (missingDims.length > 0) {
    warnings.push(`${rowLabel} ("${name}"): Missing optional dimension(s) (${missingDims.join('/')}) — set to 0 for auto-estimation.`);
  }

  // Stop #
  let stopNumber = 1;
  const stopRaw = rawObj.stopNumber;
  if (stopRaw !== undefined && stopRaw !== null && String(stopRaw).trim() !== '') {
    const cleanedStop = String(stopRaw).trim().replace(/^(?:stop|drop|#)\s*/i, '');
    const parsedStop = Number(cleanedStop);
    if (Number.isFinite(parsedStop) && parsedStop >= 1) {
      stopNumber = Math.min(99, Math.round(parsedStop));
    } else {
      warnings.push(`${rowLabel} ("${name}"): Invalid Stop # "${stopRaw}"; defaulted to 1.`);
    }
  }

  // Stackable
  const stackable = parseBoolValue(rawObj.stackable, true);

  // Max Top Load (lbs)
  let maxTopLoadLbs = null;
  const topLoadRaw = rawObj.maxTopLoadLbs;
  if (topLoadRaw !== undefined && topLoadRaw !== null && String(topLoadRaw).trim() !== '') {
    const parsedTop = parseNumericValue(topLoadRaw);
    if (Number.isFinite(parsedTop) && parsedTop >= 0) {
      maxTopLoadLbs = parsedTop;
    } else {
      warnings.push(`${rowLabel} ("${name}"): Invalid Max Top Load "${topLoadRaw}"; ignored.`);
    }
  }

  // Max Stack Layers
  let maxStackLayers = null;
  const layersRaw = rawObj.maxStackLayers;
  if (layersRaw !== undefined && layersRaw !== null && String(layersRaw).trim() !== '') {
    const parsedLayers = parseNumericValue(layersRaw);
    if (Number.isFinite(parsedLayers) && parsedLayers >= 1) {
      maxStackLayers = Math.round(parsedLayers);
    } else {
      warnings.push(`${rowLabel} ("${name}"): Invalid Max Stack Layers "${layersRaw}"; ignored.`);
    }
  }

  // Orientation
  const orientationLock = normalizeOrientation(rawObj.orientationLock, `${rowLabel} ("${name}")`, warnings);

  // Hazmat Class & Flammable (support both explicit Hazmat Class and legacy/boolean Flammable column)
  const flammableFlag = parseBoolValue(rawObj.flammable, false);
  const rawHazInput =
    rawObj.hazmatClass !== undefined && String(rawObj.hazmatClass).trim() !== ''
      ? rawObj.hazmatClass
      : rawObj.flammable;
  const hazmatClass = normalizeHazmatClass(rawHazInput, flammableFlag);
  const flammable = Boolean(hazmatClass);

  // Fragile
  const fragile = parseBoolValue(rawObj.fragile, false);

  // Temp Zone & Perishable (support both explicit Temp Zone and Cold/Perishable column)
  const perishableFlag = parseBoolValue(rawObj.perishable, false);
  const rawTempInput =
    rawObj.tempZone !== undefined && String(rawObj.tempZone).trim() !== ''
      ? rawObj.tempZone
      : rawObj.perishable;
  const tempZone = normalizeTempZone(rawTempInput, perishableFlag);
  const perishable = tempZone === 'chilled' || tempZone === 'frozen';

  // Floor-Loaded (No Pallet)
  const floorLoaded = parseBoolValue(rawObj.floorLoaded, false);

  const baseSpec = {
    name,
    weight,
    count,
    length: dims.length,
    width: dims.width,
    height: dims.height,
    stopNumber,
    stackable,
    maxTopLoadLbs,
    maxStackLayers,
    orientationLock,
    hazmatClass,
    flammable,
    fragile,
    tempZone,
    perishable,
    floorLoaded
  };

  if (rawObj.category) baseSpec.category = String(rawObj.category).trim();
  if (rawObj.palletType) baseSpec.palletType = String(rawObj.palletType).trim();
  if (rawObj.palletZone) baseSpec.palletZone = String(rawObj.palletZone).trim();
  if (rawObj.handlingNotes) baseSpec.handlingNotes = String(rawObj.handlingNotes).trim();
  if (rawObj.color) baseSpec.color = String(rawObj.color).trim();

  const inferred = inferPalletMeta(baseSpec);
  baseSpec.palletType = inferred.palletType;
  baseSpec.palletZone = inferred.palletZone;

  return baseSpec;
}

function triggerBrowserDownload(content, filename, mimeType) {
  if (
    typeof document === 'undefined' ||
    typeof Blob === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return false;
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body?.appendChild(a);
  a.click();
  a.remove();
  if (typeof setTimeout === 'function' && typeof URL.revokeObjectURL === 'function') {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return true;
}

// ============================================================================
// 3. RFC-4180 CSV / TSV (EXCEL PASTE) IMPORT & SAMPLE TEMPLATE
// ============================================================================

export function generateSampleCsv() {
  const sampleRows = [
    ['Electronics Cartons', 18, 40, 18, 14, 12, 2, 'Yes', 300, 4, 'any', '', 'No', 'ambient'],
    ['Industrial Paint Thinner', 38, 28, 16, 12, 14, 1, 'No', 0, 1, 'upright', 'Class 3 Flammable', 'No', 'ambient'],
    ['Pool Shock Oxidizer', 32, 14, 15, 12, 14, 3, 'No', 0, 1, 'upright', 'Class 5.1 Oxidizer', 'No', 'ambient'],
    ['Chilled Dairy Crates', 28, 24, 20, 16, 12, 1, 'Yes', 180, 3, 'upright', '', 'No', 'chilled'],
    ['Heavy Hydraulic Pumps', 220, 3, 36, 28, 24, 3, 'No', 0, 1, 'fixed', '', 'No', 'ambient'],
    ['Fragile Lab Glassware', 16, 18, 18, 14, 14, 2, 'No', 25, 2, 'upright', '', 'Yes', 'ambient']
  ];

  const lines = [
    CSV_TEMPLATE_HEADERS.map(csvEscape).join(','),
    ...sampleRows.map(row => row.map(csvEscape).join(','))
  ];
  return lines.join('\n');
}

export function downloadSampleCsv(filename = 'shipment-template.csv') {
  const csv = generateSampleCsv();
  triggerBrowserDownload(csv, filename, 'text/csv;charset=utf-8');
  return csv;
}

function detectDelimiter(text) {
  let inQuotes = false;
  let tabs = 0;
  let commas = 0;
  let lineStarted = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      lineStarted = true;
      continue;
    }
    if (!inQuotes && (ch === '\n' || ch === '\r')) {
      if (lineStarted) break;
      continue;
    }
    if (!inQuotes) {
      if (ch === '\t') tabs++;
      else if (ch === ',') commas++;
      if (ch.trim()) lineStarted = true;
    }
  }

  return tabs >= 1 && tabs >= commas ? '\t' : ',';
}

function parseDelimitedRows(text, delimiter, warnings) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"' && cell.trim() === '') {
      cell = '';
      inQuotes = true;
      continue;
    }

    if (ch === delimiter) {
      row.push(cell);
      cell = '';
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') {
        i++;
      }
      row.push(cell);
      if (row.some(c => c.trim() !== '')) {
        rows.push(row);
      }
      row = [];
      cell = '';
      continue;
    }

    cell += ch;
  }

  if (inQuotes) {
    warnings.push('Unclosed quoted field detected at end of input.');
  }

  row.push(cell);
  if (row.some(c => c.trim() !== '')) {
    rows.push(row);
  }

  return rows;
}

export function parseCsvOrTsvText(text) {
  const items = [];
  const warnings = [];
  const errors = [];

  if (typeof text !== 'string' || !text.replace(/^\uFEFF/, '').trim()) {
    errors.push('Input CSV/TSV text is empty.');
    return { items, warnings, errors };
  }

  const cleaned = text.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(cleaned);
  const rows = parseDelimitedRows(cleaned, delimiter, warnings);

  if (rows.length === 0) {
    errors.push('No data rows found in input.');
    return { items, warnings, errors };
  }

  const firstRow = rows[0];
  const headerMapping = firstRow.map(h => HEADER_ALIAS_MAP.get(normalizeHeaderToken(h)) || null);
  const matchedHeaders = headerMapping.filter(Boolean);

  let dataStartRow = 1;
  let colMap = headerMapping;

  // Detect headerless Excel paste when row 0 doesn't look like headers and col 1/2 are numeric
  const looksLikeHeader =
    matchedHeaders.length >= 2 ||
    (matchedHeaders.includes('name') && (matchedHeaders.includes('weight') || matchedHeaders.includes('count')));

  if (!looksLikeHeader) {
    const col1Num = parseNumericValue(firstRow[1]);
    const col2Num = parseNumericValue(firstRow[2]);
    if (firstRow.length >= 2 && Number.isFinite(col1Num) && col1Num > 0 && (firstRow.length < 3 || Number.isFinite(col2Num))) {
      colMap = CSV_TEMPLATE_HEADERS.map(h => HEADER_ALIAS_MAP.get(normalizeHeaderToken(h)));
      dataStartRow = 0;
      warnings.push('No header row detected; mapped columns using default CSV template order.');
    } else {
      errors.push('Missing required headers: expected at least Name and Weight (lbs) columns.');
      return { items, warnings, errors };
    }
  } else {
    firstRow.forEach((rawHeader, idx) => {
      if (rawHeader.trim() && !headerMapping[idx]) {
        warnings.push(`Unrecognized column "${rawHeader.trim()}" ignored.`);
      }
    });
    if (!colMap.includes('name')) {
      errors.push('Missing required "Name" (or SKU / Product / Item) column.');
    }
    if (!colMap.includes('weight')) {
      errors.push('Missing required "Weight (lbs)" (or Wt / Lbs) column.');
    }
    if (errors.length > 0) {
      return { items, warnings, errors };
    }
    if (rows.length === 1) {
      errors.push('Header row found, but no cargo rows were provided.');
      return { items, warnings, errors };
    }
  }

  for (let r = dataStartRow; r < rows.length; r++) {
    const cells = rows[r];
    const rawObj = {};
    for (let c = 0; c < colMap.length; c++) {
      const field = colMap[c];
      if (!field) continue;
      if (rawObj[field] === undefined || String(rawObj[field]).trim() === '') {
        rawObj[field] = cells[c] !== undefined ? cells[c].trim() : '';
      }
    }

    const rowNum = r + 1;
    const item = normalizeRawBoxSpec(rawObj, `Row ${rowNum}`, warnings, errors);
    if (item) {
      items.push(item);
    }
  }

  return { items, warnings, errors };
}

// ============================================================================
// 4. WMS / ERP JSON IMPORT & EXPORT
// ============================================================================

export function generateSampleWmsPayload() {
  const payload = {
    orderId: 'WMS-2026-08421',
    warehouse: 'ORD-DC04 Chicago Central',
    createdAt: '2026-12-06T12:00:00Z',
    routeMiles: 285,
    routeOrder: 'LIFO',
    items: [
      {
        name: 'Electronics Cartons',
        weight: 18,
        count: 42,
        length: 18,
        width: 14,
        height: 12,
        stopNumber: 2,
        stackable: true,
        maxTopLoadLbs: 300,
        maxStackLayers: 4,
        orientationLock: 'any',
        hazmatClass: '',
        fragile: false,
        tempZone: 'ambient'
      },
      {
        name: 'Industrial Paint Thinner',
        weight: 38,
        count: 28,
        length: 16,
        width: 12,
        height: 14,
        stopNumber: 1,
        stackable: false,
        maxTopLoadLbs: 0,
        maxStackLayers: 1,
        orientationLock: 'upright',
        hazmatClass: 'Class 3 Flammable',
        fragile: false,
        tempZone: 'ambient'
      },
      {
        name: 'Pool Shock Oxidizer',
        weight: 32,
        count: 14,
        length: 15,
        width: 12,
        height: 14,
        stopNumber: 3,
        stackable: false,
        maxTopLoadLbs: 0,
        maxStackLayers: 1,
        orientationLock: 'upright',
        hazmatClass: 'Class 5.1 Oxidizer',
        fragile: false,
        tempZone: 'ambient'
      },
      {
        name: 'Frozen Seafood Cases',
        weight: 26,
        count: 20,
        length: 18,
        width: 15,
        height: 11,
        stopNumber: 2,
        stackable: true,
        maxTopLoadLbs: 200,
        maxStackLayers: 4,
        orientationLock: 'upright',
        hazmatClass: '',
        fragile: false,
        tempZone: 'frozen'
      },
      {
        name: 'Chilled Dairy Crates',
        weight: 28,
        count: 24,
        length: 20,
        width: 16,
        height: 12,
        stopNumber: 1,
        stackable: true,
        maxTopLoadLbs: 180,
        maxStackLayers: 3,
        orientationLock: 'upright',
        hazmatClass: '',
        fragile: false,
        tempZone: 'chilled'
      },
      {
        name: 'Heavy Hydraulic Pumps',
        weight: 220,
        count: 3,
        length: 36,
        width: 28,
        height: 24,
        stopNumber: 3,
        stackable: false,
        maxTopLoadLbs: 0,
        maxStackLayers: 1,
        orientationLock: 'fixed',
        hazmatClass: '',
        fragile: false,
        tempZone: 'ambient'
      },
      {
        name: 'Fragile Lab Glassware',
        weight: 16,
        count: 18,
        length: 18,
        width: 14,
        height: 14,
        stopNumber: 2,
        stackable: false,
        maxTopLoadLbs: 25,
        maxStackLayers: 2,
        orientationLock: 'upright',
        hazmatClass: '',
        fragile: true,
        tempZone: 'ambient'
      }
    ]
  };
  return JSON.stringify(payload, null, 2);
}

function mapJsonItemToRaw(entry) {
  if (!entry || typeof entry !== 'object') return {};
  return {
    name: entry.name ?? entry.sku ?? entry.product ?? entry.item ?? entry.description,
    weight: entry.weight ?? entry.weightLbs ?? entry.wt ?? entry.lbs,
    count: entry.count ?? entry.qty ?? entry.quantity ?? entry.units,
    length: entry.length ?? entry.lengthIn ?? entry.len ?? entry.l,
    width: entry.width ?? entry.widthIn ?? entry.wid ?? entry.w,
    height: entry.height ?? entry.heightIn ?? entry.ht ?? entry.h,
    stopNumber: entry.stopNumber ?? entry.stop ?? entry.deliveryStop ?? entry.drop,
    stackable: entry.stackable ?? entry.canStack,
    maxTopLoadLbs: entry.maxTopLoadLbs ?? entry.maxTopLoad ?? entry.topLoadLbs ?? entry.topLoad,
    maxStackLayers: entry.maxStackLayers ?? entry.maxLayers ?? entry.maxStack,
    orientationLock: entry.orientationLock ?? entry.orientation ?? entry.orient,
    hazmatClass: entry.hazmatClass ?? entry.hazmat ?? entry.dotClass,
    flammable: entry.flammable,
    fragile: entry.fragile,
    tempZone: entry.tempZone ?? entry.temp ?? entry.temperatureZone,
    perishable: entry.perishable,
    floorLoaded: entry.floorLoaded ?? entry.noPallet,
    category: entry.category,
    palletType: entry.palletType,
    palletZone: entry.palletZone,
    handlingNotes: entry.handlingNotes ?? entry.notes,
    color: entry.color
  };
}

export function parseWmsJsonText(text) {
  const items = [];
  const warnings = [];
  const errors = [];
  const meta = {
    orderId: null,
    routeMiles: null,
    routeOrder: null
  };

  let parsed = null;
  if (typeof text === 'string') {
    if (!text.trim()) {
      errors.push('WMS JSON input is empty.');
      return { items, meta, warnings, errors };
    }
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      errors.push(`Invalid JSON syntax: ${err.message}`);
      return { items, meta, warnings, errors };
    }
  } else if (text && typeof text === 'object') {
    parsed = text;
  } else {
    errors.push('WMS JSON input must be a JSON string, object, or array.');
    return { items, meta, warnings, errors };
  }

  let rawList = null;
  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const orderIdRaw = parsed.orderId ?? parsed.planId ?? parsed.batchId ?? parsed.bolNumber ?? parsed.id;
    if (orderIdRaw !== undefined && orderIdRaw !== null && String(orderIdRaw).trim() !== '') {
      meta.orderId = String(orderIdRaw).trim();
    }

    const milesRaw = parsed.routeMiles ?? parsed.distanceMiles ?? parsed.miles;
    if (milesRaw !== undefined && milesRaw !== null && String(milesRaw).trim() !== '') {
      const m = parseNumericValue(milesRaw);
      if (Number.isFinite(m) && m > 0) {
        meta.routeMiles = m;
      } else {
        warnings.push(`Invalid routeMiles "${milesRaw}"; ignored.`);
      }
    }

    const orderRaw = parsed.routeOrder ?? parsed.stopOrder ?? parsed.sequence;
    if (orderRaw !== undefined && orderRaw !== null && String(orderRaw).trim() !== '') {
      const upper = String(orderRaw).trim().toUpperCase();
      if (['LIFO', 'FILO', 'NONE'].includes(upper)) {
        meta.routeOrder = upper;
      } else {
        warnings.push(`Unrecognized routeOrder "${orderRaw}"; expected LIFO, FILO, or NONE.`);
      }
    }

    rawList =
      parsed.items ??
      parsed.inputItems ??
      parsed.lines ??
      parsed.boxes ??
      parsed.skus ??
      parsed.cargo ??
      parsed.order?.items ??
      null;
  }

  if (!Array.isArray(rawList)) {
    errors.push('WMS JSON must be an array of items or an object containing an "items" array.');
    return { items, meta, warnings, errors };
  }

  if (rawList.length === 0) {
    errors.push('WMS JSON "items" array is empty.');
    return { items, meta, warnings, errors };
  }

  rawList.forEach((entry, idx) => {
    const mapped = mapJsonItemToRaw(entry);
    const normalized = normalizeRawBoxSpec(mapped, `Item #${idx + 1}`, warnings, errors);
    if (normalized) {
      items.push(normalized);
    }
  });

  return { items, meta, warnings, errors };
}

// ============================================================================
// 5. SHARED PLAN EXTRACTORS (DEFENSIVE ACROSS ENGINE & MOCK SHAPES)
// ============================================================================

function getPalletSpec(palletType) {
  return DEFAULT_PALLET_SPECS[palletType] || DEFAULT_PALLET_SPECS['Standard 48×40 Wood'];
}

function getTruckAxleReport(u) {
  return u?.axleReport || u?.packing?.axleReport || null;
}

function getTruckLifoReport(u) {
  return u?.lifoReport || u?.packing?.lifoReport || null;
}

function getTruckHazmatReport(u) {
  return u?.hazmatReport || u?.packing?.hazmatReport || null;
}

function getTruckBulkheads(u) {
  const bks = u?.packing?.reeferBulkheads || u?.reeferBulkheads || [];
  return Array.isArray(bks) ? bks : [];
}

function getTruckTripCost(u, routeMiles) {
  if (Number.isFinite(Number(u?.tripCost))) return Number(u.tripCost);
  if (Number.isFinite(Number(u?.costUsd))) return Number(u.costUsd);
  if (Number.isFinite(Number(u?.cost))) return Number(u.cost);
  const spec = u?.truckSpec || {};
  const base = Number(spec.costPerTruck ?? spec.fixedCost ?? 0);
  const perMi = Number(spec.costPerMile ?? 0);
  if (base > 0 || perMi > 0) {
    return base + perMi * routeMiles;
  }
  return 0;
}

function buildSortedTruckLoadingSteps(u) {
  const packing = u?.packing || {};
  const bases = Array.isArray(packing.palletBases) ? packing.palletBases : [];
  const manifest = Array.isArray(packing.palletManifest) ? packing.palletManifest : [];
  const placements = Array.isArray(packing.placements) ? packing.placements : [];
  const spec = u?.truckSpec || {};
  const rearDoorH = Number(spec.rearDoorHeightIn) || Number(spec.heightIn) || 100;

  const manifestByIdx = new Map();
  manifest.forEach((m, i) => {
    const key = m.palletIndex ?? m.index ?? (i + 1);
    manifestByIdx.set(key, m);
  });

  const placementsByIdx = new Map();
  for (const pl of placements) {
    const key = pl.palletIndex ?? 1;
    if (!placementsByIdx.has(key)) placementsByIdx.set(key, []);
    placementsByIdx.get(key).push(pl);
  }

  const combined = bases.map((base, i) => {
    const palletIndex = base.index ?? base.palletIndex ?? (i + 1);
    const man = manifestByIdx.get(palletIndex) || manifest[i] || {};
    const pls = placementsByIdx.get(palletIndex) || [];

    const palletType = base.palletType || man.palletType || pls[0]?.palletType || 'Standard 48×40 Wood';
    const isFloorLoaded = Boolean(base.isFloorLoaded || man.isFloorLoaded || palletType === 'Floor-Loaded (No Pallet)');
    const pSpec = getPalletSpec(palletType);
    const zone = man.zone || base.zone || pls[0]?.zone || 'Mid-Deck';

    // Stop number
    let stopNumber = man.stopNumber ?? base.stopNumber ?? pls[0]?.box?.stopNumber ?? 1;
    stopNumber = Number.isFinite(Number(stopNumber)) && Number(stopNumber) >= 1 ? Math.round(Number(stopNumber)) : 1;

    // Temp zone
    let tempZone = man.tempZone || base.tempZone || '';
    if (!tempZone) {
      if (pls.some(pl => pl.box?.tempZone === 'frozen')) tempZone = 'frozen';
      else if (pls.some(pl => pl.box?.tempZone === 'chilled' || pl.box?.perishable) || man.hasCold) tempZone = 'chilled';
      else tempZone = 'ambient';
    }

    // SKU items summary (preserving shippingDescription / UN# / PG if present)
    let items = [];
    if (Array.isArray(man.items) && man.items.length > 0) {
      items = man.items.map(it => ({
        name: it.name || 'Cargo',
        qty: Number(it.qty ?? it.count ?? 1),
        weight: Number(it.weight) || 0,
        hazmatClass: it.hazmatClass || '',
        unNumber: it.unNumber || '',
        packingGroup: it.packingGroup || '',
        shippingDescription: it.shippingDescription || '',
        color: it.color || ''
      }));
    } else if (pls.length > 0) {
      const counts = new Map();
      for (const pl of pls) {
        const key = pl.box?.id ?? pl.box?.name ?? 'Cargo';
        const prev = counts.get(key) || {
          name: pl.box?.name || 'Cargo',
          qty: 0,
          weight: Number(pl.box?.weight) || 0,
          hazmatClass: pl.box?.hazmatClass || '',
          unNumber: pl.box?.unNumber || '',
          packingGroup: pl.box?.packingGroup || '',
          shippingDescription: '',
          color: pl.box?.color || ''
        };
        prev.qty += 1;
        counts.set(key, prev);
      }
      items = Array.from(counts.values());
    }

    // Weights (preserve 0 tare for floor-loaded!)
    const tareWeightLbs = isFloorLoaded
      ? 0
      : (Number.isFinite(Number(man.tareWeightLbs))
        ? Number(man.tareWeightLbs)
        : Number.isFinite(Number(man.palletTareLbs))
          ? Number(man.palletTareLbs)
          : Number.isFinite(Number(base.tareWeightLbs))
            ? Number(base.tareWeightLbs)
            : pSpec.tareLbs);

    const cargoWeightLbs = Number.isFinite(Number(man.cargoWeightLbs))
      ? Number(man.cargoWeightLbs)
      : Number.isFinite(Number(man.cargoWeight))
        ? Number(man.cargoWeight)
        : Number.isFinite(Number(base.cargoWeight))
          ? Number(base.cargoWeight)
          : Number.isFinite(Number(man.grossWeightLbs))
            ? Math.max(0, Number(man.grossWeightLbs) - tareWeightLbs)
            : pls.length > 0
              ? pls.reduce((s, pl) => s + (Number(pl.box?.weight) || 0), 0)
              : Number.isFinite(Number(man.totalWeight))
                ? Number(man.totalWeight)
                : 0;

    const grossWeightLbs = Number.isFinite(Number(man.grossWeightLbs))
      ? Number(man.grossWeightLbs)
      : (Number.isFinite(Number(man.cargoWeight)) || Number.isFinite(Number(base.cargoWeight))) && Number.isFinite(Number(man.totalWeight))
        ? Number(man.totalWeight)
        : cargoWeightLbs + tareWeightLbs;

    // Stack height (including pallet base height; 0" for floor-loaded)
    const baseH = isFloorLoaded
      ? 0
      : (Number.isFinite(Number(base.h)) ? Number(base.h) : pSpec.heightIn);
    let stackHeightIn = Number(man.totalH ?? man.stackHeightIn ?? base.totalH);
    if (!Number.isFinite(stackHeightIn) || stackHeightIn <= 0) {
      if (pls.length > 0) {
        stackHeightIn = Math.max(...pls.map(pl => (Number(pl.y) || baseH) + (Number(pl.h) || 0)));
      } else {
        stackHeightIn = baseH;
      }
    }

    // Hazmat classes & safety flags
    const hazmatSet = new Set();
    if (Array.isArray(man.hazmatClasses)) {
      man.hazmatClasses.filter(Boolean).forEach(h => hazmatSet.add(h));
    }
    if (man.hazmatClass) hazmatSet.add(man.hazmatClass);
    for (const pl of pls) {
      if (pl.box?.hazmatClass) hazmatSet.add(pl.box.hazmatClass);
    }
    const hazmatClasses = Array.from(hazmatSet);
    const hasHazmat = hazmatClasses.length > 0 || Boolean(man.hasFlammable) || palletType === 'Hazmat Containment Pallet';
    const hasFragile = Boolean(man.hasFragile) || pls.some(pl => pl.box?.fragile);
    const hasNonStack = Boolean(man.hasNonStack) || pls.some(pl => pl.box && pl.box.stackable === false);
    const isHeavy = palletType === 'Heavy-Duty Skid' || cargoWeightLbs >= 500 || pls.some(pl => Number(pl.box?.weight) >= 150);
    const exceedsDoor = stackHeightIn > rearDoorH + 0.1;

    const flags = [];
    if (isFloorLoaded) flags.push('FLOOR-LOADED');
    if (hasHazmat) {
      flags.push(hazmatClasses.length > 0 ? `HAZMAT: ${hazmatClasses.join(', ')}` : 'HAZMAT');
    }
    if (tempZone === 'frozen') flags.push('FROZEN');
    else if (tempZone === 'chilled') flags.push('CHILLED');
    if (hasFragile) flags.push('FRAGILE');
    if (hasNonStack) flags.push('NO TOP STACK');
    if (isHeavy) flags.push('HEAVY FLOOR');
    if (exceedsDoor) flags.push('DOOR CLEARANCE!');

    return {
      palletIndex,
      x: Number(base.x) || 0,
      z: Number(base.z) || 0,
      l: Number(base.l) || PALLET_L,
      w: Number(base.w) || PALLET_W,
      h: baseH,
      zone,
      stopNumber,
      palletType,
      isFloorLoaded,
      tempZone,
      items,
      cargoWeightLbs,
      tareWeightLbs,
      grossWeightLbs,
      stackHeightIn,
      hazmatClasses,
      hasHazmat,
      hasFragile,
      hasNonStack,
      exceedsDoor,
      flags
    };
  });

  // Sort strictly in dock loading order: Front Bulkhead (x = 0) -> Rear Doors (x = L), then left-to-right (z)
  combined.sort((a, b) => (a.x - b.x) || (a.z - b.z) || (a.palletIndex - b.palletIndex));

  return combined.map((entry, idx) => ({
    step: idx + 1,
    ...entry
  }));
}

function resolveCoGCoords(axleReport, truckSpec, steps) {
  const L = Number(truckSpec?.lengthIn) || 636;
  const W = Number(truckSpec?.widthIn) || 98;

  let cogXIn = Number(axleReport?.cogXIn);
  if (!Number.isFinite(cogXIn)) {
    const totalW = steps.reduce((s, p) => s + p.grossWeightLbs, 0);
    cogXIn = totalW > 0
      ? steps.reduce((s, p) => s + (p.x + p.l * 0.5) * p.grossWeightLbs, 0) / totalW
      : L * 0.5;
  }

  let cogXPct = Number(axleReport?.cogXPct);
  if (!Number.isFinite(cogXPct)) {
    cogXPct = L > 0 ? (cogXIn / L) * 100 : 50;
  }

  let cogZAbsIn = W * 0.5;
  let lateralOffsetIn = 0;

  if (Number.isFinite(Number(axleReport?.lateralOffsetIn))) {
    lateralOffsetIn = Number(axleReport.lateralOffsetIn);
    cogZAbsIn = Number.isFinite(Number(axleReport?.cogZIn))
      ? Number(axleReport.cogZIn)
      : W * 0.5 + lateralOffsetIn;
  } else if (Number.isFinite(Number(axleReport?.cogZOffsetIn))) {
    lateralOffsetIn = Number(axleReport.cogZOffsetIn);
    cogZAbsIn = W * 0.5 + lateralOffsetIn;
  } else if (Number.isFinite(Number(axleReport?.cogZIn))) {
    const rawZ = Number(axleReport.cogZIn);
    const rawZPct = Number(axleReport?.cogZPct);
    // Determine whether engine passed absolute [0..W] coordinate or signed lateral offset [-W/2..+W/2]
    const looksAbsolute =
      rawZ >= 0 &&
      rawZ <= W &&
      (!Number.isFinite(rawZPct) || (rawZPct >= 15 && rawZPct <= 85 && Math.abs(rawZ - (rawZPct / 100) * W) < W * 0.2));

    if (looksAbsolute) {
      cogZAbsIn = rawZ;
      lateralOffsetIn = rawZ - W * 0.5;
    } else {
      lateralOffsetIn = rawZ;
      cogZAbsIn = W * 0.5 + rawZ;
    }
  } else if (steps.length > 0) {
    const totalW = steps.reduce((s, p) => s + p.grossWeightLbs, 0);
    if (totalW > 0) {
      cogZAbsIn = steps.reduce((s, p) => s + (p.z + p.w * 0.5) * p.grossWeightLbs, 0) / totalW;
      lateralOffsetIn = cogZAbsIn - W * 0.5;
    }
  }

  return {
    cogXIn: Math.max(0, Math.min(L, cogXIn)),
    cogXPct: Math.max(0, Math.min(100, cogXPct)),
    cogZAbsIn: Math.max(0, Math.min(W, cogZAbsIn)),
    lateralOffsetIn,
    cogYIn: Number.isFinite(Number(axleReport?.cogYIn)) ? Number(axleReport.cogYIn) : null
  };
}

function buildFallbackAxleReport(u, steps) {
  const spec = u?.truckSpec || {};
  const cargoWeightLbs = steps.reduce((s, p) => s + p.cargoWeightLbs, 0) || Number(u?.totalWeight) || 0;
  const palletTareLbs = steps.reduce((s, p) => s + p.tareWeightLbs, 0);
  const totalLoadLbs = cargoWeightLbs + palletTareLbs;
  const cog = resolveCoGCoords(null, spec, steps);

  const isSemi = spec.style === 'semi' || spec.style === 'flatbed' || Number(spec.lengthIn) >= 480;
  const maxGrossLbs = Number(spec.maxGrossLbs) || (isSemi ? 80000 : Number(spec.maxWeight || 15000) + 11000);
  const emptyTotal = isSemi ? 33000 : 10500;
  const grossWeightLbs = emptyTotal + totalLoadLbs;

  const frontFrac = 1 - Math.max(0.05, Math.min(0.95, cog.cogXPct / 100));
  const rearFrac = 1 - frontFrac;

  const axles = isSemi
    ? [
        { name: 'Steer Axle', loadLbs: Math.round(10500 + totalLoadLbs * frontFrac * 0.12), limitLbs: 12000 },
        { name: 'Drive Tandem', loadLbs: Math.round(12500 + totalLoadLbs * frontFrac * 0.88), limitLbs: 34000 },
        { name: 'Trailer Tandem', loadLbs: Math.round(10000 + totalLoadLbs * rearFrac), limitLbs: 34000 }
      ]
    : [
        { name: 'Steer Axle', loadLbs: Math.round(4500 + totalLoadLbs * frontFrac), limitLbs: 10000 },
        { name: 'Drive Axle', loadLbs: Math.round(6000 + totalLoadLbs * rearFrac), limitLbs: 19000 }
      ];

  const enrichedAxles = axles.map(a => {
    const pct = (a.loadLbs / a.limitLbs) * 100;
    const status = pct > 100 ? 'VIOLATION' : pct >= 90 ? 'WARN' : 'PASS';
    return { ...a, pct, status };
  });

  const violations = enrichedAxles.filter(a => a.status === 'VIOLATION').map(a => `${a.name} exceeds ${fmtNum(a.limitLbs)} lb DOT limit`);
  if (grossWeightLbs > maxGrossLbs) {
    violations.push(`Gross weight exceeds ${fmtNum(maxGrossLbs)} lb limit`);
  }
  const overallStatus = violations.length > 0
    ? 'VIOLATION'
    : enrichedAxles.some(a => a.status === 'WARN') ? 'WARN' : 'PASS';

  return {
    cargoWeightLbs,
    palletTareLbs,
    totalLoadLbs,
    emptyWeightLbs: emptyTotal,
    curbWeightLbs: emptyTotal,
    grossWeightLbs,
    maxGrossLbs,
    cogXIn: cog.cogXIn,
    cogXPct: cog.cogXPct,
    cogZIn: cog.cogZAbsIn,
    cogZPct: spec.widthIn ? (cog.cogZAbsIn / spec.widthIn) * 100 : 50,
    cogYIn: cog.cogYIn,
    axles: enrichedAxles,
    overallStatus,
    violations,
    balanced: overallStatus === 'PASS'
  };
}

function formatLocalTimestamp(dateObj = new Date()) {
  try {
    const formatted = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short'
    }).format(dateObj);
    // Replace comma before time with crisp middot: "Dec 6, 2026 · 6:20 PM CST"
    return formatted.replace(/,\s*(\d{1,2}:\d{2}\s*[AP]M)/i, ' · $1');
  } catch (e) {
    return dateObj.toLocaleString();
  }
}

function resolveHazmatLineItems(state, truckEntries) {
  const map = new Map();
  const boxes = Array.isArray(state?.boxes) ? state.boxes : [];
  for (const b of boxes) {
    if (!b || (!b.hazmatClass && !b.flammable)) continue;
    const cls = b.hazmatClass || 'Class 3 Flammable';
    const desc = getHazmatShippingDescription(b, cls);
    const key = `${desc.unNumber}|${b.name}|${cls}`;
    const prev = map.get(key) || {
      name: b.name,
      qty: 0,
      weightLbs: 0,
      hazmatClass: cls,
      ...desc
    };
    prev.qty += Number(b.count) || 1;
    prev.weightLbs += (Number(b.weight) || 0) * (Number(b.count) || 1);
    map.set(key, prev);
  }
  if (map.size === 0) {
    for (const te of truckEntries) {
      for (const step of (te.steps || [])) {
        if (!step.hasHazmat) continue;
        const cls = step.hazmatClasses[0] || 'Class 3 Flammable';
        for (const it of (step.items || [])) {
          const desc = getHazmatShippingDescription(it, cls);
          const key = `${desc.unNumber}|${it.name}|${cls}`;
          const prev = map.get(key) || {
            name: it.name,
            qty: 0,
            weightLbs: step.cargoWeightLbs,
            hazmatClass: cls,
            ...desc
          };
          prev.qty += Number(it.qty) || 1;
          map.set(key, prev);
        }
      }
    }
  }
  return Array.from(map.values());
}

function resolvePlanMetadata(result, state = {}) {
  const safeResult = result || {};
  const utilization = Array.isArray(safeResult.utilization) ? safeResult.utilization : [];
  const summary = safeResult.shipmentSummary || {};
  const routeMiles = Number(state?.routeMiles ?? safeResult.routeMiles ?? summary.routeMiles ?? 150) || 150;
  const routeOrder = String(state?.rules?.routeOrder ?? safeResult.routeOrder ?? 'LIFO').toUpperCase();

  const now = new Date();
  const ymd = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}`;
  const planId = String(state?.orderId || safeResult.planId || `BOL-${ymd}-${String(utilization.length).padStart(2, '0')}${String(summary.totalPallets || 0).padStart(2, '0')}`);

  let totalCargoWeightLbs = 0;
  let totalPalletTareLbs = 0;
  let totalCurbWeightLbs = 0;
  let totalGvwLbs = 0;
  let totalDispatchCostUsd = 0;
  let totalPallets = 0;
  let totalBoxes = 0;
  let totalVolumeFt3 = 0;
  let totalUsedSlots = 0;
  let totalMaxSlots = 0;
  let fleetMaxWeight = 0;
  let fleetMaxVolFt3 = 0;

  let anyPlacardRequired = false;
  let anyTunnelRestricted = false;
  let totalHazmatLbs = 0;
  const allPlacardClasses = new Set();
  const allHazmatConflicts = [];
  const stopNumbersSet = new Set();

  const truckEntries = utilization.map((u, idx) => {
    const steps = buildSortedTruckLoadingSteps(u);
    for (const st of steps) stopNumbersSet.add(st.stopNumber || 1);
    const axle = getTruckAxleReport(u) || buildFallbackAxleReport(u, steps);
    const lifo = getTruckLifoReport(u) || { status: routeOrder === 'NONE' ? 'NA' : 'VERIFIED', inversions: [] };
    const hazmat = getTruckHazmatReport(u) || (() => {
      const hazSteps = steps.filter(s => s.hasHazmat);
      const hazLbs = hazSteps.reduce((sum, s) => sum + s.cargoWeightLbs, 0);
      const cls = Array.from(new Set(hazSteps.flatMap(s => s.hazmatClasses)));
      const hasTable1 = cls.some(c => /2\.1|6\.1/i.test(c));
      const placardReq = hazLbs >= 1001 || (hazLbs > 0 && hasTable1);
      return {
        totalHazmatLbs: hazLbs,
        placardRequired: placardReq,
        placardClasses: placardReq ? cls : [],
        tunnelRestricted: placardReq && cls.some(c => /2\.1|3|5\.1|6\.1|8/i.test(c)),
        conflicts: [],
        separationRequired: false,
        summary: hazLbs > 0 ? `${fmtNum(hazLbs)} lbs hazmat (${cls.join(', ') || 'Class 3'})` : 'No hazmat cargo'
      };
    })();

    const curbWt = Number.isFinite(Number(axle.curbWeightLbs ?? axle.emptyWeightLbs))
      ? Number(axle.curbWeightLbs ?? axle.emptyWeightLbs)
      : Math.max(0, (Number(axle.grossWeightLbs) || 0) - (Number(axle.totalLoadLbs) || 0));
    const cargoWt = Number.isFinite(Number(axle.cargoWeightLbs))
      ? Number(axle.cargoWeightLbs)
      : steps.reduce((s, p) => s + p.cargoWeightLbs, 0) || Number(u.totalWeight) || 0;
    const tareWt = Number.isFinite(Number(axle.palletTareLbs))
      ? Number(axle.palletTareLbs)
      : steps.reduce((s, p) => s + p.tareWeightLbs, 0);
    const gvwWt = Number.isFinite(Number(axle.grossWeightLbs))
      ? Number(axle.grossWeightLbs)
      : curbWt + cargoWt + tareWt;
    const tripCost = getTruckTripCost(u, routeMiles);

    totalCurbWeightLbs += curbWt;
    totalCargoWeightLbs += cargoWt;
    totalPalletTareLbs += tareWt;
    totalGvwLbs += gvwWt;
    totalDispatchCostUsd += tripCost;
    totalPallets += steps.length || Number(u.palletCount) || 0;
    totalBoxes += Number(u.boxCount) || 0;
    totalVolumeFt3 += Number(u.totalVolumeFt3) || 0;
    totalUsedSlots += Number(u.usedSlots) || steps.length || 0;
    totalMaxSlots += Number(u.maxSlots) || Math.max(1, steps.length);
    fleetMaxWeight += Number(u.truckSpec?.maxWeight) || 15000;
    fleetMaxVolFt3 += Number(u.truckSpec?.maxVolumeFt3) || 1000;

    if (hazmat.placardRequired) anyPlacardRequired = true;
    if (hazmat.tunnelRestricted) anyTunnelRestricted = true;
    totalHazmatLbs += Number(hazmat.totalHazmatLbs) || 0;
    (hazmat.placardClasses || []).forEach(c => allPlacardClasses.add(c));
    (hazmat.conflicts || []).forEach(cf => allHazmatConflicts.push({ truck: u.truckInstanceName || `Truck #${idx + 1}`, detail: cf }));

    if ((Number(hazmat.totalHazmatLbs) || 0) > 0 && allPlacardClasses.size === 0) {
      steps.flatMap(s => s.hazmatClasses).forEach(c => allPlacardClasses.add(c));
    }

    return {
      truckIndex: idx + 1,
      util: u,
      spec: u.truckSpec || {},
      steps,
      axle,
      lifo,
      hazmat,
      bulkheads: getTruckBulkheads(u),
      curbWeightLbs: curbWt,
      cargoWeightLbs: cargoWt,
      palletTareLbs: tareWt,
      totalLoadLbs: cargoWt + tareWt,
      grossWeightLbs: gvwWt,
      tripCost
    };
  });

  for (const b of (Array.isArray(state?.boxes) ? state.boxes : [])) {
    stopNumbersSet.add(Number(b?.stopNumber) || 1);
  }
  if (stopNumbersSet.size === 0) stopNumbersSet.add(1);
  const stopNumbers = Array.from(stopNumbersSet).sort((a, b) => a - b);

  if (Number.isFinite(Number(safeResult.totalDispatchCost))) {
    totalDispatchCostUsd = Number(safeResult.totalDispatchCost);
  } else if (Number.isFinite(Number(safeResult.totalCost))) {
    totalDispatchCostUsd = Number(safeResult.totalCost);
  } else if (Number.isFinite(Number(summary.totalCost))) {
    totalDispatchCostUsd = Number(summary.totalCost);
  }

  if (totalCargoWeightLbs === 0 && Number(summary.totalWeight) > 0) {
    totalCargoWeightLbs = Number(summary.totalWeight);
  }
  if (totalVolumeFt3 === 0 && Number(summary.totalVolumeFt3) > 0) {
    totalVolumeFt3 = Number(summary.totalVolumeFt3);
  }
  if (totalBoxes === 0 && Number(summary.totalBoxes) > 0) {
    totalBoxes = Number(summary.totalBoxes);
  }
  if (totalPallets === 0 && Number(summary.totalPallets) > 0) {
    totalPallets = Number(summary.totalPallets);
  }

  const limCalc = summary.limitingFactorLabel
    ? { factor: summary.limitingFactor || 'Weight', label: summary.limitingFactorLabel }
    : computeLimitingFactor({
        weightPct: fleetMaxWeight > 0 ? ((totalCargoWeightLbs + totalPalletTareLbs) / fleetMaxWeight) * 100 : 0,
        volumePct: fleetMaxVolFt3 > 0 ? (totalVolumeFt3 / fleetMaxVolFt3) * 100 : 0,
        slotPct: totalMaxSlots > 0 ? (totalUsedSlots / totalMaxSlots) * 100 : 0,
        usedSlots: totalUsedSlots,
        maxSlots: totalMaxSlots,
        weightCapPct: Number(state?.weightUtilization) || 80,
        volumeCapPct: Number(state?.volumeUtilization) || 80
      });

  const hazmatLineItems = resolveHazmatLineItems(state, truckEntries);

  return {
    planId,
    generatedAt: now.toISOString(),
    generatedAtLocal: formatLocalTimestamp(now),
    routeMiles,
    routeOrder,
    stopNumbers,
    hazmatLineItems,
    summary: {
      totalBoxes,
      totalPallets,
      totalCurbWeightLbs,
      totalCargoWeightLbs,
      totalPalletTareLbs,
      totalGrossCargoWeightLbs: totalCargoWeightLbs + totalPalletTareLbs,
      totalGvwLbs,
      totalVolumeFt3,
      limitingFactor: limCalc.factor,
      limitingFactorLabel: limCalc.label,
      economicScore: Number(safeResult.economicScore) || 0,
      totalDispatchCostUsd,
      truckCount: truckEntries.length,
      trucksNeeded: Array.isArray(safeResult.trucksNeeded) ? safeResult.trucksNeeded : [],
      dotPlacardRequired: anyPlacardRequired,
      tunnelRestricted: anyTunnelRestricted,
      totalHazmatLbs,
      placardClasses: Array.from(allPlacardClasses),
      hazmatConflicts: allHazmatConflicts
    },
    truckEntries
  };
}

export function exportPlanAsWmsJson(result, state = {}) {
  const meta = resolvePlanMetadata(result, state);
  const safeResult = result || {};

  // Clean input items for full WMS JSON round-trip compatibility
  let inputItems = [];
  if (Array.isArray(state?.boxes) && state.boxes.length > 0) {
    inputItems = state.boxes.map(b => ({
      name: b.name,
      weight: Number(b.weight),
      count: Number(b.count),
      length: Number(b.length),
      width: Number(b.width),
      height: Number(b.height),
      stopNumber: Number(b.stopNumber) || 1,
      stackable: Boolean(b.stackable),
      maxTopLoadLbs: b.maxTopLoadLbs ?? null,
      maxStackLayers: b.maxStackLayers ?? null,
      orientationLock: b.orientationLock || 'upright',
      hazmatClass: b.hazmatClass || '',
      flammable: Boolean(b.flammable || b.hazmatClass),
      fragile: Boolean(b.fragile),
      tempZone: b.tempZone || (b.perishable ? 'chilled' : 'ambient'),
      perishable: Boolean(b.perishable || b.tempZone === 'chilled' || b.tempZone === 'frozen'),
      floorLoaded: Boolean(b.floorLoaded),
      palletType: b.palletType || 'Standard 48×40 Wood',
      palletZone: b.palletZone || 'Mid-Deck'
    }));
  } else {
    // Reconstruct from utilization assignedBoxes if state.boxes wasn't supplied
    const agg = new Map();
    for (const te of meta.truckEntries) {
      for (const b of (te.util.assignedBoxes || [])) {
        const key = `${b.name}|${b.stopNumber || 1}|${b.weight}`;
        const prev = agg.get(key);
        if (prev) {
          prev.count += Number(b.count) || 0;
        } else {
          agg.set(key, {
            name: b.name,
            weight: Number(b.weight),
            count: Number(b.count) || 1,
            length: Number(b.length),
            width: Number(b.width),
            height: Number(b.height),
            stopNumber: Number(b.stopNumber) || 1,
            stackable: b.stackable !== undefined ? Boolean(b.stackable) : true,
            maxTopLoadLbs: b.maxTopLoadLbs ?? null,
            maxStackLayers: b.maxStackLayers ?? null,
            orientationLock: b.orientationLock || 'upright',
            hazmatClass: b.hazmatClass || '',
            flammable: Boolean(b.flammable || b.hazmatClass),
            fragile: Boolean(b.fragile),
            tempZone: b.tempZone || (b.perishable ? 'chilled' : 'ambient'),
            perishable: Boolean(b.perishable || b.tempZone === 'chilled' || b.tempZone === 'frozen'),
            floorLoaded: Boolean(b.floorLoaded)
          });
        }
      }
    }
    inputItems = Array.from(agg.values());
  }

  const payload = {
    schemaVersion: '2.0',
    orderId: meta.planId,
    planId: meta.planId,
    generatedAt: meta.generatedAt,
    routeMiles: meta.routeMiles,
    routeOrder: meta.routeOrder,
    summary: meta.summary,
    items: inputItems,
    trucks: meta.truckEntries.map(te => ({
      truckIndex: te.truckIndex,
      truckInstanceName: te.util.truckInstanceName || `${te.util.truckType || 'Truck'} #${te.truckIndex}`,
      truckType: te.util.truckType || te.spec.name || 'Truck',
      style: te.spec.style || 'semi',
      isReefer: Boolean(te.spec.isReefer),
      multiTemp: Boolean(te.spec.multiTemp),
      dimensionsIn: {
        lengthIn: Number(te.spec.lengthIn) || 0,
        widthIn: Number(te.spec.widthIn) || 0,
        heightIn: Number(te.spec.heightIn) || 0,
        rearDoorHeightIn: Number(te.spec.rearDoorHeightIn) || Number(te.spec.heightIn) || 0,
        reeferUnitDepthIn: Number(te.spec.reeferUnitDepthIn) || 0
      },
      tripCostUsd: Number(te.tripCost.toFixed(2)),
      utilization: {
        cargoWeightLbs: te.cargoWeightLbs,
        palletTareLbs: te.palletTareLbs,
        totalLoadLbs: te.totalLoadLbs,
        weightPct: Number((Number(te.util.weightUtilizationPercentage) || 0).toFixed(1)),
        volumeFt3: Number((Number(te.util.totalVolumeFt3) || 0).toFixed(1)),
        volumePct: Number((Number(te.util.volumeUtilizationPercentage) || 0).toFixed(1)),
        usedSlots: Number(te.util.usedSlots) || te.steps.length,
        maxSlots: Number(te.util.maxSlots) || te.steps.length,
        palletCount: te.steps.length,
        boxCount: Number(te.util.boxCount) || 0
      },
      axleReport: te.axle,
      lifoReport: te.lifo,
      hazmatReport: te.hazmat,
      reeferBulkheads: te.bulkheads,
      loadingSequence: te.steps.map(s => ({
        step: s.step,
        palletIndex: s.palletIndex,
        xIn: s.x,
        zIn: s.z,
        lIn: s.l,
        wIn: s.w,
        zone: s.zone,
        stopNumber: s.stopNumber,
        palletType: s.palletType,
        tempZone: s.tempZone,
        cargoWeightLbs: s.cargoWeightLbs,
        tareWeightLbs: s.tareWeightLbs,
        grossPalletWeightLbs: s.grossWeightLbs,
        stackHeightIn: Number(s.stackHeightIn.toFixed(1)),
        flags: s.flags,
        items: s.items
      }))
    })),
    compliance: {
      safetyAlerts: Array.isArray(safeResult.safetyAlerts) ? safeResult.safetyAlerts : [],
      planAnalysis: Array.isArray(safeResult.planAnalysis) ? safeResult.planAnalysis : [],
      economicAnalysis: Array.isArray(safeResult.economicAnalysis) ? safeResult.economicAnalysis : [],
      recommendations: Array.isArray(safeResult.recommendations) ? safeResult.recommendations : []
    }
  };

  return JSON.stringify(payload, null, 2);
}

export function downloadWmsJson(result, state = {}, filename) {
  const json = exportPlanAsWmsJson(result, state);
  const safeId = String(state?.orderId || result?.planId || 'dispatch-plan').replace(/[^a-zA-Z0-9_-]/g, '-');
  const outName = filename || `wms-${safeId}.json`;
  triggerBrowserDownload(json, outName, 'application/json;charset=utf-8');
  return json;
}

// ============================================================================
// 6. DOCK-READY PRINTABLE PDF LOAD SHEET & BILL OF LADING (BOL)
// ============================================================================

function renderOverheadDeckSvg(te) {
  const spec = te.spec || {};
  const truckL = Math.max(96, Number(spec.lengthIn) || 636);
  const truckW = Math.max(60, Number(spec.widthIn) || 98);
  const reeferDepth = Math.max(0, Number(spec.reeferUnitDepthIn) || 0);
  const isReefer = Boolean(spec.isReefer || reeferDepth > 0);
  const steps = te.steps || [];
  const bulkheads = te.bulkheads || [];

  // Determine whether pallet X coordinates already include the front reefer unit depth
  const palletsStartAfterReefer =
    reeferDepth > 0 && steps.length > 0 && steps.every(p => p.x >= reeferDepth - 0.5);
  const extraFrontBay = isReefer && reeferDepth > 0 && !palletsStartAfterReefer ? reeferDepth : 0;
  const totalDrawL = truckL + extraFrontBay;

  const svgW = 740;
  const padL = 52;
  const padR = 52;
  const padT = 30;
  const padB = 30;
  const deckPxW = svgW - padL - padR;

  const scaleX = deckPxW / totalDrawL;
  const rawDeckPxH = truckW * scaleX;
  const deckPxH = Math.max(125, Math.min(205, rawDeckPxH));
  const scaleZ = deckPxH / truckW;
  const svgH = Math.round(padT + deckPxH + padB);

  const mapX = (xIn) => padL + (xIn + extraFrontBay) * scaleX;
  const mapZ = (zIn) => padT + zIn * scaleZ;

  // 48"×40" slot grid
  const usableStartX = palletsStartAfterReefer ? reeferDepth : 0;
  const usableL = Math.max(PALLET_L, truckL - usableStartX);
  const colsL = Math.max(1, Math.floor(usableL / PALLET_L));
  const rowsW = Math.max(1, Math.floor(truckW / PALLET_W));
  const zMargin = Math.max(0, (truckW - rowsW * PALLET_W) * 0.5);

  const slotRects = [];
  for (let gx = 0; gx < colsL; gx++) {
    for (let gz = 0; gz < rowsW; gz++) {
      const sx = mapX(usableStartX + gx * PALLET_L);
      const sz = mapZ(zMargin + gz * PALLET_W);
      const sw = PALLET_L * scaleX;
      const sh = PALLET_W * scaleZ;
      slotRects.push(
        `<rect x="${sx.toFixed(1)}" y="${sz.toFixed(1)}" width="${sw.toFixed(1)}" height="${sh.toFixed(1)}" fill="none" stroke="#cbd5e1" stroke-width="0.9" stroke-dasharray="3,2"/>`
      );
    }
  }

  // Reefer evaporator housing block
  let reeferSvg = '';
  if (isReefer) {
    const evapWIn = reeferDepth > 0 ? reeferDepth : 18;
    const rx = padL;
    const rw = Math.max(16, evapWIn * scaleX);
    reeferSvg = `
      <rect x="${rx.toFixed(1)}" y="${(padT + 2).toFixed(1)}" width="${rw.toFixed(1)}" height="${(deckPxH - 4).toFixed(1)}" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5"/>
      <text x="${(rx + rw / 2).toFixed(1)}" y="${(padT + deckPxH / 2).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="8.5" font-weight="700" fill="#0369a1" transform="rotate(-90 ${(rx + rw / 2).toFixed(1)} ${(padT + deckPxH / 2).toFixed(1)})">REEFER UNIT</text>
    `;
  }

  // Color-coded pallet rectangles
  const palletRects = steps.map(p => {
    const px = mapX(p.x) + 1.5;
    const pz = mapZ(p.z) + 1.5;
    const pw = Math.max(12, p.l * scaleX - 3);
    const ph = Math.max(14, p.w * scaleZ - 3);
    const pSpec = getPalletSpec(p.palletType);
    const isSpecial = p.palletType !== 'Standard 48×40 Wood';
    const strokeW = isSpecial ? '2.4' : '1.4';
    const cx = px + pw / 2;
    const cy = pz + ph / 2;
    const compact = pw < 42;

    return `
      <g class="svg-pallet" data-pallet="${p.palletIndex}" data-stop="${p.stopNumber}">
        <rect x="${px.toFixed(1)}" y="${pz.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" rx="3" fill="${pSpec.fill}" stroke="${pSpec.stroke}" stroke-width="${strokeW}"/>
        <text x="${cx.toFixed(1)}" y="${(cy - (compact ? 4 : 6)).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="${compact ? 8.5 : 10}" font-weight="800" fill="${pSpec.text}">P${p.palletIndex}</text>
        <text x="${cx.toFixed(1)}" y="${(cy + (compact ? 6 : 6)).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="${compact ? 7.5 : 9}" font-weight="700" fill="${pSpec.text}">S${p.stopNumber}</text>
      </g>
    `;
  }).join('');

  // Multi-temp bulkhead divider lines
  const bulkheadSvg = bulkheads.map(bk => {
    const bx = mapX(Number(bk.xIn) || 0);
    const frontLbl = String(bk.frontZone || 'COLD').toUpperCase();
    const rearLbl = String(bk.rearZone || 'AMB').toUpperCase();
    return `
      <g class="svg-bulkhead">
        <line x1="${bx.toFixed(1)}" y1="${(padT - 4).toFixed(1)}" x2="${bx.toFixed(1)}" y2="${(padT + deckPxH + 4).toFixed(1)}" stroke="#0284c7" stroke-width="2.6" stroke-dasharray="6,3"/>
        <rect x="${(bx - 36).toFixed(1)}" y="${(padT - 19).toFixed(1)}" width="72" height="14" rx="3" fill="#e0f2fe" stroke="#0284c7" stroke-width="0.8"/>
        <text x="${bx.toFixed(1)}" y="${(padT - 12).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="7.5" font-weight="700" fill="#0369a1">${escapeHtml(frontLbl)} | ${escapeHtml(rearLbl)}</text>
      </g>
    `;
  }).join('');

  // Red CoG crosshair marker
  const cog = resolveCoGCoords(te.axle, spec, steps);
  const cogPxX = mapX(cog.cogXIn);
  const cogPxZ = mapZ(cog.cogZAbsIn);
  const cogLabelW = 58;
  const cogLabelX = cogPxX + 8 + cogLabelW > padL + deckPxW ? cogPxX - 8 - cogLabelW : cogPxX + 8;
  const cogLabelY = cogPxZ - 16 < padT ? cogPxZ + 4 : cogPxZ - 16;

  const cogSvg = `
    <g class="svg-cog-marker" data-cog-x="${cog.cogXIn.toFixed(1)}" data-cog-pct="${cog.cogXPct.toFixed(1)}">
      <line x1="${(cogPxX - 11).toFixed(1)}" y1="${cogPxZ.toFixed(1)}" x2="${(cogPxX + 11).toFixed(1)}" y2="${cogPxZ.toFixed(1)}" stroke="#dc2626" stroke-width="2"/>
      <line x1="${cogPxX.toFixed(1)}" y1="${(cogPxZ - 11).toFixed(1)}" x2="${cogPxX.toFixed(1)}" y2="${(cogPxZ + 11).toFixed(1)}" stroke="#dc2626" stroke-width="2"/>
      <circle cx="${cogPxX.toFixed(1)}" cy="${cogPxZ.toFixed(1)}" r="6.5" fill="rgba(220,38,38,0.18)" stroke="#dc2626" stroke-width="2"/>
      <circle cx="${cogPxX.toFixed(1)}" cy="${cogPxZ.toFixed(1)}" r="2" fill="#dc2626"/>
      <rect x="${cogLabelX.toFixed(1)}" y="${cogLabelY.toFixed(1)}" width="${cogLabelW}" height="14" rx="2.5" fill="#dc2626"/>
      <text x="${(cogLabelX + cogLabelW / 2).toFixed(1)}" y="${(cogLabelY + 7).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="8" font-weight="800" fill="#ffffff">CoG ${cog.cogXPct.toFixed(0)}%</text>
    </g>
  `;

  return `
    <div class="deck-map-wrap">
      <div class="deck-map-head">
        <span>2D Overhead Trailer Deck Map (48"&times;40" Pallet Slots &middot; Load Order: Left &rarr; Right)</span>
        <span>Deck: ${fmtNum(truckL)}" L &times; ${fmtNum(truckW)}" W &middot; CoG: ${cog.cogXPct.toFixed(1)}% L (${cog.lateralOffsetIn >= 0 ? '+' : ''}${cog.lateralOffsetIn.toFixed(1)}" lat)</span>
      </div>
      <svg class="deck-svg" viewBox="0 0 ${svgW} ${svgH}" width="100%" role="img" aria-label="2D Overhead Trailer Deck Map">
        <!-- Trailer Deck Shell -->
        <rect x="${padL}" y="${padT}" width="${deckPxW}" height="${deckPxH}" rx="4" fill="#f8fafc" stroke="#1e293b" stroke-width="2.2"/>
        <!-- Centerline reference -->
        <line x1="${padL}" y1="${(padT + deckPxH / 2).toFixed(1)}" x2="${padL + deckPxW}" y2="${(padT + deckPxH / 2).toFixed(1)}" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="4,4"/>
        <!-- Front Bulkhead & Rear Doors labels -->
        <line x1="${padL}" y1="${padT - 5}" x2="${padL}" y2="${padT + deckPxH + 5}" stroke="#0f172a" stroke-width="3.5"/>
        <text x="${padL - 8}" y="${(padT + deckPxH / 2).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="9" font-weight="800" fill="#0f172a" transform="rotate(-90 ${padL - 18} ${(padT + deckPxH / 2).toFixed(1)})">FRONT BULKHEAD (x=0)</text>
        <line x1="${padL + deckPxW}" y1="${padT - 5}" x2="${padL + deckPxW}" y2="${padT + deckPxH + 5}" stroke="#0f172a" stroke-width="2.5" stroke-dasharray="5,3"/>
        <text x="${padL + deckPxW + 18}" y="${(padT + deckPxH / 2).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="9" font-weight="800" fill="#0f172a" transform="rotate(90 ${padL + deckPxW + 18} ${(padT + deckPxH / 2).toFixed(1)})">REAR DOORS (x=${fmtNum(truckL)}")</text>
        <!-- Direction of Loading Arrow -->
        <text x="${padL + deckPxW / 2}" y="${svgH - 10}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#475569">LOAD FIRST (FRONT / HIGHEST STOP #) &nbsp;&rarr;&nbsp; LOAD LAST (REAR / STOP 1)</text>
        <!-- 48x40 Slot Grid -->
        ${slotRects.join('')}
        <!-- Reefer Unit -->
        ${reeferSvg}
        <!-- Pallets -->
        ${palletRects}
        <!-- Multi-Temp Bulkheads -->
        ${bulkheadSvg}
        <!-- CoG Crosshair Marker -->
        ${cogSvg}
      </svg>
      <div class="deck-legend">
        <span class="leg-item"><i class="swatch" style="background:#c4955c;border-color:#7c582b"></i>Wood 48&times;40</span>
        <span class="leg-item"><i class="swatch" style="background:#78563c;border-color:#f59e0b;border-width:2px"></i>Heavy Skid</span>
        <span class="leg-item"><i class="swatch" style="background:#facc15;border-color:#dc2626;border-width:2px"></i>Hazmat Containment</span>
        <span class="leg-item"><i class="swatch" style="background:#2563eb;border-color:#22d3ee;border-width:2px"></i>Cold Plastic</span>
        ${bulkheads.length > 0 ? '<span class="leg-item"><i class="swatch-line"></i>Insulated Bulkhead</span>' : ''}
        <span class="leg-item"><i class="swatch-cog"></i>CoG Crosshair</span>
      </div>
    </div>
  `;
}

function statusBadgeClass(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'VIOLATION' || s === 'FAIL' || s === 'FORBIDDEN') return 'badge-red';
  if (s === 'WARN' || s === 'WARNING' || s === 'SEPARATE') return 'badge-amber';
  if (s === 'NA' || s === 'N/A') return 'badge-gray';
  return 'badge-green';
}

function renderTruckSectionHtml(te, routeOrder, includeInternalCost = false) {
  const u = te.util || {};
  const spec = te.spec || {};
  const axle = te.axle;
  const lifo = te.lifo || { status: 'NA', inversions: [] };
  const hazmat = te.hazmat || {};
  const steps = te.steps || [];
  const cog = resolveCoGCoords(axle, spec, steps);

  const truckName = u.truckInstanceName || `${u.truckType || spec.name || 'Truck'} #${te.truckIndex}`;
  const yardUnitLabel = Number.isFinite(Number(u.yardUnitNumber))
    ? `YARD UNIT #${u.yardUnitNumber}${Number.isFinite(Number(u.yardAvailableQty)) ? ` (of ${u.yardAvailableQty} avail)` : ''}`
    : `YARD UNIT #${te.truckIndex}`;
  const clearanceLabel = getTruckClearanceLabel(spec);
  const interiorStr = spec.style === 'flatbed'
    ? `${fmtNum(spec.lengthIn)}" L × ${fmtNum(spec.widthIn)}" W Open Deck`
    : `${fmtNum(spec.lengthIn)}" L × ${fmtNum(spec.widthIn)}" W × ${fmtNum(spec.heightIn)}" H`;

  // Reefer temp zone summary
  const tempZonesPresent = Array.from(new Set(steps.map(s => s.tempZone).filter(Boolean)));
  let reeferSummary = 'Dry Van · Ambient';
  if (spec.style === 'flatbed') {
    reeferSummary = 'Open Deck Flatbed · Ambient';
  } else if (spec.isReefer) {
    const zoneNames = tempZonesPresent.length > 0
      ? tempZonesPresent.map(z => z === 'frozen' ? 'Frozen (-10°F)' : z === 'chilled' ? 'Chilled (36°F)' : 'Ambient').join(' · ')
      : 'Multi-Temp Ready';
    const bkText = te.bulkheads.length > 0 ? ` · ${te.bulkheads.length} Insulated Bulkhead${te.bulkheads.length > 1 ? 's' : ''}` : '';
    reeferSummary = `Reefer: ${zoneNames}${bkText}`;
  } else if (tempZonesPresent.some(z => z === 'frozen' || z === 'chilled')) {
    reeferSummary = 'WARNING: Cold cargo on non-reefer unit';
  }

  const lifoLabel = routeOrder === 'NONE'
    ? 'Sequence: OFF'
    : `${routeOrder} ${String(lifo.status || 'VERIFIED').toUpperCase()}`;

  // Axle rows
  const axleRows = (axle.axles || []).map(ax => {
    const pct = Number.isFinite(Number(ax.pct)) ? Number(ax.pct) : (ax.limitLbs ? (ax.loadLbs / ax.limitLbs) * 100 : 0);
    const barW = Math.min(100, Math.max(0, pct));
    const st = String(ax.status || (pct > 100 ? 'VIOLATION' : pct >= 90 ? 'WARN' : 'PASS')).toUpperCase();
    const barColor = st === 'VIOLATION' ? '#dc2626' : st === 'WARN' ? '#d97706' : '#16a34a';
    return `
      <tr>
        <td><strong>${escapeHtml(ax.name)}</strong></td>
        <td class="num">${fmtNum(ax.loadLbs)} lbs</td>
        <td class="num">${fmtNum(ax.limitLbs)} lbs</td>
        <td>
          <div class="bar-cell">
            <div class="bar-track"><div class="bar-fill" style="width:${barW.toFixed(1)}%;background:${barColor}"></div></div>
            <span class="bar-pct">${pct.toFixed(1)}%</span>
          </div>
        </td>
        <td class="center"><span class="badge ${statusBadgeClass(st)}">${escapeHtml(st)}</span></td>
      </tr>
    `;
  }).join('');

  // Step-by-step loading order rows (Front x=0 -> Rear x=L)
  const stepRows = steps.map(s => {
    const skuText = s.items.length > 0
      ? s.items.map(it => {
          const base = `${it.qty}× ${it.name}`;
          if (it.hazmatClass || s.hasHazmat) {
            const desc = it.shippingDescription || getHazmatShippingDescription(it, it.hazmatClass || s.hazmatClasses?.[0] || '');
            return `${base} (${desc.fullDescription || desc})`;
          }
          return base;
        }).join('; ')
      : '—';
    const flagHtml = s.flags.length > 0
      ? s.flags.map(fl => {
          const cls = /HAZMAT|DOOR/i.test(fl) ? 'flag-red' : /FROZEN|CHILLED/i.test(fl) ? 'flag-blue' : /FRAGILE|NO TOP/i.test(fl) ? 'flag-amber' : 'flag-slate';
          return `<span class="flag-pill ${cls}">${escapeHtml(fl)}</span>`;
        }).join(' ')
      : '<span class="muted">Standard</span>';

    return `
      <tr>
        <td class="center"><strong>${s.step}</strong></td>
        <td class="center"><strong>P${s.palletIndex}</strong></td>
        <td>${escapeHtml(s.zone)}</td>
        <td class="center"><span class="stop-chip">Stop ${s.stopNumber}</span></td>
        <td>${escapeHtml(s.palletType)}</td>
        <td>${escapeHtml(skuText)}</td>
        <td class="num"><strong>${fmtNum(s.grossWeightLbs)} lbs</strong><div class="sub-note">${fmtNum(s.cargoWeightLbs)} + ${fmtNum(s.tareWeightLbs)} tare</div></td>
        <td class="num ${s.exceedsDoor ? 'text-danger' : ''}">${s.stackHeightIn.toFixed(1)}"</td>
        <td>${flagHtml}</td>
        <td class="center"><span class="checkbox-box" aria-label="Forklift sign-off">&#9744;</span></td>
      </tr>
    `;
  }).join('');

  const pageBreakClass = te.truckIndex > 1 ? 'truck-page-break' : '';
  const gvwEqStr = formatGvwEquation(axle);
  const curbWt = Number.isFinite(Number(te.curbWeightLbs)) ? te.curbWeightLbs : (Number(axle.curbWeightLbs ?? axle.emptyWeightLbs) || 0);

  return `
    <section class="truck-sheet ${pageBreakClass}" data-truck-index="${te.truckIndex}">
      <div class="truck-header">
        <div>
          <div class="truck-kicker">${escapeHtml(yardUnitLabel)} &middot; ${escapeHtml(u.truckType || spec.name || 'Truck')}</div>
          <h2 class="truck-title">${escapeHtml(truckName)}</h2>
          <div class="truck-meta">
            <span>Deck: <strong>${escapeHtml(interiorStr)}</strong></span>
            <span>Clearance: <strong>${escapeHtml(clearanceLabel)}</strong></span>
            <span>Temp Profile: <strong>${escapeHtml(reeferSummary)}</strong></span>
          </div>
        </div>
        <div class="truck-header-right">
          ${includeInternalCost ? `<div class="trip-cost-pill">Trip Cost: <strong>${fmtMoney(te.tripCost)}</strong></div>` : ''}
          <div class="header-badges">
            <span class="badge ${statusBadgeClass(lifo.status)}">${escapeHtml(lifoLabel)}</span>
            <span class="badge ${statusBadgeClass(axle.overallStatus)}">AXLE ${escapeHtml(String(axle.overallStatus || 'PASS').toUpperCase())}</span>
            ${hazmat.placardRequired ? '<span class="badge badge-red">DOT PLACARD</span>' : ''}
          </div>
        </div>
      </div>

      ${(hazmat.conflicts && hazmat.conflicts.length > 0) ? `
        <div class="inline-alert alert-red">
          <strong>49 CFR &sect;177.848 Hazmat Conflict:</strong> ${hazmat.conflicts.map(c => escapeHtml(typeof c === 'string' ? c : (c.message || JSON.stringify(c)))).join(' | ')}
        </div>
      ` : ''}

      <div class="section-block">
        <h3 class="block-title">Axle Weight Distribution &amp; Center of Gravity (DOT Bridge Compliance)</h3>
        <table class="data-table axle-table">
          <thead>
            <tr>
              <th>Axle Group</th>
              <th class="num">Projected Load</th>
              <th class="num">DOT Legal Limit</th>
              <th style="width:32%">Capacity Fill</th>
              <th class="center">Status</th>
            </tr>
          </thead>
          <tbody>
            ${axleRows}
          </tbody>
        </table>
        <div class="cog-strip">
          <span><strong>Curb Wt:</strong> ${fmtNum(curbWt)} lbs</span>
          <span><strong>Cargo Wt:</strong> ${fmtNum(te.cargoWeightLbs)} lbs</span>
          <span><strong>Pallet Tare:</strong> ${fmtNum(te.palletTareLbs)} lbs</span>
          <span><strong>GVW Balance:</strong> ${escapeHtml(gvwEqStr)}</span>
          <span><strong>Longitudinal CoG:</strong> ${cog.cogXPct.toFixed(1)}% L (${cog.cogXIn.toFixed(1)}" from bulkhead)</span>
          <span><strong>Lateral Offset:</strong> ${cog.lateralOffsetIn >= 0 ? '+' : ''}${cog.lateralOffsetIn.toFixed(1)}"</span>
        </div>
      </div>

      ${renderOverheadDeckSvg(te)}

      <div class="section-block">
        <h3 class="block-title">Step-by-Step Dock Loading Sequence (Front Bulkhead x = 0 &rarr; Rear Doors x = ${fmtNum(spec.lengthIn)}")</h3>
        <table class="data-table loading-table">
          <thead>
            <tr>
              <th class="center">Step #</th>
              <th class="center">Pallet #</th>
              <th>Zone</th>
              <th class="center">Stop #</th>
              <th>Pallet Type</th>
              <th>SKU Contents &amp; Qtys</th>
              <th class="num">Gross Pallet Wt</th>
              <th class="num">Stack Ht</th>
              <th>Safety / Handling Flags</th>
              <th class="center">Sign-Off</th>
            </tr>
          </thead>
          <tbody>
            ${stepRows || '<tr><td colspan="10" class="center muted">No pallets assigned to this unit.</td></tr>'}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

export function buildLoadSheetHtml(result, state = {}, options = {}) {
  const includeInternalCost = Boolean(options?.includeInternalCost ?? state?.includeInternalCost ?? false);
  const meta = resolvePlanMetadata(result, state);
  const s = meta.summary;
  const bol = state?.bolInfo || {};

  const fleetSummary = s.trucksNeeded.length > 0
    ? s.trucksNeeded.map(t => `${t.count}× ${t.truckType}`).join(' + ')
    : `${s.truckCount} Truck${s.truckCount !== 1 ? 's' : ''}`;

  const shipperOrigin = bol.shipperAddress || 'Origin Fulfillment Center / Dock ____________________';
  const carrierName = bol.carrierName || 'Assigned Contract Carrier ________________________';
  const freightTerms = String(bol.freightTerms || 'Prepaid').toLowerCase();
  const termsLine = `${freightTerms === 'prepaid' ? '&#9745;' : '&#9744;'} Prepaid &nbsp; ${freightTerms === 'collect' ? '&#9745;' : '&#9744;'} Collect &nbsp; ${freightTerms.includes('3') ? '&#9745;' : '&#9744;'} 3rd Party`;
  const stopAddressRows = meta.stopNumbers.map(stNum => {
    const addr = bol.stopAddresses?.[stNum] || '________________________________________';
    return `<div class="bol-party-line"><strong>Stop ${stNum}:</strong> <span>${escapeHtml(addr)}</span></div>`;
  }).join('');

  const showHazmatBanner =
    s.dotPlacardRequired ||
    s.tunnelRestricted ||
    s.hazmatConflicts.length > 0 ||
    s.totalHazmatLbs > 0;

  let hazmatBannerHtml = '';
  if (showHazmatBanner) {
    const bannerClass = (s.dotPlacardRequired || s.tunnelRestricted || s.hazmatConflicts.length > 0)
      ? 'dot-banner-critical'
      : 'dot-banner-warn';
    const classStr = s.placardClasses.length > 0 ? s.placardClasses.join(' · ') : 'Regulated Hazmat';
    const headline = s.dotPlacardRequired
      ? 'DOT PLACARD REQUIRED — HAZARDOUS MATERIALS SHIPMENT (49 CFR §172.504 / §172.202)'
      : 'HAZARDOUS MATERIALS PRESENT — 49 CFR §172.202 SHIPPING PAPER & SEGREGATION';
    const thresholdNote = s.totalHazmatLbs >= 1001
      ? `${fmtNum(s.totalHazmatLbs)} lbs (&gt;= 1,001 lb DOT Table 2 threshold &mdash; Placards Required)`
      : s.dotPlacardRequired
        ? `${fmtNum(s.totalHazmatLbs)} lbs (&lt; 1,001 lb Table 2; Table 1 Any-Qty &mdash; Placards Required)`
        : `${fmtNum(s.totalHazmatLbs)} lbs (&lt; 1,001 lb DOT Table 2 threshold &mdash; Placards Not Required)`;
    const emergPhone = bol.emergencyPhone || 'CHEMTREC 1-800-424-9300 (Contract Active)';
    const tunnelLine = s.tunnelRestricted
      ? '<strong>TUNNEL &amp; BRIDGE RESTRICTION:</strong> Route requires DOT Hazmat-approved highway bypass; restricted tunnels &amp; downtown crossings prohibited.'
      : '';
    const conflictLine = s.hazmatConflicts.length > 0
      ? `<strong>SEGREGATION VIOLATION:</strong> ${s.hazmatConflicts.map(c => `${escapeHtml(c.truck)}: ${escapeHtml(typeof c.detail === 'string' ? c.detail : (c.detail?.message || JSON.stringify(c.detail)))}`).join(' | ')}`
      : '<strong>49 CFR &sect;177.848 Compliance:</strong> Incompatible hazard classes segregated across independent trucks/containment pallets.';
    const hazLineItemsHtml = meta.hazmatLineItems.length > 0
      ? `<div class="haz-desc-list"><strong>49 CFR &sect;172.202 Hazmat Line Items:</strong> ${meta.hazmatLineItems.map(h =>
          `<span class="haz-desc-pill">${escapeHtml(h.fullDescription)} &times; ${h.qty} (${fmtNum(h.weightLbs)} lbs)</span>`
        ).join(' ')}</div>`
      : '';

    hazmatBannerHtml = `
      <div class="dot-banner ${bannerClass}" role="alert">
        <div class="dot-diamond" aria-hidden="true">
          <svg viewBox="0 0 40 40" width="38" height="38">
            <polygon points="20,2 38,20 20,38 2,20" fill="#dc2626" stroke="#111827" stroke-width="2"/>
            <text x="20" y="23" text-anchor="middle" font-size="11" font-weight="900" fill="#ffffff">DOT</text>
          </svg>
        </div>
        <div class="dot-banner-body">
          <div class="dot-banner-title">${escapeHtml(headline)}</div>
          <div class="dot-banner-meta">
            <span><strong>Total Hazmat Cargo:</strong> ${thresholdNote}</span>
            <span><strong>Hazard Classes:</strong> ${escapeHtml(classStr)}</span>
            <span><strong>24-Hour Emergency Response Phone:</strong> ${escapeHtml(emergPhone)}</span>
          </div>
          ${hazLineItemsHtml}
          ${tunnelLine ? `<div class="dot-banner-sub">${tunnelLine}</div>` : ''}
          <div class="dot-banner-sub">${conflictLine}</div>
        </div>
      </div>
    `;
  }

  const truckSectionsHtml = meta.truckEntries
    .map(te => renderTruckSectionHtml(te, meta.routeOrder, includeInternalCost))
    .join('\n');

  const kpiCardsHtml = includeInternalCost
    ? `
      <div class="kpi-card">
        <div class="kpi-label">Estimated Dispatch Cost</div>
        <div class="kpi-val">${fmtMoney(s.totalDispatchCostUsd)}</div>
        <div class="kpi-sub">Route Distance: ${fmtNum(meta.routeMiles)} miles</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Fleet Weight Breakdown</div>
        <div class="kpi-val">${fmtNum(s.totalGrossCargoWeightLbs)} lbs Load</div>
        <div class="kpi-sub">Curb ${fmtNum(s.totalCurbWeightLbs)} + Cargo ${fmtNum(s.totalCargoWeightLbs)} + Tare ${fmtNum(s.totalPalletTareLbs)} lbs</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Volume &amp; Pallets</div>
        <div class="kpi-val">${fmtNum(s.totalPallets)} Pallets</div>
        <div class="kpi-sub">${fmtNum(s.totalVolumeFt3, 1)} ft&sup3; &middot; ${fmtNum(s.totalBoxes)} boxes</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Sequence &amp; Score</div>
        <div class="kpi-val">${escapeHtml(meta.routeOrder)} &middot; ${fmtNum(s.economicScore)}/100</div>
        <div class="kpi-sub">Limiting Factor: ${escapeHtml(s.limitingFactorLabel)}</div>
      </div>
    `
    : `
      <div class="kpi-card">
        <div class="kpi-label">Route &amp; Fleet Dispatch</div>
        <div class="kpi-val">${fmtNum(meta.routeMiles)} miles</div>
        <div class="kpi-sub">${s.truckCount} Vehicle${s.truckCount !== 1 ? 's' : ''} &middot; ${meta.stopNumbers.length} Stop${meta.stopNumbers.length !== 1 ? 's' : ''}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Fleet Weight Breakdown</div>
        <div class="kpi-val">${fmtNum(s.totalGrossCargoWeightLbs)} lbs Load</div>
        <div class="kpi-sub">Curb ${fmtNum(s.totalCurbWeightLbs)} + Cargo ${fmtNum(s.totalCargoWeightLbs)} + Tare ${fmtNum(s.totalPalletTareLbs)} lbs</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Volume &amp; Pallets</div>
        <div class="kpi-val">${fmtNum(s.totalPallets)} Pallets</div>
        <div class="kpi-sub">${fmtNum(s.totalVolumeFt3, 1)} ft&sup3; &middot; ${fmtNum(s.totalBoxes)} boxes</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Loading Sequence &amp; Cap</div>
        <div class="kpi-val">${escapeHtml(meta.routeOrder)} Order</div>
        <div class="kpi-sub">Limiting Factor: ${escapeHtml(s.limitingFactorLabel)}</div>
      </div>
    `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bill of Lading &amp; Dock Load Sheet — ${escapeHtml(meta.planId)}</title>
  <style>
    @page {
      size: letter portrait;
      margin: 12mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body {
      margin: 0;
      padding: 20px;
      background: #e2e8f0;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 11px;
      line-height: 1.4;
    }
    .sheet-container {
      max-width: 960px;
      margin: 0 auto;
      background: #ffffff;
      padding: 24px 28px;
      border-radius: 6px;
      box-shadow: 0 8px 30px rgba(15, 23, 42, 0.12);
    }
    .bol-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2.5px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 14px;
      gap: 16px;
    }
    .bol-brand {
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #2563eb;
      margin-bottom: 3px;
    }
    .bol-title {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #0f172a;
    }
    .bol-id-box {
      text-align: right;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      padding: 8px 12px;
      min-width: 220px;
    }
    .bol-id-val {
      font-size: 13px;
      font-weight: 800;
      color: #0f172a;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-bottom: 12px;
    }
    .kpi-card {
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      padding: 8px 10px;
      background: #f8fafc;
    }
    .kpi-label {
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #475569;
    }
    .kpi-val {
      font-size: 15px;
      font-weight: 800;
      color: #0f172a;
      margin-top: 2px;
    }
    .kpi-sub {
      font-size: 9.5px;
      color: #64748b;
      margin-top: 1px;
    }
    .bol-parties-grid {
      display: grid;
      grid-template-columns: 1.1fr 1.15fr 0.9fr;
      gap: 8px;
      margin-bottom: 12px;
    }
    .bol-party-card {
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      padding: 7px 10px;
      background: #ffffff;
      font-size: 10px;
    }
    .bol-party-title {
      font-size: 8.8px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #334155;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 3px;
      margin-bottom: 5px;
    }
    .bol-party-line {
      margin-bottom: 3px;
      color: #1e293b;
      display: flex;
      gap: 5px;
      justify-content: space-between;
    }
    .bol-party-line span {
      color: #334155;
      flex: 1;
      border-bottom: 1px dotted #cbd5e1;
      min-height: 12px;
    }
    .haz-desc-list {
      margin-top: 4px;
      font-size: 10px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
    }
    .haz-desc-pill {
      display: inline-block;
      background: rgba(255, 255, 255, 0.78);
      border: 1px solid rgba(185, 28, 28, 0.35);
      border-radius: 4px;
      padding: 1px 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 9.2px;
      font-weight: 700;
    }
    .fleet-bar {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      padding: 7px 12px;
      margin-bottom: 14px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 10px;
      font-size: 11px;
    }
    .dot-banner {
      display: flex;
      align-items: center;
      gap: 12px;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 14px;
    }
    .dot-banner-critical {
      background: #fef2f2;
      border: 2px solid #dc2626;
      color: #7f1d1d;
    }
    .dot-banner-warn {
      background: #fffbeb;
      border: 2px solid #d97706;
      color: #78350f;
    }
    .dot-banner-title {
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.02em;
    }
    .dot-banner-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      font-size: 10.5px;
      margin-top: 3px;
    }
    .dot-banner-sub {
      font-size: 10px;
      margin-top: 3px;
    }
    .truck-sheet {
      border-top: 2px solid #cbd5e1;
      padding-top: 14px;
      margin-top: 16px;
    }
    .truck-page-break {
      page-break-before: always;
      break-before: page;
      border-top: none;
      margin-top: 0;
      padding-top: 0;
    }
    .truck-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      background: #0f172a;
      color: #ffffff;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 12px;
    }
    .truck-kicker {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #93c5fd;
    }
    .truck-title {
      margin: 2px 0 4px 0;
      font-size: 15px;
      font-weight: 800;
      color: #ffffff;
    }
    .truck-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 10px;
      color: #cbd5e1;
    }
    .truck-meta strong { color: #ffffff; }
    .truck-header-right {
      text-align: right;
      flex-shrink: 0;
    }
    .trip-cost-pill {
      font-size: 12px;
      color: #e2e8f0;
      margin-bottom: 5px;
    }
    .trip-cost-pill strong { color: #4ade80; font-size: 13px; }
    .header-badges {
      display: flex;
      gap: 5px;
      justify-content: flex-end;
      flex-wrap: wrap;
    }
    .badge {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .badge-green { background: #dcfce7; color: #166534; border: 1px solid #86efac; }
    .badge-amber { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
    .badge-red { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
    .badge-gray { background: #e2e8f0; color: #334155; border: 1px solid #cbd5e1; }
    .inline-alert {
      padding: 7px 10px;
      border-radius: 5px;
      margin-bottom: 10px;
      font-size: 10.5px;
    }
    .alert-red { background: #fef2f2; border: 1px solid #ef4444; color: #991b1b; }
    .section-block {
      margin-bottom: 14px;
    }
    .block-title {
      margin: 0 0 6px 0;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #1e293b;
    }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
    }
    .data-table th, .data-table td {
      border: 1px solid #cbd5e1;
      padding: 5px 6px;
      text-align: left;
      vertical-align: middle;
    }
    .data-table thead th {
      background: #f1f5f9;
      font-weight: 800;
      font-size: 9.2px;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      color: #334155;
    }
    .data-table tbody tr:nth-child(even) {
      background: #f8fafc;
    }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .center { text-align: center; }
    .muted { color: #64748b; }
    .sub-note { font-size: 8.5px; color: #64748b; }
    .text-danger { color: #dc2626; font-weight: 800; }
    .bar-cell {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .bar-track {
      flex: 1;
      height: 8px;
      background: #e2e8f0;
      border-radius: 999px;
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      border-radius: 999px;
    }
    .bar-pct {
      min-width: 38px;
      text-align: right;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .cog-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-top: none;
      padding: 6px 10px;
      font-size: 10px;
      color: #334155;
    }
    .deck-map-wrap {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 8px 10px;
      margin-bottom: 14px;
      background: #ffffff;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .deck-map-head {
      display: flex;
      justify-content: space-between;
      font-size: 9.5px;
      font-weight: 700;
      color: #334155;
      margin-bottom: 4px;
    }
    .deck-svg {
      display: block;
      max-width: 100%;
      height: auto;
    }
    .deck-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 6px;
      padding-top: 6px;
      border-top: 1px solid #e2e8f0;
      font-size: 9.5px;
      color: #334155;
    }
    .leg-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .swatch {
      display: inline-block;
      width: 12px;
      height: 12px;
      border-radius: 2px;
      border: 1.5px solid transparent;
    }
    .swatch-line {
      display: inline-block;
      width: 14px;
      height: 0;
      border-top: 2.5px dashed #0284c7;
    }
    .swatch-cog {
      display: inline-block;
      width: 11px;
      height: 11px;
      border-radius: 50%;
      border: 2px solid #dc2626;
      background: rgba(220, 38, 38, 0.2);
    }
    .stop-chip {
      display: inline-block;
      background: #e0f2fe;
      color: #0369a1;
      border: 1px solid #7dd3fc;
      border-radius: 4px;
      padding: 1px 6px;
      font-weight: 800;
      font-size: 9.5px;
      white-space: nowrap;
    }
    .flag-pill {
      display: inline-block;
      padding: 1px 5px;
      border-radius: 3px;
      font-size: 8.5px;
      font-weight: 800;
      margin: 1px 2px 1px 0;
      white-space: nowrap;
    }
    .flag-red { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
    .flag-amber { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
    .flag-blue { background: #dbeafe; color: #1e40af; border: 1px solid #93c5fd; }
    .flag-slate { background: #e2e8f0; color: #334155; border: 1px solid #cbd5e1; }
    .checkbox-box {
      font-size: 14px;
      line-height: 1;
      color: #0f172a;
    }
    .signoff-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin-top: 18px;
      padding-top: 12px;
      border-top: 1.5px solid #cbd5e1;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .sign-line {
      border-bottom: 1px solid #334155;
      height: 24px;
      margin-bottom: 4px;
    }
    .sign-label {
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      color: #475569;
    }
    .print-toolbar {
      max-width: 960px;
      margin: 0 auto 14px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #0f172a;
      color: #f8fafc;
      padding: 10px 16px;
      border-radius: 6px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.2);
    }
    .print-toolbar button {
      background: #2563eb;
      color: #ffffff;
      border: none;
      border-radius: 5px;
      padding: 7px 14px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      margin-left: 8px;
    }
    .print-toolbar button.btn-secondary {
      background: #334155;
    }
    @media print {
      body {
        background: #ffffff !important;
        padding: 0 !important;
      }
      .no-print {
        display: none !important;
      }
      .sheet-container {
        max-width: none !important;
        margin: 0 !important;
        padding: 0 !important;
        box-shadow: none !important;
        border-radius: 0 !important;
      }
      .truck-page-break {
        page-break-before: always !important;
        break-before: page !important;
      }
    }
  </style>
</head>
<body>
  <div class="sheet-container">
    <header class="bol-header">
      <div>
        <div class="bol-brand">Intelligent Truck Load Optimizer &middot; Dispatch Operations</div>
        <h1 class="bol-title">Bill of Lading &amp; Dock Load Sheet</h1>
      </div>
      <div class="bol-id-box">
        <div>BOL / PLAN ID</div>
        <div class="bol-id-val">${escapeHtml(meta.planId)}</div>
        <div style="margin-top:4px;color:#475569">${escapeHtml(meta.generatedAtLocal)}</div>
      </div>
    </header>

    <div class="bol-parties-grid">
      <div class="bol-party-card">
        <div class="bol-party-title">Shipper, Carrier &amp; Freight Terms</div>
        <div class="bol-party-line"><strong>Origin:</strong> <span>${escapeHtml(shipperOrigin)}</span></div>
        <div class="bol-party-line"><strong>Carrier:</strong> <span>${escapeHtml(carrierName)}</span></div>
        <div class="bol-party-line"><strong>Terms:</strong> <strong>${termsLine}</strong></div>
      </div>
      <div class="bol-party-card">
        <div class="bol-party-title">Consignee / Delivery Stop Addresses</div>
        ${stopAddressRows}
      </div>
      <div class="bol-party-card">
        <div class="bol-party-title">Equipment &amp; Security IDs</div>
        <div class="bol-party-line"><strong>Tractor / Truck #:</strong> <span>${escapeHtml(bol.tractorNumber || '')}</span></div>
        <div class="bol-party-line"><strong>Plate / VIN:</strong> <span>${escapeHtml(bol.plateVin || '')}</span></div>
        <div class="bol-party-line"><strong>Trailer Seal #:</strong> <span>${escapeHtml(bol.sealNumber || '')}</span></div>
      </div>
    </div>

    <div class="kpi-grid">
      ${kpiCardsHtml}
    </div>

    <div class="fleet-bar">
      <span><strong>Assigned Fleet (${s.truckCount}):</strong> ${escapeHtml(fleetSummary)}</span>
      <span><strong>Route Distance:</strong> ${fmtNum(meta.routeMiles)} mi &middot; <strong>Stop Order:</strong> ${escapeHtml(meta.routeOrder)}</span>
    </div>

    ${hazmatBannerHtml}

    ${truckSectionsHtml}

    <footer class="signoff-grid">
      <div>
        <div class="sign-line"></div>
        <div class="sign-label">Forklift Operator Signature &amp; Badge #</div>
      </div>
      <div>
        <div class="sign-line"></div>
        <div class="sign-label">Dock Supervisor Sign-Off &amp; Seal #</div>
      </div>
      <div>
        <div class="sign-line"></div>
        <div class="sign-label">Driver Signature &amp; Departure Time</div>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function openPrintableLoadSheet(result, state = {}, options = {}) {
  const baseHtml = buildLoadSheetHtml(result, state, options);
  const toolbarHtml = `
  <div class="no-print print-toolbar">
    <span><strong>Dock-Ready Load Sheet &amp; BOL</strong> &mdash; Print or choose "Save as PDF" in your print dialog.</span>
    <div>
      <button type="button" onclick="window.print()">Print / Save as PDF</button>
      <button type="button" class="btn-secondary" onclick="window.close()">Close</button>
    </div>
  </div>`;
  const htmlWithToolbar = baseHtml.replace('<body>', `<body>\n${toolbarHtml}`);

  if (typeof window !== 'undefined' && typeof window.open === 'function') {
    try {
      const popup = window.open('', '_blank', 'width=1040,height=860,scrollbars=yes,resizable=yes');
      if (popup && !popup.closed && popup.document) {
        popup.document.open();
        popup.document.write(htmlWithToolbar);
        popup.document.close();
        if (typeof popup.focus === 'function') popup.focus();
        return { mode: 'popup', window: popup, html: htmlWithToolbar };
      }
    } catch (_err) {
      // Fall through to Blob download when popups are blocked
    }
  }

  triggerBrowserDownload(htmlWithToolbar, 'truck-load-sheet.html', 'text/html;charset=utf-8');
  return { mode: 'download', filename: 'truck-load-sheet.html', html: htmlWithToolbar };
}
