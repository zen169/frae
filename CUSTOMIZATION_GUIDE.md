# Freya Customization & DIY Guide

A plain-English map of everything you can tweak on **Freya**, her **animations**, and her **3D rooms** — either directly in code or by dropping custom **Blender `.glb`** files into `public/models/`.

---

## 1. Where Freya's 3D Model Lives & How to Edit It in Code

Freya's built-in 4-legged puppy model is split cleanly across a few small files:

| File | What it controls | Easy tweaks |
| --- | --- | --- |
| **`src/config/themeConfig.ts`** (`THEME_CONFIG.freya`) | All of Freya's colors | `furMain` (golden-tan back/ears), `furShade` (darker ear/tail accents), `chestCream` (blaze, muzzle, chest ruff, belly, white socks, tail tip), `earInner`, `noseDark`, `eyeDark`, `eyeIris`, `tonguePink`, `collarStrap`, `collarTag`, `pawPad` |
| **`src/config/petLayoutConfig.ts`** (`PET_LAYOUT_CONFIG.parts`) | Proportions & joint pivot positions (meters) | `body.position`, `neck.pivot`, `collar` size/position, `headPivot`, `headMesh.scale`, `snout`, `jaw`, `nose`, `eyeL`/`eyeR`, `earL`/`earR`, `tail.pivot`, `legs.FL..BR` pivots & paw offsets, `anchorHat`, `anchorGlasses`, `anchorOutfit` |
| **`src/utils/freyaHeadTexture.ts`** | Painted forehead blaze over skull & nape | Adjust Bézier widths/blur to widen or narrow the white stripe between her eyes or down the back of her neck |
| **`src/utils/freyaGeometry.ts`** | Sculpted shapes & fur-blend gradients | `createTorsoGeometry` (chest depth, waist tuck, belly white line), `createNeckGeometry`, `createTailGeometry` (curve & fluffiness), `createFrontUpperLegGeo`, `createBackThighGeo`, `createLowerLegGeo`, `createEarGeometry` |
| **`src/components/pet/FreyaTemplate.tsx`** | Body hierarchy, chest ruff tufts, collar, tail, 4 two-segment legs & 3-toed paws | Edit `CHEST_TUFTS` for ruff fluffiness, adjust toe spheres/pad sizes, or tweak collar tag thickness |
| **`src/components/pet/FreyaHeadTemplate.tsx`** | Head, cheeks, muzzle, button nose, glossy eyes + catchlights, ears, `Jaw` & `Tongue` | Adjust catchlight sizes, cheek blush opacity, tongue length, or inner ear pink patch |
| **`src/components/pet/FreyaOutfits.tsx`** | 3D sweaters, puffer vest & starry hoodie | Wrapped snugly on `Anchor_Outfit` — tweak shell `scale` or trim positions if you reshape Freya's torso |
| **`src/components/pet/FreyaAccessories.tsx`** | Hats, bows, crowns, glasses & collar tinting | Adjust `scale` inside `HatMesh` / `GlassesMesh` to refit hats or shades after resizing her head |
| **`src/config/bathroomConfig.ts`** (`dirtSpots`) | Mud/dirt smudges shown when `cleanliness < 75%` | Move `[x, y, z]` coordinates if you reshape Freya's head, torso, or paws |

> **Tip:** Save any code file and Vite hot-reloads Freya immediately. Keep all existing node names (`FreyaRoot`, `Body`, `Neck`, `Head`, `Jaw`, `Snout`, `Nose`, `Eye_L`/`R`, `Ear_L`/`R`, `Tongue`, `Tail`, `Leg_FL`..`BR`, `Paw_FL`..`BR`, `Collar`, `Anchor_Hat`, `Anchor_Glasses`, `Anchor_Outfit`) intact so outfits, dirt spots, bath foam, and touch reactions stay aligned!

---

## 2. Where Freya's Animations Live & How to Edit Them in Code

Every movement is driven cleanly by config values + small animation modules:

