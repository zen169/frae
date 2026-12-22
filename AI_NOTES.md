# Frae — AI_NOTES

Cozy Talking-Tom-style virtual pet PWA starring stylized 3D dog **Freya** over a 2D illustrated room.

## Tech Stack
- **Vite 6 + React 18.3 + TypeScript 5.6 + Tailwind CSS 3.4**
- **3D**: `three@0.169` + `@react-three/fiber@8.17` + `@react-three/drei@9.120`
- **Icons / Audio**: `lucide-react` + zero-dependency Web Audio synthesizer
- **PWA**: `vite-plugin-pwa` (`registerType: 'autoUpdate'`, portrait standalone manifest, `NetworkFirst` runtime caching for `/models/.*`)

## File Map (all files kept <180 lines)
- `src/types/game.ts`: Shared interfaces (`GameState`, `PetNeeds`, `StickyNote`, `AffectionEvent`, `MiniGameItemConfig`, `FreyaNodeName`)
- `src/config/themeConfig.ts`: Room day/night colors, HUD chrome, real-Freya palette
- `src/config/petLayoutConfig.ts`: Camera, drag physics, lighting, Freya transforms, animation timings
- `src/config/gameConfig.ts`: Starting state (`v3`), decay/sleep rates, XP curve, couple defaults (sticky notes, affection), action bar items
- `src/config/shopConfig.ts`: Editable foods, 3D wardrobe items (`hat`, `glasses`, `collar`), and 2D room decor (`rug`, `plant`, `lights`, `windowTheme`)
- `src/config/minigameConfig.ts`: Editable "Catch the Treats" duration, speeds, item pool, combo bonus, coin/XP rewards
- `src/utils/gameStateHelpers.ts`: Pure persistence/decay/XP helpers (Step 4 Firebase swap boundary)
- `src/hooks/useGameState.ts`: State hook with care actions, shop buy/equip, `finishMiniGame`, `updateStickyNote`, `sendAffection`
- `src/hooks/useRoomEffects.ts`: Toasts, emoji bursts, bath bubble state
- `src/hooks/useMiniGameLoop.ts`: 60fps `requestAnimationFrame` mini-game loop + touch/keyboard input
- `src/utils/sound.ts`: Web Audio synth (`yip`, `boop`, `giggle`, `hop`, `tap`, `chomp`, `bubble`, `levelup`, `catch`, `hazard`, `gameOver`, `affection`)
- `src/utils/exportGlb.ts` / `src/utils/loadCustomGlb.ts`: GLB export & safe custom `/models/freya.glb` loader
- `src/components/room/RoomBackdrop.tsx`: 2D SVG room with Sleep Mode night overlay + equipped room upgrades
- `src/components/room/StickyNoteWidget.tsx`: Pinned pastel couple sticky note on upper-right wall
- `src/components/hud/TopHud.tsx` / `ActionBar.tsx` / `BathBubbles.tsx` / `ParticleLayer.tsx` / `AffectionButton.tsx`
- `src/components/modals/FoodTray.tsx` / `ShopModal.tsx` / `StickyNoteModal.tsx`
- `src/components/modals/MiniGameModal.tsx` / `MiniGameParts.tsx`: "Catch the Treats" arena, 2D Freya catcher & celebration summary
- `src/components/pet/FreyaTemplate.tsx` / `FreyaAccessories.tsx` / `FreyaModel.tsx` / `PetCanvas.tsx` / `CanvasErrorBoundary.tsx`

## 3D Blender Node Names (`FreyaRoot`)
- `Body`, `Collar`, `Tail`, `Paw_FL/FR/BL/BR`
- `Head` -> `HeadMesh`, `Snout`, `Nose`, `Tongue`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Anchor_Hat`, `Anchor_Glasses`

## Status
- **Completed (Step 1)**: Skeleton, PWA, 2D room, HUD, Blender-ready 3D template, `.glb` export/auto-loader, SFX, `localStorage`.
- **Completed (Step 2)**: Real Freya 3D look, 4 needs + decay + level-up bonus, Feed/Pet/Bath/Sleep care, 3D Wardrobe & 2D Room Shop.
- **Completed (Step 3)**: "Catch the Treats" mini-game (`Play` button, touch/drag + arrow keys, high score & rewards), Couple Sticky Note wall widget + editor modal, Send Kiss/Hug floating button + affection banner & happy bounce reaction.
- **Upcoming**: Step 4 (Firebase live sync in `gameStateHelpers.ts`/`useGameState.ts` + partner streaks).
