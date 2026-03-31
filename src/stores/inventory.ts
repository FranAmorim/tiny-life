import { ref } from 'vue'
import { defineStore } from 'pinia'
import { type Item, type EquipmentSlot } from './types'

export const useInventoryStore = defineStore('inventory', () => {
  const inventory = ref<Item[]>([])
  const equipment = ref<Partial<Record<EquipmentSlot, Item>>>({})

  // ── Init / lifecycle ──────────────────────────────────────────────────────

  function init(inv: Item[], equip: Partial<Record<EquipmentSlot, Item>>): void {
    inventory.value = inv.map((i) => ({ ...i }))
    equipment.value = Object.fromEntries(
      Object.entries(equip).map(([k, v]) => [k, { ...v }]),
    ) as Partial<Record<EquipmentSlot, Item>>
  }

  function reset(): void {
    inventory.value = []
    equipment.value = {}
  }

  // ── Inventory ─────────────────────────────────────────────────────────────

  /** Add an item — stacks quantity if it already exists */
  function addItem(item: Omit<Item, 'quantity'> & { quantity?: number }): void {
    const qty = item.quantity ?? 1
    const existing = inventory.value.find((i) => i.id === item.id)
    if (existing) {
      existing.quantity += qty
    } else {
      inventory.value.push({ ...item, quantity: qty })
    }
  }

  /** Remove a quantity of an item — returns false if not enough */
  function removeItem(itemId: string, quantity = 1): boolean {
    const idx = inventory.value.findIndex((i) => i.id === itemId)
    if (idx === -1) return false
    const item = inventory.value[idx]!
    if (item.quantity < quantity) return false
    item.quantity -= quantity
    if (item.quantity === 0) inventory.value.splice(idx, 1)
    return true
  }

  function hasItem(itemId: string, quantity = 1): boolean {
    const item = inventory.value.find((i) => i.id === itemId)
    return !!item && item.quantity >= quantity
  }

  // ── Equipment ─────────────────────────────────────────────────────────────

  /** Move an item from inventory to an equipment slot, swapping if occupied */
  function equipItem(itemId: string, slot: EquipmentSlot): boolean {
    const invIdx = inventory.value.findIndex((i) => i.id === itemId)
    if (invIdx === -1) return false
    const item = { ...inventory.value[invIdx]! }
    // Return currently equipped item to inventory
    const current = equipment.value[slot]
    if (current) addItem(current)
    equipment.value[slot] = item
    removeItem(itemId, 1)
    return true
  }

  /** Unequip a slot — item goes back to inventory */
  function unequipItem(slot: EquipmentSlot): boolean {
    const item = equipment.value[slot]
    if (!item) return false
    addItem(item)
    delete equipment.value[slot]
    return true
  }

  return {
    // state
    inventory,
    equipment,
    // actions
    init,
    reset,
    addItem,
    removeItem,
    hasItem,
    equipItem,
    unequipItem,
  }
})
