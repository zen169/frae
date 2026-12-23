# Frae — AI_NOTES

Cozy Talking-Tom-style virtual pet PWA starring stylized 3D dog **Freya** inside a cozy 3D room.

## Tech Stack
- **Vite 6 + React 18.3 + TypeScript 5.6 + Tailwind CSS 3.4** (`Fredoka` 500/600/700 UI font + glossy 3D circle styling)
- **3D**: `three@0.169` + `@react-three/fiber@8.17` + `@react-three/drei@9.120` (`ACESFilmicToneMapping`, soft fog, zero heavy shadow maps)
- **Sync**: `firebase` modular SDK (Firestore `onSnapshot` live room sync + `localStorage` fallback when `.env` keys are missing)
- **Currency**: Philippine Peso (`₱`) across HUD, Shop, Mini-Game, Wardrobe, and toasts (`coins` field preserved)
- **Icons / Audio**: `lucide-react` + inline SVG icons + zero-dependency Web Audio synthesizer (`pickup`, `land`, multi-chomp `chomp`, tap/care cues)
- **PWA**: `vite-plugin-pwa` (`registerType: 'autoUpdate'`, portrait standalone manifest, `NetworkFirst` runtime caching for `/models/.*`)

## File Map (all edited/new files <180 lines)
- `src/types/game.ts` / `couple.ts` / `items.ts`: Shared state (`v5`), `ActiveRoom`, `UiMode` (`'room' | 'wardrobe'`), `WardrobeSlot` (`hat | glasses | collar | outfit`), `EquippedDecorByRoom`, `ShopTab`, `SoundKind`, `ActivityKind`
- `src/config/coupleConfig.ts`: Editable couple settings (`secretPin`, `players`, `timezone`, `revivesPerMonth`, `maxActivityLog`, Firestore room helper)
- `src/config/themeConfig.ts`: Single-source `cozyPalette`, `rooms3D` (`bedroomLit` awake + `bedroom` starry night), `roomTransition`, `gameHud`, semantic `liquidNav`, Freya colors
- `src/config/petLayoutConfig.ts`: Camera, day/night lighting + fog, `roomTransition`, `cameraOrbit` (±45°), `pickup` physics (`pickupZoomOffsetZ: 1.25`), `bedroomProps` bounds/positions, `headTracking`, transforms
- `src/config/wardrobeConfig.ts`: Wardrobe Mode camera target, Freya placement, door open angle, & 4 circular category buttons (`Hat`, `Shades`, `Collar`, `Clothes`)
- `src/config/feedingConfig.ts` / `moodConfig.ts`: Eating/hover timings, drop bounds, mood thresholds
- `src/config/gameConfig.ts` / `shopConfig.ts` / `minigameConfig.ts`: Starting state (`v5`, `outfit: null`), `DEFAULT_FOOD_INVENTORY`, 5 foods (`₱15–₱120`), 11 clothing items (8 accessories + 3 outfits: `outfit_sweater`, `outfit_vest`, `outfit_hoodie`), per-room 3D decor
- `src/lib/firebase.ts` / `src/lib/syncRoom.ts`: Safe Firebase initializer + Firestore `rooms/frae_room_${secretPin}` live sync
- `src/utils/streakHelpers.ts` / `deviceProfile.ts` / `gameStateHelpers.ts` / `gameActions.ts`: Safe migration (`outfit ?? null`, `foodInventory`, `equippedDecorByRoom` preserving saves), `applySetWardrobeSlotAction`, `buyFood`, `feedFromInventory`, `buyAndEquipRoomDecor`, `applyClothingShopAction`
- `src/utils/freyaHeadTexture.ts` / `freyaMood.ts` / `freyaFeedingAnim.ts` / `roomTextures.ts` / `sound.ts` / `exportGlb.ts` / `loadCustomGlb.ts`: Procedural textures, mood/eating math, SFX, GLB export/loader
- `src/hooks/useGameState.ts` / `useRoomActions.ts` / `useRoomEffects.ts` / `useMiniGameLoop.ts` / `useFreyaDrag.ts` / `useFoodDrag.ts`: State (`setWardrobeSlot`), actions, particles, drag w/ bed/floor drop detection + Wardrobe lock
- `src/components/room/RoomBackdrop.tsx` / `RoomTransitionOverlay.tsx`: Ambient backdrop (`bedroomLit` when awake) + ~290ms warm crossfade veil
- `src/components/pet/Room3D.tsx` / `RoomWindowAndArt.tsx` / `RoomProps3D.tsx` / `BedroomProps3D.tsx` / `RoomDecorExtras3D.tsx`: 3-wall room, shifted bedroom window/art, interactive `Lamp3D`, `Cabinet3D` (animated doors), and `Bed3D`
- `src/components/pet/CameraRig.tsx` / `PetCanvas.tsx` / `MoodEffects3D.tsx`: Orbit rig w/ room glide, pickup zoom-out, & Wardrobe camera framing; shadow following X/Y/Z
- `src/components/pet/FreyaTemplate.tsx` / `FreyaAccessories.tsx` / `FreyaOutfits.tsx` / `FreyaModel.tsx` / `CanvasErrorBoundary.tsx`: Procedural Freya & `/models/freya.glb` w/ 3D outfits on `Body`, bed cozy sleep curl, mood, hover, & eating anim
- `src/components/wardrobe/WardrobeOverlay.tsx`: Talking-Tom-style dressing UI (Done + `₱` top bar, 4 circular categories around Freya, `<` Name + `Equipped ✓`/`Wear`/`🔒 ₱` `>` selector)
- `src/components/kitchen/KitchenFoodTray.tsx`: Paginated floating pantry bar (`3/page`, owned foods, drag-to-feed)
- `src/components/hud/*`: `TopHud`, `StreakPopover`, `PesoCoin`, `ActionBar`, `NavIcons`, `LiquidNavButton`, `SideFloatingButtons` (Heart hover / 380ms long-press Kiss & Hug), `BathBubbles`, `ParticleLayer`
- `src/components/modals/*`: `ShopModal` + `ShopGrid` (kept working until Step 7B), `SettingsModal`, `PlayerGateModal`, `ReviveStreakModal`, `ActivityLogModal`, `StickyNoteModal`, `MiniGameModal`, `MiniGameParts`

