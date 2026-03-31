<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useWeatherStore } from '@/stores/weather'
import { useCharacterStore } from '@/stores/character'
import { useSkillsStore } from '@/stores/skills'
import { useIdleStore } from '@/stores/idle'
import { useSaveStore } from '@/stores/save'
import type { WeatherType, SkillId } from '@/stores/types'
import { ALL_SKILLS } from '@/stores/types'

// ─── Visibility ───────────────────────────────────────────────────────────────

const visible = ref(false)

function onKey(e: KeyboardEvent) {
  if (e.key === 'F2') { e.preventDefault(); visible.value = !visible.value }
}
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))

// ─── Stores ───────────────────────────────────────────────────────────────────

const weather   = useWeatherStore()
const character = useCharacterStore()
const skills    = useSkillsStore()
const idle      = useIdleStore()
const save      = useSaveStore()

// ─── Tabs ─────────────────────────────────────────────────────────────────────

type Tab = 'weather' | 'character' | 'skills' | 'save'
const tab = ref<Tab>('weather')

// ─── Weather panel ────────────────────────────────────────────────────────────

const WEATHER_TYPES: WeatherType[] = ['clear', 'cloudy', 'rain', 'storm', 'fog', 'snow']

function setWeather(type: WeatherType) {
  weather.setWeather(type, true)
}

// timeOfDay is a number 0-24; we expose it as a range input 0-2400 (0.01 precision)
const timeSlider = computed({
  get: () => Math.round(weather.timeOfDay * 100),
  set: (v: number) => weather.setTimeOfDay(v / 100),
})

// ─── Character panel ──────────────────────────────────────────────────────────

function addGold(amount: number) {
  character.gainGold(amount)
}

function resetHp() {
  if (character.player) character.setHp(character.player.maxHp)
}

function resetMp() {
  if (character.player) character.setMp(character.player.maxMp)
}

// ─── Skills panel ─────────────────────────────────────────────────────────────

const xpGrant = ref<number>(1000)

function grantXp(id: SkillId) {
  skills.gainXp(id, xpGrant.value)
}

function grantAllXp() {
  for (const s of ALL_SKILLS) skills.gainXp(s, xpGrant.value)
}

// ─── Idle panel (part of skills) ──────────────────────────────────────────────

function setIdleSkill(id: SkillId | null) {
  idle.setSkill(id)
}

// ─── Save panel ───────────────────────────────────────────────────────────────

function quickSave() {
  save.saveGame()
}

const saves = computed(() => save.listSaves())
</script>

