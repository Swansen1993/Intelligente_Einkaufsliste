import { Injectable, Logger } from '@nestjs/common';
import { ALLGEMEINE_MENGEN, ZUTATEN_KATALOG } from './zutatenkatalog';
const pdfParse = require('pdf-parse'); // Javascript um nur die Funktion zu benutzen und nicht das modul

export interface AnalysiereZutat {
  // Interface einführen um festzulegen wie die extrahierten Daten aus den PDFs ausssehen sollen
  name: string;
  menge_feste_Lebensmittel: number;
  menge_fluessigkeiten: number;
  einheit: 'g' | 'ml';
}

@Injectable()
export class EinheitenAusleseStandaClass {
  private readonly logger = new Logger(EinheitenAusleseStandaClass.name); // Logging der Service Klasse

  async extrahierePDFText(dateiBuffer: Buffer): Promise<string> {
    const pdfDaten = await pdfParse(dateiBuffer);
    return pdfDaten.text;
  }

  async analyseundStandardisierung(
    nurText: string,
  ): Promise<AnalysiereZutat[]> {
    this.logger.log('starte mit der Analyse der Rezepte');

    const ergebnisliste: AnalysiereZutat[] = [];
    const zeilen = nurText.split('\n');

    for (const einzelnezeile of zeilen) {
      // String Array durchlaufen
      if (!einzelnezeile.trim()) continue; // leere Zeilen

      const zeileklein = einzelnezeile.toLowerCase();

      for (const lebensmittel of Object.keys(ZUTATEN_KATALOG)) {
        if (zeileklein.includes(lebensmittel)) {
          this.logger.log(
            `Zutat erkannt : ${lebensmittel} in zeile : ${einzelnezeile.trim()}`,
          );

          const lebensmittelImKatalog =
            ZUTATEN_KATALOG[lebensmittel as keyof typeof ZUTATEN_KATALOG];
          const standardEinheitLebensmittel =
            lebensmittelImKatalog.standardEinheit;

          let mengegefunden = 0;

          for (const mengeLebensmittel of Object.keys(lebensmittelImKatalog)) {
            if (mengeLebensmittel === 'standardEinheit') continue;
            if (zeileklein.includes(mengeLebensmittel)) {
              this.logger.log(
                `Mengen-Schlüsselwort vorhanden ${mengeLebensmittel}`,
              );

              mengegefunden = lebensmittelImKatalog[
                mengeLebensmittel as keyof typeof lebensmittelImKatalog
              ] as unknown as number;
              break;
            }
          }

          if (mengegefunden > 0) {
            const zutatgefunden: AnalysiereZutat = {
              name: lebensmittel,
              menge_feste_Lebensmittel:
                standardEinheitLebensmittel === 'g' ? mengegefunden : 0,
              menge_fluessigkeiten:
                standardEinheitLebensmittel === 'ml' ? mengegefunden : 0,
              einheit: standardEinheitLebensmittel,
            };
            ergebnisliste.push(zutatgefunden);
          }
          break;
        }
      }
    }
    ergebnisliste.forEach((zutat) => {
      const menge =
        zutat.einheit === 'g'
          ? zutat.menge_feste_Lebensmittel
          : zutat.menge_fluessigkeiten;
      this.logger.log(
        `Lebensmittel: ${zutat.name} Menge:${menge} ${zutat.einheit}`,
      );
    });
    return ergebnisliste;
  }
}
