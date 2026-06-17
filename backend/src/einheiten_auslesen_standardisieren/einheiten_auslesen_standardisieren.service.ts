import { Injectable, Logger } from '@nestjs/common';
import {
  ALLGEMEINE_MENGEN,
  MARKEN_IGNORIEREN,
  ZUTATEN_KATALOG,
} from './zutatenkatalog';
import pdfParse from 'pdf-parse-fork';
import nlp from 'compromise';

export interface AnalysiereZutat {
  // Interface einführen um festzulegen wie die extrahierten Daten aus den PDFs ausssehen sollen
  name: string;
  menge_feste_Lebensmittel: number;
  menge_fluessigkeiten: number;
  einheit: 'g' | 'ml' | 'pck' | 'bund' | 'stueck';
}

@Injectable()
export class EinheitenAusleseStandaClass {
  private readonly logger = new Logger(EinheitenAusleseStandaClass.name); // Logging der Service Klasse

  async extrahierePDFText(dateiBuffer: Buffer): Promise<string> {
    const pdfDaten = await pdfParse(dateiBuffer);
    return pdfDaten.text;
  }

  public repariereStickyText(text: string): string {
    let bereinigterText = text;

    bereinigterText = bereinigterText.replace(/½/g, '0.5');
    bereinigterText = bereinigterText.replace(/¼/g, '0.25');
    bereinigterText = bereinigterText.replace(/¾/g, '0.75');

    bereinigterText = bereinigterText.replace(/⅓/g, '0.333');
    bereinigterText = bereinigterText.replace(/⅔/g, '0.666');

    bereinigterText = bereinigterText.replace(/⅛/g, '0.125');
    bereinigterText = bereinigterText.replace(/⅜/g, '0.375');
    bereinigterText = bereinigterText.replace(/⅝/g, '0.625');
    bereinigterText = bereinigterText.replace(/⅞/g, '0.875');

    bereinigterText = bereinigterText.replace(/⅙/g, '0.166');
    bereinigterText = bereinigterText.replace(/⅚/g, '0.833');

    bereinigterText = bereinigterText.replace(/⅕/g, '0.2');
    bereinigterText = bereinigterText.replace(/⅖/g, '0.4');
    bereinigterText = bereinigterText.replace(/⅗/g, '0.6');
    bereinigterText = bereinigterText.replace(/⅘/g, '0.8');

    // Sonderzeichen aus den Rezepten entfernen
    bereinigterText = bereinigterText.replace(/[®™©]/g, '');

    // setzt leerzeichen nach einem punkt
    bereinigterText = bereinigterText.replace(/\.([a-zA-ZäöüÄÖÜß])/g, '. $1');

    // Zeilen Trennen wenn Text vor einer Zahl klebt (400gRindfleisch3Karroten -> 400gRindfleisch 3Karroten )
    bereinigterText = bereinigterText.replace(
      /([a-zA-ZäöüÄÖÜß])(\d)/g,
      '$1\n$2',
    );

    // Trenne wenn ein Kleinbuchstabe auf einen Großbuchstaben trifft (etwasZucker -> etwas Zucker)
    bereinigterText = bereinigterText.replace(
      /([a-zäöüß])([A-ZÄÖÜ])/g,
      '$1 $2',
    );

    // Trenne Zahlen von Buchstaben (2Zwiebeln -> 2 Zwiebeln)
    bereinigterText = bereinigterText.replace(
      /(\d+)([a-zA-ZÄÖÜäöüß]+)/g,
      '$1 $2',
    );

    // Trenne die Einheiten ab(ml, g, el, tl), wenn eine Zahl davor steht
    bereinigterText = bereinigterText.replace(
      /(\d+)\s*(g|ml|el|tl|bund)([a-zA-ZäöüÄÖÜß])/gi,
      '$1 $2 $3',
    );

    // Verbinde Wörter die abgerissen wurden durch falsche pdf Koordinaten (Problem mit G ewürznelken im Sauerbraten rezeppt)
    bereinigterText = bereinigterText.replace(
      /(\d+)\s+([A-ZÄÖÜ])\s+([a-zäöüß])/g,
      '$1 $2$3',
    );

    // Bindestriche in Lebensmittelnamen entfernen
    bereinigterText = bereinigterText.replace(
      /([a-zA-ZäöüÄÖÜß])[-–—]([a-zA-ZäöüÄÖÜß])/g,
      '$1 $2',
    );

    for (const marke of MARKEN_IGNORIEREN) {
      const punktundleerzeichen: string = marke.replace(/\./g, '\\.?');
      const markenRegex: RegExp = new RegExp(
        `\\b${punktundleerzeichen}\\.?\\s*\\b`,
        'gi',
      );
      bereinigterText = bereinigterText.replace(markenRegex, '');
    }

    bereinigterText = bereinigterText.replace(/ +/g, ' ');

    return bereinigterText;
  }

