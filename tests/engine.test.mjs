import assert from 'node:assert/strict';
import * as engine from '../js/logistics-engine.js';

const {
  IN3_PER_FT3, PALLET_L, PALLET_W, PALLET_H, SCALE, BOX_PALETTE,
  PALLET_TYPES, PALLET_SPECS, PALLET_ZONES, HAZMAT_CLASSES, TEMP_ZONES,
  ORIENTATION_MODES, AVAILABLE_TRUCKS, STARTER_BOXES,
  createBoxItem, classifyProductLocalFallback, normalizeClassification,
  getTruckFloorMetrics, checkHazmatCompatibility, evaluateTruckHazmat,
  calculateAxleLoadsAndCoG, checkLifoSequence, buildShipmentPallets,
  layoutPalletsOnTruck, recalculateTruckAfterManualMove, runOptimization,
  getTruckClearanceLabel, isPalletBlockedOnFlatbed, validateTempAndReeferCompliance,
  computeLimitingFactor, formatGvwEquation, getHazmatShippingDescription,
  buildGroundedSafetyFacts
} = engine;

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

console.log('\n=== Logistics Engine Test Suite (Pillars 1–6) ===\n');

// ---------------------------------------------------------------------------
// 0. Exact Exports & Catalog Verification
// ---------------------------------------------------------------------------
test('0.1 All 26 required exports exist on js/logistics-engine.js', () => {
  const required = [
    'IN3_PER_FT3', 'PALLET_L', 'PALLET_W', 'PALLET_H', 'SCALE', 'BOX_PALETTE',
    'PALLET_TYPES', 'PALLET_SPECS', 'PALLET_ZONES', 'HAZMAT_CLASSES', 'TEMP_ZONES',
    'ORIENTATION_MODES', 'AVAILABLE_TRUCKS', 'STARTER_BOXES',
    'createBoxItem', 'classifyProductLocalFallback', 'normalizeClassification',
    'getTruckFloorMetrics', 'checkHazmatCompatibility', 'evaluateTruckHazmat',
    'calculateAxleLoadsAndCoG', 'checkLifoSequence', 'buildShipmentPallets',
    'layoutPalletsOnTruck', 'recalculateTruckAfterManualMove', 'runOptimization'
  ];
  for (const sym of required) {
    assert.notEqual(engine[sym], undefined, `Missing export: ${sym}`);
  }
  assert.equal(AVAILABLE_TRUCKS.length, 6, 'Expected 6 trucks in AVAILABLE_TRUCKS');
  assert.equal(HAZMAT_CLASSES.length, 8, 'Expected 8 HAZMAT_CLASSES entries (including empty)');
  assert.deepEqual(TEMP_ZONES, ['ambient', 'chilled', 'frozen']);
  assert.deepEqual(ORIENTATION_MODES, ['upright', 'any', 'fixed']);
});

test('0.2 PALLET_SPECS tare weights & heights and Truck obstructions match spec', () => {
  assert.equal(PALLET_SPECS['Standard 48×40 Wood'].tareWeightLbs, 45);
  assert.equal(PALLET_SPECS['Standard 48×40 Wood'].heightIn, 5.5);
  assert.equal(PALLET_SPECS['Heavy-Duty Skid'].tareWeightLbs, 65);
  assert.equal(PALLET_SPECS['Heavy-Duty Skid'].heightIn, 6.0);
  assert.equal(PALLET_SPECS['Hazmat Containment Pallet'].tareWeightLbs, 55);
  assert.equal(PALLET_SPECS['Hazmat Containment Pallet'].heightIn, 6.0);
  assert.equal(PALLET_SPECS['Plastic Hygienic Pallet'].tareWeightLbs, 38);
  assert.equal(PALLET_SPECS['Plastic Hygienic Pallet'].heightIn, 5.5);

  const smallBox = AVAILABLE_TRUCKS.find(t => t.name === 'Small Box Truck');
  assert.ok(smallBox.wheelWells.length > 0, 'Small Box Truck must expose wheelWells metadata');
  assert.ok(smallBox.rearDoorHeightIn < smallBox.heightIn, 'Rear door height must be shorter than interior');

  const reeferBox = AVAILABLE_TRUCKS.find(t => t.name === 'Refrigerated Box Truck (Reefer)');
  assert.equal(reeferBox.isReefer, true);
  assert.equal(reeferBox.multiTemp, true);
  assert.equal(reeferBox.reeferUnitDepthIn, 16);
  assert.equal(reeferBox.rearDoorHeightIn, 77);
  const fmReeferBox = getTruckFloorMetrics(reeferBox);
  assert.equal(fmReeferBox.usableStartXIn, 16);
  assert.equal(fmReeferBox.maxSlots, 6);

  const reefer53 = AVAILABLE_TRUCKS.find(t => t.name === "53' Multi-Temp Reefer Trailer");
  assert.equal(reefer53.isReefer, true);
  assert.equal(reefer53.reeferUnitDepthIn, 24);
  assert.equal(reefer53.rearDoorHeightIn, 94);
  const fmReefer53 = getTruckFloorMetrics(reefer53);
  assert.equal(fmReefer53.usableStartXIn, 24);
  assert.equal(fmReefer53.maxSlots, 24);
});

