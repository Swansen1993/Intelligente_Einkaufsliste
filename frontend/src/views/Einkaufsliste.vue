<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import {
  einkaufsliste,
  type EinkaufslistenZutat,
} from '../stores/einkaufsliste';

const abgehakt = ref<string[]>([]);

function schluessel(zutat: EinkaufslistenZutat): string {
  return `${zutat.name}|${zutat.einheit}`;
}

const gruppen = computed(() => {
  const map = new Map<string, EinkaufslistenZutat[]>();

  for (const zutat of einkaufsliste.value) {
    const liste = map.get(zutat.kategorie) ?? [];
    liste.push(zutat);
    map.set(zutat.kategorie, liste);
  }

  return Array.from(map.entries()).map(([kategorie, zutaten]) => ({
    kategorie,
    zutaten,
  }));
});

function istAbgehakt(zutat: EinkaufslistenZutat): boolean {
  return abgehakt.value.includes(schluessel(zutat));
}

function umschalten(zutat: EinkaufslistenZutat): void {
  const key = schluessel(zutat);
  abgehakt.value = istAbgehakt(zutat)
    ? abgehakt.value.filter((eintrag) => eintrag !== key)
    : [...abgehakt.value, key];
}

function alleAbwaehlen(): void {
  abgehakt.value = [];
}

function anzeigeName(zutat: EinkaufslistenZutat): string {
  return zutat.name.charAt(0).toUpperCase() + zutat.name.slice(1);
}

function menge(zutat: EinkaufslistenZutat): string {
  if (zutat.einheit === 'nb') {
    return 'n. B.';
  }

  const wert =
    zutat.einheit === 'ml'
      ? zutat.menge_fluessigkeiten
      : zutat.menge_feste_Lebensmittel;
  const gerundet = Math.round(wert * 100) / 100;

  const einheit =
    zutat.einheit === 'stueck'
      ? 'Stück'
      : zutat.einheit === 'blaetter'
        ? 'Blätter'
        : zutat.einheit === 'pck'
          ? 'Pck.'
          : zutat.einheit;

  return `${gerundet} ${einheit}`;
}
</script>

<template>
  <section class="einkaufsliste">
    <div v-if="einkaufsliste.length === 0" class="leer">
      <h1>Einkaufsliste</h1>
      <p>Es wurden noch keine Rezepte verarbeitet.</p>
      <RouterLink to="/" class="zurueck-link">Rezepte hochladen</RouterLink>
    </div>

    <template v-else>
      <header class="kopf">
        <h1>Einkaufsliste</h1>
        <p class="fortschritt">
          {{ abgehakt.length }} von {{ einkaufsliste.length }} Zutaten abgehakt
        </p>
        <div class="aktionen">
          <button type="button" @click="alleAbwaehlen">Auswahl zurücksetzen</button>
          <RouterLink to="/" class="zurueck-link">Neue Rezepte</RouterLink>
        </div>
      </header>

      <section
        v-for="gruppe in gruppen"
        :key="gruppe.kategorie"
        class="kategorie"
      >
        <h2>
          {{ gruppe.kategorie }}
          <span class="anzahl">{{ gruppe.zutaten.length }}</span>
        </h2>

        <ul class="zutaten">
          <li
            v-for="zutat in gruppe.zutaten"
            :key="schluessel(zutat)"
            :class="{ abgehakt: istAbgehakt(zutat) }"
          >
            <label>
              <input
                type="checkbox"
                :checked="istAbgehakt(zutat)"
                @change="umschalten(zutat)"
              />
              <span class="name">{{ anzeigeName(zutat) }}</span>
              <span class="menge">{{ menge(zutat) }}</span>
            </label>
          </li>
        </ul>
      </section>
    </template>
  </section>
</template>

<style scoped>
.einkaufsliste {
  max-width: 760px;
  margin: 0 auto;
  padding: 2rem 1.5rem 3rem;
  color: #1f2933;
}

.leer {
  text-align: center;
  padding: 3rem 0;
}

.kopf {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.5rem;
  margin-bottom: 1.75rem;
  padding-bottom: 1rem;
  border-bottom: 3px solid #2d6a4f;
}

.kopf h1 {
  margin: 0;
  font-size: 1.7rem;
  font-weight: 700;
  color: #1b4332;
}

.fortschritt {
  margin: 0;
  color: #3f5d4f;
  font-weight: 500;
}

.aktionen {
  margin-left: auto;
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.aktionen button,
.zurueck-link {
  padding: 0.45rem 0.9rem;
  border-radius: 8px;
  border: 1px solid #2d6a4f;
  background: #2d6a4f;
  color: #fff;
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    transform 0.1s ease;
}

.aktionen button:hover,
.zurueck-link:hover {
  background: #1b4332;
  color: #fff;
}

.aktionen button:active,
.zurueck-link:active {
  transform: translateY(1px);
}

.kategorie {
  margin-bottom: 1.25rem;
  border: 1px solid #d8e2dc;
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 1px 3px rgba(27, 67, 50, 0.08);
}

.kategorie h2 {
  margin: 0;
  padding: 0.65rem 1rem;
  font-size: 1rem;
  font-weight: 700;
  color: #1b4332;
  background: #e9f5ee;
  border-left: 6px solid #2d6a4f;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.anzahl {
  background: #2d6a4f;
  color: #fff;
  font-weight: 600;
  font-size: 0.8rem;
  min-width: 1.6rem;
  text-align: center;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
}

.zutaten {
  list-style: none;
  margin: 0;
  padding: 0;
}

.zutaten li {
  border-top: 1px solid #eef2ef;
}

.zutaten label {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.6rem 1rem;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.zutaten label:hover {
  background: #f3f9f5;
}

.zutaten input[type='checkbox'] {
  width: 1.15rem;
  height: 1.15rem;
  accent-color: #2d6a4f;
  cursor: pointer;
}

.zutaten li.abgehakt {
  background: #f7faf8;
}

.zutaten li.abgehakt .name {
  text-decoration: line-through;
  color: #8a9a91;
}

.zutaten li.abgehakt .menge {
  text-decoration: line-through;
  opacity: 0.6;
}

.name {
  flex: 1;
  font-weight: 500;
  color: #1f2933;
}

.menge {
  color: #2d6a4f;
  background: #eef4f0;
  border-radius: 999px;
  padding: 0.15rem 0.65rem;
  font-size: 0.9rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
</style>
