# Stage 13.1 — Next-Generation 3D Asset Pipeline & Blender Export Specification

**Project:** Habesha Play (`ሓበሻ ፕለይ`) — Abaga Apps  
**Current Version:** `1.0.0` (protected; unchanged)  
**Engine:** Three.js `r187` (`@types/three ^0.187.0`)  
**Status:** Audit & Technical Proposal Only — **0 GLB binaries installed, 0 KTX2 textures loaded yet**

---

## 1. Existing 3D Codebase Audit (16 files, 8,875 LOC)

| Subsystem | Files | LOC | Current Rendering Method | Replacement Verdict |
|---|---|---:|---|---|
| Core Renderer & Viewport | `ThreeViewport.tsx`, `renderer.ts`, `proceduralTextures.ts`, `ShowcaseStageScene.ts` | 1,208 | WebGL2, ACESFilmic (`1.12`), `RoomEnvironment`, `PCFSoftShadowMap` (1024 HIGH / 512 LOW), 256px procedural `CanvasTexture`s, Enter/Exit 3D scroll lock | **Keep & Extend** — Add `GLTFLoader` + `DRACOLoader` + `KTX2Loader` + `HDRLoader` wrapper with graceful procedural fallback |
| Adult Characters | `HabeshaAvatar3D.ts`, `CharacterPreviewScene.ts` | 777 | Composite procedural `THREE.Group` rigs with idle/walk/combat kinematics & customization | **P0 Replace with GLB** — Rigged adult male/female + shared animation clips |
| Settlement & Journey | `HabeshaSettlementScene.ts`, `HighlandJourneyScene.ts`, `HidmoBuilder3DScene.ts` | 2,774 | Procedural terrain, instanced highland trees/rocks, Hidmo/market/city evolution tiers, Red Sea dhows, clouds | **Hybrid** — Replace hero buildings (Hidmo, Art-Deco, Coffee House, Dhow, Acacia/Baobab) with GLBs; keep terrain heightfield, roads, & instanced groundscatter procedural |
| Economy Activity Scenes | `FarmingWorld3DScene.ts`, `Marketplace3DScene.ts`, `CoffeeHouse3DScene.ts`, `Livestock3DModels.ts` | 2,126 | Procedural crops, stalls, Jebena coffee props, cow/goat/sheep/donkey/chicken rigs | **Selective Replace** — Replace livestock herd & hero Jebena/coffee house props; keep crop rows/stalls lightweight & instanced |
| Traditional Board Games | `Gebeta3DScene.ts`, `Dama3DScene.ts`, `Handay3DScene.ts` | 723 | Procedural carved wood Gebeta board, Dama 8×8 board, Handay stones | **Keep Procedural** — Fast load, crisp tactile shading, zero VRAM overhead |
| Village Wars Combat | `VillageWars3DScene.ts` | 1,269 | 4 Eritrean arenas (`HIGHLAND_STONE`, `MASSAWA_HARBOR`, `ASMARA_PLAZA`, `GASH_SAVANNA`), XZ physics, parries, pre-allocated sparks/shockwaves | **P0 Replace Fighters + P1 Arena Props** — Keep combat physics, hitboxes, & pooled particles intact |

### Built-In Three.js r187 Transcoders Verified in `node_modules/`
- `three/examples/jsm/loaders/GLTFLoader.js`, `DRACOLoader.js`, `KTX2Loader.js`, `HDRLoader.js`, `RGBELoader.js`, `UltraHDRLoader.js`
- `three/examples/jsm/libs/basis/basis_transcoder.{js,wasm}` (must be copied to `/public/decoders/basis/` during Stage 13.2 only when real `.ktx2` textures are added)
- `three/examples/jsm/libs/draco/draco_decoder.{js,wasm}` + `draco_wasm_wrapper.js` (copy to `/public/decoders/draco/` when Draco `.glb`s ship)

---

## 2. Asset Replacement Priority List

1. **P0 — Critical Visual Impact (Stage 13.2 First Integration)**
   - Adult Eritrean male player (`adult_male_player_lod{0,1,2}.glb`) + shared humanoid rig/animation library (`humanoid_shared_clips.glb`)
   - Village Wars fighter archetypes (`fighter_highland_rig_lod{0,1}.glb`)
   - Traditional Stone Hidmo homestead (`hidmo_traditional_lod{0,1,2}.glb`)
2. **P1 — High Regional Identity (Stage 13.3)**
   - Asmara Art-Deco building blocks, Eritrean Coffee House, modular Market stalls
   - Zebu cow & goat/sheep herd (`eritrean_cow_lod{0,1}.glb`)
   - Umbrella Acacia (`acacia_umbrella_instanced.glb`), Red Sea Dhow (`red_sea_dhow_lod{0,1}.glb`)
   - 1K Highland & Red Sea Coast HDRIs (runtime PMREM)
3. **P2 — Polish & Regional Biome Expansion**
   - Baobab tree (Keren/Anseba), coastal Date Palm (Massawa/Assab), secondary stone houses, livestock shelters, donkey/chicken GLBs
4. **Stay Procedural**
   - Highland & coastal terrain heightfields, road ribbons, Gebeta/Dama/Handay boards, farm soil/crop stalk clusters, spark/dust/shockwave pools, UI-facing preview sky dome

---

## 3. Blender-to-Three.js Export Standards

