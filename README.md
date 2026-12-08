# Intelligent Truck Load Optimizer

An interactive, **zero-build, 100% client-side** 3D truck loading, fleet dispatch, and DOT compliance workbench built with **Browser ES Modules**, **Three.js (`0.170.0`)**, and optional **local Llama 3 (Ollama)** intelligence with full deterministic local fallback.

**Developed by:** Sailesh Sitaula  
**Architecture:** Zero-Build Browser ES Modules (`index.html` + `js/logistics-engine.js` + `js/io-exports.js`)  
**3D Rendering:** Three.js `0.170.0` (`WebGLRenderer` + `OrbitControls`) via ES `importmap`  
**Local AI (Optional):** Ollama (`llama3:latest` on `http://localhost:11434`) — **no cloud API keys required**

---

## Executive Summary

Instead of relying on cloud APIs or external build toolchains, the **Intelligent Truck Load Optimizer** executes deterministic 3D pallet packing, multi-truck cost optimization, axle load equilibrium math, and 49 CFR Hazmat compliance completely inside the browser:

- **Zero API keys & offline-ready core:** All packing, routing, axle-weight math, and printable Bill of Lading generation run locally in ES modules without external backend calls.
- **Grounded local AI assistance:** When a local Ollama (`llama3`) instance is running, it classifies unstructured SKU names into physical/hazmat/temperature attributes and writes dispatch insights strictly from pre-computed engine metrics — automatically falling back to deterministic local rules when offline.
- **Interactive 3D Load Workbench:** Inspect multi-truck load plans in Three.js (`3D Orbit`, `Side Profile`, `Top-Down Plan`), click-to-move pallets between deck slots with live axle/CoG/LIFO recalculation, and export dispatch-ready WMS JSON or self-contained HTML/SVG Bills of Lading.

---

