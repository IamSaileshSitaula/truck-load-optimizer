import assert from 'node:assert/strict';
import * as ioExports from '../js/io-exports.js';
import {
  CSV_TEMPLATE_HEADERS,
  generateSampleCsv,
  downloadSampleCsv,
  parseCsvOrTsvText,
  generateSampleWmsPayload,
  parseWmsJsonText,
  exportPlanAsWmsJson,
  downloadWmsJson,
  buildLoadSheetHtml,
  openPrintableLoadSheet
} from '../js/io-exports.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.stack || err.message}`);
    failed++;
  }
}

console.log('\nRunning Pillar 6 (js/io-exports.js) Unit & Integration Tests...\n');

// ----------------------------------------------------------------------------
// 1. Export Contract Verification
// ----------------------------------------------------------------------------
test('Exports exact 10 required symbols', () => {
  const expected = [
    'CSV_TEMPLATE_HEADERS',
    'generateSampleCsv',
    'downloadSampleCsv',
    'parseCsvOrTsvText',
    'generateSampleWmsPayload',
    'parseWmsJsonText',
    'exportPlanAsWmsJson',
    'downloadWmsJson',
    'buildLoadSheetHtml',
    'openPrintableLoadSheet'
  ];
  for (const sym of expected) {
    assert.ok(sym in ioExports, `Missing export: ${sym}`);
  }
  assert.deepEqual(CSV_TEMPLATE_HEADERS, [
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
  ]);
});

// ----------------------------------------------------------------------------
// 2. Sample CSV Generation & Round-Trip Parsing
// ----------------------------------------------------------------------------
test('generateSampleCsv() produces 6 realistic multi-stop SKUs and parses cleanly with 0 errors', () => {
  const csv = generateSampleCsv();
  const parsed = parseCsvOrTsvText(csv);

  assert.equal(parsed.errors.length, 0, `Unexpected errors: ${parsed.errors.join('; ')}`);
  assert.equal(parsed.warnings.length, 0, `Unexpected warnings: ${parsed.warnings.join('; ')}`);
  assert.equal(parsed.items.length, 6);

  // Verify Stops 1, 2, 3 are all represented
  const stops = new Set(parsed.items.map(i => i.stopNumber));
  assert.ok(stops.has(1) && stops.has(2) && stops.has(3), 'Must include Stops 1, 2, and 3');

  // Verify key SKUs and columns
  const elec = parsed.items.find(i => /electronics/i.test(i.name));
  assert.ok(elec, 'Missing Electronics SKU');
  assert.equal(elec.orientationLock, 'any');
  assert.equal(elec.maxTopLoadLbs, 300);
  assert.equal(elec.maxStackLayers, 4);
  assert.equal(elec.stackable, true);

  const paint = parsed.items.find(i => /paint thinner/i.test(i.name));
  assert.ok(paint, 'Missing Class 3 Paint Thinner');
  assert.equal(paint.hazmatClass, 'Class 3 Flammable');
  assert.equal(paint.flammable, true);
  assert.equal(paint.palletType, 'Hazmat Containment Pallet');

  const oxidizer = parsed.items.find(i => /oxidizer/i.test(i.name));
  assert.ok(oxidizer, 'Missing Class 5.1 Pool Oxidizer');
  assert.equal(oxidizer.hazmatClass, 'Class 5.1 Oxidizer');
  assert.equal(oxidizer.flammable, true);

  const dairy = parsed.items.find(i => /dairy/i.test(i.name));
  assert.ok(dairy, 'Missing Chilled Dairy');
  assert.equal(dairy.tempZone, 'chilled');
  assert.equal(dairy.perishable, true);
  assert.equal(dairy.palletType, 'Plastic Hygienic Pallet');

  const pumps = parsed.items.find(i => /hydraulic pumps/i.test(i.name));
  assert.ok(pumps, 'Missing Heavy Hydraulic Pumps');
  assert.equal(pumps.orientationLock, 'fixed');
  assert.equal(pumps.stackable, false);
  assert.equal(pumps.palletType, 'Heavy-Duty Skid');

  const glass = parsed.items.find(i => /glassware/i.test(i.name));
  assert.ok(glass, 'Missing Fragile Glassware');
  assert.equal(glass.fragile, true);
});

