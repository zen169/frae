import type { ActiveRoom, EquippedRoom, GameState, ShopItem, WardrobeSlot } from '../types/game';
import { isDefaultDecorSelection } from './catalogLoaders';
import { appendActivity, applyElapsedDecay } from './gameStateHelpers';

export type ShopActionStatus = 'bought' | 'equipped' | 'unequipped' | 'insufficient';

export function applyBuyAndEquipRoomDecorAction(
  prev: GameState, room: ActiveRoom, slot: string, item: ShopItem, actor: string, now: number
): { next: GameState | null; status: ShopActionStatus } {
  const base = applyElapsedDecay(prev, now);
  const isDefault = Boolean(item.isDefault) || isDefaultDecorSelection(room, slot, item.id);
  const owned = isDefault || base.ownedItems.includes(item.id);
  if (!owned && base.coins < item.price) return { next: null, status: 'insufficient' };
  const roomMap = base.equippedDecorByRoom[room] ?? {};
  const nextVal = isDefault ? null : owned && roomMap[slot] === item.id ? null : item.id;
  const equippedDecorByRoom = { ...base.equippedDecorByRoom, [room]: { ...roomMap, [slot]: nextVal } };
  const equippedRoom: EquippedRoom = room === 'house' && slot === 'rug' ? { rug: nextVal } : base.equippedRoom;
  const log = !owned ? appendActivity(base.activityLog, 'shop', actor, item.iconPath, `bought ${item.name} for ${room}`, now) : base.activityLog;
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

/** Directly equip an owned decor item or revert a slot to its JSON default (`null`). */
export function applySetRoomDecorSlotAction(
  prev: GameState, room: ActiveRoom, slot: string, itemId: string | null, now: number
): GameState | null {
  const normalized = isDefaultDecorSelection(room, slot, itemId) ? null : itemId;
  if (normalized !== null && !prev.ownedItems.includes(normalized)) return null;
  const roomMap = prev.equippedDecorByRoom[room] ?? {};
  if ((roomMap[slot] ?? null) === normalized) return prev;
  const equippedDecorByRoom = { ...prev.equippedDecorByRoom, [room]: { ...roomMap, [slot]: normalized } };
  const equippedRoom: EquippedRoom = room === 'house' && slot === 'rug' ? { rug: normalized } : prev.equippedRoom;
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
  const log = !owned ? appendActivity(base.activityLog, 'shop', actor, item.iconPath, `bought ${item.name}`, now) : base.activityLog;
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
