# Frae — AI_NOTES

Cozy Talking-Tom-style virtual pet PWA starring stylized 3D dog **Freya** inside a cozy 3D room.

## Tech Stack
- **Vite 6 + React 18.3 + TypeScript 5.6 + Tailwind CSS 3.4** (`Fredoka` 500/600/700 UI font + glossy 3D circle styling)
- **3D**: `three@0.169` + `@react-three/fiber@8.17` + `@react-three/drei@9.120` (`ACESFilmicToneMapping`, soft fog, zero heavy shadow maps)
- **Sync**: `firebase` modular SDK (Firestore `onSnapshot` live room sync + `localStorage` fallback when `.env` keys are missing)
- **Currency**: Philippine Peso (`₱`) across HUD, Shop, Mini-Game, and toasts (`coins` field preserved)
- **Icons / Audio**: `lucide-react` + inline SVG icons + zero-dependency Web Audio synthesizer (`pickup`, `land`, multi-chomp `chomp`, tap/care cues)
- **PWA**: `vite-plugin-pwa` (`registerType: 'autoUpdate'`, portrait standalone manifest, `NetworkFirst` runtime caching for `/models/.*`)

## File Map (all edited/new files <180 lines)
- `src/types/game.ts` / `couple.ts` / `items.ts`: Shared state (`v5`), `ActiveRoom`, `EquippedDecorByRoom`, `ShopTab`, `SoundKind`, `ActivityKind` (+ `shop`)
- `src/config/coupleConfig.ts`: Editable couple settings (`secretPin`, `players`, `timezone`, `revivesPerMonth`, `maxActivityLog`, Firestore room helper)
- `src/config/themeConfig.ts`: Single-source `cozyPalette` (honey-caramel, cream, terracotta-rose, cocoa), `rooms3D` (+ `fogColor`), `roomTransition`, `gameHud`, semantic `liquidNav`, Freya colors
- `src/config/petLayoutConfig.ts`: Pulled-back camera, day/night cinematic `lighting` + fog/exposure, `roomTransition` glide, `cameraOrbit` (±45°), `pickup` physics, `headTracking`, transforms
- `src/config/feedingConfig.ts`: Eating celebration & food-hover anticipation timings, drop zone bounds, heart/crumb particle config
- `src/config/moodConfig.ts` / `src/utils/freyaMood.ts` / `src/utils/freyaFeedingAnim.ts`: `<70/<50/<30` mood math + excited hover & multi-stage chomp/bliss eating animation math
- `src/config/gameConfig.ts` / `shopConfig.ts` / `minigameConfig.ts`: Starting state (`v5`), `DEFAULT_FOOD_INVENTORY` (`{ kibble: 3, bone: 1 }`), 5 consumable foods (`₱15–₱120`), 8 clothing items, per-room 3D decor (House/Kitchen/Toilet/Bedroom), `ROOM_DECOR_TABS`, `KITCHEN_PANTRY_PAGE_SIZE`
- `src/lib/firebase.ts` / `src/lib/syncRoom.ts`: Safe Firebase initializer + Firestore `rooms/frae_room_${secretPin}` live sync
- `src/utils/streakHelpers.ts` / `deviceProfile.ts` / `gameStateHelpers.ts` / `gameActions.ts`: Safe v4→v5 migration (`foodInventory` + `equippedDecorByRoom` preserving `coins`, `level`, `xp`, `streak`, `stickyNote`, `ownedItems`, & mirroring `house` to legacy `equippedRoom`), `buyFood`, `feedFromInventory`, `buyAndEquipRoomDecor`, `applyClothingShopAction`
- `src/utils/freyaHeadTexture.ts` / `roomTextures.ts` / `sound.ts` / `exportGlb.ts` / `loadCustomGlb.ts`: Procedural textures, multi-chomp SFX, GLB export/auto-loader (`Tongue`/`Snout` tracked)
- `src/hooks/useGameState.ts` / `useRoomActions.ts` / `useRoomEffects.ts` / `useMiniGameLoop.ts` / `useFreyaDrag.ts` / `useFoodDrag.ts`: State, actions, particles, mini-game loop, exact `grabOffset` pickup + lift ease + impact bounce, pointer drag-to-feed hook
- `src/components/room/RoomBackdrop.tsx` / `RoomTransitionOverlay.tsx`: Ambient backdrop + ~290ms warm crossfade/blur room switch veil
- `src/components/pet/Room3D.tsx` / `RoomWindowAndArt.tsx` / `RoomProps3D.tsx` / `RoomDecorExtras3D.tsx`: Cozy 3-wall 3D room shell, arched window, tinted fairy/spa/star lights, per-room rugs, and 3D shop decor for all 4 rooms
- `src/components/pet/CameraRig.tsx` / `PetCanvas.tsx` / `MoodEffects3D.tsx`: Orbit rig w/ room-switch glide, contact shadow, filmic golden-hour/lavender/rim lighting + fog, stink puffs & `🍖` craving cue
- `src/components/pet/FreyaTemplate.tsx` / `FreyaAccessories.tsx` / `FreyaModel.tsx` / `CanvasErrorBoundary.tsx`: Procedural Freya & `/models/freya.glb` loader w/ drag, look-at (tracks dragged food), mood posture, hover anticipation, & 1.25s eating animation
- `src/components/kitchen/KitchenFoodTray.tsx`: Compact paginated floating pantry bar (`3/page`, owned foods only, empty-state shop CTA, touch+mouse pointer drag-to-feed with floating sprite)
- `src/components/hud/*`: `TopHud`, `StreakPopover`, `PesoCoin`, `ActionBar`, `NavIcons`, `LiquidNavButton`, `SideFloatingButtons`, `BathBubbles`, `ParticleLayer`
- `src/components/modals/*`: `ShopModal` + `ShopGrid` (3 tabs: Food / Decorations w/ 4 room sub-pills / Clothing), `SettingsModal`, `PlayerGateModal`, `ReviveStreakModal`, `ActivityLogModal`, `StickyNoteModal`, `MiniGameModal`, `MiniGameParts`

## 3D Blender Node Names (`FreyaRoot`)
- `Body`, `Collar`, `Tail`, `Paw_FL/FR/BL/BR`
- `Head` -> `HeadMesh`, `Snout`, `Nose`, `Tongue`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Anchor_Hat`, `Anchor_Glasses`

## Status
- **Completed (Steps 1–6A)**: Cozy 3D pet PWA, Firebase live sync, Streak + 5x/month revive, Sticky Note, Affection, Mini-Game (house hover / long-press), Fredoka `₱` HUD, 4-room 3D environment, 90° orbit, non-teleporting `grabOffset` pickup, warm crossfade + camera glide transitions, stat-driven `<70/<50/<30` mood animations.
- **Completed (Step 6B)**: State `v5` with safe v4→v5 migration (`foodInventory` starter `{ kibble: 3, bone: 1 }`, `equippedDecorByRoom` migrating `equippedRoom`→`house` without resetting saves), 3-category Shop (`Food` consumables with `Owned: xN`, `Decorations` with House/Kitchen/Toilet/Bedroom 3D decor, `Clothing`), floating paginated Kitchen Drag-to-Feed pantry bar (`3/page`, empty-state Open Food Shop CTA, touch+mouse drag), excited food-hover tracking/anticipation, 1.25s multi-stage chomp/bliss eating animation (Template & `.glb`), crumb/heart particles, and multi-chomp SFX.