// ---------------------------------------------------------------------------
// 1. Pillar 1 — Axle Weight Distribution & CoG
// ---------------------------------------------------------------------------
test('1.1 Exact static equilibrium & tare weight on 3-axle Heavy Duty Semi-Trailer', () => {
  const semi = AVAILABLE_TRUCKS.find(t => t.name === 'Heavy Duty Semi-Trailer');
  const box = createBoxItem({ name: 'Steel Coils', length: 40, width: 36, height: 24, weight: 5000, count: 4, stackable: false });
  // Place 4 pallets centered around mid-trailer (x = 240, 288)
  const palletBases = [
    { index: 1, x: 240, z: 9, l: 48, w: 40, h: 6.0, palletType: 'Heavy-Duty Skid', tareWeightLbs: 65 },
    { index: 2, x: 240, z: 49, l: 48, w: 40, h: 6.0, palletType: 'Heavy-Duty Skid', tareWeightLbs: 65 },
    { index: 3, x: 288, z: 9, l: 48, w: 40, h: 6.0, palletType: 'Heavy-Duty Skid', tareWeightLbs: 65 },
    { index: 4, x: 288, z: 49, l: 48, w: 40, h: 6.0, palletType: 'Heavy-Duty Skid', tareWeightLbs: 65 }
  ];
  const placements = palletBases.map(pb => ({
    box, x: pb.x + 4, y: 6, z: pb.z + 2, l: 40, w: 36, h: 24, palletIndex: pb.index
  }));

  const report = calculateAxleLoadsAndCoG(semi, placements, palletBases);
  assert.equal(report.cargoWeightLbs, 20000);
  assert.equal(report.palletTareLbs, 260);
  assert.equal(report.totalLoadLbs, 20260);
  assert.equal(report.grossWeightLbs, 34000 + 20260);
  assert.equal(report.axles.length, 3);

  const sumAxles = report.axles.reduce((s, a) => s + a.loadLbs, 0);
  assert.ok(Math.abs(sumAxles - report.grossWeightLbs) <= 3, `Static force conservation violated: ${sumAxles} vs ${report.grossWeightLbs}`);
  assert.equal(report.overallStatus, 'PASS');
  assert.equal(report.balanced, true);
  assert.ok(Math.abs(report.cogXIn - 288) < 0.5, `Expected CoG X ~288", got ${report.cogXIn}`);
  assert.ok(Math.abs(report.lateralOffsetIn) < 0.5, `Expected centered lateral CoG, got ${report.lateralOffsetIn}`);
});

test('1.2 Heavy front load triggers automatic axle-overload balancing rearward (preserving Stop order)', () => {
  const semi = AVAILABLE_TRUCKS.find(t => t.name === 'Heavy Duty Semi-Trailer');
  // 26,000 lbs of heavy machinery across 6 pallets -> if jammed at front bulkhead (rows 0..2), Drive Tandem exceeds 34,000 lbs!
  const boxes = [
    createBoxItem({ name: 'CNC Press', length: 42, width: 36, height: 30, weight: 4300, count: 6, stackable: false, stopNumber: 2 }),
    createBoxItem({ name: 'Light Parts', length: 24, width: 20, height: 18, weight: 25, count: 4, stackable: true, stopNumber: 1 })
  ];
  const pallets = buildShipmentPallets(boxes, { routeOrder: 'LIFO', heavyFloor: true });
  const packing = layoutPalletsOnTruck(semi, pallets, { routeOrder: 'LIFO', heavyFloor: true });

  assert.equal(packing.axleBalancedAdjusted, true, 'Expected front-axle overload balancing pass to engage');
  assert.equal(packing.axleReport.overallStatus, 'PASS', `Expected PASS after balancing, got ${packing.axleReport.overallStatus}: ${packing.axleReport.violations.join('; ')}`);
  assert.equal(packing.lifoReport.status, 'VERIFIED', 'Axle balancing must preserve Stop LIFO order');
  assert.ok(packing.palletBases[0].x > 0, 'Front-most pallet should have shifted rearward off bulkhead to relieve Drive/Steer axles');
});

test('1.3 Gross / axle overload detects VIOLATION cleanly', () => {
  const smallBox = AVAILABLE_TRUCKS.find(t => t.name === 'Small Box Truck');
  const heavyBox = createBoxItem({ name: 'Lead Ingots', length: 40, width: 36, height: 20, weight: 6500, count: 1, stackable: false });
  const palletBases = [{ index: 1, x: 0, z: 22, l: 48, w: 40, h: 6, palletType: 'Heavy-Duty Skid', tareWeightLbs: 65 }];
  const placements = [{ box: heavyBox, x: 4, y: 6, z: 24, l: 40, w: 36, h: 20, palletIndex: 1 }];
  const rep = calculateAxleLoadsAndCoG(smallBox, placements, palletBases);
  assert.equal(rep.overallStatus, 'VIOLATION');
  assert.ok(rep.violations.length > 0, 'Expected Steer axle overload violation');
  assert.ok(rep.axles[0].loadLbs > smallBox.maxSteerLbs, 'Steer axle should exceed 6,500 lbs');
});