  async analyseundStandardisierung(
    nurText: string,
  ): Promise<AnalysiereZutat[]> {
    this.logger.log('starte mit der NLP-Analyse mit Compromise');

    const repariereverklebtenText = this.repariereStickyText(nurText);
    const ergebnisliste: AnalysiereZutat[] = [];
    const zeilen = repariereverklebtenText.split('\n');

    // Erstellen des Zutatenlexikons alle Lebensmittel in der Liste haben das Label 'Zutat'
    const einkaufslexikon: Record<string, string> = {};
    // Lebenmittelnamen(key) werden in der Variable zutat gespeichert. So können wir den zutaten katalog im ram als objekt aufbauen. Die Lebenmittelnamen werden als Liste aufgebaut
    for (const zutat of Object.keys(ZUTATEN_KATALOG)) {
      einkaufslexikon[zutat] = 'Zutat';
    }

    // Markennamen ignorieren
    for (const marke of MARKEN_IGNORIEREN) {
      einkaufslexikon[marke] = 'Marke'; // Datentyp Marke dadurch können diese effektiv entfernt werden/ ignoriert werden
    }

    for (const einzelnezeile of zeilen) {
      if (!einzelnezeile) continue;

      const zeileklein = einzelnezeile.toLowerCase().trim();

      const zutatgefunden = nlp(zeileklein, einkaufslexikon);
      const istZutat = zutatgefunden.has('#Zutat');
      const startetMitMenge = /^\d|^[0-9]|^etwas\s|^eine\s|^ein\s/i.test(
        zeileklein,
      );

      // Wenn mitten in der Lebensmittelliste Überschriften auftauchen entfernen wir diese, dabei wird geprüft ob die zu untersuchende Zeile
      // Muss entweder ein Lebensmittel und die Zeile startet mit einer Menge beinhaltet,  falls beides nicht zutrifft wird die Zeile übersprungen.
      // Bietet auch einen schutz davor das lebensmittel vom Rezeptteil ausgelesen und gespeichert werden.
      if (!startetMitMenge || !istZutat) {
        continue;
      }

      // Menge der Lebensmittel berechnen

      // Text den Compromise gefunden hat -> Berarbeitet
      if (zutatgefunden.has('#Zutat')) {
        const erkannteZutatString = zutatgefunden
          .match('#Zutat')
          .text()
          .trim()
          .toLowerCase();

        const anzahlLebensmittelImRezept = zutatgefunden
          .numbers()
          .get() as number[];

        const mengegefunden =
          anzahlLebensmittelImRezept && anzahlLebensmittelImRezept.length > 0 // Abfrage der Menge des Lebensmittel und sicherheitsmechanismus mit .length > 0 um keine leeren Arrays mit undefined Datentyp zurückzugeben.
            ? anzahlLebensmittelImRezept[0] //  Verwende die Zahl im ersten index des Arrays wenn beide Bedingungen wahr sind . Verwende en default Wert 1 wenn die Auswertung false ergibt (keine Mengenangabe)
            : 1;

        let zutatenlisteEintrag = {
          standardEinheit: 'g',
          kategorie: '',
          aliase: [] as string[],
          stueck: '' as any,
          mittelgross: '' as any,
        };

        let nameLebensmittelFinal = erkannteZutatString;
        let imKatalogGefunden = false;

        for (const [
          hauptNameDesLebensmittelImKatalog,
          datenLebensmittel,
        ] of Object.entries(ZUTATEN_KATALOG)) {
          const datenTypisiert = datenLebensmittel as any;

          if (
            hauptNameDesLebensmittelImKatalog === erkannteZutatString || // Passt der Hauptname des Lebensmittels im zutatenkatalog mit dem erkannten Lebensmittel?
            (datenTypisiert.aliase &&
              datenTypisiert.aliase.includes(erkannteZutatString)) // Beitzt das Lebensmittel im zutatenkatalog Aliase (Array) und beinhaltet das Aliase Array den gefundenen Namen ?
          ) {
            zutatenlisteEintrag = datenTypisiert; // Zutatenliste Eintrag bekommt den Alias Namen
            nameLebensmittelFinal = hauptNameDesLebensmittelImKatalog; // Überschriebt den alias mit dem Hauptwort
            imKatalogGefunden = true;
            break;
          }
        }

        let finaleEinheit: 'g' | 'ml' | 'pck' | 'bund' | 'stueck' = 'g';
        let berechneteMenge = 0;

        if (imKatalogGefunden) {
          let umrechnungsFaktor = 1;
          let einheitGefunden = false;

          const standardEinheitRegex = new RegExp(
            `\\b${zutatenlisteEintrag.standardEinheit}\\b`,
            'i',
          );

          if (standardEinheitRegex.test(zeileklein)) {
            berechneteMenge = mengegefunden;
            finaleEinheit = zutatenlisteEintrag.standardEinheit as any;
            einheitGefunden = true;
          }

          if (!einheitGefunden) {
            // 1. Spezifische Einheiten aus dem Katalog prüfen (z.B. 'bund', 'stueck')
            for (const key of Object.keys(zutatenlisteEintrag)) {
              if (
                key === 'standardEinheit' ||
                key === 'kategorie' ||
                key === 'aliase'
              )
                continue;

              const einheitRegex = new RegExp(`\\b${key}\\b`, 'i');
              if (einheitRegex.test(zeileklein)) {
                umrechnungsFaktor = (zutatenlisteEintrag as any)[key];
                einheitGefunden = true;
                break;
              }
            }

            // 2. Allgemeine Einheiten prüfen (z.B. 'el', 'tl')
            if (!einheitGefunden) {
              for (const mengeUndEinheit of ALLGEMEINE_MENGEN) {
                const matchtAllgemeineEinheit = mengeUndEinheit.schluessel.some(
                  (schluessel) => {
                    const suchRegex = new RegExp(`\\b${schluessel}\\b`, 'i');
                    return suchRegex.test(zeileklein);
                  },
                );

                if (matchtAllgemeineEinheit) {
                  umrechnungsFaktor =
                    typeof mengeUndEinheit.faktor === 'function'
                      ? mengeUndEinheit.faktor(zutatenlisteEintrag)
                      : mengeUndEinheit.faktor;
                  einheitGefunden = true;
                  break;
                }
              }
            }

            // 3. Finale Mengenberechnung für bekannte Einheiten / Stückzahlen
            if (einheitGefunden) {
              berechneteMenge = mengegefunden * umrechnungsFaktor;
              finaleEinheit = zutatenlisteEintrag.standardEinheit as any;
            } else {
              // Stückzahl-Retter greift (z.B. bei "2 Zwiebeln" oder "4 Eier")
              const stueckGewicht =
                Number(zutatenlisteEintrag.stueck) ||
                Number(zutatenlisteEintrag.mittelgross) ||
                0;

              if (stueckGewicht > 0) {
                berechneteMenge = mengegefunden * stueckGewicht;
                finaleEinheit = 'g'; // In Gramm umgerechnet
              } else {
                berechneteMenge = mengegefunden;
                finaleEinheit = 'stueck'; // Bleibt nackte Stückzahl
              }
            }
          }
        }
        // 🟡 FALL 2: FALLBACK FÜR UNBEKANNTES LEBENSMITTEL
        else {
          nameLebensmittelFinal = einzelnezeile.trim();

          if (zeileklein.includes('ml') || zeileklein.includes('milliliter')) {
            finaleEinheit = 'ml';
          } else if (
            zeileklein.includes('pck') ||
            zeileklein.includes('packung')
          ) {
            finaleEinheit = 'pck';
          } else if (zeileklein.includes('g')) {
            finaleEinheit = 'g';
          } else if (zeileklein.includes('bund')) {
            finaleEinheit = 'bund';
          } else {
            finaleEinheit = 'stueck';
          }

          this.logger.log(
            `[Fallback] Unbekanntes Produkt erkannt. Dynamische Einheit: ${finaleEinheit} für "${nameLebensmittelFinal}"`,
          );
        }

        // 🟢 Jede Zutat wird jetzt am Ende einheitlich in die Ergebnisliste eingetragen!
        ergebnisliste.push({
          name: nameLebensmittelFinal,
          menge_feste_Lebensmittel:
            finaleEinheit !== 'ml' ? berechneteMenge : 0,
          menge_fluessigkeiten: finaleEinheit === 'ml' ? berechneteMenge : 0,
          einheit: finaleEinheit,
        });
      }
    }

    this.logger.log(
      `Analyse beendet. ${ergebnisliste.length} Zutaten in die Liste eingetragen.`,
    );
    this.logger.log(
      `--- FINALE ERGEBNISLISTE (${ergebnisliste.length} Einträge) ---`,
    );

    if (ergebnisliste.length === 0) {
      this.logger.warn(
        'Die Ergebnisliste ist komplett leer! Prüfe die ergebnisliste.push()',
      );
    } else {
      console.table(
        ergebnisliste.map((zutat) => ({
          Name: zutat.name,
          'Menge Fest (g)': zutat.menge_feste_Lebensmittel,
          'Menge Flüssig (ml)': zutat.menge_fluessigkeiten,
          Einheit: zutat.einheit,
        })),
      );
    }
    return ergebnisliste;
  }
}
