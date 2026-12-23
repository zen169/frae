# Frae — AI_NOTES

Cozy Talking-Tom-style virtual pet PWA starring stylized 3D dog **Freya** over a 2D illustrated room.

## Tech Stack
- **Vite 6 + React 18.3 + TypeScript 5.6 + Tailwind CSS 3.4** (`Fredoka` 500/600/700 UI font + glossy 3D circle styling)
- **3D**: `three@0.169` + `@react-three/fiber@8.17` + `@react-three/drei@9.120`
- **Sync**: `firebase` modular SDK (Firestore `onSnapshot` live room sync + seamless `localStorage` fallback when `.env` keys are missing)
- **Currency**: Philippine Peso (`₱`) display across HUD, Shop, FoodTray, Mini-Game, and toasts (internal `coins` field preserved for sync compatibility)
- **Icons / Audio**: `lucide-react` + inline SVG icons + zero-dependency Web Audio synthesizer
- **PWA**: `vite-plugin-pwa` (`registerType: 'autoUpdate'`, portrait standalone manifest, `NetworkFirst` runtime caching for `/models/.*`)

## File Map (all files <180 lines)
- `src/types/game.ts` / `couple.ts` / `items.ts`: Shared state, `ActiveRoom` (`house`/`kitchen`/`toilet`/`bedroom`), couple identity, activity log, streak, and UI item types
- `src/config/coupleConfig.ts`: **ALL editable couple settings** (`secretPin`, `players`, `timezone`, `revivesPerMonth`, `maxActivityLog`, `deviceProfileKey`, Firestore room path helper)
- `src/config/themeConfig.ts`: Room day/night colors, HUD chrome, `gameHud` glossy gradients, `liquidNav` threshold colors (`>=70` green, `50-69` yellow, `30-49` orange, `<30` red), Freya palette
- `src/config/petLayoutConfig.ts`: Camera, drag physics, lighting, Freya transforms (forward-aligned eyes & collar tag), animation timings
- `src/config/gameConfig.ts` / `shopConfig.ts` / `minigameConfig.ts`: Starting state (`v4`), decay/sleep rates, XP curve, sticky note & affection defaults, shop & mini-game tuning
- `src/lib/firebase.ts` / `src/lib/syncRoom.ts`: Safe Firebase initializer + Firestore `rooms/frae_room_${secretPin}` listener & explicit `pushRoomState`
- `src/utils/streakHelpers.ts` / `deviceProfile.ts` / `gameStateHelpers.ts` / `gameActions.ts`: Timezone-aware streak + 5x/month revive, device unlock, decay/XP/activity reducers
- `src/utils/freyaHeadTexture.ts`: Procedural `512x512` `SRGBColorSpace` `CanvasTexture` for `HeadMesh` giving a smooth, feathered creamy-white forehead blaze
- `src/utils/sound.ts` / `exportGlb.ts` / `loadCustomGlb.ts`: Web Audio synth & GLB export/auto-loader
- `src/hooks/useGameState.ts` / `useRoomActions.ts` / `useRoomEffects.ts` / `useMiniGameLoop.ts`: Sync state hook, room actions, particles/bubbles, 60fps mini-game loop
- `src/components/room/RoomBackdrop.tsx`: 2D SVG room with sleep dimming, subtle `activeRoom` tints (kitchen warmth, toilet mist), and equipped room upgrades
- `src/components/hud/TopHud.tsx` / `StreakPopover.tsx`: Level badge w/ thick green SVG XP ring, centered dark `₱` balance pill w/ oversized gold `PesoCoin`, vertical right stack (Streak + popover, Activity Log bell w/ unread dot, Settings gear)
- `src/components/hud/PesoCoin.tsx`: Reusable glossy gold `₱` coin badge (`sm`/`md`/`lg`)
- `src/components/hud/ActionBar.tsx` / `LiquidNavButton.tsx`: 5 floating glossy circular nav buttons (no outer dock box) — Shop (solid purple) + House (Happiness), Kitchen (Hunger), Toilet (Hygiene), Bedroom (Energy) w/ bottom-to-top liquid fill
- `src/components/hud/SideFloatingButtons.tsx`: Bottom-left Mini-Game + Sticky Note (w/ unread dot), bottom-right pink Affection heart w/ Kiss/Hug popout
- `src/components/hud/BathBubbles.tsx` / `ParticleLayer.tsx`: Soap bubbles & emoji bursts
- `src/components/modals/SettingsModal.tsx`: Sound Mute toggle, Active Player & Live/Local status + Switch Player/Lock Room, 3D model status + `Export .glb`
- `src/components/modals/PlayerGateModal.tsx` / `ReviveStreakModal.tsx` / `ActivityLogModal.tsx` / `FoodTray.tsx` / `ShopModal.tsx` / `StickyNoteModal.tsx` / `MiniGameModal.tsx` / `MiniGameParts.tsx`
- `src/components/pet/FreyaTemplate.tsx` / `FreyaAccessories.tsx` / `FreyaModel.tsx` / `PetCanvas.tsx` / `CanvasErrorBoundary.tsx`

## 3D Blender Node Names (`FreyaRoot`)
- `Body`, `Collar`, `Tail`, `Paw_FL/FR/BL/BR`
- `Head` -> `HeadMesh`, `Snout`, `Nose`, `Tongue`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Anchor_Hat`, `Anchor_Glasses`

## Status
- **Completed (Steps 1–4)**: PWA skeleton, 2D room, Freya 3D look, 4 needs + decay + care, 3D Wardrobe & 2D Room Shop, "Catch the Treats" mini-game, Couple Sticky Note, Kiss/Hug affection, Firebase Firestore live sync (`localStorage` fallback), Couple Gate, daily Streak (`Feed`+`Pet`) + 5x/month revive, 25-entry Activity Log.
- **Completed (Step 5A)**: Fredoka casual-game typography & glossy 3D circle buttons (no thick white outlines), redesigned minimal `TopHud` (Level XP ring, centered `₱` pill w/ oversized gold coin, right Streak/Bell/Settings stack), `SettingsModal` (sound, player/sync, `.glb` export), `LiquidNavButton` + 5-button floating `ActionBar` wired to `activeRoom` (`house`/`kitchen`/`toilet`/`bedroom`), clean `SideFloatingButtons` (Mini-Game, Sticky Note w/ unread dot, Affection Kiss/Hug popout), `₱` Peso labels across UI, and 3D Freya template visual fixes (ear separation, smooth textured forehead blaze, aligned dual eye catchlights, forward collar tag + bail ring).