| File | What it controls | What to tweak |
| --- | --- | --- |
| **`src/config/freyaPosesConfig.ts`** | All 4 poses (`stand`, `sit`, `lay`, `sleep`), idle cycling & crossfades | **`crossfadeSeconds`** (`0.55` for Blender clips), **`proceduralBlendSpeed`** (`5.5` for smooth damping), **`idleSwitchMinSec` / `idleSwitchMaxSec`** (`10–18s`), **`idleAllowedPoses`**, **`roomPoseOverrides`**, and exact joint angles in **`postures`**: `yOffset`, `bodyTiltX`, `neckTiltX`, `headTiltX`, `headRollZ`, `earDroop`, `jawOpenAdd`, `tailPitchX`, `legFrontRotX`, `pawFrontRotX`, `legBackRotX`, `pawBackRotX`, `legBackSpreadZ`, `legFrontSpreadZ` |
| **`src/components/pet/freyaPoseSolver.ts`** | Decides which pose Freya should be in (`AnimationMixer` OR procedural damping) | Change room rules (`resolveTargetPose`) or add new Blender clip alias matching |
| **`src/components/pet/freyaRigApplier.ts`** | Applies breathing, tail wag, blinking, cursor `Head` tracking, ear twitches, potty squirm, tap reactions & flat-paw compensation | Adjust wiggle/tail multipliers or how aggressively her paws lift when tapped/held |
| **`src/utils/freyaFeedingAnim.ts`** & **`src/config/feedingConfig.ts`** | Food-hover excitement & eating chomp/gulp celebration | Tune `eatingDurationSec`, `chompFreqHz`, `jawOpenDelta`, tongue bob, and bounce height |
| **`src/utils/freyaMood.ts`** & **`src/config/moodConfig.ts`** | Low energy/hunger/happiness/hygiene expressions | Tune eye droop, smile curve, tongue tuck, sleepy nods, and dirty shake frequency |

> **Keeping paws grounded on `y = 0`:** When editing `postures.sit` / `lay` / `sleep` in `freyaPosesConfig.ts`, lowering `bodyTiltX` or leg angles changes paw height — tweak `yOffset` in small `0.01` steps so paws kiss the floor without floating or clipping!

---

## 3. How to Replace Freya With a Custom Blender `.glb` Later