// ---------------------------------------------------------------------------
// 2. Pillar 2 — Multi-Stop (LIFO / FILO) Sequencing
// ---------------------------------------------------------------------------
test('2.1 Multi-stop LIFO never mixes stops on one pallet & loads Stop 3 -> Stop 2 -> Stop 1', () => {
  const boxes = [
    createBoxItem({ name: 'Stop 1 Cartons', length: 20, width: 16, height: 14, weight: 20, count: 6, stopNumber: 1 }),
    createBoxItem({ name: 'Stop 2 Cartons', length: 20, width: 16, height: 14, weight: 20, count: 6, stopNumber: 2 }),
    createBoxItem({ name: 'Stop 3 Cartons', length: 20, width: 16, height: 14, weight: 20, count: 6, stopNumber: 3 })
  ];
  const pallets = buildShipmentPallets(boxes, { routeOrder: 'LIFO' });
  assert.ok(pallets.length >= 3, 'Different stops must never be mixed on the same pallet');
  for (const p of pallets) {
    const stopsInPallet = new Set(p.boxList.map(b => b.stopNumber));
    assert.equal(stopsInPallet.size, 1, 'Pallet mixed boxes from multiple stops');
  }

  const semi = AVAILABLE_TRUCKS.find(t => t.name === 'Medium Duty Truck');
  const layout = layoutPalletsOnTruck(semi, pallets, { routeOrder: 'LIFO' });
  assert.equal(layout.lifoReport.status, 'VERIFIED');
  assert.equal(layout.lifoReport.inversions.length, 0);

  const xByStop = new Map();
  for (const pb of layout.palletBases) {
    xByStop.set(pb.stopNumber, pb.x);
  }
  assert.ok(xByStop.get(3) < xByStop.get(2) && xByStop.get(2) < xByStop.get(1),
    `Expected Stop 3 front < Stop 2 mid < Stop 1 rear, got S3=${xByStop.get(3)}, S2=${xByStop.get(2)}, S1=${xByStop.get(1)}`);
});

test('2.2 FILO reverses stop order & checkLifoSequence catches inversions', () => {
  const boxes = [
    createBoxItem({ name: 'Stop 1 Goods', length: 24, width: 20, height: 14, weight: 20, count: 4, stopNumber: 1 }),
    createBoxItem({ name: 'Stop 3 Goods', length: 24, width: 20, height: 14, weight: 20, count: 4, stopNumber: 3 })
  ];
  const pallets = buildShipmentPallets(boxes, { routeOrder: 'FILO' });
  const truck = AVAILABLE_TRUCKS.find(t => t.name === 'Medium Duty Truck');
  const layout = layoutPalletsOnTruck(truck, pallets, { routeOrder: 'FILO' });

  assert.equal(layout.lifoReport.status, 'VERIFIED');
  // Checking a FILO layout against LIFO rules MUST detect an inversion!
  const lifoCheck = checkLifoSequence(layout.palletBases, layout.palletManifest, 'LIFO');
  assert.equal(lifoCheck.status, 'VIOLATION');
  assert.ok(lifoCheck.inversions.length > 0);

  const naCheck = checkLifoSequence(layout.palletBases, layout.palletManifest, 'NONE');
  assert.equal(naCheck.status, 'NA');
});

// ---------------------------------------------------------------------------
// 3. Pillar 3 — Granular Stacking, Pallet Tare & Rear Door Clearance
// ---------------------------------------------------------------------------
test('3.1 orientationLock "any" packs tighter than "upright" and "fixed" prevents rotation', () => {
  const uprightBox = createBoxItem({
    name: 'Tall Narrow Cartons', length: 18, width: 12, height: 32, weight: 15, count: 24,
    stackable: true, orientationLock: 'upright'
  });
  const anyBox = createBoxItem({
    name: 'Tall Narrow Cartons', length: 18, width: 12, height: 32, weight: 15, count: 24,
    stackable: true, orientationLock: 'any'
  });
  const fixedBox = createBoxItem({
    name: 'Directional Box', length: 20, width: 16, height: 12, weight: 15, count: 6,
    stackable: true, orientationLock: 'fixed'
  });

  const palletsUpright = buildShipmentPallets([uprightBox], {});
  const palletsAny = buildShipmentPallets([anyBox], {});
  assert.ok(palletsAny.length < palletsUpright.length,
    `Expected any-axis (${palletsAny.length} pallets) < upright (${palletsUpright.length} pallets)`);

  const palletsFixed = buildShipmentPallets([fixedBox], {});
  for (const p of palletsFixed) {
    for (const lp of p.localPlacements) {
      assert.equal(lp.rotated, false, 'orientationLock="fixed" must never rotate boxes');
      assert.equal(lp.l, 20);
      assert.equal(lp.w, 16);
      assert.equal(lp.h, 12);
    }
  }
});

