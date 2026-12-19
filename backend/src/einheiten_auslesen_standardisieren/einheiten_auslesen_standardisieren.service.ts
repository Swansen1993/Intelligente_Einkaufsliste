import { Injectable, Logger, Module } from '@nestjs/common';
import {
  ALLGEMEINE_MENGEN,
  MARKEN_IGNORIEREN,
  ZUTATEN_KATALOG,
} from './zutatenkatalog';
import pdfParse from 'pdf-parse-fork';
import nlp from 'compromise';
import { KategorisierungZutatOderZubereitungService } from '../kategorisierung_zutat_oder_zubereitung/kategorisierung_zutat_oder_zubereitung.service';

export interface AnalysiereZutat {
  // Interface einführen um festzulegen wie die extrahierten Daten aus den PDFs aussehen sollen
  name: string;
  menge_feste_Lebensmittel: number;
  menge_fluessigkeiten: number;
  einheit: 'g' | 'ml' | 'pck' | 'bund' | 'stueck' | 'blaetter';
}

@Injectable()
export class EinheitenAusleseStandaClass {
  private readonly logger = new Logger(EinheitenAusleseStandaClass.name); // Logging der Service Klasse

  constructor(
    private readonly kategorisierungZutatOderZubereitungService: KategorisierungZutatOderZubereitungService,
  ) {}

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

    // Entfernt Zeilen, die NUR aus Zahlen und optionalen Leerzeichen bestehen
    bereinigterText = bereinigterText.replace(/^\s*\d+\s*$/gm, '');

    bereinigterText = bereinigterText.replace(/ +/g, ' ');

