import { ref } from 'vue'

export interface EinkaufslistenZutat {
  name: string
  menge_feste_Lebensmittel: number
  menge_fluessigkeiten: number
  einheit: string
  kategorie: string
}

const SPEICHER_SCHLUESSEL = 'einkaufsliste'

function leseGespeicherteZutaten(): EinkaufslistenZutat[] {
  try {
    const roh = sessionStorage.getItem(SPEICHER_SCHLUESSEL)
    return roh ? (JSON.parse(roh) as EinkaufslistenZutat[]) : []
  } catch {
    return []
  }
}

export const einkaufsliste = ref<EinkaufslistenZutat[]>(leseGespeicherteZutaten())

export function setzeEinkaufsliste(zutaten: EinkaufslistenZutat[]) {
  einkaufsliste.value = zutaten
  sessionStorage.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(zutaten))
}
