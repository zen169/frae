# Frae — AI_NOTES

Cozy Talking-Tom-style virtual pet PWA starring stylized 3D dog **Freya** over a 2D illustrated room.

## Tech Stack
- **Vite 6 + React 18.3 + TypeScript 5.6 + Tailwind CSS 3.4**
- **3D**: `three@0.169` + `@react-three/fiber@8.17` + `@react-three/drei@9.120`
- **Icons / Audio**: `lucide-react` + zero-dependency Web Audio synthesizer
- **PWA**: `vite-plugin-pwa` (`registerType: 'autoUpdate'`, portrait standalone manifest, `NetworkFirst` runtime caching for `/models/.*`)

## File Map (all files kept <180 lines)
- `src/types/game.ts`: Shared interfaces (`GameState`, `PetNeeds`, `FoodItem`, `ShopItem`, `EquippedWardrobe`, `EquippedRoom`, `FreyaNodeName`)
- `src/config/themeConfig.ts`: Room day/night colors, HUD chrome, and real-Freya palette (`#E5C08D`, `#FFF8EE`, `#F4B6C2`, `#1F1918`, `#3A2622`, `#F08CA2`)
- `src/config/petLayoutConfig.ts`: Camera, drag physics, lighting, Freya transforms, animation timings
- `src/config/gameConfig.ts`: Starting state, decay/sleep rates, XP curve, level-up bonus, touch rewards, action bar items
- `src/config/shopConfig.ts`: Editable foods, 3D wardrobe items (`hat`, `glasses`, `collar`), and 2D room decor (`rug`, `plant`, `lights`, `windowTheme`)
- `src/hooks/useGameState.ts`: `localStorage`-backed state (`frae_game_state_v2`) with elapsed-time decay/recovery, feeding, bath bubbles, sleep, and shop buy/equip
- `src/utils/sound.ts`: Web Audio synth (`yip`, `boop`, `giggle`, `hop`, `tap`, `chomp`, `bubble`, `levelup`)
- `src/utils/exportGlb.ts` / `src/utils/loadCustomGlb.ts`: GLB export & safe custom `/models/freya.glb` loader
- `src/components/room/RoomBackdrop.tsx`: 2D SVG room with Sleep Mode night overlay + equipped 2D room upgrades (rug, fairy lights, pet bed, window view)
- `src/components/hud/TopHud.tsx`: Badge, Level/XP bar, Coin pill, Mute, slim 4-need mini-bars, `Export .glb`
- `src/components/hud/ActionBar.tsx`: Bottom 6-button bar with active state highlights
- `src/components/hud/BathBubbles.tsx`: Tappable soap bubbles for Bath Mode
- `src/components/hud/ParticleLayer.tsx`: CSS-animated 2D emoji bursts
- `src/components/modals/FoodTray.tsx`: Slide-up food tray (free Puppy Kibble + treats)
- `src/components/modals/ShopModal.tsx`: 2-tab Boutique (**Wardrobe 3D** & **Room 2D**)
- `src/components/pet/FreyaTemplate.tsx`: Real-Freya 3D look with strict Blender node names (includes `Tongue` inside `Head`)
- `src/components/pet/FreyaAccessories.tsx`: Portals equipped 3D hats/glasses into `Anchor_Hat`/`Anchor_Glasses` & tints `Collar` on both template & custom `.glb`
- `src/components/pet/FreyaModel.tsx` / `PetCanvas.tsx` / `CanvasErrorBoundary.tsx`: Auto-loader, sleep eye-closing, happy pulse, idle & touch animations

## 3D Blender Node Names (`FreyaRoot`)
- `Body`, `Collar`, `Tail`, `Paw_FL/FR/BL/BR`
- `Head` -> `HeadMesh`, `Snout`, `Nose`, `Tongue`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Anchor_Hat`, `Anchor_Glasses`

## Status
- **Completed (Step 1)**: Skeleton, PWA, 2D room, HUD, Blender-ready 3D template, `.glb` export/auto-loader, idle/touch animations, SFX, `localStorage`.
- **Completed (Step 2)**: Real Freya 3D look, 4 needs + gentle real-time decay + XP level-up bonus, interactive Feed/Pet/Bath/Sleep care actions, 3D Wardrobe & 2D Room Shop.
- **Upcoming**: Step 3 (Mini-games on Play button), Step 4 (Firebase live sync in `useGameState.ts` + streaks).
