# Frae — AI_NOTES

Cozy Talking-Tom-style virtual pet PWA starring stylized 3D dog **Freya** inside a cozy 3D room.

## Tech Stack
- **Vite 6 + React 18.3 + TypeScript 5.6 + Tailwind CSS 3.4** (`Fredoka` 500/600/700 UI font + glossy 3D circle styling)
- **3D**: `three@0.169` + `@react-three/fiber@8.17` + `@react-three/drei@9.120` (`ACESFilmicToneMapping`, soft fog, zero heavy shadow maps)
- **Sync**: `firebase` modular SDK (Firestore `onSnapshot` live room sync + `localStorage` fallback when `.env` keys are missing)
- **Currency**: Philippine Peso (`₱`) across HUD, Decorate, Food Store, Mini-Game, Wardrobe, and toasts (`coins` field preserved)
- **Icons / Audio**: `lucide-react` + inline SVG icons + zero-dependency Web Audio synthesizer (`pickup`, `land`, multi-chomp `chomp`, `catch` pop, tap/care cues)
- **PWA**: `vite-plugin-pwa` (`registerType: 'autoUpdate'`, portrait standalone manifest, `NetworkFirst` runtime caching for `/models/.*`)

## File Map (all edited/new files <180 lines)
- `src/types/game.ts` / `couple.ts` / `items.ts`: Shared state (`v5`), `ActiveRoom`, `UiMode` (`'room' | 'wardrobe' | 'decorate' | 'foodStore'`), `FoodCategory` (`'meals' | 'sweets'`), `WardrobeSlot`, `EquippedDecorByRoom`, `SoundKind`, `ActivityKind`
- `src/config/coupleConfig.ts`: Couple settings (`secretPin`, `players`, `timezone`, `revivesPerMonth`, `maxActivityLog`, Firestore room helper)
- `src/config/themeConfig.ts`: Single-source `cozyPalette`, `rooms3D` (`bedroomLit` awake + `bedroom` starry night), `roomTransition`, `gameHud`, semantic `liquidNav`, Freya colors
- `src/config/petLayoutConfig.ts`: Camera, day/night lighting + fog, `roomTransition`, `cameraOrbit` (±45°), `pickup`, `kitchenProps` (`fridge`, `herbPlanter`, `counter`), `bedroomProps`, `headTracking`, transforms
- `src/config/wardrobeConfig.ts`: Wardrobe Mode camera target, Freya placement, door open angle, & 4 circular category buttons
- `src/config/decorateConfig.ts`: Decorate Mode `camera` framing + per-room 3D furniture hotspot `[x, y, z]` coordinates, labels, & persisted slot keys
- `src/config/feedingConfig.ts` / `moodConfig.ts`: Eating/hover timings, drop bounds, mood thresholds
- `src/config/gameConfig.ts` / `shopConfig.ts` / `minigameConfig.ts`: Starting state (`v5`), `DEFAULT_FOOD_INVENTORY`, `FOOD_STORE_CATEGORIES`, 9 shelf foods (5 original IDs preserved: `kibble`, `bone`, `pupcup`, `salmon`, `pupcake` + `milk`, `apple`, `banana`, `strawberry`), 11 clothing items, 18 per-room 3D decor items
- `src/lib/firebase.ts` / `src/lib/syncRoom.ts`: Safe Firebase initializer + Firestore `rooms/frae_room_${secretPin}` live sync
- `src/utils/streakHelpers.ts` / `deviceProfile.ts` / `gameStateHelpers.ts` / `gameActions.ts` / `decorActions.ts`: State migration (`outfit ?? null`, `foodInventory`, `equippedDecorByRoom` preserving saves), `setWardrobeSlot`, `setRoomDecorSlot`, `buyFood`, `feedFromInventory`, `buyAndEquipRoomDecor`, `applyClothingShopAction`
- `src/utils/freyaHeadTexture.ts` / `freyaMood.ts` / `freyaFeedingAnim.ts` / `roomTextures.ts` / `sound.ts` / `exportGlb.ts` / `loadCustomGlb.ts`: Procedural textures, mood/eating math, SFX, GLB export/loader
- `src/hooks/useGameState.ts` / `useRoomActions.ts` / `useRoomEffects.ts` / `useMiniGameLoop.ts` / `useFreyaDrag.ts` / `useFoodDrag.ts`: State, actions, particles, drag w/ bed/floor drop detection
- `src/components/room/RoomBackdrop.tsx` / `RoomTransitionOverlay.tsx`: Ambient backdrop + ~290ms warm crossfade veil
- `src/components/pet/Room3D.tsx` / `RoomWindowAndArt.tsx` / `RoomProps3D.tsx` / `Fridge3D.tsx` / `BedroomProps3D.tsx` / `RoomDecorExtras3D.tsx`: 3-wall room, clickable retro `Fridge3D` (opens `foodStore`), interactive `Lamp3D`, `Cabinet3D`, & `Bed3D`
- `src/components/pet/CameraRig.tsx` / `PetCanvas.tsx` / `MoodEffects3D.tsx`: Orbit rig w/ room glide, pickup zoom-out, Bed, Wardrobe, & Decorate showcase camera; hides Freya/shadow/mood cues in Decorate Mode
- `src/components/pet/FreyaTemplate.tsx` / `FreyaAccessories.tsx` / `FreyaOutfits.tsx` / `FreyaModel.tsx` / `CanvasErrorBoundary.tsx`: Procedural Freya & `/models/freya.glb` w/ `visible` toggle, 3D outfits, bed sleep curl, mood, hover, & eating anim
- `src/components/shared/ItemCarouselBar.tsx`: Unified bottom `<` Item Name | `Equipped ✓` / `Wear` or `Equip` / `🔒 ₱ Price` `>` live-preview bar
- `src/components/wardrobe/WardrobeOverlay.tsx`: Talking-Tom-style dressing UI (Done + `₱`, 4 circular categories, shared `ItemCarouselBar`)
- `src/components/decorate/DecorateHotspots3D.tsx` / `DecorateOverlay.tsx`: `<Html center>` glossy 3D furniture pointer pins + Done / Room Title / `₱` top bar + shared `ItemCarouselBar` (no tutorial pills)
- `src/components/kitchen/FoodStoreOverlay.tsx` / `FoodStoreShelf.tsx` / `FoodStoreCart.tsx`: Full-screen Talking-Tom shelf store (warm honey-amber backdrop, 3 wooden shelves w/ ceramic saucers, `₱ Price` pills, `xN` badges, wire cart SVG w/ flying-food drop anim, `<`/`>` category arrows)
- `src/components/kitchen/KitchenFoodTray.tsx` / `KitchenPantryGrid.tsx`: Clean background-free floating food icons (`xN` corner badge only, `<`/`>` only when >3 owned; empty state shows glossy Cart button)
- `src/components/hud/*`: `TopHud`, `StreakPopover`, `PesoCoin`, `ActionBar` (**Furniture** `ArmchairIcon`), `NavIcons`, `LiquidNavButton`, `SideFloatingButtons`, `BathBubbles`, `ParticleLayer`
- `src/components/modals/*`: `SettingsModal`, `PlayerGateModal`, `ReviveStreakModal`, `ActivityLogModal`, `StickyNoteModal`, `MiniGameModal`, `MiniGameParts`

