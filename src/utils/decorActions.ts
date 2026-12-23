import type { ActiveRoom, EquippedRoom, GameState, ShopItem, WardrobeSlot } from '../types/game';
import { appendActivity, applyElapsedDecay } from './gameStateHelpers';

const LEGACY_HOUSE_SLOTS = new Set<string>(['rug', 'plant', 'lights', 'windowTheme']);

export type ShopActionStatus = 'bought' | 'equipped' | 'unequipped' | 'insufficient';

export function applyBuyAndEquipRoomDecorAction(
  prev: GameState, room: ActiveRoom, slot: string, item: ShopItem, actor: string, now: number
): { next: GameState | null; status: ShopActionStatus } {
  const base = applyElapsedDecay(prev, now);
  const owned = base.ownedItems.includes(item.id);
  if (!owned && base.coins < item.price) return { next: null, status: 'insufficient' };
  const roomMap = base.equippedDecorByRoom[room] ?? {};
  const nextVal = owned && roomMap[slot] === item.id ? null : item.id;
  const equippedDecorByRoom = { ...base.equippedDecorByRoom, [room]: { ...roomMap, [slot]: nextVal } };
  const equippedRoom: EquippedRoom = room === 'house' && LEGACY_HOUSE_SLOTS.has(slot)
    ? { ...base.equippedRoom, [slot]: nextVal } : base.equippedRoom;
  const log = !owned ? appendActivity(base.activityLog, 'shop', actor, item.emoji, `bought ${item.name} for ${room}`, now) : base.activityLog;
  return {
    status: !owned ? 'bought' : nextVal ? 'equipped' : 'unequipped',
    next: {
      ...base, lastUpdatedAt: now, activityLog: log,
      coins: owned ? base.coins : base.coins - item.price,
      ownedItems: owned ? base.ownedItems : [...base.ownedItems, item.id],
      equippedDecorByRoom, equippedRoom
    }
  };
}

/** Directly equip an owned decor item or revert a slot to default (`null`), syncing legacy `house` fields. */
export function applySetRoomDecorSlotAction(
  prev: GameState, room: ActiveRoom, slot: string, itemId: string | null, now: number
): GameState | null {
  if (itemId !== null && !prev.ownedItems.includes(itemId)) return null;
  const roomMap = prev.equippedDecorByRoom[room] ?? {};
  if ((roomMap[slot] ?? null) === itemId) return prev;
  const equippedDecorByRoom = { ...prev.equippedDecorByRoom, [room]: { ...roomMap, [slot]: itemId } };
  const equippedRoom: EquippedRoom = room === 'house' && LEGACY_HOUSE_SLOTS.has(slot)
    ? { ...prev.equippedRoom, [slot]: itemId } : prev.equippedRoom;
  return { ...prev, lastUpdatedAt: now, equippedDecorByRoom, equippedRoom };
}

export function applyClothingShopAction(
  prev: GameState, item: ShopItem, actor: string, now: number
): { next: GameState | null; status: ShopActionStatus } {
  const base = applyElapsedDecay(prev, now);
  const owned = base.ownedItems.includes(item.id);
  if (!owned && base.coins < item.price) return { next: null, status: 'insufficient' };
  const slot = item.slot as WardrobeSlot;
  const nextVal = owned && base.equippedWardrobe[slot] === item.id ? null : item.id;
  const log = !owned ? appendActivity(base.activityLog, 'shop', actor, item.emoji, `bought ${item.name}`, now) : base.activityLog;
  return {
    status: !owned ? 'bought' : nextVal ? 'equipped' : 'unequipped',
    next: {
      ...base, lastUpdatedAt: now, activityLog: log,
      coins: owned ? base.coins : base.coins - item.price,
      ownedItems: owned ? base.ownedItems : [...base.ownedItems, item.id],
      equippedWardrobe: { ...base.equippedWardrobe, [slot]: nextVal }
    }
  };
}

export function applySetWardrobeSlotAction(prev: GameState, slot: WardrobeSlot, itemId: string | null, now: number): GameState | null {
  if (itemId !== null && !prev.ownedItems.includes(itemId)) return null;
  if (prev.equippedWardrobe[slot] === itemId) return prev;
  return { ...prev, lastUpdatedAt: now, equippedWardrobe: { ...prev.equippedWardrobe, [slot]: itemId } };
}