// ----------------------------------------------------------------------------
// 3. RFC-4180 CSV Edge Cases (Quotes, Commas, Newlines, BOM, Missing Dims)
// ----------------------------------------------------------------------------
test('parseCsvOrTsvText handles quoted fields, commas, escaped quotes, embedded newlines, and BOM', () => {
  const csv = [
    '\uFEFFName,Weight (lbs),Qty,Length (in),Width (in),Height (in),Stop #,Stackable,Max Top Load (lbs),Max Stack Layers,Orientation,Hazmat Class,Fragile,Temp Zone',
    '"Pump, 4-Stage ""Pro""",225,2,36,28,24,Stop 3,No,0,1,fixed,,No,ambient',
    '"Glass Beakers,\nBoxed Set",15,10,16,12,12,#2,No,20,2,upright,,Yes,ambient'
  ].join('\r\n');

  const res = parseCsvOrTsvText(csv);
  assert.equal(res.errors.length, 0);
  assert.equal(res.items.length, 2);
  assert.equal(res.items[0].name, 'Pump, 4-Stage "Pro"');
  assert.equal(res.items[0].stopNumber, 3);
  assert.equal(res.items[0].weight, 225);
  assert.equal(res.items[0].orientationLock, 'fixed');
  assert.equal(res.items[1].name, 'Glass Beakers,\nBoxed Set');
  assert.equal(res.items[1].stopNumber, 2);
  assert.equal(res.items[1].fragile, true);
});

test('parseCsvOrTsvText handles missing optional dimensions gracefully with warning (not error)', () => {
  const csv = [
    'SKU,Wt,Count,Len,Wid,Ht,Delivery,Stack,TopLoad,MaxLayers,Orient,Flammable,Fragile,Cold',
    'Mixed Hardware,42,15,,,,2,Yes,250,3,any,No,No,No',
    'Fresh Berries,18,20,16,,10,1,Yes,90,4,upright,No,Yes,Yes'
  ].join('\n');

  const res = parseCsvOrTsvText(csv);
  assert.equal(res.errors.length, 0, `Expected 0 errors, got: ${res.errors.join('; ')}`);
  assert.equal(res.items.length, 2);
  assert.equal(res.items[0].length, 0);
  assert.equal(res.items[0].width, 0);
  assert.equal(res.items[0].height, 0);
  assert.equal(res.items[0].stopNumber, 2);
  assert.equal(res.items[0].orientationLock, 'any');
  assert.equal(res.items[1].length, 16);
  assert.equal(res.items[1].width, 0);
  assert.equal(res.items[1].height, 10);
  assert.equal(res.items[1].tempZone, 'chilled');
  assert.equal(res.items[1].perishable, true);
  assert.equal(res.items[1].fragile, true);
  assert.ok(res.warnings.length >= 2, 'Expected warnings for missing dimensions');
});

test('parseCsvOrTsvText parses Excel TSV paste (with headers and headerless)', () => {
  const tsvWithHeaders = [
    'Product\tLbs\tQuantity\tL\tW\tH\tStop\tHazmat\tTemp',
    'Lithium Packs\t22\t30\t14\t12\t10\t2\tClass 9\tambient',
    'Ice Cream Tubs\t24\t25\t18\t14\t12\t1\tNone\tFrozen'
  ].join('\n');

  const res1 = parseCsvOrTsvText(tsvWithHeaders);
  assert.equal(res1.errors.length, 0);
  assert.equal(res1.items.length, 2);
  assert.equal(res1.items[0].hazmatClass, 'Class 9 Lithium Battery');
  assert.equal(res1.items[0].flammable, true);
  assert.equal(res1.items[1].tempZone, 'frozen');
  assert.equal(res1.items[1].perishable, true);

  // Headerless Excel paste
  const tsvHeaderless = [
    'Standard Cartons\t25\t40\t18\t14\t12\t1\tYes\t200\t4\tupright\t\tNo\tambient',
    'Acid Drums\t60\t8\t16\t16\t24\t2\tNo\t0\t1\tupright\tClass 8\tNo\tambient'
  ].join('\n');

  const res2 = parseCsvOrTsvText(tsvHeaderless);
  assert.equal(res2.errors.length, 0);
  assert.equal(res2.items.length, 2);
  assert.ok(res2.warnings.some(w => /No header row/i.test(w)));
  assert.equal(res2.items[1].hazmatClass, 'Class 8 Corrosive');
});

test('parseCsvOrTsvText rejects invalid rows while preserving valid rows', () => {
  const csv = [
    'Name,Weight (lbs),Qty,Length (in),Width (in),Height (in)',
    'Good Box,25,10,18,14,12',
    ',25,10,18,14,12',
    'Bad Weight,-5,10,18,14,12',
    'Bad Qty,25,2.5,18,14,12',
    'Bad Dim,25,10,-10,14,12',
    'Another Good Box,12,5,12,10,8'
  ].join('\n');

  const res = parseCsvOrTsvText(csv);
  assert.equal(res.items.length, 2);
  assert.equal(res.items[0].name, 'Good Box');
  assert.equal(res.items[1].name, 'Another Good Box');
  assert.equal(res.errors.length, 4);

  const emptyRes = parseCsvOrTsvText('   ');
  assert.equal(emptyRes.items.length, 0);
  assert.ok(emptyRes.errors.length > 0);
});

