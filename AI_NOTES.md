# Frae — AI_NOTES

Cozy Talking-Tom-style virtual pet PWA starring stylized 3D dog **Freya** over a 2D illustrated room.

## Tech Stack
- **Vite 6 + React 18.3 + TypeScript 5.6 + Tailwind CSS 3.4**
- **3D**: `three@0.169` + `@react-three/fiber@8.17` + `@react-three/drei@9.120`
- **Sync**: `firebase` modular SDK (Firestore `onSnapshot` live room sync + seamless `localStorage` fallback when `.env` keys are missing)
- **Icons / Audio**: `lucide-react` + zero-dependency Web Audio synthesizer
- **PWA**: `vite-plugin-pwa` (`registerType: 'autoUpdate'`, portrait standalone manifest, `NetworkFirst` runtime caching for `/models/.*`)

## File Map (all new/updated files <180 lines)
- `src/types/game.ts` / `src/types/couple.ts` / `src/types/items.ts`: Shared state, couple identity, activity log, streak, and UI item types
- `src/config/coupleConfig.ts`: **ALL editable couple settings** (`secretPin`, `players`, `timezone`, `revivesPerMonth`, `maxActivityLog`, `deviceProfileKey`, Firestore room path helper)
- `src/config/themeConfig.ts`: Room day/night colors, HUD chrome, real-Freya palette
- `src/config/petLayoutConfig.ts`: Camera, drag physics, lighting, Freya transforms, animation timings
- `src/config/gameConfig.ts`: Starting state (`v4`), decay/sleep rates, XP curve, sticky note & affection defaults, action bar items
- `src/config/shopConfig.ts` / `src/config/minigameConfig.ts`: Editable food/wardrobe/room shop items & mini-game tuning
- `.env.example`: Firebase Web App environment variable template (`VITE_FIREBASE_*`)
- `src/lib/firebase.ts`: Safe modular Firebase initializer (exports `db = null`, `isFirebaseConfigured = false` when env vars are missing/empty)
- `src/lib/syncRoom.ts`: Firestore `rooms/frae_room_${secretPin}` listener (`onSnapshot`, never writes inside listener) and explicit `pushRoomState`
- `src/utils/streakHelpers.ts`: Pure timezone-aware (`Intl.DateTimeFormat('en-CA')`) streak, daily Feed+Pet check, missed-day, monthly 5x revive rollover helpers
- `src/utils/deviceProfile.ts`: Local `frae_device_profile` unlock/PIN/player helper
- `src/utils/gameStateHelpers.ts`: Decay math (`computeDecayedNeeds`), XP curve, `appendActivity`, `mergeGameState`, `localStorage` persistence
- `src/utils/gameActions.ts`: Pure action reducers (touch, feed, bath, sleep, shop, mini-game, note, affection, streak revive/reset + activity logging)
- `src/hooks/useGameState.ts`: State hook wiring Firestore live sync, 30s visual decay/rollover clock (zero write spam), and player-attributed actions
- `src/hooks/useRoomActions.ts` / `src/hooks/useRoomEffects.ts` / `src/hooks/useMiniGameLoop.ts`: Interaction handlers, toasts/particles/bubbles, 60fps mini-game loop
- `src/utils/sound.ts` / `src/utils/exportGlb.ts` / `src/utils/loadCustomGlb.ts`: Web Audio synth & GLB export/auto-loader
- `src/components/room/RoomBackdrop.tsx` / `StickyNoteWidget.tsx`: 2D SVG room + pinned wall sticky note
- `src/components/hud/TopHud.tsx` / `StreakBadge.tsx` / `PlayerSyncPill.tsx` / `ActionBar.tsx` / `AffectionButton.tsx` / `BathBubbles.tsx` / `ParticleLayer.tsx`
- `src/components/modals/PlayerGateModal.tsx`: First-visit PIN + "Who's playing?" gate & player switcher
- `src/components/modals/ReviveStreakModal.tsx`: TikTok-style broken-streak revive prompt (`5x/month`)
- `src/components/modals/ActivityLogModal.tsx`: Shared 25-entry activity feed modal (zero extra Firestore reads)
- `src/components/modals/FoodTray.tsx` / `ShopModal.tsx` / `StickyNoteModal.tsx` / `MiniGameModal.tsx` / `MiniGameParts.tsx`
- `src/components/pet/FreyaTemplate.tsx` / `FreyaAccessories.tsx` / `FreyaModel.tsx` / `PetCanvas.tsx` / `CanvasErrorBoundary.tsx`

## 3D Blender Node Names (`FreyaRoot`)
- `Body`, `Collar`, `Tail`, `Paw_FL/FR/BL/BR`
- `Head` -> `HeadMesh`, `Snout`, `Nose`, `Tongue`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Anchor_Hat`, `Anchor_Glasses`

## Status
- **Completed (Step 1)**: Skeleton, PWA, 2D room, HUD, Blender-ready 3D template, `.glb` export/auto-loader, SFX, `localStorage`.
- **Completed (Step 2)**: Real Freya 3D look, 4 needs + decay + level-up bonus, Feed/Pet/Bath/Sleep care, 3D Wardrobe & 2D Room Shop.
- **Completed (Step 3)**: "Catch the Treats" mini-game, Couple Sticky Note wall widget + editor modal, Send Kiss/Hug button + banner & bounce.
- **Completed (Step 4)**: Modular Firebase Firestore live sync (`rooms/frae_room_${secretPin}` with safe `localStorage` fallback), Couple Gate (`PlayerGateModal`) + player switcher & `Live`/`Local` status dot, timezone-aware Daily Streak (`Feed` + `Pet`) with 5x/month TikTok-style revive, shared 25-entry Activity Log inside the single room doc, and incoming partner Kiss/Hug celebrations.