1. Model, rig, and animate Freya in Blender following **`BLENDER_GUIDE.md`**.
2. Quick checklist:
   - Face points **`-Y`** in Blender (`+Z` forward in-game), **`+Z` up**, paws on **`Z = 0`**, origin at **`(0, 0, 0)`**, height **`~1.1–1.35 m`**.
   - Use exact bone/node names: `Body`, `Neck`, `Head`, `Jaw` *(optional)*, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Nose`, `Tongue`, `Tail`, `Collar`, `Leg_FL..BR`, `Paw_FL..BR`, plus `Anchor_Hat`, `Anchor_Glasses`, `Anchor_Outfit` empties.
   - Push **`Stand`**, **`Sit`**, **`Lay`**, **`Sleep`** (and optional **`Eat`**, **`Happy`**) actions onto **NLA Tracks** so all clips export together.
3. Export as **`glTF Binary (.glb)`** with **`+Y Up`**, **`Animation` (NLA Tracks)**, and **`Skinning`** enabled to:
   ```
   public/models/freya.glb
   ```
4. Hard-refresh the app (`Ctrl + Shift + R`). Open **Settings** to verify **3D Model** reads **`Custom .glb` • `Loaded`**. Delete the file anytime to fall back instantly to the built-in 4-legged Freya!

---

## 4. Where the 3D Room Backgrounds Live & How to Edit or Replace Them

### A. Editing Rooms in Code
| File | What it controls |
| --- | --- |
| **`src/config/themeConfig.ts`** (`rooms3D`) | Wall, wainscot, trim, floor plank/tile, rug, curtain, sky, and fog colors for `house`, `kitchen`, `toilet`, `bedroomLit`, and `bedroom` |
| **`src/components/pet/Room3D.tsx`** | 3-wall room shell (`±45°` orbit-safe), floor plane, wainscot trim, bath mat/round rug, **and** optional custom `.glb` room auto-loader |
| **`src/components/pet/RoomWindowAndArt.tsx`** | Arched window, sky/sun/moon/sunset, curtains, framed wall art & fairy lights |
| **`src/components/pet/RoomProps3D.tsx`** | Living Room plant/stool/bed, Kitchen counter/bowls & **`Fridge3D.tsx`**, room switcher wiring |
| **`src/components/pet/BedroomProps3D.tsx`** | Clickable **`Cabinet3D`** (Wardrobe), **`Bed3D`** & **`Lamp3D`** (sleep toggle) |
| **`src/components/pet/BathroomAlcoves3D.tsx` & `BathroomProps3D.tsx`** | Blue arched mirror/TP alcove, plum stall wall, hollow **`Bathtub3D`**, top **`ShowerRail3D`** & **`ToiletBooth3D`** |
| **`src/config/decorateConfig.ts`** | Decorate Mode camera framing + `[x, y, z]` floating pin coordinates for all 4 rooms |
| **`src/config/bathroomConfig.ts`** | Collision-free bounds for `bathtub`, `toiletBooth`, `showerRail`, `bathCamera`, `boothCamera`, and `bathFreyaPos` |
| **`src/config/petLayoutConfig.ts`** | `camera`, `lighting`, `kitchenProps`, `bedroomProps` (`cabinet`, `bed`, `lamp`, `bedCamera`) |

### B. Replacing Any Room Shell With a Custom Blender `.glb`
The app safely checks for optional custom room files at startup / room switch (missing files **never** error and cleanly fall back to the built-in 3D rooms):

| Room | Drop exported `.glb` here |
| --- | --- |
| Living Room | `public/models/room_house.glb` |
| Kitchen | `public/models/room_kitchen.glb` |
| Bathroom | `public/models/room_toilet.glb` |
| Bedroom | `public/models/room_bedroom.glb` |

**Blender Export Alignment Rules (Critical!):**
1. **Origin `(0, 0, 0)`:** Place world origin `(0, 0, 0)` on the **floor center right where Freya stands** (floor surface exactly at Blender **`Z = 0`** → Three.js **`Y = 0`**).
2. **Orientation:** Back wall faces the camera (**`-Y` in Blender → `+Z` in Three.js**), positioned roughly around **`Y = +2.15 m`** behind origin (`z = -2.15` in Three.js), with left/right walls extending wide enough so the **`±45°`** camera orbit never sees empty background.
3. **Keep Interactive Props & Cameras Aligned:**
   - The app keeps its built-in interactive props (`Fridge3D`, `Bathtub3D`, `ShowerRail3D`, `ToiletBooth3D`, `Bed3D`, `Lamp3D`, `Cabinet3D`), `DecorateHotspots3D` pins, and cut cameras (`bathCamera`, `boothCamera`, `bedCamera`, `WARDROBE_CONFIG.camera`) active on top of your room shell!
   - Either leave open floor/wall alcoves matching those coordinates (check `petLayoutConfig.ts` & `bathroomConfig.ts` for exact `[x, y, z]` spots), **or** adjust the prop/camera coordinates in those config files to match your custom room layout.
4. **Export Settings:** `File → Export → glTF 2.0 (.glb/.gltf)` → Format `glTF Binary (.glb)`, **`+Y Up`** checked, `Apply Modifiers` checked, baked/packed `Principled BSDF` textures (`<= 2048px`), total triangles **`< 25,000`** per room for smooth mobile FPS.
5. **Hard Refresh:** Because `vite.config.ts` uses `NetworkFirst` caching for `/models/.*`, press **`Ctrl + Shift + R`** after replacing a room `.glb` to see your update immediately!