test('parseCsvOrTsvText prioritizes explicit Hazmat Class when Flammable column is also present', () => {
  const csv = [
    'Name,Weight (lbs),Qty,Length (in),Width (in),Height (in),Flammable,Hazmat Class',
    'Pool Oxidizer,30,10,14,12,14,Yes,Class 5.1 Oxidizer',
    'Generic Solvent,25,12,14,12,14,Yes,'
  ].join('\n');

  const res = parseCsvOrTsvText(csv);
  assert.equal(res.errors.length, 0);
  assert.equal(res.items[0].hazmatClass, 'Class 5.1 Oxidizer');
  assert.equal(res.items[1].hazmatClass, 'Class 3 Flammable');
});

// ----------------------------------------------------------------------------
// 4. WMS JSON Parsing & Full Dispatch Plan Export Round-Trip
// ----------------------------------------------------------------------------
test('generateSampleWmsPayload() and parseWmsJsonText() parse metadata and items cleanly', () => {
  const sampleJson = generateSampleWmsPayload();
  const parsed = parseWmsJsonText(sampleJson);

  assert.equal(parsed.errors.length, 0, `Errors: ${parsed.errors.join('; ')}`);
  assert.equal(parsed.meta.orderId, 'WMS-2026-08421');
  assert.equal(parsed.meta.routeMiles, 285);
  assert.equal(parsed.meta.routeOrder, 'LIFO');
  assert.ok(parsed.items.length >= 6);
  assert.ok(parsed.items.some(i => i.tempZone === 'frozen'));
  assert.ok(parsed.items.some(i => i.tempZone === 'chilled'));
  assert.ok(parsed.items.some(i => i.hazmatClass === 'Class 3 Flammable'));
  assert.ok(parsed.items.some(i => i.hazmatClass === 'Class 5.1 Oxidizer'));

  // Plain JSON array support
  const arrParsed = parseWmsJsonText(JSON.stringify([
    { sku: 'Mini Motor', weightLbs: 95, qty: 4, lengthIn: 20, widthIn: 16, heightIn: 16, stop: 2, orientation: 'fixed' }
  ]));
  assert.equal(arrParsed.errors.length, 0);
  assert.equal(arrParsed.items.length, 1);
  assert.equal(arrParsed.items[0].name, 'Mini Motor');
  assert.equal(arrParsed.items[0].stopNumber, 2);
  assert.equal(arrParsed.items[0].orientationLock, 'fixed');

  // Invalid JSON syntax
  const badJson = parseWmsJsonText('{ invalid json');
  assert.equal(badJson.items.length, 0);
  assert.ok(badJson.errors.length === 1);
});