    return bereinigterText;
  }

  async analyseundStandardisierung(
    nurText: string,
  ): Promise<AnalysiereZutat[]> {
    this.logger.log('starte mit der NLP-Analyse mit Compromise');

    const repariereverklebtenText = this.repariereStickyText(nurText);
    const zeilen = repariereverklebtenText.split('\n');
    const ergebnisliste: AnalysiereZutat[] = [];
    const alleWoerter: string[] = [];

    // Den Hauptnamen des Lebensmittels in das String Array alleWoerter mit push() hinzufügen
    for (const [hauptkey, daten] of Object.entries(ZUTATEN_KATALOG)) {
      alleWoerter.push(hauptkey.toLowerCase().trim());

      // Die Values der Lebenmittel als any deklarieren ansonsten können wir nicht über die Values itterieren
      const datenLebensmittelImKatalogTypisiert = daten as any;

      // hinzufügen der alias einträge der Lebensmittel in das alleWörter String Array
      if (
        datenLebensmittelImKatalogTypisiert.aliase &&
        Array.isArray(datenLebensmittelImKatalogTypisiert.aliase)
      ) {
        for (const alias of datenLebensmittelImKatalogTypisiert.aliase) {
          alleWoerter.push(alias.toLowerCase().trim());
        }
      }
    }
    // Die Einträge im alleWoerter -String Array nach ihrer länge sortieren, so können wir garantieren das Teilwoerter nicht falsch gematcht werden zu dem kompletten wort (z.B Rotwein wird als Rotweinessig erkannt)
    alleWoerter.sort((a, b) => b.length - a.length);

    // Erstellen des Zutatenlexikons alle Lebensmittel in der Liste haben das Label 'Zutat'
    const einkaufslexikon: Record<string, string> = {};
    alleWoerter.forEach((wort) => {
      const sauber = wort.toLowerCase().trim();
      einkaufslexikon[sauber] = 'Zutat';

      // ä ü ö umwandeln im Lexikon ansonten kann compromise nlp()diese Wörter nicht erkennen.
      const umlateEntfernen = sauber
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue')
        .replace(/ß/g, 'ss');

      einkaufslexikon[umlateEntfernen] = 'Zutat';
    });

    // Leere Zeilen überspringen
    for (const einzelnezeile of zeilen) {
      if (!einzelnezeile) continue;

      const zeileklein = einzelnezeile.toLowerCase().trim();
      const umlauteEntfernenNLP = zeileklein
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue')
        .replace(/ß/g, 'ss');

      const startetMitMenge =
        /^\d+\s*(g|ml|el|tl|bund|pck|stueck|blaetter)?\b|^(eine|ein|gemahlener|gemahlene|etwa|frisch gemahlener|frisch gemahlene|etwas)\b/i.test(
          umlauteEntfernenNLP,
        );

      const mengeNährwertangabe = new RegExp('/\d+[.]\d+/');

      if (mengeNährwertangabe) {
        zeileklein.trim();
        continue;
      }

      if (!startetMitMenge) {
        zeileklein.trim();
        continue;
      }

      const kategorie =
        this.kategorisierungZutatOderZubereitungService.kategorisiereText(
          umlauteEntfernenNLP,
        );

      if (kategorie === 'zubereitung') {
        this.logger.log(
          `zubereitungszeile verworfen : ${einzelnezeile.trim()}`,
        );
        continue;
      }

      if (kategorie === 'zutat') {
        const zutatgefunden = nlp(umlauteEntfernenNLP, einkaufslexikon);
        const nlpTreffer = zutatgefunden.match('#Zutat');

        // Anazahl der Lebensmittel in der gesamtzeile auslesen
        const anzahlLebensmittel = zutatgefunden.numbers().get() as number[];
        const mengeLebensmittel =
          anzahlLebensmittel && anzahlLebensmittel.length > 0
            ? anzahlLebensmittel[0]
            : 1;

        const erkannteZutat = nlpTreffer.text().trim().toLowerCase();
        let erkannteZutatString = ' ';

        for (const [katalogName, daten] of Object.entries(ZUTATEN_KATALOG)) {
          const zutatDaten = daten as any;
          const hauptWortMatch = new RegExp(`\\b${katalogName}\\b`, 'i');

          if (hauptWortMatch.test(erkannteZutat)) {
            erkannteZutatString = katalogName;
            break;
          }

          if (zutatDaten.aliase && Array.isArray(zutatDaten.aliase)) {
            const aliasTreffer = zutatDaten.aliase.find((alias: string) =>
              erkannteZutat.includes(alias.toLowerCase().trim()),
            );
            const aliasRegexwortgrenze = new RegExp(
              `\\b${aliasTreffer}\\b`,
              'i',
            );
            if (aliasRegexwortgrenze.test(erkannteZutat)) {
              erkannteZutatString = katalogName;
            }
          }
        }

        this.logger.log(`[NLP-Treffer] Zeile extrahiert : "${zeileklein}"`);

        this.logger.log(
          `[NLP-Treffer] Extrahiertes Wort steht im Lexikon : "${erkannteZutatString}"`,
        );
        // Die Zutat wird als Zutat erkannt es ist aber noch nicht sicher ob es sich
        //  hierbei auch um ein Lebensmittel handelt das zudem einen Eintrag im Zutatenkatalog hat.

        let imKatalogGefunden = false;
        let nameLebensmittelFinal = erkannteZutatString;
        let zutatenlisteEintrag = {
          standardEinheit: 'g',
          kategorie: '',
          aliase: [] as string[],
          stueck: '' as any,
        };

        for (const [
          hauptNameDesLebensmittelImKatalog,
          datenLebensmittelImKatalog,
        ] of Object.entries(ZUTATEN_KATALOG)) {
          const matchtHauptname =
            hauptNameDesLebensmittelImKatalog.toLowerCase() ===
            erkannteZutatString;

          const datenLebensmittelImKatalogTypisiert =
            datenLebensmittelImKatalog as any;

          const istEinAlias =
            datenLebensmittelImKatalogTypisiert.aliase &&
            Array.isArray(datenLebensmittelImKatalogTypisiert.aliase) // Überprüfen ob der Eintrag im Lexikon die Property aliase enthält und ob die property aliase ein Array enthält und nicht nur einen String
              ? datenLebensmittelImKatalogTypisiert.aliase.some((alias) => {
                  const aliasnachcheck = String(alias).toLowerCase().trim();
                  return erkannteZutatString === aliasnachcheck;
                })
              : false;

          if (matchtHauptname || istEinAlias) {
            zutatenlisteEintrag = datenLebensmittelImKatalogTypisiert; // Zutatenliste Eintrag bekommt den Alias Namen
            nameLebensmittelFinal = hauptNameDesLebensmittelImKatalog; // Überschreibt den Alias mit dem Hauptwort
            imKatalogGefunden = true;
            break;
          }
        }

        // Von den Zutaten die auch tatsächlich im Katalog exisiteren wird die Einheit ermittelt.
        if (imKatalogGefunden) {
          this.logger.log(
            `[NLP-Treffer] Wirklich im Katalog gefunden : "${nameLebensmittelFinal}"`,
          );

          let umrechnungsFaktor = 1;
          let einheitGefunden = false;
          let berechneteMenge = 0;
          let finaleEinheit:
            | 'g'
            | 'ml'
            | 'pck'
            | 'bund'
            | 'blaetter'
            | 'stueck'
            | undefined;

          if (/\b(ml|milliliter)\b/i.test(zeileklein)) {
            finaleEinheit = 'ml';
            einheitGefunden = true;
          } else if (/\b(pck|packung)\b/i.test(zeileklein)) {
            finaleEinheit = 'pck';
            einheitGefunden = true;
          } else if (/\bbund\b/i.test(zeileklein)) {
            finaleEinheit = 'bund';
            einheitGefunden = true;
          } else if (/\bg\b/i.test(zeileklein)) {
            finaleEinheit = 'g';
            einheitGefunden = true;
          } else if (/\bstueck\b/i.test(zeileklein)) {
            finaleEinheit = 'stueck';
            einheitGefunden = true;
          }

          berechneteMenge = umrechnungsFaktor * mengeLebensmittel;

          // Mengenberrechnungen für El ,tl , mittelgroß, groß, klein , etc.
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

                berechneteMenge = mengeLebensmittel * umrechnungsFaktor;
                finaleEinheit = zutatenlisteEintrag.standardEinheit as any;

                break;
              }
            }
          }

          if (!einheitGefunden) {
            // Stückzahl Berechnung greift (z.B. bei "2 Zwiebeln" oder "4 Eier")
            const stueckGewicht = Number(zutatenlisteEintrag.stueck);

            if (stueckGewicht > 0) {
              berechneteMenge = mengeLebensmittel * stueckGewicht;
              finaleEinheit = 'g'; // In Gramm umgerechnet
              einheitGefunden = true;
            } else if (mengeLebensmittel && anzahlLebensmittel.length > 0) {
              berechneteMenge = mengeLebensmittel;
              finaleEinheit = 'stueck';
              einheitGefunden = true;
            }
          }

          if (!einheitGefunden) {
            if (
              /\b(etwas|gemahlener|gemahlene|priese)\b/i.test(zeileklein) ||
              anzahlLebensmittel.length === 0
            ) {
              finaleEinheit = 'g';
              berechneteMenge = 2;
              einheitGefunden = true;
            }
          }

          if (einheitGefunden === true) {
            ergebnisliste.push({
              name: nameLebensmittelFinal,
              menge_feste_Lebensmittel:
                finaleEinheit !== 'ml' ? berechneteMenge : 0,
              menge_fluessigkeiten:
                finaleEinheit === 'ml' ? berechneteMenge : 0,
              einheit: finaleEinheit || 'ml',
            });
          }
        }
        if (!imKatalogGefunden) {
          let umrechnungsFaktor = 1;
          let einheitGefunden = false;
          let berechneteMenge = 0;
          let finaleEinheit:
            | 'g'
            | 'ml'
            | 'pck'
            | 'bund'
            | 'blaetter'
            | 'stueck'
            | undefined;

          if (/\b(ml|milliliter)\b/i.test(zeileklein)) {
            finaleEinheit = 'ml';
            einheitGefunden = true;
          } else if (/\b(pck|packung)\b/i.test(zeileklein)) {
            finaleEinheit = 'pck';
            einheitGefunden = true;
          } else if (/\bbund\b/i.test(zeileklein)) {
            finaleEinheit = 'bund';
            einheitGefunden = true;
          } else if (/\bg\b/i.test(zeileklein)) {
            finaleEinheit = 'g';
            einheitGefunden = true;
          } else {
            finaleEinheit = 'stueck';
            einheitGefunden = true;
          }

          berechneteMenge = umrechnungsFaktor * mengeLebensmittel;

          ergebnisliste.push({
            name: zeileklein,
            menge_feste_Lebensmittel:
              finaleEinheit !== 'ml' ? berechneteMenge : 0,
            menge_fluessigkeiten: finaleEinheit === 'ml' ? berechneteMenge : 0,
            einheit: finaleEinheit || 'g',
          });
        }
      }
      this.logger.log(`Analyse beendet. ${ergebnisliste.length} `);
      this.logger.log(
        `--- FINALE ERGEBNISLISTE (${ergebnisliste.length} Einträge) ---`,
      );
    }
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