<template>
  <Teleport to="body">
    <!-- Toggle button always visible in DEV -->
    <button
      class="dt-toggle"
      @click="visible = !visible"
      title="DevTools (F2)"
    >🛠</button>

    <Transition name="dt-slide">
      <div v-if="visible" class="dt-panel">
        <!-- Header -->
        <div class="dt-header">
          <span class="dt-title">DevTools</span>
          <div class="dt-tabs">
            <button
              v-for="t in (['weather', 'character', 'skills', 'save'] as Tab[])"
              :key="t"
              :class="['dt-tab', { active: tab === t }]"
              @click="tab = t"
            >{{ t }}</button>
          </div>
          <button class="dt-close" @click="visible = false">✕</button>
        </div>

        <!-- ── WEATHER TAB ──────────────────────────────────────────────── -->
        <div v-if="tab === 'weather'" class="dt-body">
          <section>
            <label class="dt-label">Weather</label>
            <div class="dt-chip-row">
              <button
                v-for="w in WEATHER_TYPES"
                :key="w"
                :class="['dt-chip', { active: weather.current === w }]"
                @click="setWeather(w)"
              >{{ w }}</button>
            </div>
          </section>

          <section>
            <label class="dt-label">
              Time of day
              <span class="dt-value">{{ weather.timeString }}</span>
            </label>
            <input
              type="range"
              min="0"
              max="2399"
              step="1"
              :value="timeSlider"
              @input="timeSlider = +($event.target as HTMLInputElement).value"
              class="dt-range"
            />
          </section>

          <section class="dt-grid">
            <div class="dt-stat">
              <span class="dt-skey">Intensity</span>
              <span class="dt-sval">{{ weather.intensity.toFixed(2) }}</span>
            </div>
            <div class="dt-stat">
              <span class="dt-skey">Transition</span>
              <span class="dt-sval">{{ weather.next ?? '—' }} ({{ (weather.transitionT * 100).toFixed(0) }}%)</span>
            </div>
            <div class="dt-stat">
              <span class="dt-skey">Ambient α</span>
              <span class="dt-sval">{{ weather.ambientAlpha.toFixed(3) }}</span>
            </div>
            <div class="dt-stat">
              <span class="dt-skey">Sky tint</span>
              <span class="dt-sval">#{{ weather.skyTint.toString(16).padStart(6, '0') }}</span>
            </div>
            <div class="dt-stat">
              <span class="dt-skey">Speed mod</span>
              <span class="dt-sval">{{ weather.speedMod.toFixed(2) }}×</span>
            </div>
            <div class="dt-stat">
              <span class="dt-skey">XP mod</span>
              <span class="dt-sval">{{ weather.xpMod.toFixed(2) }}×</span>
            </div>
            <div class="dt-stat">
              <span class="dt-skey">Visibility</span>
              <span class="dt-sval">{{ weather.visibilityMod.toFixed(2) }}×</span>
            </div>
            <div class="dt-stat">
              <span class="dt-skey">Cycle in</span>
              <span class="dt-sval">{{ weather.cycleTimer.toFixed(1) }}s</span>
            </div>
          </section>
        </div>

        <!-- ── CHARACTER TAB ────────────────────────────────────────────── -->
        <div v-if="tab === 'character'" class="dt-body">
          <div v-if="!character.isLoaded" class="dt-empty">No active save</div>
          <template v-else>
            <section class="dt-grid">
              <div class="dt-stat">
                <span class="dt-skey">Name</span>
                <span class="dt-sval">{{ character.player!.name }}</span>
              </div>
              <div class="dt-stat">
                <span class="dt-skey">Level</span>
                <span class="dt-sval">{{ character.player!.level }}</span>
              </div>
              <div class="dt-stat">
                <span class="dt-skey">HP</span>
                <span class="dt-sval">{{ character.player!.hp }} / {{ character.player!.maxHp }}</span>
              </div>
              <div class="dt-stat">
                <span class="dt-skey">MP</span>
                <span class="dt-sval">{{ character.player!.mp }} / {{ character.player!.maxMp }}</span>
              </div>
              <div class="dt-stat">
                <span class="dt-skey">Gold</span>
                <span class="dt-sval">{{ character.player!.gold }}</span>
              </div>
              <div class="dt-stat">
                <span class="dt-skey">Playtime</span>
                <span class="dt-sval">{{ Math.floor(character.playtimeSeconds / 60) }}m</span>
              </div>
            </section>

            <section>
              <label class="dt-label">Quick actions</label>
              <div class="dt-btn-row">
                <button class="dt-btn" @click="addGold(100)">+100 gold</button>
                <button class="dt-btn" @click="addGold(1000)">+1k gold</button>
                <button class="dt-btn" @click="addGold(-100)">-100 gold</button>
                <button class="dt-btn" @click="resetHp">Full HP</button>
                <button class="dt-btn" @click="resetMp">Full MP</button>
              </div>
            </section>
          </template>
        </div>

        <!-- ── SKILLS TAB ────────────────────────────────────────────────── -->
        <div v-if="tab === 'skills'" class="dt-body">
          <div v-if="!character.isLoaded" class="dt-empty">No active save</div>
          <template v-else>
            <section>
              <label class="dt-label">
                XP grant amount
                <input
                  type="number"
                  v-model.number="xpGrant"
                  min="1"
                  class="dt-input-num"
                />
              </label>
              <div class="dt-btn-row">
                <button class="dt-btn dt-btn-accent" @click="grantAllXp">Grant all</button>
              </div>
            </section>

            <section>
              <label class="dt-label">
                Idle skill
                <span class="dt-value">{{ idle.activeSkill ?? 'none' }}</span>
              </label>
              <div class="dt-chip-row">
                <button
                  :class="['dt-chip', { active: idle.activeSkill === null }]"
                  @click="setIdleSkill(null)"
                >none</button>
                <button
                  v-for="s in ALL_SKILLS"
                  :key="s"
                  :class="['dt-chip', { active: idle.activeSkill === s }]"
                  @click="setIdleSkill(s)"
                >{{ s }}</button>
              </div>
            </section>

            <section>
              <label class="dt-label">Skills</label>
              <div class="dt-skill-list">
                <div
                  v-for="s in ALL_SKILLS"
                  :key="s"
                  class="dt-skill-row"
                >
                  <span class="dt-skill-name">{{ s }}</span>
                  <span class="dt-skill-lv">Lv {{ skills.getLevel(s) }}</span>
                  <div class="dt-skill-bar">
                    <div
                      class="dt-skill-fill"
                      :style="{
                        width: (skills.skills[s].xp / character.xpForLevel(skills.getLevel(s) + 1) * 100).toFixed(1) + '%'
                      }"
                    />
                  </div>
                  <button class="dt-btn-xs" @click="grantXp(s)">+XP</button>
                </div>
              </div>
            </section>
          </template>
        </div>

        <!-- ── SAVE TAB ──────────────────────────────────────────────────── -->
        <div v-if="tab === 'save'" class="dt-body">
          <section>
            <label class="dt-label">
              Active slot
              <span class="dt-value">{{ save.activeSlot ?? '—' }}</span>
            </label>
            <div class="dt-btn-row">
              <button
                class="dt-btn dt-btn-accent"
                :disabled="!save.isPlaying"
                @click="quickSave"
              >Quick save</button>
            </div>
          </section>

          <section>
            <label class="dt-label">Slots</label>
            <div class="dt-save-list">
              <div
                v-for="(s, i) in saves"
                :key="i"
                class="dt-save-row"
              >
                <span class="dt-skey">Slot {{ i + 1 }}</span>
                <span v-if="s" class="dt-sval">
                  {{ s.playerName }} · Lv {{ s.playerLevel }} · {{ Math.floor(s.playtimeSeconds / 60) }}m
                </span>
                <span v-else class="dt-empty-slot">— empty —</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* ── Toggle button ─────────────────────────────────────────────────────────── */
