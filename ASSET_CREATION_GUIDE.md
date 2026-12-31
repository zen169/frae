# Frae Asset Creation Guide (Textures, Furniture & Outfits)

Welcome! Frae is **100% JSON-driven** for room wallpapers, floors, furniture, and Freya's wardrobe.  
You can add your own cozy textures and custom Blender `.glb` models **without editing any React or TypeScript code**!

| What you want to add | Put files in | Edit this JSON |
| --- | --- | --- |
| Wallpapers & Floors (PNG/JPG) | `public/textures/` | `src/data/surfacesCatalog.json` |
| 3D Furniture (`.glb`) | `public/models/furniture/` | `src/data/furnitureCatalog.json` |
| 3D Outfits, Hats, Shades & Collars (`.glb`) | `public/models/outfits/` | `src/data/outfitsCatalog.json` |

> **Tip:** Save files with lowercase names and underscores (`wall_sage_floral.png`, `bed_cloud.glb`, `santa_hat.glb`). Missing files never crash Frae — it falls back safely to the built-in stylized version.

---

## 1. AI Prompt for Seamless Wallpapers & Floors

1. Open ChatGPT, Gemini, or your favorite image generator.
2. Upload **two images**:
   - **Image 1:** A real-life wallpaper, tile, or wood floor photo you love.
   - **Image 2:** The matching Frae starter template from `public/textures/`:
     - `wall_template_cozy.png` (Living Room / Bedroom painted wall w/ subtle wainscoting)
     - `wall_template_tile.png` (Kitchen / Bathroom staggered subway tiles)
     - `floor_template_wood.png` (Warm honey staggered wood planks)
     - `floor_template_tile.png` (Bathroom / Kitchen square tiles)
3. Copy and paste this exact prompt:

```text
Recreate the material, colors, and pattern from Image 1 as a seamless, tileable
512x512 square game texture matching the cozy stylized pastel 3D art style of Image 2.

Requirements:
- Exact square 512x512 pixels, flat orthographic straight-on view (NO perspective, NO lighting gradients, NO cast shadows, NO furniture).
- Smoothly tileable on left/right edges (and top/bottom edges for floors and full tiles).
- Keep the soft matte hand-painted cartoon look of Image 2: gentle rounded edges, subtle noise grain, warm cozy saturation, clean grout/plank lines.
- If using wall_template_cozy.png, keep the subtle wainscoting panels & baseboard aligned in the bottom ~20% of the image so it tiles cleanly horizontally.
- Output only the finished texture PNG.
```

---

## 2. Adding Wallpapers & Floors

1. Save your generated `512x512` PNG into `public/textures/` (e.g., `public/textures/wall_peach_floral.png`).
2. Open `src/data/surfacesCatalog.json` and append one JSON block (remember the comma after the previous `}`):

```json
{
  "id": "wall_peach_floral",
  "slot": "wallpaper",
  "rooms": ["house", "bedroom"],
  "defaultFor": [],
  "name": "Peach Floral Wall",
  "emoji": "🌼",
  "price": 60,
  "texturePath": "/textures/wall_peach_floral.png",
  "repeat": [2, 1],
  "tint": "#FFFFFF",
  "roughness": 0.9
}
```

### Quick Field Cheat Sheet
- `slot`: `"wallpaper"` or `"floor"`
- `rooms`: any combo of `["house", "kitchen", "toilet", "bedroom"]`
- `defaultFor`: leave `[]` for shop items (only 1 free default per room/slot!)
- `repeat`: `[horizontalTiles, verticalTiles]` — `[2, 1]` works great for wainscoting walls; `[4, 4]` for wall tiles; `[7, 5]` or `[8, 6]` for floors.
- `tint`: keep `"#FFFFFF"` to show your PNG's true colors unchanged!
- `roughness`: `0.88–0.94` for matte painted walls, `0.70–0.78` for wood, `0.26–0.42` for glossy tiles.

---

## 3. Adding Custom 3D Furniture (`.glb`)

Every room slot already wraps custom `.glb` meshes inside its **existing click/hover/drag handler** (so clicking a custom Fridge still opens the Food Store, custom Radio still opens Spotify, custom Bed/Lamp/Cabinet/Tub/Toilet/Shower keep all interactions working!).

### Recommended Origins & Real-World Sizes (Blender meters, `Z-up`, facing `-Y`)
Set each furniture object's **Origin at bottom-center (`Z = 0`)** so it rests flat on the floor (except `curtain`, `bowls`, and `shower` noted below):

| Room | Valid `slot` values | Target width × depth × height | Origin note |
| --- | --- | --- | --- |
| `house` | `rug` | `2.5 × 1.7 × 0.03 m` | Bottom center `(0, 0, 0)` |
| `house` | `radio` | `0.62 × 0.38 × 0.80 m` | Stand bottom center `(0, 0, 0)` |
| `house` | `curtain` | `1.15 × 0.16 × 1.15 m` | Centered on window frame |
| `kitchen` | `fridge` | `1.12 × 0.72 × 2.62 m` | Bottom center `(0, 0, 0)` |
| `kitchen` | `table` | `1.22 × 0.74 × 1.00 m` | Bottom center `(0, 0, 0)` |
| `kitchen` | `bowls` | `0.60 × 0.74 × 0.14 m` | Floor center between both side bowls |
| `kitchen` | `rug` | `2.5 × 1.7 × 0.03 m` | Bottom center `(0, 0, 0)` |
| `toilet` | `bathtub` | `1.95 × 1.25 × 0.78 m` | Floor center under tub |
| `toilet` | `toilet` | `0.68 × 0.98 × 1.08 m` | Standalone toilet inside deep `1.88×2.88×2.05m` alcove |
| `toilet` | `rug` | `1.56 × 0.96 × 0.03 m` | Bath mat bottom center |
| `toilet` | `shower` | `0.44 × 0.44 × 0.24 m` | Center of showerhead on ceiling pipe |
| `bedroom` | `cabinet` | `1.42 × 0.62 × 2.82 m` | Bottom center `(0, 0, 0)` |
| `bedroom` | `lamp` | `0.38 × 0.38 × 1.05 m` | Nightstand bottom center |
| `bedroom` | `bed` | `0.95 × 0.95 × 0.22 m` | Bottom center `(0, 0, 0)` |