test('3.2 maxTopLoadLbs and maxStackLayers enforce strict vertical caps + zero floating boxes', () => {
  // 30 lb box, 12" tall -> height alone allows 4 layers (48" + 5.5" = 53.5" <= 60").
  // With maxTopLoadLbs = 50 -> only 1 box (30 lbs) can sit above bottom box -> max 2 layers!
  const loadCapped = createBoxItem({
    name: 'Crush-Limited Cartons', length: 24, width: 20, height: 12, weight: 30, count: 16,
    stackable: true, maxTopLoadLbs: 50
  });
  const palletsLoad = buildShipmentPallets([loadCapped], {});
  for (const p of palletsLoad) {
    const maxLayer = Math.max(...p.localPlacements.map(lp => lp.layer));
    assert.equal(maxLayer, 2, `maxTopLoadLbs=50 on 30lb box must cap at 2 layers, got ${maxLayer}`);
    assert.ok(p.totalH <= PALLET_H + 0.01, `Pallet height ${p.totalH}" exceeded 60" cap`);
  }

  // With maxStackLayers = 3 and 10" tall light boxes -> caps at 3 layers instead of 5
  const layerCapped = createBoxItem({
    name: 'Layer-Limited Cartons', length: 24, width: 20, height: 10, weight: 8, count: 24,
    stackable: true, maxStackLayers: 3
  });
  const palletsLayer = buildShipmentPallets([layerCapped], {});
  for (const p of palletsLayer) {
    const maxLayer = Math.max(...p.localPlacements.map(lp => lp.layer));
    assert.equal(maxLayer, 3, `maxStackLayers=3 must cap at 3 layers, got ${maxLayer}`);
    // Verify zero floating boxes: every placement above y=0 rests exactly on previous layer top
    for (const lp of p.localPlacements) {
      if (lp.localY > 0.01) {
        const supported = p.localPlacements.some(other =>
          Math.abs((other.localY + other.h) - lp.localY) < 0.05 &&
          other.localX < lp.localX + lp.l - 0.01 && other.localX + other.l > lp.localX + 0.01 &&
          other.localZ < lp.localZ + lp.w - 0.01 && other.localZ + other.w > lp.localZ + 0.01
        );
        assert.ok(supported, 'Detected floating box without direct support underneath');
      }
    }
  }
});

test('3.3 Pallet tare height counts against 60" stack cap & rearDoorHeightIn clearance', () => {
  // 55" tall carton + 5.5" wood pallet = 60.5" (> 60" solo tall); 64" tall item + 6" heavy skid = 70" > Small Box 68" rear door!
  const tallMachinery = createBoxItem({
    name: 'Tall Server Rack', length: 40, width: 32, height: 64, weight: 320, count: 1,
    stackable: false, palletType: 'Heavy-Duty Skid'
  });
  const pallets = buildShipmentPallets([tallMachinery], {});
  assert.equal(pallets[0].palletBaseH, 6.0);
  assert.equal(pallets[0].totalH, 70.0, 'Total height must include 6.0" Heavy-Duty Skid tare height');

  // Small Box Truck has interior 72" but rearDoorHeightIn 68" -> must reject 70" pallet!
  const smallBox = AVAILABLE_TRUCKS.find(t => t.name === 'Small Box Truck');
  const smallLayout = layoutPalletsOnTruck(smallBox, pallets, {});
  assert.equal(smallLayout.unpackedCount, 1, '70" pallet must not fit through 68" rear door of Small Box Truck');

  // Medium Duty Truck has rearDoorHeightIn 82" -> clears cleanly!
  const medTruck = AVAILABLE_TRUCKS.find(t => t.name === 'Medium Duty Truck');
  const medLayout = layoutPalletsOnTruck(medTruck, pallets, {});
  assert.equal(medLayout.unpackedCount, 0, '70" pallet should clear 82" rear door of Medium Duty Truck');
  assert.equal(medLayout.palletManifest[0].rearDoorCleared, true);
});

// ---------------------------------------------------------------------------
// 4. Pillar 4 — Fleet Yard Availability, Multi-Temp Reefers & Cost Optimization
// ---------------------------------------------------------------------------
test('4.1 Chilled + Frozen + Ambient selects Multi-Temp Reefer with insulated bulkheads', () => {
  const boxes = [
    createBoxItem({ name: 'Frozen Seafood', length: 20, width: 16, height: 12, weight: 28, count: 12, tempZone: 'frozen', perishable: true }),
    createBoxItem({ name: 'Chilled Dairy', length: 20, width: 16, height: 12, weight: 24, count: 12, tempZone: 'chilled', perishable: true }),
    createBoxItem({ name: 'Dry Pasta', length: 20, width: 16, height: 12, weight: 16, count: 12, tempZone: 'ambient' })
  ];
  const res = runOptimization({ boxes, routeMiles: 150 });
  const reeferTruck = res.utilization.find(u => u.truckSpec.isReefer);
  assert.ok(reeferTruck, 'Expected optimizer to select a Multi-Temp Reefer truck');
  assert.equal(reeferTruck.reeferMismatch, false);
  assert.ok(reeferTruck.reeferBulkheads.length >= 1, 'Expected insulated reeferBulkheads between temp zones');

  // Verify front-to-rear temp ordering: frozen <= chilled <= ambient
  const zoneRank = { frozen: 0, chilled: 1, ambient: 2 };
  const sortedBases = reeferTruck.packing.palletBases.slice().sort((a, b) => a.x - b.x);
  for (let i = 0; i < sortedBases.length - 1; i++) {
    if (sortedBases[i].x < sortedBases[i + 1].x - 1) {
      assert.ok(zoneRank[sortedBases[i].tempZone] <= zoneRank[sortedBases[i + 1].tempZone],
        `Expected Frozen -> Chilled -> Ambient order, got ${sortedBases[i].tempZone} before ${sortedBases[i + 1].tempZone}`);
    }
  }
});

