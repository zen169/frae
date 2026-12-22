import type { FoodItem, ShopItem } from '../types/game';

/**
 * Editable shop catalog: foods, 3D wardrobe items, and 2D room decor upgrades.
 */
export const FOOD_ITEMS: FoodItem[] = [
  {
    id: 'kibble',
    name: 'Puppy Kibble',
    emoji: '\uD83E\uDD63',
    price: 0,
    hungerRestore: 18,
    happinessRestore: 4,
    xpReward: 10,
    coinBonus: 3
  },
  {
    id: 'bone',
    name: 'Crunchy Bone',
    emoji: '\uD83E\uDDB4',
    price: 12,
    hungerRestore: 28,
    happinessRestore: 10,
    xpReward: 16,
    coinBonus: 5
  },
  {
    id: 'pupcup',
    name: 'Pup-Cup',
    emoji: '\uD83E\uDD64',
    price: 20,
    hungerRestore: 20,
    happinessRestore: 24,
    xpReward: 22,
    coinBonus: 6
  },
  {
    id: 'salmon',
    name: 'Salmon Bite',
    emoji: '\uD83C\uDF63',
    price: 30,
    hungerRestore: 42,
    happinessRestore: 22,
    xpReward: 30,
    coinBonus: 8
  }
];

export const SHOP_ITEMS: ShopItem[] = [
  // 3D Wardrobe
  {
    id: 'hat_party',
    name: 'Party Hat',
    emoji: '\uD83C\uDF89',
    price: 45,
    category: 'wardrobe',
    slot: 'hat',
    color: '#F4A261',
    accentColor: '#FFE599'
  },
  {
    id: 'hat_crown',
    name: 'Golden Crown',
    emoji: '\uD83D\uDC51',
    price: 90,
    category: 'wardrobe',
    slot: 'hat',
    color: '#F5C451',
    accentColor: '#F08CA2'
  },
  {
    id: 'hat_bow',
    name: 'Pink Bow',
    emoji: '\uD83C\uDF80',
    price: 35,
    category: 'wardrobe',
    slot: 'hat',
    color: '#F08CA2',
    accentColor: '#FFE4EC'
  },
  {
    id: 'glasses_shades',
    name: 'Cool Shades',
    emoji: '\uD83D\uDE0E',
    price: 60,
    category: 'wardrobe',
    slot: 'glasses',
    color: '#2B2422',
    accentColor: '#566475'
  },
  {
    id: 'glasses_round',
    name: 'Cozy Specs',
    emoji: '\uD83D\uDC53',
    price: 50,
    category: 'wardrobe',
    slot: 'glasses',
    color: '#C98A4B',
    accentColor: '#CBE8FF'
  },
  {
    id: 'collar_mint',
    name: 'Mint Collar',
    emoji: '\uD83D\uDC9A',
    price: 40,
    category: 'wardrobe',
    slot: 'collar',
    color: '#5CB08B',
    accentColor: '#FFE599'
  },
  {
    id: 'collar_berry',
    name: 'Berry Collar',
    emoji: '\uD83D\uDC97',
    price: 45,
    category: 'wardrobe',
    slot: 'collar',
    color: '#E06D94',
    accentColor: '#FFF8EE'
  },
  {
    id: 'collar_sky',
    name: 'Sky Collar',
    emoji: '\uD83D\uDC99',
    price: 40,
    category: 'wardrobe',
    slot: 'collar',
    color: '#68B2E8',
    accentColor: '#F5C451'
  },

  // 2D Room Decor
  {
    id: 'rug_heart',
    name: 'Heart Rug',
    emoji: '\uD83D\uDC96',
    price: 55,
    category: 'room',
    slot: 'rug',
    color: '#F4A9B8',
    accentColor: '#FFF2F5'
  },
  {
    id: 'rug_mint',
    name: 'Sage Rug',
    emoji: '\uD83C\uDF43',
    price: 55,
    category: 'room',
    slot: 'rug',
    color: '#76AF83',
    accentColor: '#EAF7EE'
  },
  {
    id: 'lights_fairy',
    name: 'Fairy Lights',
    emoji: '\u2728',
    price: 65,
    category: 'room',
    slot: 'lights',
    color: '#FFE599',
    accentColor: '#F4B63F'
  },
  {
    id: 'plant_bed',
    name: 'Cozy Pet Bed',
    emoji: '\uD83D\uDECF\uFE0F',
    price: 80,
    category: 'room',
    slot: 'plant',
    color: '#E7A894',
    accentColor: '#FFF5EB'
  },
  {
    id: 'window_sunset',
    name: 'Sunset View',
    emoji: '\uD83C\uDF05',
    price: 70,
    category: 'room',
    slot: 'windowTheme',
    color: '#FFAB76',
    accentColor: '#FFD6A5'
  },
  {
    id: 'window_starry',
    name: 'Starry Window',
    emoji: '\uD83C\uDF1F',
    price: 75,
    category: 'room',
    slot: 'windowTheme',
    color: '#283363',
    accentColor: '#FFF3BF'
  }
];