- **Units & Orientation:** Metric (`1 unit = 1m`), `+Y Up`, forward `-Z` in glTF export (export option `+Y Up` enabled). Bottom-center origin pivot at `y = 0` so models ground cleanly on `groundHeightAt(x, z)`.
- **Transforms:** Always `Ctrl+A → Apply All Transforms` (Scale `1,1,1`, Rotation `0,0,0`) before export.
- **Mesh Naming:** `<category>_<asset>_<part>_LOD{0|1|2}` (e.g., `bld_hidmo_roof_LOD0`).
- **Collision Proxies:** `COL_<asset>` simplified convex boxes/cylinders (exported invisible, stripped from shadow passes, used for raycasting & ground bounds).
- **Materials:** `MAT_<surface>_<variant>` using Principled BSDF only (glTF metallic-roughness PBR workflow; pack `AO`→R, `Roughness`→G, `Metallic`→B into one ORM texture per material to save samplers).
- **Rigging & Skeleton:** Single root bone `Root`, standardized humanoid bone names (`Hips`, `Spine`, `Chest`, `Neck`, `Head`, `Left/RightShoulder`, `UpperArm`, `LowerArm`, `Hand`, `UpperLeg`, `LowerLeg`, `Foot`, `Toe`), max `4` bone weights per vertex, `≤ 65` bones for mobile WebGL2 safety.
- **Animation Clip Naming:** `Idle`, `Walk`, `Run`, `Jump`, `Idle_Combat`, `Punch_Light`, `Kick`, `Heavy_Strike`, `Block_Parry`, `Hit_React`, `Special_Finisher`, `Harvest_Work`, `KO_Fall`.
- **Geometry Compression:** Draco (`compressionLevel = 6`, `positionQuantization = 14`, `normalQuantization = 10`, `texCoordQuantization = 12`). Use `meshopt` (`EXT_meshopt_compression`) as an alternative for rigged characters if faster JS decode is needed on Android.
- **Texture Compression:** Basis Universal **KTX2**:
  - `ETC1S` for diffuse/albedo & secondary props (tiny VRAM, fast download).
  - `UASTC` for normal maps & hero player/fighter faces (crisp detail).

### Recommended Texture Budgets
| Asset Type | Target Max Resolution | Format |
|---|---:|---|
| Main player & fighters | 1024–2048 px | KTX2 (`UASTC` normals / `ETC1S` albedo) |
| Hero buildings (Hidmo, Art-Deco, Coffee House) | 1024 px | KTX2 `ETC1S` + ORM |
| Secondary buildings | 512–1024 px | KTX2 `ETC1S` |
| Vegetation (Acacia, Baobab, Palm) | 256–512 px | KTX2 alpha-tested (`alphaTest: 0.5`) |
| Small props & livestock | 256–512 px | KTX2 `ETC1S` |
| Distant silhouettes / LOD2 | 128–256 px | KTX2 / baked vertex colors |

---

## 4. Two Lighting & Atmosphere Presets

| Preset | Atmosphere & Sun | Terrain & Vegetation | Water & Accents |
|---|---|---|---|
| **Eritrean Highlands** (`Maekel`, `Debub`, `Anseba`) | Crisp cool sky (`#2F74BC → #CFE7F7`), warm directional sun (`#FFF5DC`), soft horizon `FogExp2(0.0085)`, `ACESFilmic` exposure `1.12`, optional 1K Highland HDRI | Terraced plateaus, granite outcrops, umbrella Acacia, Baobab (Anseba), stone Hidmos, Teff fields | Selective bloom **OFF** on Android LOW; subtle glint on brass/solar panels on HIGH only |
| **Red Sea Coast** (`Northern & Southern Red Sea`) | Bright coastal zenith (`#1E6EB8 → #BDEAFE`), golden sunrise/sunset variant, lighter haze (`0.0080`), 1K Coastal HDRI | Coral sand beaches, rocky headlands, coastal date palms, coral-stone port blocks | Custom animated Red Sea water shader (`MeshStandardMaterial.onBeforeCompile` sine wave normals + Fresnel tint + shore foam band; zero extra render pass) |

> **Shadow Strategy:** Do **not** enable expensive real-time Cascaded Shadow Maps (CSM) on Android. Keep a single tight orthographic shadow caster (`512px` LOW / `1024px` HIGH) combined with baked vertex/lightmap AO on static buildings and soft radial contact-shadow planes under characters and livestock.

---

## 5. Android Performance Budgets & Measurement Plan

*(Targets to measure in Stage 13.2/13.3 — NOT guaranteed results)*
- **Draw Calls:** `< 150` visible draw calls per active scene (`renderer.info.render.calls`).
- **Active GPU Texture VRAM:** `< 80 MB` per active scene (`THREE.WebGLRenderer.info.memory.textures`).
- **Frame Rate:** `≥ 30 FPS` on mid-range Android (Snapdragon 6xx / 4GB RAM, `LOW` mode), `60 FPS` on flagship/desktop (`HIGH` mode).
- **Load & Memory Lifecycle:** Lazy-load per-region GLBs only when entering that region/arena; dispose `geometry`, `material`, and `texture` references on scene unmount (already handled via `disposeObject3D(scene)` in `ThreeViewport.tsx`).
- **Directory Layout & Manifest:** `/public/assets/metadata/asset-manifest.json` created (all 18 planned entries clearly marked `"installed": false`, `"status": "PLANNED"`).
- **Zero Fake Assets:** No empty `.glb` or `.ktx2` files exist in `public/assets/`.