## 3D Blender Node Names (`FreyaRoot`)
- `Body`, `Collar`, `Tail`, `Paw_FL/FR/BL/BR`
- `Head` -> `HeadMesh`, `Snout`, `Nose`, `Tongue`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Anchor_Hat`, `Anchor_Glasses`

## Status
- **Completed (Steps 1–7B)**: Cozy 3D pet PWA, Firebase live sync, Streak + revive, Sticky Note, Affection Kiss/Hug hover & long-press, Mini-Game, Fredoka `₱` HUD, 4 rooms, 90° orbit, pickup zoom-out, lit awake Bedroom (`Cabinet3D`, `Bed3D`, `Lamp3D`), Wardrobe Mode, Furniture Decorate Mode (`<Html center>` pins + shared `ItemCarouselBar`).
- **Completed (Step 8)**: Added clickable retro 3D Kitchen Refrigerator (`Fridge3D` in `petLayoutConfig.ts`), full-screen Talking-Tom shelf Food Store (`uiMode === 'foodStore'`, `FoodStoreOverlay` + `FoodStoreCart`, 2 categories / 9 shelf foods preserving all 5 original IDs, flying-to-cart drop anim + pop sound), removed KitchenBuyGrid/tabs, stripped all food card backgrounds in `KitchenPantryGrid`, and removed tutorial hint texts app-wide.