// Build a rich multi-truck fixture mirroring Pillars 1–5 engine output
function buildRichPlanFixture() {
  const boxes = [
    {
      id: 1, name: 'Frozen Seafood Cases', weight: 26, count: 20, length: 18, width: 15, height: 11,
      stopNumber: 3, stackable: true, maxTopLoadLbs: 200, maxStackLayers: 4, orientationLock: 'upright',
      hazmatClass: '', flammable: false, fragile: false, tempZone: 'frozen', perishable: true,
      palletType: 'Plastic Hygienic Pallet', palletZone: 'Forward-Insulated'
    },
    {
      id: 2, name: 'Chilled Dairy Crates', weight: 28, count: 24, length: 20, width: 16, height: 12,
      stopNumber: 2, stackable: true, maxTopLoadLbs: 180, maxStackLayers: 3, orientationLock: 'upright',
      hazmatClass: '', flammable: false, fragile: false, tempZone: 'chilled', perishable: true,
      palletType: 'Plastic Hygienic Pallet', palletZone: 'Forward-Insulated'
    },
    {
      id: 3, name: 'Heavy Hydraulic Pumps', weight: 220, count: 3, length: 36, width: 28, height: 24,
      stopNumber: 3, stackable: false, maxTopLoadLbs: 0, maxStackLayers: 1, orientationLock: 'fixed',
      hazmatClass: '', flammable: false, fragile: false, tempZone: 'ambient', perishable: false,
      palletType: 'Heavy-Duty Skid', palletZone: 'Front-Floor'
    },
    {
      id: 4, name: 'Electronics <Test> Cartons', weight: 18, count: 40, length: 18, width: 14, height: 12,
      stopNumber: 1, stackable: true, maxTopLoadLbs: 300, maxStackLayers: 4, orientationLock: 'any',
      hazmatClass: '', flammable: false, fragile: false, tempZone: 'ambient', perishable: false,
      palletType: 'Standard 48×40 Wood', palletZone: 'Mid-Deck'
    },
    {
      id: 5, name: 'Industrial Paint Thinner', weight: 38, count: 30, length: 16, width: 12, height: 14,
      stopNumber: 1, stackable: false, maxTopLoadLbs: 0, maxStackLayers: 1, orientationLock: 'upright',
      hazmatClass: 'Class 3 Flammable', flammable: true, fragile: false, tempZone: 'ambient', perishable: false,
      palletType: 'Hazmat Containment Pallet', palletZone: 'Rear-Isolated'
    }
  ];

  const reeferSpec = {
    name: "53' Multi-Temp Reefer Trailer",
    style: 'semi',
    isReefer: true,
    multiTemp: true,
    reeferUnitDepthIn: 24,
    lengthIn: 612,
    widthIn: 94,
    heightIn: 100,
    rearDoorHeightIn: 94,
    maxWeight: 44000,
    maxVolumeFt3: 2650,
    costPerTruck: 1220,
    costPerMile: 4.10
  };

  const medSpec = {
    name: 'Medium Duty Truck',
    style: 'medium',
    isReefer: false,
    multiTemp: false,
    reeferUnitDepthIn: 0,
    lengthIn: 216,
    widthIn: 92,
    heightIn: 87,
    rearDoorHeightIn: 81,
    maxWeight: 15000,
    maxVolumeFt3: 1000,
    costPerTruck: 480,
    costPerMile: 2.35
  };

  // Deliberately supply palletBases OUT OF X-ORDER on Truck #1 to verify strict sorting in load sheet!
  const result = {
    planId: 'BOL-TEST-9001',
    routeMiles: 250,
    routeOrder: 'LIFO',
    economicScore: 88,
    totalDispatchCost: 3312.50,
    shipmentSummary: {
      totalWeight: 3712,
      totalVolumeFt3: 485.4,
      totalBoxes: 117,
      totalPallets: 6,
      limitingFactor: 'Volume'
    },
    trucksNeeded: [
      { truckType: "53' Multi-Temp Reefer Trailer", count: 1 },
      { truckType: 'Medium Duty Truck', count: 1 }
    ],
    utilization: [
      {
        index: 0,
        truckInstanceName: "53' Multi-Temp Reefer Trailer #1",
        truckType: "53' Multi-Temp Reefer Trailer",
        truckSpec: reeferSpec,
        tripCost: 2245.00,
        totalWeight: 2572,
        weightUtilizationPercentage: 6.3,
        totalVolumeFt3: 360.2,
        volumeUtilizationPercentage: 13.6,
        boxCount: 87,
        palletCount: 4,
        usedSlots: 4,
        maxSlots: 24,
        assignedBoxes: boxes.slice(0, 4),
        axleReport: {
          cargoWeightLbs: 2572,
          palletTareLbs: 186,
          totalLoadLbs: 2758,
          grossWeightLbs: 37758,
          maxGrossLbs: 80000,
          cogXIn: 142.5,
          cogXPct: 23.3,
          cogZIn: 48.2,
          cogZPct: 51.3,
          cogYIn: 24.0,
          axles: [
            { name: 'Steer Axle', loadLbs: 11120, limitLbs: 12000, pct: 92.7, status: 'WARN' },
            { name: 'Drive Tandem', loadLbs: 14980, limitLbs: 34000, pct: 44.1, status: 'PASS' },
            { name: 'Trailer Tandem', loadLbs: 11658, limitLbs: 34000, pct: 34.3, status: 'PASS' }
          ],
          overallStatus: 'WARN',
          violations: [],
          balanced: true
        },
        lifoReport: { status: 'VERIFIED', inversions: [] },
        hazmatReport: {
          totalHazmatLbs: 0,
          placardRequired: false,
          placardClasses: [],
          tunnelRestricted: false,
          conflicts: [],
          separationRequired: false,
          summary: 'No hazmat cargo'
        },
        packing: {
          reeferBulkheads: [
            { xIn: 72, frontZone: 'frozen', rearZone: 'chilled' },
            { xIn: 120, frontZone: 'chilled', rearZone: 'ambient' }
          ],
          palletBases: [
            // Intentionally unsorted (Rear Stop 1 listed BEFORE Front Stop 3!)
            { index: 4, x: 168, z: 7, l: 48, w: 40, h: 5.5, palletType: 'Standard 48×40 Wood', stopNumber: 1 },
            { index: 2, x: 72, z: 7, l: 48, w: 40, h: 5.5, palletType: 'Plastic Hygienic Pallet', stopNumber: 2 },
            { index: 1, x: 24, z: 7, l: 48, w: 40, h: 5.5, palletType: 'Plastic Hygienic Pallet', stopNumber: 3 },
            { index: 3, x: 120, z: 47, l: 48, w: 40, h: 6.0, palletType: 'Heavy-Duty Skid', stopNumber: 3 }
          ],
          palletManifest: [
            {
              palletIndex: 1, palletType: 'Plastic Hygienic Pallet', zone: 'Forward-Insulated',
              stopNumber: 3, tempZone: 'frozen', cargoWeightLbs: 520, tareWeightLbs: 38, grossWeightLbs: 558,
              totalH: 49.5, hasCold: true, items: [{ name: 'Frozen Seafood Cases', qty: 20 }]
            },
            {
              palletIndex: 2, palletType: 'Plastic Hygienic Pallet', zone: 'Forward-Insulated',
              stopNumber: 2, tempZone: 'chilled', cargoWeightLbs: 672, tareWeightLbs: 38, grossWeightLbs: 710,
              totalH: 41.5, hasCold: true, items: [{ name: 'Chilled Dairy Crates', qty: 24 }]
            },
            {
              palletIndex: 3, palletType: 'Heavy-Duty Skid', zone: 'Front-Floor',
              stopNumber: 3, tempZone: 'ambient', cargoWeightLbs: 660, tareWeightLbs: 65, grossWeightLbs: 725,
              totalH: 30.0, hasNonStack: true, items: [{ name: 'Heavy Hydraulic Pumps', qty: 3 }]
            },
            {
              palletIndex: 4, palletType: 'Standard 48×40 Wood', zone: 'Mid-Deck',
              stopNumber: 1, tempZone: 'ambient', cargoWeightLbs: 720, tareWeightLbs: 45, grossWeightLbs: 765,
              totalH: 53.5, items: [{ name: 'Electronics <Test> Cartons', qty: 40 }]
            }
          ],
          placements: []
        }
      },
      {
        index: 1,
        truckInstanceName: 'Medium Duty Truck #1',
        truckType: 'Medium Duty Truck',
        truckSpec: medSpec,
        tripCost: 1067.50,
        totalWeight: 1140,
        weightUtilizationPercentage: 8.3,
        totalVolumeFt3: 125.2,
        volumeUtilizationPercentage: 12.5,
        boxCount: 30,
        palletCount: 2,
        usedSlots: 2,
        maxSlots: 8,
        assignedBoxes: [boxes[4]],
        axleReport: {
          cargoWeightLbs: 1140,
          palletTareLbs: 110,
          totalLoadLbs: 1250,
          grossWeightLbs: 11750,
          maxGrossLbs: 26000,
          cogXIn: 48,
          cogXPct: 22.2,
          cogZIn: 46,
          cogZPct: 50.0,
          cogYIn: 20.0,
          axles: [
            { name: 'Steer Axle', loadLbs: 5400, limitLbs: 10000, pct: 54.0, status: 'PASS' },
            { name: 'Drive Axle', loadLbs: 6350, limitLbs: 19000, pct: 33.4, status: 'PASS' }
          ],
          overallStatus: 'PASS',
          violations: [],
          balanced: true
        },
        lifoReport: { status: 'VERIFIED', inversions: [] },
        hazmatReport: {
          totalHazmatLbs: 1140,
          placardRequired: true,
          placardClasses: ['Class 3 Flammable'],
          tunnelRestricted: true,
          conflicts: [],
          separationRequired: false,
          summary: '1,140 lbs Class 3 Flammable (>= 1,001 lb DOT placard required)'
        },
        packing: {
          reeferBulkheads: [],
          palletBases: [
            { index: 1, x: 0, z: 6, l: 48, w: 40, h: 6.0, palletType: 'Hazmat Containment Pallet', stopNumber: 1 },
            { index: 2, x: 0, z: 46, l: 48, w: 40, h: 6.0, palletType: 'Hazmat Containment Pallet', stopNumber: 1 }
          ],
          palletManifest: [
            {
              palletIndex: 1, palletType: 'Hazmat Containment Pallet', zone: 'Rear-Isolated',
              stopNumber: 1, tempZone: 'ambient', cargoWeightLbs: 570, tareWeightLbs: 55, grossWeightLbs: 625,
              totalH: 20.0, hasFlammable: true, hazmatClasses: ['Class 3 Flammable'],
              items: [{ name: 'Industrial Paint Thinner', qty: 15 }]
            },
            {
              palletIndex: 2, palletType: 'Hazmat Containment Pallet', zone: 'Rear-Isolated',
              stopNumber: 1, tempZone: 'ambient', cargoWeightLbs: 570, tareWeightLbs: 55, grossWeightLbs: 625,
              totalH: 20.0, hasFlammable: true, hazmatClasses: ['Class 3 Flammable'],
              items: [{ name: 'Industrial Paint Thinner', qty: 15 }]
            }
          ],
          placements: []
        }
      }
    ],
    safetyAlerts: ['DOT Placard Required on Medium Duty Truck #1 (Class 3 Flammable, 1,140 lbs)'],
    planAnalysis: ['2-truck dispatch isolates Class 3 Flammable from refrigerated food.'],
    economicAnalysis: ['Total estimated cost $3,312.50 over 250 miles.'],
    recommendations: ['Confirm Class 3 highway bypass routing prior to departure.']
  };

  const state = {
    orderId: 'BOL-TEST-9001',
    routeMiles: 250,
    rules: { routeOrder: 'LIFO', segregateHazmat: true, protectFragile: true, heavyFloor: true },
    boxes
  };

  return { result, state };
}

