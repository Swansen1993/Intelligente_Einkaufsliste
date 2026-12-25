import { Injectable } from '@nestjs/common';
import { AnalysiereZutat } from '../einheiten_auslesen_standardisieren/einheiten_auslesen_standardisieren.service';
import { ZUTATEN_KATALOG } from '../einheiten_auslesen_standardisieren/zutatenkatalog';

@Injectable()
export class MengeBerrechnenKategorisierenService {
  zusammenfuehren(zutaten: AnalysiereZutat[]): AnalysiereZutat[] {
    const zusammengefuehrt = new Map<string, AnalysiereZutat>();

    for (const zutat of zutaten) {
      const schluessel = `${zutat.name}|${zutat.einheit}`;
      const vorhanden = zusammengefuehrt.get(schluessel);

      if (vorhanden) {
        vorhanden.menge_feste_Lebensmittel += zutat.menge_feste_Lebensmittel;
        vorhanden.menge_fluessigkeiten += zutat.menge_fluessigkeiten;
      } else {
        zusammengefuehrt.set(schluessel, { ...zutat });
      }
    }

    const einkaufsliste = [...zusammengefuehrt.values()];

    const namenMitMenge = new Set(
      einkaufsliste
        .filter((zutat) => zutat.einheit !== 'nb')
        .map((zutat) => zutat.name),
    );

    const bereinigteListe = einkaufsliste.filter(
      (zutat) => zutat.einheit !== 'nb' || !namenMitMenge.has(zutat.name),
    );

    const einheitFaktor = (zutat: AnalysiereZutat): number | null => {
      const eintrag = (ZUTATEN_KATALOG as Record<string, any>)[zutat.name];
      if (!eintrag) return null;

      const felder: Record<string, string> = {
        stueck: 'stueck',
        bund: 'bund',
        pck: 'packung',
        blaetter: 'blatt',
      };

      const feld = felder[zutat.einheit];
      const faktor = feld ? Number(eintrag[feld]) : NaN;

      return faktor > 0 ? faktor : null;
    };

    const nachName = new Map<string, AnalysiereZutat[]>();
    for (const zutat of bereinigteListe) {
      const vorhandene = nachName.get(zutat.name) ?? [];
      vorhandene.push(zutat);
      nachName.set(zutat.name, vorhandene);
    }

    const vereinheitlicht: AnalysiereZutat[] = [];
    for (const [, eintraege] of nachName) {
      if (eintraege.length === 1) {
        vereinheitlicht.push(eintraege[0]);
        continue;
      }

      const ziel = eintraege.find(
        (z) => z.einheit === 'g' || z.einheit === 'ml',
      );
      if (!ziel) {
        vereinheitlicht.push(...eintraege);
        continue;
      }

      const katalog = (ZUTATEN_KATALOG as Record<string, any>)[ziel.name];
      const zielEinheit = (katalog?.standardEinheit ?? ziel.einheit) as
        | 'g'
        | 'ml';
      let menge = 0;
      let konvertierbar = true;

      for (const zutat of eintraege) {
        const wert =
          zutat.einheit === 'ml'
            ? zutat.menge_fluessigkeiten
            : zutat.menge_feste_Lebensmittel;

        if (zutat.einheit === 'g' || zutat.einheit === 'ml') {
          menge += wert;
          continue;
        }

        const faktor = einheitFaktor(zutat);
        if (faktor === null) {
          konvertierbar = false;
          break;
        }
        menge += wert * faktor;
      }

      if (!konvertierbar) {
        vereinheitlicht.push(...eintraege);
        continue;
      }

      vereinheitlicht.push({
        name: ziel.name,
        menge_feste_Lebensmittel: zielEinheit === 'ml' ? 0 : menge,
        menge_fluessigkeiten: zielEinheit === 'ml' ? menge : 0,
        einheit: zielEinheit,
        kategorie: ziel.kategorie,
      });
    }

    return vereinheitlicht;
  }
}