test('4.2 Disabling Reefers emits Reefer Mismatch alert; yard availableQty=0 blocks truck', () => {
  const coldBoxes = [
    createBoxItem({ name: 'Frozen Berries', length: 20, width: 16, height: 12, weight: 22, count: 8, tempZone: 'frozen', perishable: true })
  ];
  const res = runOptimization({
    boxes: coldBoxes,
    fleetConfig: {
      'Refrigerated Box Truck (Reefer)': { availableQty: 0 },
      "53' Multi-Temp Reefer Trailer": { availableQty: 0 },
      'Small Box Truck': { availableQty: 0 }
    }
  });
  assert.equal(res.utilization.some(u => u.truckType === 'Small Box Truck'), false, 'Truck with availableQty=0 must never be selected');
  assert.equal(res.utilization.some(u => u.reeferMismatch), true, 'Expected reeferMismatch=true when no reefers available');
  assert.ok(res.safetyAlerts.some(a => /Reefer Mismatch/i.test(a)), 'Expected Reefer Mismatch safety alert');
});

test('4.3 Dollar cost optimization responds to routeMiles & custom truck rates', () => {
  // 84 cartons of 24×20×16 (12/pallet = 7 pallets, ~2,100 lbs): exceeds Small Box (6 slots), fits 1× Medium Duty (8 slots)
  const sevenPalletBoxes = [
    createBoxItem({ name: 'Retail Cartons', length: 24, width: 20, height: 16, weight: 25, count: 84, stackable: true })
  ];
  const baseline = runOptimization({ boxes: sevenPalletBoxes, routeMiles: 100 });
  assert.equal(baseline.utilization.length, 1);
  assert.equal(baseline.utilization[0].truckType, 'Medium Duty Truck', 'Medium Duty should be cheapest baseline for 7 pallets');
  assert.equal(baseline.totalDispatchCost, Number((480 + 2.35 * 100).toFixed(2)));

  // Custom truck rates: make Medium Duty expensive ($1800) and Small Box cheap ($200 + $1.00/mi) -> optimizer switches to 2× Small Box!
  const rateSwitched = runOptimization({
    boxes: sevenPalletBoxes,
    routeMiles: 100,
    fleetConfig: {
      'Medium Duty Truck': { costPerTruck: 1800, costPerMile: 5.00 },
      'Small Box Truck': { costPerTruck: 200, costPerMile: 1.00 }
    }
  });
  assert.notEqual(rateSwitched.utilization[0].truckType, 'Medium Duty Truck', 'Optimizer should avoid expensive Medium Duty truck');
  assert.ok(rateSwitched.totalDispatchCost < 1000, `Expected cheaper fleet, got $${rateSwitched.totalDispatchCost}`);

  // Route-miles crossover: 9 pallets (108 cartons) -> 2× Small Box ($640 + $3.70/mi) vs 1× Heavy Semi ($950 + $3.40/mi)
  const ninePalletBoxes = [
    createBoxItem({ name: 'Mid-Haul Cartons', length: 24, width: 20, height: 16, weight: 25, count: 108, stackable: true })
  ];
  const shortHaul = runOptimization({
    boxes: ninePalletBoxes,
    routeMiles: 80,
    selectedTruckNames: new Set(['Small Box Truck', 'Heavy Duty Semi-Trailer'])
  });
  const longHaul = runOptimization({
    boxes: ninePalletBoxes,
    routeMiles: 1600,
    selectedTruckNames: new Set(['Small Box Truck', 'Heavy Duty Semi-Trailer'])
  });
  assert.equal(shortHaul.utilization.length, 2, 'Short haul should pick 2× Small Box Trucks ($936 vs $1,222)');
  assert.equal(longHaul.utilization.length, 1, 'Long haul should pick 1× Heavy Duty Semi-Trailer ($6,390 vs $6,560)');
  assert.equal(longHaul.utilization[0].truckType, 'Heavy Duty Semi-Trailer');
});

test('4.4 Yard availableQty cap is never exceeded', () => {
  const boxes = [
    createBoxItem({ name: 'Bulk Goods', length: 24, width: 20, height: 16, weight: 25, count: 108, stackable: true })
  ];
  const res = runOptimization({
    boxes,
    routeMiles: 80,
    selectedTruckNames: new Set(['Small Box Truck', 'Medium Duty Truck']),
    fleetConfig: {
      'Small Box Truck': { availableQty: 1 },
      'Medium Duty Truck': { availableQty: 2 }
    }
  });
  const smallUsed = res.utilization.filter(u => u.truckType === 'Small Box Truck').length;
  assert.ok(smallUsed <= 1, `Small Box Truck usage ${smallUsed} exceeded availableQty=1`);
  assert.equal(res.yardUsage['Small Box Truck'].available, 1);
});

// ---------------------------------------------------------------------------
// 5. Pillar 5 — 49 CFR §177.848 Hazmat Segregation & 1,001 lb Placards
// ---------------------------------------------------------------------------
test('5.1 checkHazmatCompatibility enforces 49 CFR §177.848 rules', () => {
  assert.equal(checkHazmatCompatibility('Class 3 Flammable', 'Class 5.1 Oxidizer'), 'FORBIDDEN');
  assert.equal(checkHazmatCompatibility('Class 2.1 Flammable Gas', 'Class 5.1 Oxidizer'), 'FORBIDDEN');
  assert.equal(checkHazmatCompatibility('Class 3 Flammable', 'Class 8 Corrosive'), 'FORBIDDEN');
  assert.equal(checkHazmatCompatibility('Class 6.1 Poison', 'FOOD'), 'FORBIDDEN');
  assert.equal(checkHazmatCompatibility('Class 6.1 Poison', 'chilled'), 'FORBIDDEN');
  assert.equal(checkHazmatCompatibility('Class 9 Lithium Battery', 'Class 3 Flammable'), 'SEPARATE');
  assert.equal(checkHazmatCompatibility('Class 3 Flammable', 'Class 3 Flammable'), 'OK');
  assert.equal(checkHazmatCompatibility('', 'Class 3 Flammable'), 'OK');
});

