# Blender Guide — Custom 3D Freya Model

Drop your custom rigged & animated model into `public/models/freya.glb` and the app loads it automatically on refresh (replacing the built-in placeholder `FreyaTemplate`). If the file is missing, the game cleanly falls back to `FreyaTemplate`.

---

## 1. Orientation & Scale (Important!)

| Setting | Blender | Three.js (in-game) |
| --- | --- | --- |
| **Forward direction (face/nose)** | **`-Y`** (Front Orthographic `Numpad 1`) | **`+Z`** (facing the camera) |
| **Up direction** | **`+Z`** | **`+Y`** |
| **Ground plane** | Paws resting cleanly on **`Z = 0`** | Paws resting cleanly on **`Y = 0`** |
| **Origin (`0, 0, 0`)** | Between Freya's paws on the floor | Center of the room floor |
| **Recommended height** | **`~1.1 m` to `1.4 m`** (matches placeholder) | Scaled by `PET_LAYOUT_CONFIG.root.scale` |
| **Triangle budget** | **`< 12,000` triangles** | Smooth 60 FPS on phones |

> Tip: Before exporting, select your Armature & Mesh and press **`Ctrl + A` → Apply All Transforms (Rotation & Scale)** so transforms are clean `(0, 0, 0)` rotation and `(1, 1, 1)` scale.

---

## 2. Exact Bone & Object Names

The app discovers **both** Mesh/Group objects and Armature **`Bone`**s using these exact case-sensitive names:

### Required Core Bones / Nodes
- `Body` — Main torso (receives subtle breathing, wiggle, and eating lean).
- `Head` — Head pivot/bone (receives **additive cursor look-at**, nods, and head tilts on top of your animations!).
- `Ear_L`, `Ear_R` — Left and right ear bones/pivots (subtle twitches and mood droop).
- `Eye_L`, `Eye_R` — Left and right eye objects/bones (auto-blink scales Y to `0.1`).
- `Nose` — Nose mesh/bone (boop squash interaction when tapped).
- `Tongue` — Tongue mesh/bone (wiggles & peeks during hover/eating).
- `Tail` — Tail bone/pivot (wag speed reacts to happiness, petting, and food).
- `Collar` — Collar mesh/group (the app tints the first `MeshStandardMaterial` inside `Collar` when equipping collars in the Wardrobe).

### Accessory Anchor Empties (Optional but Recommended)
Parent these `Empty` objects to `Head` or `Body` so Wardrobe hats, glasses, and outfits snap cleanly onto your custom model:
- `Anchor_Hat` — Empty at the top center of the skull (parented to `Head`).
- `Anchor_Glasses` — Empty right in front of the eyes / bridge of the nose (parented to `Head`).
- `Anchor_Outfit` — Empty centered on the torso (parented to `Body`).

### Additional Supported Nodes / Rig Bones
Also auto-detected by `loadCustomGlb.ts` if present:
- `FreyaRoot`, `Neck`, `HeadMesh`, `Snout`, `Jaw` *(articulates open/closed during food hover & eating)*
- `Paw_FL`, `Paw_FR`, `Paw_BL`, `Paw_BR`
- `Leg_FL`, `Leg_FR`, `Leg_BL`, `Leg_BR`

> **Naming tip:** When both a Bone and a Mesh share a name (e.g., `Head`), the app automatically prefers the **Bone** for animated joints and keeps the **Mesh/Group** for material-tinted parts (`Collar`, `HeadMesh`, `Snout`).

---

## 3. Creating & Naming Pose Animations (Actions + NLA Tracks)

The game uses `THREE.AnimationMixer` and smoothly **crossfades** between your clips (default `0.55s` via `crossfadeSeconds`).

Create these **Blender Actions** in the **Dope Sheet → Action Editor**:

| Action Name | Looping? | When it plays |
| --- | --- | --- |
| **`Stand`** | Loop | Default standing idle, Wardrobe, pickup dangle |
| **`Sit`** | Loop | Random idle, **Bath** tub, **Toilet Booth** |
| **`Lay`** | Loop | Random idle lounging on floor or awake on bed |
| **`Sleep`** | Loop | Sleeping curled up on the bed |
| **`Eat`** *(optional)* | One-shot | Plays once when fed, then crossfades back |
| **`Happy`** *(optional)* | One-shot | Plays once on affection/level-up/bed joy pulse |

*(Clip matching is case-insensitive, so `Stand` / `stand`, `Sit` / `sit`, etc. all work. Avoid spaces or extra words in action names.)*

