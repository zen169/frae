# Frae — AI_NOTES

Cozy Talking-Tom-style virtual pet PWA starring stylized 3D dog **Freya** inside a cozy 3D room.

## Tech Stack
- **Vite 6 + React 18.3 + TypeScript 5.6 + Tailwind CSS 3.4** (`Fredoka` 500/600/700 UI font + glossy 3D circle styling)
- **3D**: `three@0.169` + `@react-three/fiber@8.17` + `@react-three/drei@9.120` (`ACESFilmicToneMapping`, soft fog, zero heavy shadow maps)
- **Sync**: `firebase` modular SDK (Firestore `onSnapshot` live room sync + `localStorage` fallback when `.env` keys are missing)
- **Currency**: Philippine Peso (`₱`) across HUD, Decorate, Food Store, Mini-Game, Wardrobe, and toasts (`coins` field preserved)
- **Icons / Audio**: `lucide-react` + inline SVG icons + zero-dependency Web Audio synthesizer (`pickup`, `land`, `chomp`, `catch` pop, `flush` swirl, tap/care cues)
- **PWA**: `vite-plugin-pwa` (`registerType: 'autoUpdate'`, portrait standalone manifest, `NetworkFirst` runtime caching for `/models/.*`)

## File Map (all edited/new files <180 lines)
- `src/types/game.ts` / `couple.ts` / `items.ts`: Shared state (`v6`), `PetNeeds` (`cleanliness`, `bladder`, composite `hygiene`), `ToiletPhase`, `UiMode` (`'room' | 'wardrobe' | 'decorate' | 'foodStore'`), `FoodCategory`, `SoundKind` (`flush`), `ActivityKind` (`potty`)
- `src/config/coupleConfig.ts` / `themeConfig.ts`: Couple settings + single-source `cozyPalette`, `rooms3D`, `gameHud`, semantic `liquidNav`, Freya colors
- `src/config/petLayoutConfig.ts` / `bathroomConfig.ts` / `wardrobeConfig.ts` / `decorateConfig.ts`: Camera/lights/transforms, `kitchenProps`, `bedroomProps`, `bathroomProps` (`Bathtub3D`, `ToiletBooth3D`, `hygieneWeights` 70/30, `toiletSequence`, `pottySquirm`, `dirtSpots`), Wardrobe framing, Decorate pins
- `src/config/feedingConfig.ts` / `moodConfig.ts` / `gameConfig.ts` / `shopConfig.ts` / `minigameConfig.ts`: Starting state (`v6`), gentle decay, 9 shelf foods (5 original IDs preserved), 11 clothing items, 18 per-room decor items
- `src/lib/firebase.ts` / `src/lib/syncRoom.ts`: Safe Firebase initializer + Firestore `rooms/frae_room_${secretPin}` live sync
- `src/utils/streakHelpers.ts` / `deviceProfile.ts` / `gameStateHelpers.ts` / `gameActions.ts` / `decorActions.ts`: Safe v5->v6 migration (`cleanliness`/`bladder` seeded from `hygiene`, composite 70/30 math), `useToiletBooth`, `finishBath`, `setWardrobeSlot`, `setRoomDecorSlot`, `buyFood`, `feedFromInventory`
- `src/utils/freyaHeadTexture.ts` / `freyaMood.ts` / `freyaFeedingAnim.ts` / `roomTextures.ts` / `sound.ts` / `exportGlb.ts` / `loadCustomGlb.ts`: Procedural textures, mood/eating math, SFX (`flush`), GLB export/loader
- `src/hooks/useGameState.ts` / `useRoomActions.ts` / `useRoomEffects.ts` / `useToiletSequence.ts` / `useMiniGameLoop.ts` / `useFreyaDrag.ts` / `useFoodDrag.ts`: State, actions, Toilet Booth privacy sequence, drag w/ bed/booth glides
- `src/components/room/RoomBackdrop.tsx` / `RoomTransitionOverlay.tsx`: Ambient backdrop + ~290ms warm crossfade veil
- `src/components/pet/Room3D.tsx` / `RoomWindowAndArt.tsx` / `RoomProps3D.tsx` / `Fridge3D.tsx` / `BathroomProps3D.tsx` / `BedroomProps3D.tsx` / `RoomDecorExtras3D.tsx`: 3-wall room, clickable retro `Fridge3D`, `Bathtub3D` (left w/ showerhead) + `ToiletBooth3D` (right w/ swinging door & mini toilet), `Lamp3D`, `Cabinet3D`, & `Bed3D`
- `src/components/pet/CameraRig.tsx` / `PetCanvas.tsx` / `MoodEffects3D.tsx`: Orbit rig w/ room glide, pickup zoom-out, Bed, Wardrobe, Toilet Booth, & Decorate cameras; stink puffs tied to `cleanliness`
- `src/components/pet/FreyaTemplate.tsx` / `FreyaAccessories.tsx` / `FreyaOutfits.tsx` / `FreyaDirtSpots.tsx` / `FreyaModel.tsx` / `CanvasErrorBoundary.tsx`: Procedural Freya & `/models/freya.glb` w/ portaled dirt smudges (`cleanliness` tiers), potty squirm (`bladder < 45%`), 3D outfits, sleep curl, mood, & eating anim
- `src/components/shared/ItemCarouselBar.tsx` / `wardrobe/WardrobeOverlay.tsx` / `decorate/*`: Shared bottom carousel, Wardrobe UI, Decorate `<Html center>` pins & overlay
- `src/components/kitchen/*`: `FoodStoreOverlay` / `FoodStoreShelf` / `FoodStoreCart` (Talking-Tom shelf store) + background-free `KitchenFoodTray` / `KitchenPantryGrid`
- `src/components/hud/*` / `modals/*`: `TopHud`, `ActionBar` (**Furniture**), `SideFloatingButtons` (main room only), `BathBubbles`, `ParticleLayer`, modals

## 3D Blender Node Names (`FreyaRoot`)
- `Body`, `Collar`, `Tail`, `Paw_FL/FR/BL/BR`
- `Head` -> `HeadMesh`, `Snout`, `Nose`, `Tongue`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Anchor_Hat`, `Anchor_Glasses`

## Status
- **Completed (Steps 1–8)**: Cozy 3D pet PWA, Firebase live sync, Streak + revive, Sticky Note, Affection (main room only), Mini-Game, Fredoka `₱` HUD, 4 rooms, 90° orbit, pickup zoom-out, lit awake Bedroom, Wardrobe Mode, Furniture Decorate Mode, `Fridge3D` -> Talking-Tom shelf Food Store, background-free pantry icons, tutorial text removed.
- **Completed (Step 9A)**: Split `hygiene` into `cleanliness` (70%) + `bladder` (30%) with safe v5->v6 migration; removed auto-bubbles on entering Toilet; added `FreyaDirtSpots` (4-tier muddy smudges via `createPortal`) + potty-squirm animation (`bladder < 45%`); redesigned 3D Bathroom with `Bathtub3D` (left w/ showerhead, ready for Step 9B) & interactive `ToiletBooth3D` (right w/ swinging door, mini toilet, ~2.2s wobble + `flush` SFX, `useToiletBooth()` reward & camera glide).