## Architecture Overview

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                   Browser Application (index.html)                        │
│  • 2-Stage Workflow UI ("1. Define Shipment"  ↔  "2. 3D Load Plan")       │
│  • Full-width Cargo Table, Fleet Yard & Cost Grid, Route & Rules Panel    │
│  • Three.js 0.170.0 Viewport (OrbitControls, Top-Down P#/S# & Door Signs) │
│  • Interactive Click-to-Move Pallet Override & Dark/Light Studio Theme    │
└───────────────┬─────────────────────────────┬─────────────────────────────┘
                │ imports ES modules          │ optional fetch() to localhost:11434
                ▼                             ▼
┌───────────────────────────────┐   ┌───────────────────────────────────────┐
│  js/logistics-engine.js       │   │  Local Ollama (llama3:latest)         │
│  • SKU Classification Fallback│   │  • Unstructured SKU auto-classification│
│  • 3D Pallet Builder (LIFO)   │   │  • Grounded safety/economic analysis  │
│  • Fleet Cost Optimizer       │   │    (temp: 0.0 + deterministic pass    │
│  • Axle & CoG Static Physics  │   │     short-circuit; falls back to      │
│  • 49 CFR §177.848 / §172.202 │   │     Local Rules if offline)           │
└───────────────┬───────────────┘   └───────────────────────────────────────┘
                │ shared helpers
                ▼
┌───────────────────────────────────────────────────────────────────────────┐
│  js/io-exports.js                                                         │
│  • Robust CSV / TSV / ERP WMS JSON Importer & Sample Template Generator   │
│  • WMS Dispatch Plan JSON Exporter                                        │
│  • Self-Contained Printable HTML/SVG Bill of Lading & Dock Load Sheet     │
│    (0 external assets, local timezone dates, toggleable internal costs)   │
└───────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **UI & Workbench Shell** | `index.html` (Vanilla HTML5 / CSS3 / ES Modules) | Two-stage responsive SPA, localStorage save/load/reset, state orchestration |
| **3D Visualization** | Three.js `0.170.0` (`importmap` CDN ES module + `OrbitControls`) | Real-scale truck bays, trailers, flatbeds, wheel wells, color-coded pallets & top-down overlays |
| **Logistics & Physics Engine** | `js/logistics-engine.js` | Zero-dependency ES module implementing Pillars 1–6 (packing, fleet costing, axle physics, compliance) |
| **Data I/O & Printable BOL** | `js/io-exports.js` | RFC-style CSV/TSV parser, WMS JSON import/export, and standalone print/PDF Bill of Lading generator |
| **Local AI (Optional)** | Ollama HTTP API (`llama3:latest`, `http://localhost:11434`) | SKU classification + grounded dispatch narrative & DOT safety alert validation |
| **Automated Tests** | Node.js built-in ESM (`node:assert/strict`) | `tests/engine.test.mjs` (27 tests) & `tests/io-exports.test.mjs` (14 tests) |

---

## Key Features (Pillars 1–6)

### Stage 1: Define Shipment (`1. Define Shipment`)
- **Full-Width Dynamic Cargo Table:** Configure SKU name, dimensions (`L × W × H` in inches), unit weight (`lbs`), quantity, `Stop #`, `Temp Zone` (`ambient`, `chilled`, `frozen`), `Orientation Lock` (`upright`, `any`, `fixed`), `Max Top-Load (lbs)`, `Max Stack Layers`, and `Hazmat Class`.
- **Smart Constraints UI:** Toggling **`No-Stack`** automatically disables and visually greys out redundant `Top-Load (lbs)` and `Max Layers` inputs.
- **Palletized vs. Floor-Loaded (`No Pallet`):** Each SKU can toggle between automatic palletization (`Standard 48×40 Wood`, `Heavy-Duty Skid`, `Hazmat Containment Pallet`, `Plastic Hygienic Pallet`) and **`Floor-Load` (`0` lb tare, `0"` base height)** for dock-floor stacking.
- **Bulk Manifest Intake:** Import multi-stop manifests via **CSV / TSV** (drag-and-drop file or clipboard paste with flexible header aliases) or **WMS JSON**, or download a starter CSV template.
- **Fleet Yard & Dispatch Economics:** Configure Yard Availability (`Yard Qty`), fixed rate (`$/Truck`), and mileage rate (`$/Mi`) across 6 vehicle types, with live **`Multi-Temp / Reefer` validation warnings** in Section 3 when cold-chain items lack a compatible Reefer unit or insulated bulkhead setup.

### Stage 2: 3D Load Plan (`2. 3D Load Plan`)
- **Three.js 3D Workbench:** Full-viewport 3D canvas with dark/light studio themes and 3 camera presets (`3D Orbit`, `Side Profile`, `Top-Down Plan`). Switching to **`Top-Down Plan`** renders crisp **`P# (S#)`** pallet-and-stop badges directly on cargo plus a **`REAR DOOR`** dock orientation label.
- **Live Manual Override (`Move Pallets`):** Click any loaded pallet in the 3D scene and relocate it to another floor slot to immediately recalculate axle distribution, Center of Gravity (`CoG`), and `LIFO`/`FILO` stop compliance.
- **Centralized Limiting Factor & GVW Equation:** Shared helpers compute **`slotPct` (`usedSlots / maxSlots`) alongside `weightPct` and `volumePct`** (e.g., `Floor / Slot-Limited (8/8)`) and display the unified gross weight breakdown **`Curb X + Cargo Y + Tare Z = GVW W / M lbs`** identically on Page 2 and the printed Bill of Lading.
- **Persistent Plan Controls:** Top header actions (`Save Plan`, `Load Saved`, `Reset`, `Light/Dark Mode`) persist shipments and fleet rules in `localStorage`.

---

## Fleet & Pallet Specifications

### Supported Fleet Vehicles (`AVAILABLE_TRUCKS` in `js/logistics-engine.js`)

| Vehicle Name | Payload Cap | Volume Cap | Interior Deck (`L × W × H`) | Clearance Label | Yard Default | Rates (`$/Truck` · `$/Mi`) | Special Features |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Small Box Truck** | 7,500 lbs | 500 ft³ | `144" × 84" × 72"` | `Door 68"` | 4 | `$320` · `$1.85/mi` | Wheel well obstructions (`x=90"–126"`) |
| **Medium Duty Truck** | 15,000 lbs | 1,000 ft³ | `216" × 92" × 87"` | `Door 82"` | 3 | `$480` · `$2.35/mi` | Standard regional dry box (`8` pallet slots) |
| **Refrigerated Box Truck (Reefer)** | 14,000 lbs | 850 ft³ | `204" × 88" × 82"` | `Door 77"` | 2 | `$640` · `$2.95/mi` | `16"` front reefer unit, Multi-Temp bulkheads |
| **Heavy Duty Semi-Trailer** | 45,000 lbs | 2,800 ft³ | `636" × 98" × 106"` | `Door 100"` | 4 | `$950` · `$3.40/mi` | 3-axle DOT Bridge tracking (`Steer/Drive/Trailer`) |
| **53' Multi-Temp Reefer Trailer** | 43,000 lbs | 2,550 ft³ | `612" × 94" × 100"` | `Door 94"` | 2 | `$1,220` · `$4.10/mi` | `24"` nose reefer unit, Frozen/Chilled/Ambient zones |
| **Flatbed Truck** | 48,000 lbs | 2,500 ft³ | `576" × 102" × 74"` | `Open Deck · 102" H` | 2 | `$1,050` · `$3.65/mi` | Blocks cold, fragile, hazmat & un-tarped cartons |

### Pallet & Floor-Load Standards (`PALLET_SPECS` in `js/logistics-engine.js`)

| Pallet Type | Tare Weight | Base Height | Footprint | Color Coding | Primary Role |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **Standard 48×40 Wood** | 45 lbs | 5.5" | `48" × 40"` | Tan (`#c4955c`) | General dry goods |
| **Heavy-Duty Skid** | 65 lbs | 6.0" | `48" × 40"` | Brown (`#78563c`) | Heavy machinery (`>= 150 lbs` unit weight) & oversized cargo |
| **Hazmat Containment Pallet** | 55 lbs | 6.0" | `48" × 40"` | Yellow (`#facc15`) | Spill-bunded rear-isolated dangerous goods |
| **Plastic Hygienic Pallet** | 38 lbs | 5.5" | `48" × 40"` | Blue (`#2563eb`) | Washable forward-insulated chilled / frozen food & pharma |
| **Floor-Loaded (No Pallet)** | 0 lbs | 0.0" | `48" × 40"` | Slate (`#64748b`) | Full `60"` stack envelope with zero pallet tare overhead |

---

## DOT Compliance, Hazmat Rules & Printable Bill of Lading

- **Axle Equilibrium & CoG:** Computes real-time Steer, Drive, and Trailer Tandem axle reactions against DOT bridge limits (`12,000 / 34,000 / 34,000 / 80,000 lbs` on semis) and automatically shifts heavy cargo rearward when safe without breaking `LIFO`/`FILO` stop ordering.
- **49 CFR §177.848 Hazmat Segregation:** Enforces cross-class compatibility (e.g., separating `Class 3 Flammable` from `Class 5.1 Oxidizer` onto distinct yard trucks when multiple trucks are available, and flagging unavoidable conflicts).
- **49 CFR §172.202 Shipping Papers & Thresholds:** Evaluates `>= 1,001 lb` Table 2 placard thresholds vs. `< 1,001 lb` (`Placards Not Required`), Table 1 any-quantity rules (`Class 2.1`, `Class 6.1`), UN/NA numbers & Packing Groups (e.g., `UN1263, Paint Related Material, Class 3, PG II`), and displays `CHEMTREC 1-800-424-9300` 24-hour emergency response contact details.
- **Self-Contained Printable HTML/SVG BOL:** `buildLoadSheetHtml` generates a zero-dependency print view featuring:
  - 3-column **Shipper / Carrier / Freight Terms** (`Prepaid`, `Collect`, `3rd Party`), **Consignee / Stop Addresses**, and **Equipment / Tractor # / Seal #** blocks
  - Local timezone formatting (`Intl.DateTimeFormat`)
  - Overhead **2D SVG deck map** with pallet IDs, bulkhead partitions, and CoG crosshair
  - Front-to-rear forklift sign-off sequence table
  - **Privacy guard:** Internal dispatch costs (`$`) and internal optimization scores (`/100`) are **hidden by default** on the BOL unless the **`Include Internal Cost`** checkbox is enabled (`{ includeInternalCost: true }`).

---

## Grounded Local Llama 3 Integration (Ollama)

- **Endpoint & Model:** Connects directly from the browser to `http://localhost:11434/api/chat` using `llama3:latest` (`11434` CORS must allow browser origin).
- **Two AI Capabilities:**
  1. **SKU Classification:** Infers estimated dimensions, category, stackability, fragility, temperature zone, hazmat class, and pallet recommendation from just a product name and unit weight (`normalizeClassification`).
  2. **Grounded Dispatch & Safety Insights:** Passes pre-computed JSON metrics (`costPerMile`, `weightPct`, `volumePct`, `slotPct`, `hazmatLbs`, `placardsRequired`) so Llama 3 never fabricates ratios or `?` placeholders. Uses `temperature: 0.0` safety grounding (`buildGroundedSafetyFacts`) and deterministically short-circuits to a green compliance pass card when zero DOT/axle/temp/placard/LIFO violations exist.
- **Lifecycle Controls:** Automatically cancels in-flight requests via request tokens and re-triggers clean analysis on `Re-Optimize`, `Load Saved`, and `Reset`.

---

## Quick Start (Run Locally)

Because the app uses native browser ES modules (`<script type="module">` importing `./js/logistics-engine.js` and `./js/io-exports.js`), serve the folder over HTTP rather than opening via `file://`:

### 1. Start a Local Static Server
```powershell
# Using Python (from project root)
python -m http.server 4173
```
Or with Node.js:
```bash
npx serve -l 4173 .
```
Then open **`http://localhost:4173/index.html`** in your browser.

### 2. Optional: Enable Local Llama 3 via Ollama
Install [Ollama](https://ollama.com/), pull `llama3`, and start the daemon with `OLLAMA_ORIGINS="*"` so browser requests on `localhost:4173` are permitted:

**Windows PowerShell:**
```powershell
ollama pull llama3
$env:OLLAMA_ORIGINS="*"; ollama serve
```

**macOS / Linux:**
```bash
ollama pull llama3
OLLAMA_ORIGINS="*" ollama serve
```

*(If Ollama is not running, the header badge displays `Llama 3 · Offline (Local Rules)` and all features continue operating deterministically.)*

---

## Repository Structure

```text
trucking-problem/
├── index.html                 # Active 2-stage Studio UI, Three.js 3D viewport & Ollama orchestration
├── js/
│   ├── logistics-engine.js    # Core ES module: pallet packing, fleet optimizer, axle/CoG & 49 CFR compliance
│   └── io-exports.js          # ES module: CSV/TSV/WMS JSON parser, exporter & self-contained HTML/SVG BOL
├── tests/
│   ├── engine.test.mjs        # 27 automated unit/integration tests for js/logistics-engine.js
│   └── io-exports.test.mjs    # 14 automated unit/integration tests for js/io-exports.js
└── README.md                  # Project architecture & usage guide
```

> **Note on legacy files:** Root-level TypeScript/Vite prototype files from the initial React + Gemini exploration (`App.tsx`, `constants.ts`, `types.ts`, `index.tsx`, `package.json`, `tsconfig.json`, `vite.config.ts`, `components/`, `services/`, `src/`) remain in the repository for reference and are not used by the active `index.html` ES-module application.

---

## Automated Verification & Testing

Run the full Node.js ESM test suite (requires Node.js 18+ with zero third-party test packages):

```powershell
node tests/engine.test.mjs
node tests/io-exports.test.mjs
```

Or run syntax verification on both modules:

```powershell
node --check js/logistics-engine.js
node --check js/io-exports.js
```

### Current Test Coverage
- **`tests/engine.test.mjs` (27 tests):** Verifies all exported symbols, `PALLET_SPECS` tare/height constants (`0` tare/height for `Floor-Loaded`), static axle equilibrium and automatic rearward balancing, `LIFO`/`FILO` stop sequencing and manual move recalculation, 3-axis orientation locks & `maxTopLoadLbs`/`maxStackLayers` enforcement, multi-temp Reefer selection & validation warnings, Flatbed `Open Deck · 102" H` clearance & cargo exclusions, `Floor / Slot-Limited` factor comparisons, 49 CFR §177.848 truck splitting, `formatGvwEquation`, `getHazmatShippingDescription`, and `buildGroundedSafetyFacts`.
- **`tests/io-exports.test.mjs` (14 tests):** Verifies CSV/TSV quoting/BOM/dimension warnings, Floor-Loaded CSV column round-trip, WMS JSON export/re-import parity, self-contained BOL security checks (no `<script>` tags or external URLs), default suppression vs. `{ includeInternalCost: true }` toggle, Shipper/Consignee/Equipment blocks, `< / >= 1,001 lb` threshold & `CHEMTREC` / `UN1263` formatting, local timestamps, and overhead SVG deck rendering.
