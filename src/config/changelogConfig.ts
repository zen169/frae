/**
 * Single source of truth for app versioning & stacked "What's New" entries.
 *
 * To ship a new update:
 * 1. Bump `APP_VERSION` (Vite automatically emits `dist/version.json` to match).
 * 2. Prepend a new entry at the top of `CHANGELOG_ENTRIES`.
 */
export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  highlights: readonly string[];
}

export const APP_VERSION = '0.60.0';
export const LAST_SEEN_VERSION_KEY = 'frae_last_seen_version';

/**
 * Fallback floor for existing devices that predate `frae_last_seen_version`:
 * entries strictly newer than this version (0.24.0 & 0.25.0) are stacked on first open.
 */
const FIRST_RUN_AFTER_VERSION = '0.23.0';

/** Ordered newest first. */
export const CHANGELOG_ENTRIES: readonly ChangelogEntry[] = [
  {
    version: '0.60.0',
    date: 'Jan 2, 2027',
    title: 'Fluffy Bed Bounce & Belly-Up Sleep',
    highlights: [
      'Fluffy Bed Bounce & Belly-Up Sleep: The bed softly bounces when Freya lands on it, and she now rolls smoothly into a cozy belly-up sleeping pose!',
      'Added zero-GC damped-spring bed squash-and-rebound (scaleY ~0.80 → 1.06 → 0.98 → 1.0 w/ subtle XZ puff scaled by drop height) synced directly with Freya on both built-in Bed3D and custom .glb beds',
      'Grounded both Sleep (head, chin, flat paws & fluffy tail flush on floor) and SleepBelly (whole back, head & tail flush on floor, smooth un-crinkled ears, curled bunny paws, splayed back legs) plus floor-cleared LayToSleepBelly & SleepBellyToLay transitions (18 clips, 841.2 KB <= 1.5 MB)',
      'Added 50/50 belly-up sleep selection, 45–90s nap roll-overs, random cozy dream twitching (ears, paws, tail tip & nose sniff), and Zzz particles rising directly from Freya’s head'
    ]
  },
  {
    version: '0.59.2',
    date: 'Jan 2, 2027',
    title: 'Paw-Anchored Pounce Transition',
    highlights: [
      'Added paw-anchored StandToJumpReady transition (0.33s, reversible) so all 4 paws stay planted while Freya smoothly bends her knees and shifts back into her low crouch',
      'Kept direct crossfade from Sit/Lay straight into JumpReady (0.28s, zero stand-up step first!) and gentle breathing/tail wag while waiting'
    ]
  },
  {
    version: '0.59.1',
    date: 'Jan 2, 2027',
    title: 'Breathing Pounce & Direct Crouch',
    highlights: [
      'Added gentle breathing motion (neck, head, ears, eyebrows, and soft panting) during the JumpReady pounce wait while keeping all 4 paws planted still',
      'Removed the extra stand-up step so Freya now glides smoothly straight from Sit or Lay into her low JumpReady crouch (and back again on cancel)'
    ]
  },
  {
    version: '0.59.0',
    date: 'Jan 2, 2027',
    title: 'Polished Pounce & Jump-Catch',
    highlights: [
      'Polished Pounce & Jump-Catch: New low forward crouch, calm tail-wagging wait pose, and a faster, higher, smoother mid-air leap!',
      'Rebuilt JumpReady in Blender to match a classic low forward play-bow crouch (belly lowered, forward-angled arms, zero chicken-wing elbows, all 4 flat paws locked still while the tail wags smoothly)',
      'Rebuilt JumpCatch along a true parabolic gravity arc (28 frames / 1.208s, +44% higher apex at t = 0.500s with floaty hang-time, MouthOpen = 1.000 snap, and soft front-first landing)',
      'Smoothed JumpReady entry/exit crossfades (0.38s / 0.40s), calmed extra body/head/paw fidget overlays during waiting so only the tail wags and eyes/head track up, and re-synced falling 3D food catch timing'
    ]
  },
  {
    version: '0.58.0',
    date: 'Jan 2, 2027',
    title: 'Real Jump-Catch Animation',
    highlights: [
      'Real Jump-Catch Animation: Freya now leans forward ready to pounce, leaps athletically to catch treats mid-air, and lands softly!',
      'Authored looping JumpReady (coiled forward crouch, flat paws, eager upward head/eyes, fast tail wag) and one-shot JumpCatch (takeoff push, diagonal stretch, apex MouthOpen snap, front-first absorbed landing & rebound) NLA clips in Blender',
      'Exported public/models/freya.glb (783.1 KB <= 1.5 MB) with all 14 verified animation clips, MouthOpen shape key, and zero floor clipping across every frame',
      'Wired JumpReady (routing Sit/Lay smoothly via SitToStand/LayToStand) and JumpCatch (disabling the synthetic vertical lift, syncing falling 3D food to the live rising mouth apex, and transitioning straight into grounded Stand chew → gulp crumbs)'
    ]
  },
  {
    version: '0.57.0',
    date: 'Jan 2, 2027',
    title: 'Mid-Air Treat Catch & 3D Market Basket',
    highlights: [
      'Mid-Air Treat Catch & 3D Market Basket: Drop treats above Freya to watch her leap and catch them, she stays seated while eating, the market basket is now true 3D, and the center Kitchen plate pops larger!',
      'Added an overhead ready-to-jump crouch anticipation zone (looking up, perked ears, eager mouth & wag) and smooth parabolic mid-air food catch with bark SFX, apex snap-shrink, floor-safe landing cushion, and chew → gulp crumbs',
      'Guarded the standing Eat clip so Freya keeps her Sit or Lay base pose while chewing, gulping, wagging, and dropping crumbs',
      'Replaced the 2D SVG store basket with true 3D slatted matte-clay basket_shop.glb (34.5 KB, zero textures) inside FoodStoreCanvas3D with real WebGL depth occlusion, 540ms hop, and impact recoil, plus smooth center hero scaling (1.18x vs 0.92x) on the Kitchen carousel'
    ]
  },
  {
    version: '0.56.0',
    date: 'Jan 2, 2027',
    title: 'All-3D Kitchen & Market Store',
    highlights: [
      'All-3D Kitchen & Market Store: Fixed 3D food seating on Kitchen plates, added real 3D foods & dishes to the Food Store, and gave each market stall its own background!',
      'Fixed Kitchen 3D foods sitting below plates (nested on measured plate_ceramic.glb top surface with gentler 0.32 rad tilt) and fixed dragging behind plates (starts closer at 2.40m < 2.95m with renderOrder 50)',
      'Removed ALL 2D food & dish SVGs from the Kitchen tray and Food Store and quietly preloaded all 15 foods + 4 dishes (~400 KB total) with zero 2D flash',
      'Added single transparent FoodStoreCanvas3D with 3D dishes, 3D shelf foods, parabolic 3D falling buy arcs, miniature 3D piled items inside the basket, and 3 unique stall awning backgrounds (terracotta, sunny yellow, sky blue)'
    ]
  },
  {
    version: '0.55.0',
    date: 'Jan 2, 2027',
    title: 'Always-On 3D Kitchen Plates',
    highlights: [
      'Always-On 3D Kitchen Plates: Foods now sit in 3D on ceramic plates, scale down to a cute bite-size, and smoothly glide closer to Freya as you drag toward her!',
      'Modeled 4 tiny smooth matte-clay 3D dishes in Blender (plate_ceramic, bowl_ceramic, crate_wood, cake_stand; 13.3–14.5 KB each, 56.6 KB total, zero PNG textures)',
      'Added foreground KitchenPlates3D inside the existing WebGL canvas synced 1:1 with the infinite looping carousel, step wobble, catch bounce, and refill pop (with SVG fallback if a model is missing)',
      'Shrank dragged 3D foods to bite-size (~0.72x) with smooth continuous depth-toward-Freya easing all the way to her live muzzle depth across drag, return arc, and feeding shrink flights'
    ]
  },
  {
    version: '0.54.0',
    date: 'Jan 2, 2027',
    title: '3D Clay Foods',
    highlights: [
      '3D Clay Foods: All 15 standalone treats now appear in crisp smooth 3D when dragged to Freya!',
      'Modeled all 15 stylized matte-clay foods in Blender (bone, star biscuit, pretzel, heart biscuit, doggy donut, banana, strawberry, watermelon, blueberry, carrot, salmon, steak, crispy chicken, shrimp, and meatball) with flat solid Principled BSDF materials and zero PNG textures',
      'Exported tiny centered normalized .glb files (~13–32 KB each, 343 KB total) wired into foodsCatalog.json with balanced drag scales and smooth 2D-to-3D handoff',
      'Protected cached food geometry/material clones across repeated drags for stall-free 60fps mobile feeding'
    ]
  },
  {
    version: '0.53.0',
    date: 'Jan 2, 2027',
    title: 'New 15-Food Menu',
    highlights: [
      'New 15-Food Menu: 3 cozy stalls (Meats, Fruits & Veggies, Treats & Bakery) with 11 brand-new standalone foods!',
      'Added Steak Bite, Crispy Chicken, Cooked Shrimp, Meatball, Watermelon, Blueberry, Carrot, Star Biscuit, Soft Pretzel, Heart Biscuit, and Doggy Donut with cohesive custom cartoon SVG icons',
      'Organized the Food Store into 3 stalls (3 items top shelf, 2 items bottom shelf) and updated starter pantry, Level Pass unlocks (Lv. 4 Watermelon, Lv. 8 Salmon Fillet, Lv. 9 Doggy Donut), Treat Merge, and Puppy Match',
      'Retired kibble, milk, apple, pup-cup, and pup-cake safely without affecting existing valid food counts or saved progress'
    ]
  },
  {
    version: '0.52.0',
    date: 'Jan 1, 2027',
    title: 'Smooth Kitchen Carousel',
    highlights: [
      'Smooth Kitchen Carousel: Fixed food dragging, enlarged ceramic plates with edge-scaling slide-ins, and added infinite looping!',
      'Fixed frozen dragging permanently by backing window pointer listeners with stable refs and driving dragged food position, scale, tilt, and opacity solely through Framer Motion MotionValues',
      'Enlarged ceramic plates (92×94px) and food icons (64px) across a full-width carousel where incoming/outgoing plates smoothly scale between 0.55 and 1.0 past the screen edges',
      'Added infinite 5-slot modular circular looping when owning 4+ foods with unique virtual keys, centered static mode for 1–3 foods, and smooth anchor-preserving plate collapse'
    ]
  },
  {
    version: '0.51.0',
    date: 'Jan 1, 2027',
    title: 'Kitchen Plate Physics',
    highlights: [
      'Kitchen Plate Physics: Foods sit on ceramic plates that scroll one by one with subtle jiggle, smooth grabs, bounce-back plate catches, shrink-into-mouth feeding, and smooth refills!',
      'Rendered each owned treat on a 3D-shaded ceramic plate with soft ground shadow and corner xN badge, stepping one plate at a time via < / > arrows or tray swipe with tactile inertia wobble',
      'Spawned dragged foods at the exact resting plate position and size with a spring scale-up lift, velocity tilt, hidden source plate, and decremented badge while held',
      'Added curved gravity return arcs with dual plate+food catch impact shakes on missed drops, shrink-into-mouth feeding, spring refill pops, and AnimatePresence collapse/slide when a food runs out'
    ]
  },
  {
    version: '0.50.1',
    date: 'Jan 1, 2027',
    title: 'Smoother Stall Slide & Bouncier Basket',
    highlights: [
      'Combined smooth directional page sliding with the warm smudge/flash veil so changing market stalls feels fluid and cohesive',
      'Slowed and enlarged the 3D basket hop (540ms, y: -48px lift, 1.12x scale pop) with softer anticipation dip, deeper shadow shrink, and plush cushion settle'
    ]
  },
  {
    version: '0.50.0',
    date: 'Jan 1, 2027',
    title: 'Snappy Food Stall Transitions',
    highlights: [
      'Snappy Food Stall Transitions: Switched market paging to a fast flash transition with a lifting & dropping 3D basket and spam-proof controls!',
      'Kept store_bg.png cleanly anchored while a ~220ms warm directional smudge/flash sweeps across the shelves and swaps food categories right at peak (~95ms)',
      'Synced a crisp lift-and-drop animation on the 3D basket (y: 0 → -28px → spring cushion drop) with a decoupled shrinking floor shadow and subtle piled-item settle bounce',
      'Added spam-click guarding during the ~245ms swap cycle plus full timer and animation-control cleanup on close/unmount'
    ]
  },
  {
    version: '0.49.0',
    date: 'Jan 1, 2027',
    title: 'Cozy Market Food Store',
    highlights: [
      'Cozy Market Food Store: Illustrated wooden market stall, bowls, taped paper price tags, rolling stall transitions, and a 3D basket that catches and holds every treat!',
      'Replaced flat CSS shelves with the illustrated empty wooden market stall (public/assets/store_bg.png) aligned dynamically on both shelves across every screen size',
      'Added 3D-shaded ceramic bowls, plates, cake stands, and slatted wooden crates plus alternating tilted taped paper price tags (preserving all ₱ prices and Lv.X locks)',
      'Upgraded to a layered 3D slatted shopping basket with parabolic duplicate-and-fall arcs, spring impact bounce, up to 10 visibly piled treats, and smooth rolling stall-to-stall transitions'
    ]
  },
  {
    version: '0.48.0',
    date: 'Jan 1, 2027',
    title: 'Crumbs & Drinking Animations',
    highlights: [
      'Crumbs & Drinking Animations: Solid foods drop colored crumbs onto the floor while milk and pup-cups trigger a cute lapping drinking animation!',
      'Added consumeStyle ("eat" vs. "drink") to foodsCatalog.json so future custom foods automatically pick the right sound, animation, and 3D particles',
      'Added pooled zero-GC 3D angular crumbs (1 tiny bounce, rest on rug, shrink & fade) and glossy liquid splash droplets spawning right from Freya\u2019s mouth',
      'Liquids skip the chew/gulp sequence and instead run a ~2.0s downward lapping animation with 4 smooth tongue dips, drink_slurp SFX, and a happy satisfied lift + blink'
    ]
  },
  {
    version: '0.47.0',
    date: 'Jan 1, 2027',
    title: 'Accurate Particles & Sound Polish',
    highlights: [
      'Accurate Particles & Sound Polish: Hearts-only petting, water-only bath/toilet splashes, and unique sound effects tailored to every interaction!',
      'Petting (head, nose, body, paw & Pet button) now spawns clean hearts only — zero random stars, paws, or sparkles',
      'Replaced bath finish sparkles with a pure 3D tub-drop water droplet splash alongside shower splashes and wet-shake droplets; Toilet completion stays clutter-free',
      'Added 14 distinct tactile foley sounds (paw_hop, hug, curtain_swish, equip_cloth, equip_decor, claim_reward, note_save, card_flip, token_drop, pipe_turn, block_slide, bowl_shuffle, merge_pop, squeak_pop) and un-aliased yip from bark'
    ]
  },
  {
    version: '0.46.0',
    date: 'Jan 1, 2027',
    title: 'Emoji-Free Arcade Art',
    highlights: [
      'Emoji-Free Arcade Art: Custom cartoon vector icons across all 8 solo and 2-player mini-games!',
      'Added 23 cohesive vector SVGs in public/assets/minigames/ for all 8 Arcade covers, multiplayer tokens, Freya, garden obstacles, squeaky toys, and memory cards',
      'Reused existing food and HUD icons across Treat Merge, Treat Path, Shell Game, Squeaky Pop, and Puppy Match for one unified warm art style',
      'Zero system emojis remain anywhere in the entire app or SVG asset folders'
    ]
  },
  {
    version: '0.45.0',
    date: 'Jan 1, 2027',
    title: 'Custom Game Art & Moddable Foods',
    highlights: [
      'Custom Game Art & Moddable Foods: Replaced system emojis across the game with cohesive custom vector icons, and added JSON + 3D .glb support for custom food models!',
      'Added 30 handcrafted cartoon SVG icons in public/assets/foods/ and public/assets/icons/ powered by the swappable <GameIcon> component',
      'Moved all 9 Kitchen foods into src/data/foodsCatalog.json with optional 3D glbPath preview when dragging toward Freya',
      'Replaced hungry thought-bubble emoji and particle bursts with crisp vector illustrations and icons'
    ]
  },
  {
    version: '0.44.0',
    date: 'Jan 1, 2027',
    title: 'Bedroom & Lamp Polish',
    highlights: [
      'Bedroom & Lamp Polish: Clearer soft-glow bedside lamp, and Freya stays peacefully asleep in the dark Bedroom while you explore other rooms!',
      'Lowered ON-state lamp shade glow & point light intensity with a distinct warm wood base and softer rear halo sprite so the lamp silhouette and brass pull-chain stay sharp',
      'Room-scoped darkness & snoring: Living Room, Kitchen, and Bathroom stay brightly lit and quiet while Freya sleeps on her bed in the dark Bedroom',
      'Safely guards Kitchen drag-to-feed, Bathtub, and Toilet seat interactions with a gentle sleep toast while keeping Fridge Store, Radio, Arcade, Decorate, Sticky Note, Level Pass, and Streak open'
    ]
  },
  {
    version: '0.43.0',
    date: 'Jan 1, 2027',
    title: 'Bath & Outfit Polish',
    highlights: [
      'Bath & Outfit Polish: Smooth dog-shirt neckline, higher front collar fit, and Freya now takes off her clothes, hat, shades, and collar in the tub!',
      'Replaced spiky neckline/chest-ruff tracing with radial envelope dilation and 14-pass smoothing so the white ribbed collar trim drapes seamlessly across Stand, Sit, Lay & Sleep',
      'Raised the flat cotton collar center & softened its forward tilt (0.56 \u2192 0.28 rad) with a side buckle so the front strap & gold tag sit higher under her chin',
      'Temporarily hides all equipped accessories during bath mode without changing saved outfits so Freya gets a clean puppy bath'
    ]
  },
  {
    version: '0.42.0',
    date: 'Jan 1, 2027',
    title: 'Polish Pass',
    highlights: [
      'Polish Pass: Higher neck collar, lay-safe t-shirt fit, smooth gradient lamp glow, and clean scale-only hover!',
      'Removed all hover emissive brightening across clickable 3D props (including showerhead) and tuned smooth scale-only hover pop (1.0 \u2192 1.028)',
      'Raised the flat cotton collar cleanly onto Freya\u2019s upper neck above her shirt neckline with her gold name tag resting visibly on chest fluff',
      'Rebuilt dog-shirt chest bib wrapping & real torso weight transfer + Spine-aligned custom .glb outfit attachment for zero Sit/Lay overlap, and replaced the lamp halo sphere with a soft radial-gradient glow sprite'
    ]
  },
  {
    version: '0.41.0',
    date: 'Dec 31, 2026',
    title: 'Cozy Details Polish',
    highlights: [
      'Cozy Details Polish: Clickable opening/closing curtains, true off-state night lamp, snug flat cotton collar, and real fitted dog-shirt outfits!',
      'Tap the Living Room window or pleated drapes to smoothly slide them open or closed with soft cloth SFX and dimmed interior light cast',
      'Toned down 3D prop hover feedback across all rooms and fixed the Bedroom lamp globe & halo so it turns fully dark when sleeping',
      'Rebuilt collars as snug flat cotton straps with metal buckle & gold tag, and added skin-weighted sleeveless dog shirts plus the new Pink Heart Shirt!'
    ]
  },
  {
    version: '0.40.0',
    date: 'Dec 31, 2026',
    title: 'Parallax Sky & Cozy Windows',
    highlights: [
      'Parallax Sky & Cozy Windows: Real 3D depth outside windows with smooth gradient Dawn/Day/Sunset/Night skies, drifting clouds, and sculpted pleated curtains!',
      'Cut real UV-continuous window openings in the Living Room back wall and Bathroom alcove wall (removed the stray floating brass ring)',
      'Added smooth 5-stop continuous Manila time gradients, glowing crescent moon (no grey cutout), twinkling stars, layered clouds, and molded frames with tie-back drapes'
    ]
  },
  {
    version: '0.39.2',
    date: 'Dec 31, 2026',
    title: 'Wall Toilet Paper & Alcove Window',
    highlights: [
      'Mounted the toilet paper holder directly onto the alcove wall (and excluded it from the toilet click area)',
      'Raised the Talking-Tom privacy door slightly higher so Freya\u2019s ears peek just over the top',
      'Added a small wood-framed sky window inside the toilet alcove synced to real-time Manila sky'
    ]
  },
  {
    version: '0.39.1',
    date: 'Dec 31, 2026',
    title: 'Saloon Toilet Door & Toilet Paper',
    highlights: [
      'Shortened the Talking-Tom privacy door with clear open space below and above so Freya\u2019s ears peek adorably over the top!',
      'Added a chrome toilet paper holder & roll right beside the toilet bowl',
      'Made the entire toilet set (tank, lid, handle, bowl & TP roll) clickable'
    ]
  },
  {
    version: '0.39.0',
    date: 'Dec 31, 2026',
    title: 'Bathroom & Feeding Polish',
    highlights: [
      'Bathroom & Feeding Polish: Deeper recessed Talking-Tom toilet door with zero clipping, plus a smooth chew-and-gulp feeding animation!',
      'Enlarged the recessed toilet alcove (1.88×2.88×2.05m) with an outside-closing paneled paw-emblem privacy door and molded hinges',
      'Fixed the brief NaN vanish glitch during swallow/gulp and slowed feeding to a relaxed ~2.35s chew → gentle chin-lift gulp → happy settle'
    ]
  },
  {
    version: '0.38.0',
    date: 'Dec 31, 2026',
    title: 'Recessed Toilet, Mouth-Only Gulp & Wispy Dirt Effects',
    highlights: [
      'Recessed Toilet, Mouth-Only Gulp & Wispy Dirt Effects: Recessed wall toilet with closing door, taller Fridge & Cabinet, side bowls, swallow gulp animation, extra mud splatters, and swaying odor smoke trails!',
      'Cut a UV-continuous doorway into the Bathroom back wall with a recessed alcove and inward-swinging flush door (zero shaking)',
      'Drag food directly onto Freya\u2019s live mouth/muzzle to trigger a chew \u2192 chin-lift gulp animation with soft gulp SFX'
    ]
  },
  {
    version: '0.37.0',
    date: 'Dec 31, 2026',
    title: 'Room Scale & Bathroom Polish',
    highlights: [
      'Room Scale & Bathroom Polish: Bigger Kitchen Fridge & Table, taller Bedroom Cabinet, clean Talking-Tom Toilet, overhead Shower pipe, and cleaner walls!',
      'Removed the leftover Bedroom window & Bathroom wall kit/alcove walls/booth cabin so room wallpaper shines cleanly everywhere',
      'Added a gentle potty trickle SFX cue before flushing on the standalone 3D Toilet (with zero wobble/shaking)'
    ]
  },
  {
    version: '0.36.0',
    date: 'Dec 31, 2026',
    title: 'Fitted Outfits & Moddable Wardrobe',
    highlights: [
      'Fitted Outfits & Moddable Wardrobe: Fixed collars & outfit fitting on Freya, and added JSON support for custom Blender outfits, furniture & AI room textures!',
      'Rendered fitted 3D collars with gold tag on freya.glb and rebuilt torso shells, hats & glasses with temple arms for zero clipping',
      'Added src/data/outfitsCatalog.json, freya_outfit_template.blend, and step-by-step ASSET_CREATION_GUIDE.md'
    ]
  },
  {
    version: '0.35.0',
    date: 'Dec 31, 2026',
    title: 'Custom Rooms & Real-Time Sky',
    highlights: [
      'Custom Rooms & Real-Time Sky: Windows now follow real Philippine time, clutter removed, and all furniture, wallpapers & floors are customizable via JSON, textures & .glb files!',
      'Removed windows from Kitchen & Bathroom plus all wall art frames, potted plants, spa ferns & fairy string lights',
      'Added 4 seamless starter textures in public/textures/ and JSON-driven catalogs in src/data/'
    ]
  },
  {
    version: '0.34.0',
    date: 'Dec 31, 2026',
    title: '3D Model Polish: Mouth & Tail Seam',
    highlights: [
      "3D Model Polish: Smoothed Freya's happy smile & open mouth, and fixed her tail seam when laying and sleeping!",
      'Cleaned MouthOpen shape key to remove upper-lip spikes and keep her tongue & smile smooth in Happy and Eat',
      'Tucked and smoothly re-weighted her tail base so Sit, Lay, Sleep, and all transitions stay seamless'
    ]
  },
  {
    version: '0.33.0',
    date: 'Dec 31, 2026',
    title: 'Full 8-Game Arcade Complete!',
    highlights: [
      'Full 8-Game Arcade Complete! Added Shell Game, Squeaky Pop & Puppy Match alongside all puzzles & 2-player games!',
      'Shell Game: Smooth 3-bowl arc shuffles with streak cash-out (₱10–₱35)',
      'Squeaky Pop & Puppy Match: Fast 30s bush pop combos & 3D flip memory pairs with balanced ₱ rewards'
    ]
  },
  {
    version: '0.32.0',
    date: 'Dec 31, 2026',
    title: 'Solo Logic Puzzles: Merge, Path & Unblock',
    highlights: [
      'Solo Logic Puzzles: Play Treat Merge, Treat Path & Unblock Freya in the Arcade to earn ₱ Coins!',
      'Treat Merge (4×4 Puppy 2048): Swipe or use Arrow/WASD keys to merge treats up to Trophy & cash out (60+ pts)',
      'Treat Path & Unblock Freya: 10 solver-verified stages each with live flow glow, berries, Undo, stars & balanced ₱ rewards'
    ]
  },
  {
    version: '0.31.0',
    date: 'Dec 31, 2026',
    title: '2-Player Arcade Hub & Live Invites',
    highlights: [
      '2-Player Arcade Hub: Invite your partner live to play Vanishing Tic-Tac-Toe & Paws Connect 4!',
      'Live Invite Banner with chime & optional browser notification, plus offline Freya Bot practice',
      'Solo Arcade tab previews 6 upcoming games with balanced ₱ coin rewards (2-Player awards Happiness + XP, 0 ₱)'
    ]
  },
  {
    version: '0.30.0',
    date: 'Dec 31, 2026',
    title: 'Claimable Level Pass & Level-Up Animation',
    highlights: [
      'Claimable Level Pass & Level-Up Animation: Tap your Level badge to claim rewards along the new vertical Level Pass, and watch the Level Circle animate center-screen every time Freya levels up!',
      'Strictly one clean reward per level (coins, mini-game, foods, pose commands, or free gifts)',
      'Green unclaimed badge on the Level Circle shows when a reward is ready to collect'
    ]
  },
  {
    version: '0.29.0',
    date: 'Dec 31, 2026',
    title: 'Level Rewards & Fair Economy',
    highlights: [
      'Earn ₱ from mini-games & leveling up! Tap your Level badge to view unlocks, free gifts, and milestone bonuses!',
      'Care actions (petting, feeding, bath & potty) award XP without free coins',
      'New unlock progression for Mini-Game, pose commands, gourmet treats & free Wardrobe/Decor gifts'
    ]
  },
  {
    version: '0.28.0',
    date: 'Dec 31, 2026',
    title: 'Fair Progression & Soapy Baths',
    highlights: [
      'XP now grows strictly from restoring stats (zero XP or touch coins when already at 100%)',
      'Happiness comes only from petting Freya and playing mini-games',
      'You must soap up at least 4 foam clusters before rinsing in the tub to finish a bath!'
    ]
  },
  {
    version: '0.27.0',
    date: 'Dec 30, 2026',
    title: 'Smooth Pose Transitions',
    highlights: [
      'Added real in-between animations so Freya smoothly sits, stands, and lays down without floor clipping!',
      'Graceful mid-transition handling when switching commands quickly or picking Freya up',
      'Live paw floor-clearance guard keeps every foot cleanly on the rug across transitions'
    ]
  },
  {
    version: '0.26.0',
    date: 'Dec 30, 2026',
    title: 'Pose-Friendly Petting',
    highlights: [
      'Freya now stays sitting or laying down when you pet or tap her!',
      'Cozy additive happy nods, ear perks, eyebrow lifts, smiles, gentle sway, and fast tail wags while grounded',
      'Keeps her paws firmly planted in Sit and Lay during affection & touch reactions'
    ]
  },
  {
    version: '0.25.0',
    date: 'Dec 30, 2026',
    title: 'Auto-Update, What\u2019s New & Volume Bars',
    highlights: [
      'Automatic mobile PWA updates with a quick refresh notice when you reopen Frae',
      'Stacked "What\u2019s New" modal so you never miss updates between visits',
      'Smooth Music & Sound Effects volume sliders (0%\u2013100%) with quick-mute icons',
      'Cleaner Settings menu with version info, Update History, and Check for Updates'
    ]
  },
  {
    version: '0.24.0',
    date: 'Dec 29, 2026',
    title: '3D Spotify Radio & Smooth Shower',
    highlights: [
      'Clickable 3D retro living room radio with a live-synced Spotify mini-player',
      'Cozy game music smoothly fades out while Spotify plays and returns when stopped',
      'Continuous looping shower spray audio during bath rinsing'
    ]
  },
  {
    version: '0.23.0',
    date: 'Dec 28, 2026',
    title: '18 Sound Effects, Cozy Music & Flies',
    highlights: [
      'Preloaded cozy background music loop with gentle sleep ducking',
      '17 playful sound effects for eating, bath, potty, wardrobe, boops, and coins',
      'Orbiting 3D buzzing flies appear when Freya needs a bath'
    ]
  },
  {
    version: '0.22.0',
    date: 'Dec 27, 2026',
    title: 'Live Stat Count-Up & Glitter Bars',
    highlights: [
      'Bottom room bars smoothly count up 1% at a time when stats increase',
      'Rising golden sparkle glitter and soft rim glow celebrate every boost',
      'Clean floating percentages with smart tap-to-reveal timing'
    ]
  },
  {
    version: '0.21.0',
    date: 'Dec 26, 2026',
    title: 'Cloud-Foam Face Bath & Smooth Rinsing',
    highlights: [
      '35 puffy full-coverage cloud-foam slots that blend smoothly between soaps',
      'Bouncy re-soap pop animation with floating translucent bath bubbles',
      'Progressive shower rinsing so foam and dirt clear cleanly together'
    ]
  }
];

/** Compare dotted numeric versions (`a > b` -> positive, `a < b` -> negative, equal -> `0`). */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** Collect every changelog entry newer than `lastSeenVersion`, newest first. */
export function getMissedChangelogEntries(lastSeenVersion: string | null): ChangelogEntry[] {
  const baseline = lastSeenVersion && lastSeenVersion.trim() ? lastSeenVersion.trim() : FIRST_RUN_AFTER_VERSION;
  return CHANGELOG_ENTRIES.filter((entry) => compareVersions(entry.version, baseline) > 0);
}

export function loadLastSeenVersion(): string | null {
  try {
    return window.localStorage.getItem(LAST_SEEN_VERSION_KEY);
  } catch {
    return null;
  }
}

export function saveLastSeenVersion(version: string = APP_VERSION): void {
  try {
    window.localStorage.setItem(LAST_SEEN_VERSION_KEY, version);
  } catch {
    /* ignore storage errors */
  }
}