test('5.2 Fleet optimizer MUST split Class 3 Flammable and Class 5.1 Oxidizer onto separate trucks', () => {
  const boxes = [
    createBoxItem({ name: 'Paint Thinner', length: 16, width: 12, height: 14, weight: 40, count: 10, hazmatClass: 'Class 3 Flammable', stackable: false }),
    createBoxItem({ name: 'Pool Shock Oxidizer', length: 16, width: 12, height: 14, weight: 40, count: 10, hazmatClass: 'Class 5.1 Oxidizer', stackable: false })
  ];
  const res = runOptimization({ boxes, routeMiles: 120 });
  assert.ok(res.utilization.length >= 2, `Expected >= 2 trucks to separate Class 3 & Class 5.1, got ${res.utilization.length}`);
  for (const u of res.utilization) {
    assert.equal(u.hazmatReport.compliant, true, `Truck ${u.truckInstanceName} has forbidden hazmat co-load!`);
    const has3 = u.hazmatReport.conflicts.length === 0 && u.assignedBoxes.some(b => b.hazmatClass === 'Class 3 Flammable');
    const has51 = u.assignedBoxes.some(b => b.hazmatClass === 'Class 5.1 Oxidizer');
    assert.equal(has3 && has51, false, 'Class 3 and Class 5.1 must NEVER share a truck');
  }
});

test('5.3 evaluateTruckHazmat flags 1,001 lb Table 2 placard & Table 1 any-qty Poison/Gas', () => {
  const under1001 = buildShipmentPallets([
    createBoxItem({ name: 'Solvent Cans', length: 16, width: 12, height: 12, weight: 50, count: 10, hazmatClass: 'Class 3 Flammable', stackable: false })
  ], {});
  const repUnder = evaluateTruckHazmat(under1001);
  assert.equal(repUnder.totalHazmatLbs, 500);
  assert.equal(repUnder.placardRequired, false);
  assert.equal(repUnder.tunnelRestricted, false);

  const over1001 = buildShipmentPallets([
    createBoxItem({ name: 'Solvent Drums', length: 20, width: 20, height: 24, weight: 120, count: 10, hazmatClass: 'Class 3 Flammable', stackable: false })
  ], {});
  const repOver = evaluateTruckHazmat(over1001);
  assert.equal(repOver.totalHazmatLbs, 1200);
  assert.equal(repOver.placardRequired, true);
  assert.equal(repOver.tunnelRestricted, true);
  assert.ok(repOver.placardClasses.includes('Class 3 Flammable'));

  const table1Poison = buildShipmentPallets([
    createBoxItem({ name: 'Industrial Pesticide', length: 14, width: 12, height: 12, weight: 40, count: 2, hazmatClass: 'Class 6.1 Poison', stackable: false })
  ], {});
  const repPoison = evaluateTruckHazmat(table1Poison);
  assert.equal(repPoison.totalHazmatLbs, 80);
  assert.equal(repPoison.placardRequired, true, 'Table 1 Poison requires placard at ANY quantity');
  assert.equal(repPoison.tunnelRestricted, true);
});

// ---------------------------------------------------------------------------
// 6. Pillar 6 — Manual 3D Override (recalculateTruckAfterManualMove)
// ---------------------------------------------------------------------------
test('6.1 recalculateTruckAfterManualMove swaps pallets & live-updates LIFO + Axle CoG', () => {
  const boxes = [
    createBoxItem({ name: 'Stop 1 Heavy', length: 36, width: 28, height: 24, weight: 600, count: 1, stackable: false, stopNumber: 1 }),
    createBoxItem({ name: 'Stop 2 Light', length: 20, width: 16, height: 12, weight: 20, count: 4, stackable: true, stopNumber: 2 }),
    createBoxItem({ name: 'Stop 3 Light', length: 20, width: 16, height: 12, weight: 20, count: 4, stackable: true, stopNumber: 3 })
  ];
  const res = runOptimization({
    boxes,
    selectedTruckNames: new Set(['Medium Duty Truck']),
    rules: { routeOrder: 'LIFO' }
  });
  const truckUtil = res.utilization[0];
  assert.equal(truckUtil.lifoReport.status, 'VERIFIED');
  const cogBefore = truckUtil.axleReport.cogXIn;

  // Find Stop 1 pallet (currently near rear) and move it to front slot (0, 0)
  const stop1Pb = truckUtil.packing.palletBases.find(pb => pb.stopNumber === 1);
  assert.ok(stop1Pb && stop1Pb.x > 0, 'Stop 1 pallet should start behind Stop 3');

  const updated = recalculateTruckAfterManualMove(truckUtil, stop1Pb.index, 0, 0, { routeOrder: 'LIFO' });
  assert.equal(updated.manualOverride, true);
  assert.equal(updated.lifoReport.status, 'VIOLATION', 'Moving Stop 1 to front must trigger LIFO VIOLATION');
  assert.ok(updated.lifoReport.inversions.length > 0);
  assert.ok(updated.axleReport.cogXIn < cogBefore, `Moving heavy Stop 1 forward should shift CoG forward (${updated.axleReport.cogXIn}" < ${cogBefore}")`);
  assert.equal(updated.totalWeight, updated.axleReport.totalLoadLbs);
});