.dt-toggle {
  position: fixed;
  bottom: 12px;
  right: 12px;
  z-index: 9998;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid rgba(255,255,255,0.15);
  background: rgba(20, 25, 40, 0.85);
  color: #fff;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(6px);
  transition: background 0.15s;
}
.dt-toggle:hover { background: rgba(60, 80, 130, 0.9); }

/* ── Panel ─────────────────────────────────────────────────────────────────── */
.dt-panel {
  position: fixed;
  bottom: 56px;
  right: 12px;
  z-index: 9999;
  width: 380px;
  max-height: 520px;
  display: flex;
  flex-direction: column;
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.12);
  background: rgba(14, 18, 30, 0.96);
  color: #d4daf0;
  font-size: 12px;
  font-family: 'Consolas', 'Menlo', monospace;
  backdrop-filter: blur(10px);
  box-shadow: 0 8px 32px rgba(0,0,0,0.5);
  overflow: hidden;
}

/* ── Transition ────────────────────────────────────────────────────────────── */
.dt-slide-enter-active,
.dt-slide-leave-active { transition: opacity 0.15s, transform 0.15s; }
.dt-slide-enter-from,
.dt-slide-leave-to    { opacity: 0; transform: translateY(8px); }

/* ── Header ────────────────────────────────────────────────────────────────── */
.dt-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
  flex-shrink: 0;
}
.dt-title {
  font-size: 11px;
  font-weight: 700;
  color: #7b9fff;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-right: auto;
}
.dt-tabs { display: flex; gap: 2px; }
.dt-tab {
  padding: 3px 8px;
  border-radius: 5px;
  border: 1px solid transparent;
  background: transparent;
  color: #8a95b8;
  font-size: 11px;
  cursor: pointer;
  text-transform: capitalize;
  transition: all 0.12s;
}
.dt-tab:hover  { background: rgba(255,255,255,0.06); color: #d4daf0; }
.dt-tab.active { background: rgba(123,159,255,0.15); border-color: rgba(123,159,255,0.35); color: #7b9fff; }
.dt-close {
  background: transparent;
  border: none;
  color: #8a95b8;
  cursor: pointer;
  font-size: 12px;
  padding: 2px 4px;
  border-radius: 4px;
}
.dt-close:hover { background: rgba(255,80,80,0.2); color: #ff6060; }

/* ── Body ──────────────────────────────────────────────────────────────────── */
.dt-body {
  padding: 10px;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.dt-body::-webkit-scrollbar { width: 6px; }
.dt-body::-webkit-scrollbar-track { background: transparent; }
.dt-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 3px; }

section { display: flex; flex-direction: column; gap: 6px; }

/* ── Labels / values ───────────────────────────────────────────────────────── */
.dt-label  { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #6a75a0; display: flex; align-items: center; gap: 8px; }
.dt-value  { margin-left: auto; color: #a0b4e0; font-size: 11px; text-transform: none; letter-spacing: 0; }
.dt-empty  { color: #555; font-style: italic; padding: 8px 0; }

/* ── Grid stats ────────────────────────────────────────────────────────────── */
.dt-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
.dt-stat { display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.04); border-radius: 5px; padding: 4px 8px; }
.dt-skey { color: #6a75a0; font-size: 11px; }
.dt-sval { color: #c8d4f0; font-size: 11px; }

/* ── Chips ─────────────────────────────────────────────────────────────────── */
.dt-chip-row { display: flex; flex-wrap: wrap; gap: 4px; }
.dt-chip {
  padding: 3px 9px;
  border-radius: 20px;
  border: 1px solid rgba(255,255,255,0.1);
  background: rgba(255,255,255,0.04);
  color: #8a95b8;
  font-size: 11px;
  cursor: pointer;
  text-transform: capitalize;
  transition: all 0.12s;
}
.dt-chip:hover  { background: rgba(255,255,255,0.08); color: #d4daf0; }
.dt-chip.active { background: rgba(123,159,255,0.2); border-color: #7b9fff; color: #7b9fff; }

/* ── Range ─────────────────────────────────────────────────────────────────── */
.dt-range {
  width: 100%;
  accent-color: #7b9fff;
  height: 4px;
  cursor: pointer;
}

/* ── Buttons ───────────────────────────────────────────────────────────────── */
.dt-btn-row { display: flex; flex-wrap: wrap; gap: 4px; }
.dt-btn {
  padding: 4px 10px;
  border-radius: 5px;
  border: 1px solid rgba(255,255,255,0.1);
  background: rgba(255,255,255,0.06);
  color: #c8d4f0;
  font-size: 11px;
  cursor: pointer;
  transition: background 0.12s;
}
.dt-btn:hover       { background: rgba(255,255,255,0.12); }
.dt-btn:disabled    { opacity: 0.4; cursor: not-allowed; }
.dt-btn.dt-btn-accent { background: rgba(100, 160, 255, 0.15); border-color: rgba(100,160,255,0.4); color: #7bb0ff; }
.dt-btn.dt-btn-accent:hover { background: rgba(100,160,255,0.25); }
.dt-btn-xs {
  padding: 1px 6px;
  border-radius: 4px;
  border: 1px solid rgba(255,255,255,0.1);
  background: rgba(255,255,255,0.05);
  color: #8a95b8;
  font-size: 10px;
  cursor: pointer;
}
.dt-btn-xs:hover { background: rgba(255,255,255,0.1); color: #d4daf0; }

/* ── Number input ──────────────────────────────────────────────────────────── */
.dt-input-num {
  width: 70px;
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 4px;
  color: #c8d4f0;
  font-size: 11px;
  padding: 2px 6px;
  margin-left: auto;
}
.dt-input-num:focus { outline: none; border-color: #7b9fff; }

/* ── Skills list ───────────────────────────────────────────────────────────── */
.dt-skill-list { display: flex; flex-direction: column; gap: 4px; }
.dt-skill-row {
  display: grid;
  grid-template-columns: 90px 38px 1fr 32px;
  align-items: center;
  gap: 6px;
  padding: 3px 6px;
  background: rgba(255,255,255,0.03);
  border-radius: 5px;
}
.dt-skill-name { color: #c8d4f0; text-transform: capitalize; font-size: 11px; }
.dt-skill-lv   { color: #7b9fff; font-size: 11px; text-align: right; }
.dt-skill-bar  { height: 5px; background: rgba(255,255,255,0.08); border-radius: 3px; overflow: hidden; }
.dt-skill-fill { height: 100%; background: #7b9fff; border-radius: 3px; transition: width 0.3s; }

/* ── Save list ─────────────────────────────────────────────────────────────── */
.dt-save-list { display: flex; flex-direction: column; gap: 4px; }
.dt-save-row  { display: flex; align-items: center; gap: 10px; padding: 5px 8px; background: rgba(255,255,255,0.03); border-radius: 5px; }
.dt-empty-slot { color: #444; font-style: italic; font-size: 11px; }
</style>