## 3D Blender Node Names (`FreyaRoot`)
- `Body`, `Collar`, `Tail`, `Paw_FL/FR/BL/BR`
- `Head` -> `HeadMesh`, `Snout`, `Nose`, `Tongue`, `Eye_L`, `Eye_R`, `Ear_L`, `Ear_R`, `Anchor_Hat`, `Anchor_Glasses`

## Status
- **Completed (Steps 1–6B)**: Cozy 3D pet PWA, Firebase live sync, Streak + revive, Sticky Note, Affection, Mini-Game, Fredoka `₱` HUD, 4 rooms, 90° orbit, `grabOffset` pickup, mood anims, state `v5`, 3-tab Shop, Kitchen drag-to-feed, eating anim & SFX.
- **Completed (Step 7A)**: Heart hover (PC) & 380ms long-press (phone) revealing circular **Kiss 💋** / **Hug 🤗** buttons (quick tap sends default Kiss); pickup-only camera zoom-out (`isPickedUpRef` past 8px threshold, `pickupZoomOffsetZ: 1.25`); lit awake Bedroom (no auto-sleep on entry; leaving/stepping off bed wakes cleanly) w/ `Cabinet3D` (left, ~110° full open doors), `Bed3D` (right), & `Lamp3D` (right beside bed w/ pull-chain, sole sleep/light toggle); camera glides to Bed+Lamp when on bed & straight in front of open Cabinet with Freya moved there in **Wardrobe Mode** (`WardrobeOverlay`, live preview `<`/`>`, owned/equip/buy pill, `outfit` slot).