### Export & Register
1. In Blender: **File → Export → glTF 2.0 (`.glb`)**, check **`+Y Up`**, **`Selected Objects`**, **`Apply Modifiers`**, and save into `public/models/furniture/` (create the folder if needed).
2. Add a JSON block to `src/data/furnitureCatalog.json`:

```json
{
  "id": "radio_vinyl_cat",
  "room": "house",
  "slot": "radio",
  "name": "Cat Vinyl Player",
  "emoji": "🐈",
  "price": 120,
  "isDefault": false,
  "color": "#FFF4E2",
  "accentColor": "#F4A9B8",
  "trimColor": "#C99669",
  "glbPath": "/models/furniture/radio_vinyl_cat.glb",
  "glbScale": 1,
  "glbOffset": [0, 0, 0],
  "glbRotationY": 0
}
```

---

## 4. Modeling & Exporting Outfits with `freya_outfit_template.blend`

Frae includes a clean fitting workspace file right in the project root: **`freya_outfit_template.blend`**!
It is ignored by Git (`*.blend*`) and never overwrites `blender/freya_rigged.blend` or `public/models/freya.glb`.

### Inside `freya_outfit_template.blend`
- **`Freya_Reference`** (leave untouched!): Freya in rest pose at `(0, 0, 0)`, facing **`-Y`**, plus 4 labeled anchor empties matching `public/models/freya.glb`:
  - **`Anchor_Hat`** — crown/ears (hats, crowns, bows, headbands)
  - **`Anchor_Glasses`** — eye bridge (shades, specs, monocles)
  - **`Anchor_Collar`** — neck center (collars, bandanas, bowties, bells)
  - **`Anchor_Outfit`** — torso center (sweaters, vests, hoodies, capes)
- **`My_Outfit_To_Export`** (active collection!): create or import **only** your new wearable mesh(es) here.

### Step-by-Step Export Workflow (Outfit ONLY — Never Export Freya!)
1. Open **`freya_outfit_template.blend`** in Blender.
2. Confirm **`My_Outfit_To_Export`** is selected in the Outliner, then sculpt/model or import your accessory right onto Freya's body.
   - Keep it low-to-mid poly (`500–4,000` triangles) with packed textures or clean `Principled BSDF` colors.
   - Give tiny breathing room (`+0.008–0.015 m`) around her fur so sitting/laying animations don't poke through!
3. **Apply transforms:** Select your outfit mesh(es) and press **`Ctrl + A` → Rotation & Scale**.
4. **Snap the Origin to the matching `Anchor_*`** (crucial so `offset: [0, 0, 0]` fits perfectly in-game!):
   - Select the matching anchor (e.g., `Anchor_Hat`) → press **`Shift + S` → Cursor to Selected**.
   - Select your outfit mesh(es) → **Object → Set Origin → Origin to 3D Cursor**.
   - *(Tip: if you have multiple meshes like a collar + tag, press **`Ctrl + J`** to join them into 1 clean mesh first!)*
5. **Select ONLY your outfit mesh(es)** (do NOT select `FreyaMesh`, `FreyaRig`, or anchors!).
6. Go to **File → Export → glTF 2.0 (`.glb`)**:
   - **Format:** `glTF Binary (.glb)`
   - **Include:** check **`Selected Objects`** ✅
   - **Transform:** check **`+Y Up`** ✅
   - **Data → Mesh:** check **`Apply Modifiers`** ✅
   - Leave **Animation** & **Skinning** unchecked for rigid hats/glasses/collars/shirts.
   - Save into **`public/models/outfits/my_item.glb`** (create `public/models/outfits/` if needed).

### Register in `src/data/outfitsCatalog.json`
Open `src/data/outfitsCatalog.json` and append one JSON block:

```json
{
  "id": "hat_santa",
  "slot": "hat",
  "name": "Santa Hat",
  "emoji": "🎅",
  "price": 75,
  "glbPath": "/models/outfits/hat_santa.glb",
  "attachTo": "Anchor_Hat",
  "offset": [0, 0, 0],
  "rotation": [0, 0, 0],
  "scale": 1,
  "color": "#D94B43",
  "accentColor": "#FFFFFF"
}
```

### Fine-Tuning Tips (No Blender Re-Export Needed!)
- `offset`: `[left/right, up/down, back/front]` in meters (e.g., `[0, -0.02, 0.04]` drops a hat `2 cm` down and shifts it `4 cm` forward).
- `rotation`: `[pitchX, yawY, rollZ]` in **radians** (`0.175 ≈ 10°`, `1.571 ≈ 90°`).
- `scale`: single number like `1.08` OR `[x, y, z]` array.
- **Swap an existing item?** Keep its `"id"` and just change `"name"`, `"price"`, or `"glbPath"` — everyone's saved `ownedItems` & Level Pass gifts stay intact!

---

## 5. Refreshing Assets on Mobile
Frae caches `/models/.*` and `/textures/.*` with a `NetworkFirst` rule, so after dropping a new file and rebuilding/deploying (or refreshing in `npm run dev`), it loads cleanly on both desktop and phone.