test('exportPlanAsWmsJson exports full dispatch manifest & round-trips cleanly through parseWmsJsonText', () => {
  const { result, state } = buildRichPlanFixture();
  const exportedStr = exportPlanAsWmsJson(result, state);
  const exportedObj = JSON.parse(exportedStr);

  assert.equal(exportedObj.schemaVersion, '2.0');
  assert.equal(exportedObj.orderId, 'BOL-TEST-9001');
  assert.equal(exportedObj.routeMiles, 250);
  assert.equal(exportedObj.routeOrder, 'LIFO');
  assert.equal(exportedObj.summary.totalDispatchCostUsd, 3312.50);
  assert.equal(exportedObj.summary.dotPlacardRequired, true);
  assert.equal(exportedObj.summary.tunnelRestricted, true);
  assert.equal(exportedObj.trucks.length, 2);

  // Verify loading sequence sorted strictly front (x=24) -> rear (x=168) on Truck #1
  const t1Seq = exportedObj.trucks[0].loadingSequence;
  assert.deepEqual(t1Seq.map(s => s.palletIndex), [1, 2, 3, 4]);
  assert.deepEqual(t1Seq.map(s => s.xIn), [24, 72, 120, 168]);
  assert.equal(t1Seq[0].grossPalletWeightLbs, 558);

  // Round-trip exported JSON back through parseWmsJsonText
  const reimported = parseWmsJsonText(exportedStr);
  assert.equal(reimported.errors.length, 0, `Round-trip errors: ${reimported.errors.join('; ')}`);
  assert.equal(reimported.meta.orderId, 'BOL-TEST-9001');
  assert.equal(reimported.meta.routeMiles, 250);
  assert.equal(reimported.meta.routeOrder, 'LIFO');
  assert.equal(reimported.items.length, 5);
  assert.equal(reimported.items[4].hazmatClass, 'Class 3 Flammable');
});