// ---------------------------------------------------------------------------
// 7. Classification Fallback & Llama 3 Normalization
// ---------------------------------------------------------------------------
test('7.1 classifyProductLocalFallback & normalizeClassification handle new Pillar fields', () => {
  const ox = classifyProductLocalFallback({ name: 'Pool Shock Oxidizer Buckets', weight: 35 });
  assert.equal(ox.hazmatClass, 'Class 5.1 Oxidizer');
  assert.equal(ox.palletType, 'Hazmat Containment Pallet');

  const frz = classifyProductLocalFallback({ name: 'Frozen Salmon Fillets', weight: 28 });
  assert.equal(frz.tempZone, 'frozen');
  assert.equal(frz.perishable, true);
  assert.equal(frz.palletType, 'Plastic Hygienic Pallet');

  const norm = normalizeClassification(
    { lengthIn: 22, widthIn: 18, heightIn: 14, tempZone: 'chilled', orientationLock: 'any', maxTopLoadLbs: 140, maxStackLayers: 3 },
    { name: 'Fresh Yogurt Cases', weight: 20 }
  );
  assert.equal(norm.tempZone, 'chilled');
  assert.equal(norm.orientationLock, 'any');
  assert.equal(norm.maxTopLoadLbs, 140);
  assert.equal(norm.maxStackLayers, 3);
});

test('5.4 Single-truck yard fallback flags 49 CFR §177.848 violation when split is impossible', () => {
  const boxes = [
    createBoxItem({ name: 'Paint Thinner', length: 16, width: 12, height: 14, weight: 40, count: 6, hazmatClass: 'Class 3 Flammable', stackable: false }),
    createBoxItem({ name: 'Pool Shock', length: 16, width: 12, height: 14, weight: 40, count: 6, hazmatClass: 'Class 5.1 Oxidizer', stackable: false })
  ];
  const res = runOptimization({
    boxes,
    selectedTruckNames: new Set(['Medium Duty Truck']),
    fleetConfig: { 'Medium Duty Truck': { availableQty: 1 } }
  });
  assert.equal(res.utilization.length, 1);
  assert.equal(res.utilization[0].hazmatReport.compliant, false);
  assert.ok(res.utilization[0].hazmatReport.conflicts.length >= 1);
  assert.ok(res.safetyAlerts.some(a => /49 CFR §177\.848 Violation/i.test(a)));
});

test('7.2 Default STARTER_BOXES optimize cleanly with valid Axle, LIFO & Hazmat reports', () => {
  const res = runOptimization({ boxes: STARTER_BOXES, routeMiles: 150 });
  assert.ok(res.utilization.length >= 1);
  assert.ok(res.totalDispatchCost > 0);
  assert.ok(res.shipmentSummary.totalPalletTareLbs > 0);
  for (const u of res.utilization) {
    assert.equal(u.packing.unpackedCount, 0);
    assert.equal(u.lifoReport.status, 'VERIFIED');
    assert.equal(u.hazmatReport.compliant, true);
    assert.notEqual(u.axleReport.overallStatus, 'VIOLATION');
  }
});

// ---------------------------------------------------------------------------
// 8. Domain & BOL Upgrade Tests (8.1 – 8.6)
// ---------------------------------------------------------------------------
test('8.1 Floor-Loaded (No Pallet) excludes tare weight and pallet height across packing and axle math', () => {
  const floorBox = createBoxItem({
    name: 'Heavy Crates',
    length: 40,
    width: 36,
    height: 20,
    weight: 100,
    count: 2,
    floorLoaded: true,
    stackable: true
  });
  assert.equal(floorBox.floorLoaded, true);
  assert.equal(floorBox.palletType, 'Floor-Loaded (No Pallet)');

  const pallets = buildShipmentPallets([floorBox]);
  assert.equal(pallets.length, 1);
  assert.equal(pallets[0].isFloorLoaded, true);
  assert.equal(pallets[0].tareWeightLbs, 0);
  assert.equal(pallets[0].palletBaseH, 0);
  assert.equal(pallets[0].cargoWeight, 200);
  assert.equal(pallets[0].totalWeight, 200);

  const mediumTruck = AVAILABLE_TRUCKS.find(t => t.name === 'Medium Duty Truck');
  const packed = layoutPalletsOnTruck(mediumTruck, pallets, { routeOrder: 'LIFO' });
  assert.equal(packed.palletBases[0].h, 0);
  assert.equal(packed.palletManifest[0].tareWeightLbs, 0);
  assert.equal(packed.palletManifest[0].isFloorLoaded, true);
  assert.equal(packed.placements[0].y, 0, 'Floor-loaded box must sit flush at y=0');

  const res = runOptimization({
    boxes: [floorBox],
    selectedTruckNames: new Set(['Medium Duty Truck'])
  });
  assert.equal(res.shipmentSummary.totalPalletTareLbs, 0);
  assert.equal(res.shipmentSummary.totalCargoWeightLbs, 200);
  assert.equal(res.utilization[0].axleReport.palletTareLbs, 0);
});

