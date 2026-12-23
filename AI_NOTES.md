# Frae — AI_NOTES

Cozy Talking-Tom-style virtual pet PWA starring stylized 3D dog **Freya** inside a cozy 3D room.

## Tech Stack
- **Vite 6 + React 18.3 + TypeScript 5.6 + Tailwind CSS 3.4** (`Fredoka` 500/600/700 UI font + glossy 3D circle styling)
- **3D**: `three@0.169` + `@react-three/fiber@8.17` + `@react-three/drei@9.120` (`ACESFilmicToneMapping`, soft fog, zero heavy shadow maps)
- **Sync**: `firebase` modular SDK (Firestore `onSnapshot` live room sync + `localStorage` fallback when `.env` keys are missing)
- **Currency**: Philippine Peso (`₱`) display across HUD, Shop, FoodTray, Mini-Game, and toasts (`coins` field preserved)
- **Icons / Audio**: `lucide-react` + inline SVG icons + zero-dependency Web Audio synthesizer (`pickup`, `land`, tap/care cues)
- **PWA**: `vite-plugin-pwa` (`registerType: 'autoUpdate'`, portrait standalone manifest, `NetworkFirst` runtime caching for `/models/.*`)

## File Map (all edited/new files <180 lines)
- `src/types/game.ts` / `couple.ts` / `items.ts`: Shared state, `ActiveRoom`, `SoundKind`, couple identity, streak
- `src/config/coupleConfig.ts`: Editable couple settings (`secretPin`, `players`, `timezone`, `revivesPerMonth`, `maxActivityLog`, Firestore room helper)
- `src/config/themeConfig.ts`: Single-source `cozyPalette` (honey-caramel, cream, terracotta-rose, cocoa), `rooms3D` (+ `fogColor`), `roomTransition`, `gameHud`, semantic `liquidNav`, Freya colors
- `src/config/petLayoutConfig.ts`: Pulled-back camera, day/night cinematic `lighting` + fog/exposure, `roomTransition` glide, `cameraOrbit` (±45°), `pickup` physics, `headTracking`, transforms
- `src/config/moodConfig.ts` / `src/utils/freyaMood.ts`: `<70/<50/<30` mood thresholds, eyelid/blink/breath/ear/tail/smile/tongue/sway/shake math
- `src/config/gameConfig.ts` / `shopConfig.ts` / `minigameConfig.ts`: Starting state (`v4`), decay/sleep rates, XP curve, sticky note & affection defaults, shop & mini-game tuning
- `src/lib/firebase.ts` / `src/lib/syncRoom.ts`: Safe Firebase initializer + Firestore `rooms/frae_room_${secretPin}` live sync
- `src/utils/streakHelpers.ts` / `deviceProfile.ts` / `gameStateHelpers.ts` / `gameActions.ts`: Streak + 5x/month revive, device unlock, decay/XP/activity reducers
- `src/utils/freyaHeadTexture.ts` / `roomTextures.ts` / `sound.ts` / `exportGlb.ts` / `loadCustomGlb.ts`: Procedural textures, audio, GLB export/auto-loader (`Tongue` tracked)
- `src/hooks/useGameState.ts` / `useRoomActions.ts` / `useRoomEffects.ts` / `useMiniGameLoop.ts` / `useFreyaDrag.ts`: State, actions, particles, mini-game loop, exact `grabOffset` pickup + lift ease + impact bounce
- `src/components/room/RoomBackdrop.tsx` / `RoomTransitionOverlay.tsx`: Ambient backdrop + ~290ms warm crossfade/blur room switch veil
- `src/components/pet/Room3D.tsx` / `RoomWindowAndArt.tsx` / `RoomProps3D.tsx`: Cozy 3-wall 3D room shell, arched window, heart art, fairy lights (`toneMapped={false}`), 4-room props + shop decor
- `src/components/pet/CameraRig.tsx` / `PetCanvas.tsx` / `MoodEffects3D.tsx`: Orbit rig w/ room-switch glide, contact shadow, filmic golden-hour/lavender/rim lighting + fog, stink puffs & `🍖` craving cue
- `src/components/pet/FreyaTemplate.tsx` / `FreyaAccessories.tsx` / `FreyaModel.tsx` / `CanvasErrorBoundary.tsx`: Procedural Freya & `/models/freya.glb` loader w/ drag, look-at, & stat-driven face/posture moods
- `src/components/hud/TopHud.tsx` / `StreakPopover.tsx` / `PesoCoin.tsx` / `ActionBar.tsx` / `NavIcons.tsx` / `LiquidNavButton.tsx` / `SideFloatingButtons.tsx` / `BathBubbles.tsx` / `ParticleLayer.tsx`
- `src/components/modals/*`: `SettingsModal`, `PlayerGateModal`, `ReviveStreakModal`, `ActivityLogModal`, `FoodTray`, `ShopModal`, `StickyNoteModal`, `MiniGameModal`, `MiniGameParts`

## 3D Blender Node Names (`FreyaRoot`)
- `Body`, `Collar`, `Tail`, `Paw_FL/FR/BL/BR`
- `Head` -> `HeadMesh`, `Snout`, `Nose`, `Tongue`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Anchor_Hat`, `Anchor_Glasses`

## Status
- **Completed (Steps 1–5B)**: Full cozy 3D pet PWA, Firebase live sync, Streak + 5x/month revive, Shop, Mini-Game, Sticky Note, Affection, Fredoka `₱` HUD, 4-room 3D environment, 90° orbit, tap-vs-pickup drag, continuous look-at.
- **Completed (Step 6A)**: Single-source warm cozy theme (`cozyPalette`, semantic liquid meters only), 80px Level circle w/ thick cream XP ring, Mini-Game revealed via Main House hover (PC bridge) / ~380ms long-press (touch), pulled-back camera + `ACESFilmicToneMapping` golden-hour/lavender/rim lighting + room fog, exact non-teleporting `grabOffset` pickup w/ lift ease, ~290ms warm crossfade + camera glide room transitions, and stat-driven `<70/<50/<30` mood animations (eyelids, blink, breath, tail, ears, tongue, smile->pout, sway, shake, stink puffs, `🍖` craving cue).
