# Frae — AI_NOTES

Cozy Talking-Tom-style virtual pet PWA starring stylized 3D dog **Freya** inside a cozy 3D room.

## Tech Stack
- **Vite 6 + React 18.3 + TypeScript 5.6 + Tailwind CSS 3.4** (`Fredoka` 500/600/700 UI font + glossy 3D circle styling)
- **3D**: `three@0.169` + `@react-three/fiber@8.17` + `@react-three/drei@9.120`
- **Sync**: `firebase` modular SDK (Firestore `onSnapshot` live room sync + seamless `localStorage` fallback when `.env` keys are missing)
- **Currency**: Philippine Peso (`₱`) display across HUD, Shop, FoodTray, Mini-Game, and toasts (internal `coins` field preserved for sync compatibility)
- **Icons / Audio**: `lucide-react` + inline SVG icons + zero-dependency Web Audio synthesizer (`pickup`, `land`, tap/care cues)
- **PWA**: `vite-plugin-pwa` (`registerType: 'autoUpdate'`, portrait standalone manifest, `NetworkFirst` runtime caching for `/models/.*`)

## File Map (new/edited files <180 lines)
- `src/types/game.ts` / `couple.ts` / `items.ts`: Shared state, `ActiveRoom` (`house`/`kitchen`/`toilet`/`bedroom`), `SoundKind` (incl. `pickup`, `land`), couple identity, streak
- `src/config/coupleConfig.ts`: **ALL editable couple settings** (`secretPin`, `players`, `timezone`, `revivesPerMonth`, `maxActivityLog`, `deviceProfileKey`, Firestore room path helper)
- `src/config/themeConfig.ts`: Room day/night colors, `rooms3D` palettes (`house`/`kitchen`/`toilet`/`bedroom`), HUD chrome, `gameHud` glossy gradients, `liquidNav` thresholds, Freya palette
- `src/config/petLayoutConfig.ts`: Camera, `cameraOrbit` (±45° = 90° look-around, pitch, damping), `pickup` bounds/threshold/gravity, `headTracking` limits/lerp, lighting, Freya transforms, animation timings
- `src/config/gameConfig.ts` / `shopConfig.ts` / `minigameConfig.ts`: Starting state (`v4`), decay/sleep rates, XP curve, sticky note & affection defaults, shop & mini-game tuning
- `src/lib/firebase.ts` / `src/lib/syncRoom.ts`: Safe Firebase initializer + Firestore `rooms/frae_room_${secretPin}` listener & explicit `pushRoomState`
- `src/utils/streakHelpers.ts` / `deviceProfile.ts` / `gameStateHelpers.ts` / `gameActions.ts`: Timezone-aware streak + 5x/month revive, device unlock, decay/XP/activity reducers
- `src/utils/freyaHeadTexture.ts` / `roomTextures.ts`: Procedural `SRGBColorSpace` textures (forehead blaze, wood plank/tile floor, backsplash tiles, soft contact shadow)
- `src/utils/sound.ts` / `exportGlb.ts` / `loadCustomGlb.ts`: Web Audio synth & GLB export/auto-loader
- `src/hooks/useGameState.ts` / `useRoomActions.ts` / `useRoomEffects.ts` / `useMiniGameLoop.ts` / `useFreyaDrag.ts`: Sync state, actions, particles/bubbles, mini-game loop, tap-vs-pickup drag & landing bounce physics
- `src/components/room/RoomBackdrop.tsx`: Subtle ambient CSS gradient backdrop matching the active 3D room palette
- `src/components/pet/Room3D.tsx` / `RoomWindowAndArt.tsx` / `RoomProps3D.tsx`: Cozy 3-wall 3D room shell (angled side wings, wainscoting, rug), arched window (day/sunset/starry night + curtains + sunbeam), framed heart art + fairy string lights, & 4-room prop sets + shop decor
- `src/components/pet/CameraRig.tsx` / `PetCanvas.tsx`: Smooth damped 90° orbit camera rig + height-reactive ground shadow, background drag guarded by `isDraggingPetRef`, day/night lighting
- `src/components/pet/FreyaTemplate.tsx` / `FreyaAccessories.tsx` / `FreyaModel.tsx` / `CanvasErrorBoundary.tsx`: Procedural Freya & `/models/freya.glb` loader with pickup drag (dangling paws + tail wag), drop bounce, and continuous `state.pointer` head look-at
- `src/components/hud/TopHud.tsx` / `StreakPopover.tsx` / `PesoCoin.tsx` / `ActionBar.tsx` / `LiquidNavButton.tsx` / `SideFloatingButtons.tsx` / `BathBubbles.tsx` / `ParticleLayer.tsx`
- `src/components/modals/*`: `SettingsModal`, `PlayerGateModal`, `ReviveStreakModal`, `ActivityLogModal`, `FoodTray`, `ShopModal`, `StickyNoteModal`, `MiniGameModal`, `MiniGameParts`

## 3D Blender Node Names (`FreyaRoot`)
- `Body`, `Collar`, `Tail`, `Paw_FL/FR/BL/BR`
- `Head` -> `HeadMesh`, `Snout`, `Nose`, `Tongue`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Anchor_Hat`, `Anchor_Glasses`

## Status
- **Completed (Steps 1–4)**: PWA skeleton, room, Freya 3D look, 4 needs + decay + care, Wardrobe & Room Shop, mini-game, Sticky Note, Kiss/Hug affection, Firebase Firestore live sync (`localStorage` fallback), Couple Gate, daily Streak + 5x/month revive, Activity Log.
- **Completed (Step 5A)**: Fredoka casual-game HUD, `₱` Peso labels, `TopHud`, `SettingsModal`, 5-button floating `ActionBar` w/ `LiquidNavButton`, `SideFloatingButtons`, 3D Freya template visual polish.
- **Completed (Step 5B)**: Stylized 3D room environment (`Room3D`, `RoomWindowAndArt`, `RoomProps3D`) for `house`/`kitchen`/`toilet`/`bedroom` + Shop Room Decor, simplified ambient `RoomBackdrop`, 90° background look-around (`CameraRig` + `isDraggingPetRef` guard), tap-vs-pickup drag (`useFreyaDrag`) w/ dangling paws, shadow scaling & squishy landing bounce (`pickup`/`land` SFX), and continuous `state.pointer` head look-at on both template and custom `.glb` models.