test('8.2 Shared clearance labels & Flatbed weather/chilled/fragile/hazmat exclusions', () => {
  const flatbed = AVAILABLE_TRUCKS.find(t => t.name === 'Flatbed Truck');
  const reefer = AVAILABLE_TRUCKS.find(t => t.name === "53' Multi-Temp Reefer Trailer");
  assert.equal(getTruckClearanceLabel(flatbed), 'Open Deck · 102" H');
  assert.equal(getTruckClearanceLabel(reefer), 'Door 94"');

  const cartonsRes = buildShipmentPallets([
    createBoxItem({ name: 'Electronics Cartons', length: 20, width: 16, height: 14, weight: 30, count: 4 })
  ]);
  const steelRes = buildShipmentPallets([
    createBoxItem({ name: 'Heavy Steel Machinery Beam', length: 44, width: 38, height: 24, weight: 800, count: 1, palletType: 'Heavy-Duty Skid' })
  ]);
  const coldRes = buildShipmentPallets([
    createBoxItem({ name: 'Chilled Dairy', length: 20, width: 16, height: 12, weight: 35, count: 2, tempZone: 'chilled' })
  ]);
  assert.equal(isPalletBlockedOnFlatbed(cartonsRes[0]), true);
  assert.equal(isPalletBlockedOnFlatbed(coldRes[0]), true);
  assert.equal(isPalletBlockedOnFlatbed(steelRes[0]), false);

  const forcedRes = runOptimization({
    boxes: [createBoxItem({ name: 'Fresh Frozen Seafood', length: 20, width: 16, height: 12, weight: 35, count: 2, tempZone: 'frozen' })],
    selectedTruckNames: new Set(['Flatbed Truck'])
  });
  assert.equal(forcedRes.utilization[0].flatbedViolation, true);
  assert.ok(forcedRes.safetyAlerts.some(a => /Flatbed.*Restriction/i.test(a)));
});

test('8.3 validateTempAndReeferCompliance flags chilled/frozen items on non-reefer fleet', () => {
  const mixedBoxes = [
    createBoxItem({ name: 'Frozen Beef', weight: 35, count: 2, tempZone: 'frozen' }),
    createBoxItem({ name: 'Dry Rice', weight: 25, count: 2, tempZone: 'ambient' })
  ];
  const nonReeferCheck = validateTempAndReeferCompliance(mixedBoxes, new Set(['Medium Duty Truck']));
  assert.ok(nonReeferCheck.warnings.some(w => w.severity === 'critical' && /non-reefer|refrigerated|reefer/i.test(w.message)));

  const reeferCheck = validateTempAndReeferCompliance(mixedBoxes, new Set(["53' Multi-Temp Reefer Trailer"]));
  assert.equal(reeferCheck.hasReeferAvailable, true);
  assert.equal(reeferCheck.hasMultiTempAvailable, true);
  assert.equal(reeferCheck.warnings.filter(w => w.severity === 'critical').length, 0);
});

test('8.4 computeLimitingFactor compares slotPct alongside weight & volume (Floor / Slot-Limited 8/8)', () => {
  const lim = computeLimitingFactor({
    weightPct: 17.9,
    volumePct: 15.2,
    usedSlots: 8,
    maxSlots: 8
  });
  assert.equal(lim.factor, 'Floor / Slot');
  assert.equal(lim.key, 'slot');
  assert.equal(lim.label, 'Floor / Slot-Limited (8/8)');

  const starterRes = runOptimization({ boxes: STARTER_BOXES, routeMiles: 150 });
  assert.equal(starterRes.shipmentSummary.limitingFactor, 'Floor / Slot');
  assert.match(starterRes.shipmentSummary.limitingFactorLabel, /^Floor \/ Slot-Limited \(\d+\/\d+\)$/);
});

test('8.5 formatGvwEquation and getHazmatShippingDescription produce canonical DOT strings', () => {
  const gvwStr = formatGvwEquation({
    curbWeightLbs: 34000,
    cargoWeightLbs: 3712,
    palletTareLbs: 296,
    grossWeightLbs: 38008,
    maxGrossLbs: 80000
  });
  assert.equal(gvwStr, 'Curb 34,000 + Cargo 3,712 + Tare 296 = GVW 38,008 / 80,000 lbs');

  const desc = getHazmatShippingDescription({ name: 'Paint Thinner', hazmatClass: 'Class 3 Flammable' });
  assert.equal(desc.unNumber, 'UN1263');
  assert.equal(desc.packingGroup, 'PG II');
  assert.equal(desc.fullDescription, 'UN1263, Paint Related Material, Class 3, PG II');
});

test('8.6 buildGroundedSafetyFacts returns accurate pre-computed DOT metrics', () => {
  const starterRes = runOptimization({ boxes: STARTER_BOXES, routeMiles: 150 });
  const facts = buildGroundedSafetyFacts(starterRes);
  assert.equal(facts.placards_required, false);
  assert.ok(facts.hazmat_total_lbs > 0 && facts.hazmat_total_lbs < 1001);
  assert.equal(facts.hazmat_class_conflicts.length, 0);
  assert.equal(facts.axle_overloads.length, 0);
  assert.equal(facts.temp_zone_violations.length, 0);
  assert.equal(facts.flatbed_restrictions.length, 0);
  assert.equal(facts.lifo_violations.length, 0);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