// ----------------------------------------------------------------------------
// 5. Printable PDF Load Sheet & Bill of Lading (HTML + SVG + Axle + LIFO + DOT)
// ----------------------------------------------------------------------------
test('buildLoadSheetHtml generates crisp self-contained BOL with SVG deck map, CoG, axles, LIFO order, & DOT banner', () => {
  const { result, state } = buildRichPlanFixture();
  const html = buildLoadSheetHtml(result, state);

  // Self-contained print CSS with zero external network assets
  assert.ok(html.startsWith('<!DOCTYPE html>'), 'Must start with DOCTYPE');
  assert.ok(html.includes('@media print'), 'Missing @media print');
  assert.ok(html.includes('@page') && html.includes('margin: 12mm'), 'Missing @page { margin: 12mm }');
  assert.ok(!/https?:\/\//i.test(html), 'Must contain zero external network URLs');
  assert.ok(!/<link\b/i.test(html), 'Must not include external <link> stylesheets');
  assert.ok(!/<script\b/i.test(html), 'Must not include unescaped <script> tags');

  // HTML escaping check for `<Test>` in SKU name
  assert.ok(html.includes('Electronics &lt;Test&gt; Cartons'), 'Must HTML-escape SKU names');

  // BOL summary checks: internal costs & score hidden by default
  assert.ok(html.includes('BOL-TEST-9001'), 'Missing BOL/Plan ID');
  assert.ok(!html.includes('$3,312.50'), 'Default BOL must hide internal total dispatch cost');
  assert.ok(!html.includes('$2,245.00'), 'Default BOL must hide internal per-truck trip cost');
  assert.ok(html.includes('250 miles') || html.includes('250 mi'), 'Missing route distance');
  assert.ok(html.includes('Curb 35,000 + Cargo 2,572 + Tare 186 = GVW 37,758 / 80,000 lbs'), 'Missing GVW equation in CoG strip');
  assert.ok(html.includes('Shipper') && html.includes('Consignee') && html.includes('Equipment'), 'Missing BOL party/equipment headers');
  assert.ok(html.includes('Tractor / Truck #') && html.includes('Prepaid'), 'Missing BOL carrier/equipment fields');
  assert.ok(!/UTC\b/.test(html), 'BOL timestamp should format in local timezone instead of raw UTC');

  // Optional internal cost toggle reveals dispatch economics & score
  const htmlWithCost = buildLoadSheetHtml(result, state, { includeInternalCost: true });
  assert.ok(htmlWithCost.includes('$3,312.50'), 'includeInternalCost:true should show total dispatch cost');
  assert.ok(htmlWithCost.includes('$2,245.00'), 'includeInternalCost:true should show truck trip cost');
  assert.ok(!html.includes('88/100'), 'Default BOL must hide internal optimization score');
  assert.ok(htmlWithCost.includes('88/100'), 'includeInternalCost:true should show internal score');

  // Prominent DOT Placard / Hazmat / Emergency Phone / UN# + PG banner
  assert.ok(html.includes('DOT PLACARD REQUIRED'), 'Missing DOT placard banner');
  assert.ok(html.includes('TUNNEL &amp; BRIDGE RESTRICTION'), 'Missing tunnel restriction callout');
  assert.ok(html.includes('Class 3 Flammable'), 'Missing hazard class in DOT banner');
  assert.ok(html.includes('CHEMTREC 1-800-424-9300'), 'Missing 24-Hr Emergency Response Phone');
  assert.ok(html.includes('UN1263, Paint Related Material, Class 3, PG II'), 'Missing UN# and Packing Group shipping description');
  assert.ok(html.includes('&gt;= 1,001 lb') || html.includes('>= 1,001 lb'), 'Missing >= 1,001 lb DOT threshold comparison');

  // Page break after truck #1 ONLY
  assert.ok(html.includes('page-break-before: always'), 'Missing page-break-before: always');
  assert.ok(html.includes('class="truck-sheet " data-truck-index="1"'), 'Truck #1 should NOT page-break before');
  assert.ok(html.includes('class="truck-sheet truck-page-break" data-truck-index="2"'), 'Truck #2 MUST have page-break-before');

  // Truck header clearances, LIFO badge, Reefer temp summary
  assert.match(html, /Door 94("|&quot;)/, 'Missing rear-door clearance');
  assert.ok(html.includes('LIFO VERIFIED'), 'Missing LIFO status badge');
  assert.ok(html.includes('Frozen (-10°F)') && html.includes('Chilled (36°F)'), 'Missing Reefer temp zone summary');

  // Axle weight table & CoG
  assert.ok(html.includes('Steer Axle') && html.includes('Drive Tandem') && html.includes('Trailer Tandem'));
  assert.ok(html.includes('11,120 lbs') && html.includes('12,000 lbs'));
  assert.ok(html.includes('92.7%') && html.includes('WARN') && html.includes('PASS'));
  assert.ok(html.includes('23.3% L'), 'Missing CoG longitudinal %');

  // 2D Overhead SVG Deck Map: Front Bulkhead, Rear Doors, Reefer Unit, Bulkheads, Pallet colors, P#/S#, CoG crosshair
  assert.ok(html.includes('<svg class="deck-svg"'), 'Missing SVG deck map');
  assert.ok(html.includes('FRONT BULKHEAD (x=0)'), 'Missing Front Bulkhead label');
  assert.ok(html.includes('REAR DOORS (x=612")'), 'Missing Rear Doors label');
  assert.ok(html.includes('REEFER UNIT'), 'Missing Reefer Unit in SVG');
  assert.ok(html.includes('FROZEN | CHILLED') && html.includes('CHILLED | AMBIENT'), 'Missing Multi-Temp Bulkheads in SVG');
  assert.ok(html.includes('#c4955c'), 'Missing Wood pallet color #c4955c');
  assert.ok(html.includes('#78563c') && html.includes('#f59e0b'), 'Missing Heavy Skid color #78563c + amber border');
  assert.ok(html.includes('#facc15') && html.includes('#dc2626'), 'Missing Hazmat color #facc15 + red border');
  assert.ok(html.includes('#2563eb') && html.includes('#22d3ee'), 'Missing Cold Plastic color #2563eb + cyan border');
  assert.ok(html.includes('>P1<') && html.includes('>S3<'), 'Missing Pallet # and Stop # labels in SVG');
  assert.ok(html.includes('class="svg-cog-marker"') && html.includes('CoG 23%'), 'Missing red CoG crosshair marker');

  // Step-by-Step Dock Loading Order Table: STRICT Front (P1, x=24) -> P2 (x=72) -> P3 (x=120) -> Rear (P4, x=168)
  const t1TableStart = html.indexOf('data-truck-index="1"');
  const t2TableStart = html.indexOf('data-truck-index="2"');
  const t1Html = html.slice(t1TableStart, t2TableStart);
  const idxP1 = t1Html.indexOf('<td>Forward-Insulated</td>');
  const idxHeavy = t1Html.indexOf('<td>Heavy-Duty Skid</td>');
  const idxWood = t1Html.indexOf('<td>Standard 48×40 Wood</td>');
  assert.ok(idxP1 > 0 && idxHeavy > idxP1 && idxWood > idxHeavy, 'Loading table must be sorted strictly Front (x=0) -> Rear (x=L)');
  assert.ok(t1Html.includes('&#9744;'), 'Missing Forklift Sign-Off checkbox');
});

test('buildLoadSheetHtml handles non-placardable <1,001 lb hazmat & Flatbed Open Deck label & slot limiting factor', () => {
  const { result, state } = buildRichPlanFixture();
  const slotResult = {
    ...result,
    shipmentSummary: {
      ...result.shipmentSummary,
      limitingFactor: 'Slot',
      limitingFactorLabel: 'Floor / Slot-Limited (8/8)'
    },
    utilization: [
      {
        ...result.utilization[0],
        truckSpec: { ...result.utilization[0].truckSpec, name: 'Flatbed Truck', style: 'flatbed', rearDoorHeightIn: 102, clearanceLabel: 'Open Deck · 102" H', isReefer: false },
        hazmatReport: {
          ...result.utilization[0].hazmatReport,
          placardRequired: false,
          totalHazmatLbs: 480
        }
      }
    ]
  };
  const html = buildLoadSheetHtml(slotResult, state);
  assert.match(html, /Open Deck · 102("|&quot;) H/, 'Flatbed BOL must display Open Deck · 102" H');
  assert.ok(html.includes('Floor / Slot-Limited (8/8)'), 'BOL must sync Floor / Slot-Limited factor');
  assert.ok(html.includes('< 1,001 lb') || html.includes('&lt; 1,001 lb'), 'Sub-threshold hazmat must show < 1,001 lb comparison');
  assert.ok(html.includes('Placards Not Required'), 'Sub-threshold hazmat must indicate Placards Not Required');
});

test('CSV parser handles Floor-Loaded boolean column round-trip', () => {
  const csv = 'Name,Weight (lbs),Qty,Length (in),Width (in),Height (in),Floor-Loaded\nHeavy Crate,120,2,40,36,24,Yes\n';
  const parsed = parseCsvOrTsvText(csv);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.items[0].floorLoaded, true);
  assert.equal(parsed.items[0].palletType, 'Floor-Loaded (No Pallet)');
});

test('buildLoadSheetHtml omits DOT Hazmat banner on non-hazmat shipment', () => {
  const { result, state } = buildRichPlanFixture();
  const nonHazResult = {
    ...result,
    utilization: [result.utilization[0]],
    trucksNeeded: [{ truckType: "53' Multi-Temp Reefer Trailer", count: 1 }]
  };
  const html = buildLoadSheetHtml(nonHazResult, { ...state, boxes: state.boxes.slice(0, 4) });
  assert.ok(!html.includes('DOT PLACARD REQUIRED'), 'Should not render DOT placard banner for non-hazmat shipment');
  assert.ok(!html.includes('class="truck-sheet truck-page-break"'), 'Single truck sheet should not have page break');
});

// ----------------------------------------------------------------------------
// 6. Browser Download & Printable Window Helpers
// ----------------------------------------------------------------------------
test('openPrintableLoadSheet injects non-printing Print toolbar and handles popup vs download fallback', () => {
  const { result, state } = buildRichPlanFixture();

  // Headless / popup-blocked fallback
  const fallbackRes = openPrintableLoadSheet(result, state);
  assert.equal(fallbackRes.mode, 'download');
  assert.equal(fallbackRes.filename, 'truck-load-sheet.html');
  assert.ok(fallbackRes.html.includes('class="no-print print-toolbar"'));
  assert.ok(fallbackRes.html.includes('Print / Save as PDF'));
  assert.ok(fallbackRes.html.includes('window.print()'));

  // Simulated browser popup window
  let writtenHtml = '';
  let focused = false;
  globalThis.window = {
    open() {
      return {
        closed: false,
        document: {
          open() {},
          write(str) { writtenHtml += str; },
          close() {}
        },
        focus() { focused = true; }
      };
    }
  };
  try {
    const popupRes = openPrintableLoadSheet(result, state);
    assert.equal(popupRes.mode, 'popup');
    assert.equal(focused, true);
    assert.ok(writtenHtml.includes('Print / Save as PDF'));
    assert.ok(writtenHtml.includes('BOL-TEST-9001'));
  } finally {
    delete globalThis.window;
  }

  // downloadSampleCsv & downloadWmsJson run safely in Node without DOM
  assert.ok(downloadSampleCsv().includes('Electronics Cartons'));
  assert.ok(downloadWmsJson(result, state).includes('BOL-TEST-9001'));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed.\n`);
if (failed > 0) {
  process.exit(1);
}
