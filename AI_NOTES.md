# Frae — AI_NOTES

Cozy Talking-Tom-style virtual pet PWA starring stylized 3D dog **Freya** over a 2D illustrated room.

## Tech Stack
- **Vite 6 + React 18.3 + TypeScript 5.6 + Tailwind CSS 3.4**
- **3D**: `three@0.169` + `@react-three/fiber@8.17` + `@react-three/drei@9.120` (compatible React 18 peer set)
- **Icons / Audio**: `lucide-react` + zero-dependency Web Audio synthesizer
- **PWA**: `vite-plugin-pwa` (`registerType: 'autoUpdate'`, portrait standalone manifest `#FFF5EB`, `NetworkFirst` runtime caching for `/models/.*`)

## File Map (all files kept <180 lines)
- `vite.config.ts`: React + PWA manifest + Workbox `NetworkFirst` rule for `/models/.*`
- `index.html`: iOS `viewport-fit=cover`, safe-area meta, Nunito font, PWA icons
- `src/index.css`: Tailwind base, safe-area padding helpers, particle/toast keyframes
- `src/main.tsx`: React root mount
- `src/App.tsx`: Mobile-first phone frame (`max-w-[430px]` desktop), composition, particles, toasts
- `src/types/game.ts`: Shared interfaces (`GameState`, `TouchPart`, `FreyaNodeName`, `ParticleItem`, `ActionBarItem`)
- `src/config/themeConfig.ts`: Room, HUD, desktop frame, and template Freya color palette
- `src/config/petLayoutConfig.ts`: Camera, drag physics, lighting, Freya part transforms, animation speeds
- `src/config/gameConfig.ts`: Names, starting state, XP curve, touch rewards, particle presets, action bar items
- `src/hooks/useGameState.ts`: `localStorage`-backed state hook (`rewardTouch`, `toggleMute`); Step 4 Firebase swap boundary
- `src/utils/sound.ts`: Web Audio synth (`yip`, `boop`, `giggle`, `hop`, `tap`) + iOS unlock
- `src/utils/exportGlb.ts`: `GLTFExporter` binary download (`freya-template.glb`) at neutral origin
- `src/utils/loadCustomGlb.ts`: Probes `/models/freya.glb`, checks `"glTF"` magic bytes, collects named nodes
- `src/components/room/RoomBackdrop.tsx`: Illustrated 2D SVG cozy room backdrop using `themeConfig.ts`
- `src/components/hud/TopHud.tsx`: Badge, Level/XP bar, Coin pill, Mute button, `Export .glb` dev button
- `src/components/hud/ActionBar.tsx`: Bottom 6-button skeleton (`Feed`, `Pet`, `Bath`, `Sleep`, `Shop`, `Play`)
- `src/components/hud/ParticleLayer.tsx`: Lightweight CSS-animated 2D heart/sparkle bursts
- `src/components/pet/CanvasErrorBoundary.tsx`: Graceful fallback if WebGL or custom `.glb` fails
- `src/components/pet/FreyaTemplate.tsx`: Stylized 3D dog template with strict Blender node names/pivots
- `src/components/pet/FreyaModel.tsx`: Auto-loads custom `.glb` or template; idle + touch animations
- `src/components/pet/PetCanvas.tsx`: R3F `<Canvas dpr={[1,2]}>`, soft ground shadow, drag spring-back, tab-hide pause

## 3D Blender Node Names (`FreyaRoot`)
- Root: `FreyaRoot`
- `Body` (torso + chest fluff), `Collar` (collar + golden tag), `Tail` (rump pivot)
- `Head` (neck pivot) -> `HeadMesh`, `Snout`, `Nose`, `Eye_L`, `Eye_R`, `Ear_L` (base pivot), `Ear_R` (base pivot), `Anchor_Hat` (empty), `Anchor_Glasses` (empty)
- `Paw_FL`, `Paw_FR`, `Paw_BL`, `Paw_BR`
- Drop Blender export at `public/models/freya.glb` to override template automatically.

## Status
- **Completed (Step 1)**: Skeleton + config layer + PWA setup + 2D cozy room + HUD/action bar + Blender-ready 3D Freya template + `.glb` export/auto-loader + idle & touch animations + particles + Web Audio SFX + `localStorage` state.
- **Upcoming**: Step 2 (Feed, Bath, Sleep needs & room interactions), Step 3 (Shop accessories on `Anchor_Hat`/`Anchor_Glasses` & mini-games), Step 4 (Firebase live sync in `useGameState.ts` + streaks).