### How to Export All Actions Inside One `.glb`
In Blender, only **pushed NLA tracks** are guaranteed to export all animations together:
1. Open the **Action Editor**, select **`Stand`**, and verify it loops seamlessly (copy Frame 1 keyframes to the last frame).
2. Click **`Push Down`** (the double-down-arrow icon next to the Fake User shield) to move `Stand` onto an **NLA Track**.
3. Repeat for **`Sit`**, **`Lay`**, **`Sleep`**, and optional **`Eat`** / **`Happy`**.
4. Open the **Nonlinear Animation (NLA)** editor and verify each pose sits on its own track (mute/unmute doesn't stop export — just keep all tracks present and named cleanly).
5. Also click the **Fake User (shield icon)** on each Action so Blender never deletes unused actions on save.

> **Additive layering:** During gameplay, the app calls `mixer.update(delta)` **first**, and then layers subtle **cursor `Head` tracking**, **eye blinking (`Eye_L`/`Eye_R`)**, **ear twitches**, **tail wags**, and **eating/pickup offsets** on top — so your keyframed animations stay intact while Freya still looks alive and interactive!

---

## 4. Exporting `glTF 2.0 (.glb)` into the Project

In Blender: **`File → Export → glTF 2.0 (.glb/.gltf)`**

Use these export settings:
- **Format:** `glTF Binary (.glb)`
- **Include:** Check `Selected Objects` if you have extra lights/cameras in the scene (select only your **Armature**, **Freya mesh**, and **Anchor empties**).
- **Transform:** Keep **`+Y Up`** checked (Blender automatically converts `-Y` forward / `+Z` up into Three.js `+Z` forward / `+Y` up!).
- **Data → Mesh:** Check **`Apply Modifiers`** (keep Subdivision low so total triangles stay **`< 12,000`**).
- **Data → Material:** `Export` (use `Principled BSDF` materials with packed textures, ideally `1024×1024` or `2048×2048` max for fast mobile loading).
- **Animation:**
  - Check **`Animation`**
  - **Animation Mode:** `Actions` or `NLA Tracks` (recommended: `NLA Tracks` so every pushed pose exports cleanly)
  - Check **`Skinning`** (required for Armature deformation)
  - Leave `Optimize Animation Size` on or off (off preserves crisp hand-tuned loops)

Save directly to:
```
public/models/freya.glb
```

Then refresh the app — open **Settings** and confirm the 3D Model row reads **`Custom .glb` • `Loaded`**.

---

## 5. Tweaking Pose Timings & Fallback Postures

All animation tuning lives in one file: **`src/config/freyaPosesConfig.ts`**

- `crossfadeSeconds` (`0.55`) — Smooth `AnimationMixer` crossfade duration between `Stand`, `Sit`, `Lay`, `Sleep`.
- `proceduralBlendSpeed` (`5.5`) — Damped blend speed used by `FreyaTemplate` (or any `.glb` exported without animation clips).
- `idleSwitchMinSec` / `idleSwitchMaxSec` (`10` / `18`) — How often awake Freya randomly shifts between `stand`, `sit`, and `lay`.
- `idleAllowedPoses` — Which poses are included in the random idle rotation.
- `roomPoseOverrides` — Target pose forced during `sleeping`, `bath`, `toiletBooth`, and `wardrobe`.
- `postures` — Easy-to-tweak fallback posture offsets (`yOffset`, `bodyTiltX`, `headTiltX`, `earDroop`, `tailHeight`, etc.) for `FreyaTemplate`.

---

## 6. Quick Troubleshooting

- **Model faces backwards:** Rotate Freya `180°` around `Z` in Blender so her nose points toward `-Y`, then `Ctrl + A` → Apply Rotation.
- **Model sinks into or floats above floor:** Move her so her paw bottoms sit exactly on `Z = 0` with origin at `(0, 0, 0)`.
- **Only one pose plays (doesn't switch):** Confirm every Action (`Stand`, `Sit`, `Lay`, `Sleep`) was pushed down onto its own NLA track and exported with **Animation** checked.
- **Head doesn't track cursor / eyes don't blink:** Check exact spelling of `Head`, `Eye_L`, `Eye_R` (capitalized, underscore `_L` / `_R`, no trailing `.001`).
- **PWA cached an older `.glb`:** Do a hard refresh (`Ctrl + Shift + R`) — the service worker uses `NetworkFirst` for `/models/.*`.

> For full instructions on editing Freya's built-in 4-legged template, animations, or dropping optional **custom Blender rooms** (`public/models/room_house.glb`, `room_kitchen.glb`, `room_toilet.glb`, `room_bedroom.glb`), see **`CUSTOMIZATION_GUIDE.md`**.

