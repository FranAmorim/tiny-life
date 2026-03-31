<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSaveStore, type SaveSlotMeta } from '@/stores/save'

const router = useRouter()
const game = useSaveStore()

const saves = ref<(SaveSlotMeta | null)[]>([])
const newPlayerName = ref('')
const selectedSlot = ref<number | null>(null)
const confirmDeleteSlot = ref<number | null>(null)

onMounted(() => refresh())

function refresh() {
  saves.value = game.listSaves()
}

function formatPlaytime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function startNew(slot: number) {
  if (!newPlayerName.value.trim()) {
    selectedSlot.value = slot
    return
  }
  game.newGame(slot, newPlayerName.value)
  newPlayerName.value = ''
  selectedSlot.value = null
  router.push('/game')
}

function confirmNew(slot: number) {
  selectedSlot.value = slot
}

function cancelNew() {
  selectedSlot.value = null
  newPlayerName.value = ''
}

function load(slot: number) {
  const ok = game.loadGame(slot)
  if (ok) router.push('/game')
}

function askDelete(slot: number) {
  confirmDeleteSlot.value = slot
}

function cancelDelete() {
  confirmDeleteSlot.value = null
}

function confirmDelete(slot: number) {
  game.deleteSave(slot)
  confirmDeleteSlot.value = null
  refresh()
}

const filledSlots = computed(() => saves.value.filter(Boolean).length)
</script>

<template>
  <div class="menu">
    <div class="background">
      <img src="@/assets/Untitled.png" alt="Tiny Life Logo" />
    </div>
    <h1 class="title">Tiny Life</h1>
    <p class="subtitle">Postknight × Melvor Idle</p>

    <section class="slots">
      <h2>Aventuras Guardadas</h2>

      <div
        v-for="n in 3"
        :key="n"
        class="slot"
        :class="{ occupied: !!saves[n - 1] }"
      >
        <div class="slot-header">
          <span class="slot-label">Slot {{ n }}</span>
        </div>

        <!-- Occupied slot -->
        <template v-if="saves[n - 1]">
          <div class="slot-info">
            <strong>{{ saves[n - 1]!.playerName }}</strong>
            <span>Nível {{ saves[n - 1]!.playerLevel }}</span>
            <span>Tempo: {{ formatPlaytime(saves[n - 1]!.playtimeSeconds) }}</span>
            <span class="date">{{ formatDate(saves[n - 1]!.savedAt) }}</span>
          </div>
          <div class="slot-actions">
            <button class="btn btn-primary" @click="load(n)">Continuar</button>
            <button class="btn btn-danger" @click="askDelete(n)">Apagar</button>
          </div>

          <!-- Delete confirmation -->
          <div v-if="confirmDeleteSlot === n" class="confirm-dialog">
            <p>Apagar <strong>{{ saves[n - 1]!.playerName }}</strong>? Esta ação não pode ser desfeita.</p>
            <div class="confirm-actions">
              <button class="btn btn-danger" @click="confirmDelete(n)">Confirmar</button>
              <button class="btn btn-secondary" @click="cancelDelete">Cancelar</button>
            </div>
          </div>
        </template>

        <!-- Empty slot -->
        <template v-else>
          <template v-if="selectedSlot === n">
            <div class="new-game-form">
              <input
                v-model="newPlayerName"
                type="text"
                placeholder="Nome do herói"
                maxlength="20"
                @keyup.enter="startNew(n)"
              />
              <div class="slot-actions">
                <button class="btn btn-primary" :disabled="!newPlayerName.trim()" @click="startNew(n)">Começar</button>
                <button class="btn btn-secondary" @click="cancelNew">Cancelar</button>
              </div>
            </div>
          </template>
          <template v-else>
            <p class="empty-label">— Vazio —</p>
            <button class="btn btn-primary" @click="confirmNew(n)">Nova Aventura</button>
          </template>
        </template>
      </div>
    </section>
  </div>
</template>

<style scoped lang="scss">
.menu {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  /* background: #1a1a2e; */
  color: #e0e0e0;
  font-family: 'Segoe UI', sans-serif;
  width: 100%;
  height: 100%;
}

.background {
  z-index: -1;
  position: absolute;
  top: 0; left: 0;

  pointer-events: none;
  width: 100%;
  height: 100%;
    object-fit: cover;

  img {
    // object-fit: cover;
    width: 100%;
    aspect-ratio: 19/9;
  }
}

.title {
  font-size: 3rem;
  font-weight: 800;
  letter-spacing: 4px;
  color: #f5c842;
  margin: 0;
}

.subtitle {
  font-size: 0.9rem;
  color: #888;
  margin-bottom: 2.5rem;
  letter-spacing: 2px;
}

h2 {
  font-size: 1rem;
  text-transform: uppercase;
  letter-spacing: 2px;
  color: #aaa;
  margin-bottom: 1rem;
}

.slots {
  width: 100%;
  max-width: 480px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.slot {
  background: #16213e;
  border: 1px solid #2a2a4a;
  border-radius: 10px;
  padding: 1.25rem 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  transition: border-color 0.2s;
}

.slot.occupied {
  border-color: #3a3a6a;
}

.slot-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.slot-label {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: #666;
}

.slot-info {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  font-size: 0.9rem;
  color: #ccc;
}

.slot-info strong {
  font-size: 1.1rem;
  color: #f5c842;
}

.date {
  font-size: 0.75rem;
  color: #555;
}

.empty-label {
  color: #444;
  font-size: 0.9rem;
  text-align: center;
  margin: 0.4rem 0;
}

.slot-actions,
.confirm-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.new-game-form {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.new-game-form input {
  background: #0f0f23;
  border: 1px solid #3a3a6a;
  border-radius: 6px;
  color: #e0e0e0;
  padding: 0.5rem 0.75rem;
  font-size: 1rem;
  outline: none;
  transition: border-color 0.2s;
}

.new-game-form input:focus {
  border-color: #f5c842;
}

.confirm-dialog {
  background: #0f0f23;
  border: 1px solid #aa3333;
  border-radius: 6px;
  padding: 0.75rem 1rem;
  font-size: 0.9rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.btn {
  padding: 0.45rem 1.1rem;
  border: none;
  border-radius: 6px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s, transform 0.1s;
}

.btn:hover:not(:disabled) {
  opacity: 0.85;
  transform: translateY(-1px);
}

.btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.btn-primary {
  background: #f5c842;
  color: #1a1a2e;
}

.btn-secondary {
  background: #2a2a4a;
  color: #ccc;
}

.btn-danger {
  background: #aa3333;
  color: #fff;
}
</style>
