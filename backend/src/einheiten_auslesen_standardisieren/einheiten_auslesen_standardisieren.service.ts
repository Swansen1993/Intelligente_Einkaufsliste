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
  einheit: 'g' | 'ml' | 'pck' | 'bund' | 'stueck' | 'blaetter' | 'nb';
  kategorie: string;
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

  public repariereText(text: string): string {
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

    // PDF-Ligaturen (ff / ft) wurden beim Extrahieren zu ! oder " -> repararieren
    bereinigterText = bereinigterText
      .replace(/([A-Za-zÄÖÜäöüß])[!"#]([A-Za-zÄÖÜäöüß])/g, '$1ff$2')
      .replace(/([A-Za-zÄÖÜäöüß])[!"#](?![A-Za-zÄÖÜäöüß])/g, '$1ft');

    // Sonderzeichen aus den Rezepten entfernen
    bereinigterText = bereinigterText.replace(/[®™©]/g, '');

    // setzt leerzeichen nach einem punkt
    bereinigterText = bereinigterText.replace(/\.([a-zA-ZäöüÄÖÜß])/g, '. $1');

    // Dezimalkommas durch Punkt ersetzen ansonsten wird 0,5 als Liste gewertet
    bereinigterText = bereinigterText.replace(/(\d),(\d)/g, '$1.$2');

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

    // Trennt Zahlen von Buchstaben (2Zwiebeln -> 2 Zwiebeln)
    bereinigterText = bereinigterText.replace(
      /(\d+)([a-zA-ZÄÖÜäöüß]+)/g,
      '$1 $2',
    );

    // Trennt die Einheiten ab(ml, g, el, tl), wenn eine Zahl davor steht
    bereinigterText = bereinigterText
      .replace(
        /(\d+)\s*([mM][lL]|[eE][lL]|[tT][lL]|[bB][uU][nN][dD])([a-zA-ZäöüÄÖÜß])/g,
        '$1 $2 $3',
      )
      .replace(/(\d+)\s*[gG]([A-ZÄÖÜ])/g, '$1 g $2');

    // Verbindet Wörter die abgerissen wurden durch falsche pdf Koordinaten (Problem mit G ewürznelken im Sauerbraten rezeppt)
    bereinigterText = bereinigterText.replace(
      /(\d+)\s+([A-ZÄÖÜ])\s+([a-zäöüß])/g,
      '$1 $2$3',
    );

    // Trennt die Einheiten von Zutaten die in Pluraler Schreibweisse aufgenommen wurden
    bereinigterText = bereinigterText.replace(
      /([a-zäöüß]+)\((?:er|en|e|n|s)\)/gi,
      '$1 ',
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

  private verbindeAbgebrocheneZeilen(zeilen: string[]): string[] {
    const ergebnis: string[] = [];
    const istNaehrwertLabel = (text: string) =>
      /^(energie|eiweiß|eiweiss|fett|kohlenhydrate)$/i.test(text.trim());
    const istAutorLabel = (text: string) =>
      /^rezeptautor(?::?in)?:?$/i.test(text.trim());

    for (let i = 0; i < zeilen.length; i++) {
      let zeile = zeilen[i].trim();
      const naechsteZeile = (zeilen[i + 1] ?? '').trim();

      if (istAutorLabel(naechsteZeile)) {
        continue;
      }

      if (
        zeile.toLowerCase() === 'n.' &&
        naechsteZeile.toLowerCase() === 'b.'
      ) {
        const zutatZeile = (zeilen[i + 2] ?? '').trim();
        if (zutatZeile) {
          ergebnis.push(`n. b. ${zutatZeile}`);
          i += 2;
          continue;
        }
      }

      const istDatum =
        /^[\d\s./]+$/.test(zeile) && (zeile.match(/\./g) || []).length >= 2;
      const istSeitenzahl = /^\d+\s*\/\s*\d+$/.test(zeile);
      const istNaehrwert =
        istNaehrwertLabel(zeile) || istNaehrwertLabel(naechsteZeile);

      if (!zeile || istSeitenzahl || istDatum || istNaehrwert) {
        ergebnis.push(zeile);
        continue;
      }

      if (
        /^ca\.?\s*\d+([.,]\d+)?\s*(g|kg|ml|el|tl|pck|packung|bund|stueck|stk|dose|glas|blätter|blaetter)$/i.test(
          zeile,
        )
      ) {
        continue;
      }

      if (this.istNurZahlMitEinheit(zeile) && ergebnis.length > 0) {
        ergebnis[ergebnis.length - 1] =
          `${ergebnis[ergebnis.length - 1]} ${zeile}`.trim();
        continue;
      }

      while (this.istNurMengenangabe(zeile) && i + 1 < zeilen.length) {
        const naechste = zeilen[++i].trim();
        if (!naechste || istNaehrwertLabel(naechste)) {
          i--;
          break;
        }
        zeile = `${zeile} ${naechste}`.trim();
      }

      ergebnis.push(zeile);
    }

    return ergebnis;
  }

  private bereinigeNamen(zeile: string): string {
    return zeile
      .replace(
        /^\d+([.,]\d+)?\s*(?:(?:kg|gr\.?|kl\.?|glas|packung|pck\.?|paket|dose|bund|stueck|stk|blatt|blaetter|zweig|handvoll|ml|el|tl|g)(?![a-zäöüß]))?\s*/i,
        '',
      )
      .replace(/^\W+/, '')
      .split(',')[0]
      .replace(/\([a-z]*\)/g, '')
      .replace(/\s+\d+([.,]\d+)?\s*(g|kg|ml)\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private istNurZahlMitEinheit(zeile: string): boolean {
    return /^\d+([.,]\d+)?\s*(g|kg|ml|el|tl|pck|packung|bund|stueck|stk|dose|glas|blätter|blaetter)$/i.test(
      zeile,
    );
  }

  private istNurMengenangabe(zeile: string): boolean {
    const ohneZahlen = zeile
      .toLowerCase()
      .replace(/\([a-z]+\)/g, '')
      .replace(/m\.-/g, '')
      .replace(/\/[a-z]+/g, '')
      .replace(
        /\b(große|grosse|gross|grossen|großen|großer|grosser|stück|stueck|kl|gr|g|kg|ml|el|tl|pck|paket|packung|bund|stueck|stk|zweig|handvoll|blaetter|blatt|tasse|dose|glas|scheibe|stange|kopf|zehe|prise|priese|etwas|ca|gehäuft|gehäufte|gehäufter|gestr|gestrichen)\b\.?/g,
        '',
      )
      .replace(/[\d.,;:()\/\s]+/g, '');

    return ohneZahlen.length === 0;
  }

  private readonly stopwoerter = new Set([
    'gestr',
    'gestrichen',
    'ca',
    'etwa',
    'optional',
    'fein',
    'feine',
    'frisch',
    'frische',
    'gehackt',
    'gehackte',
    'gerieben',
    'geriebene',
    'geriebener',
    'geschnitten',
    'geschnittene',
    'klein',
    'kleine',
    'gross',
    'grosse',
    'mit',
    'und',
    'oder',
    'tk',
    'tiefgekuehlt',
    'tiefkuehl',
    'gr',
    'kl',
    'dose',
  ]);

  private findeKatalogEintrag(zeile: string): string | null {
    const tokens = zeile
      .toLowerCase()
      .replace(
        /^\d+([.,]\d+)?\s*(?:(?:g|kg|ml|el|tl|pck|packung|bund|stueck|stk|blatt|blaetter|paket|dose|glas|zweig|handvoll)(?![a-zäöüß]))?\s*/i,
        '',
      )
      .replace(/\([a-z]*\)/g, '')
      .replace(/[0-9/]+/g, ' ')
      .replace(/[,.;:()'"-]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 1 && !this.stopwoerter.has(t));

    if (tokens.length === 0) return null;

    const varianten = new Set<string>([
      tokens.join(' '),
      tokens.join(''),
      [...tokens].sort().join(''),
    ]);
    for (const v of [...varianten]) varianten.add(v.replace(/(en|n|e|s)$/, ''));

    const eintraege = Object.entries(ZUTATEN_KATALOG).sort(
      ([a], [b]) => b.length - a.length,
    );

    for (const [katalogName, daten] of eintraege) {
      const kandidaten = [
        katalogName,
        ...(((daten as any).aliase ?? []) as string[]),
      ].map((k) => String(k).toLowerCase());
      for (const k of kandidaten) {
        if (varianten.has(k)) return katalogName;
        if (
          k.length >= 5 &&
          [...varianten].some((v) => v.startsWith(k) || v.endsWith(k))
        )
          return katalogName;
      }
    }

    let bester: string | null = null;
    let besteDistanz = 2;
    for (const [katalogName, daten] of eintraege) {
      const kandidaten = [
        katalogName,
        ...(((daten as any).aliase ?? []) as string[]),
      ].map((k) => String(k).toLowerCase());
      for (const k of kandidaten) {
        for (const v of varianten) {
          if (k.length < 5 || Math.abs(k.length - v.length) > 1) continue;
          const d = this.levenshteinMethod(v, k);
          if (d < besteDistanz) {
            besteDistanz = d;
            bester = katalogName;
          }
        }
      }
    }
    return bester;
  }

  private levenshteinMethod(a: string, b: string): number {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [
      i,
      ...Array(b.length).fill(0),
    ]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        );
      }
    }
    return dp[a.length][b.length];
  }

  async analyseundStandardisierung(
    nurText: string,
  ): Promise<AnalysiereZutat[]> {
    this.logger.log('starte mit der NLP-Analyse mit Compromise');

    const repariereText2 = this.repariereText(nurText);
    const zeilen = this.verbindeAbgebrocheneZeilen(repariereText2.split('\n'));
    const ergebnisliste: AnalysiereZutat[] = [];
    const zutatenVergleich: string[] = [];

    // Den Hauptnamen des Lebensmittels in das String Array zutatenVergleich mit push() hinzufügen
    for (const [hauptkey, daten] of Object.entries(ZUTATEN_KATALOG)) {
      zutatenVergleich.push(hauptkey.toLowerCase().trim());

      // Die Values der Lebenmittel als any deklarieren ansonsten können wir nicht über die Values itterieren
      const datenLebensmittelImKatalogTypisiert = daten as any;

      // hinzufügen der alias einträge der Lebensmittel in das alleWörter String Array
      if (
        datenLebensmittelImKatalogTypisiert.aliase &&
        Array.isArray(datenLebensmittelImKatalogTypisiert.aliase)
      ) {
        for (const alias of datenLebensmittelImKatalogTypisiert.aliase) {
          zutatenVergleich.push(alias.toLowerCase().trim());
        }
      }
    }
    // Die Einträge im zutatenVergleich -String Array nach ihrer länge sortieren, so können wir garantieren das Teilwoerter nicht falsch gematcht werden zu dem kompletten wort (z.B Rotwein wird als Rotweinessig erkannt)
    zutatenVergleich.sort((a, b) => b.length - a.length);

    // Erstellen des Zutatenlexikons alle Lebensmittel in der Liste haben das Label 'Zutat'
    const einkaufslexikon: Record<string, string> = {};
    zutatenVergleich.forEach((wort) => {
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

      let zeileklein = einzelnezeile.toLowerCase().trim();

      if (
        /^\d+([.,]\d+)?\s*(std|min|minuten|stunden)\.?(?=\s|$)/i.test(
          zeileklein,
        )
      ) {
        continue;
      }

      if (zeileklein.split(/\s+/).length > 10) {
        continue;
      }

      if (/^\d+\s*\/\s*\d+$/.test(zeileklein)) {
        continue;
      }

      zeileklein = zeileklein
        .replace(/(\d+)\s+(\d+)\s*\/\s*(\d+)/g, (_t, g, z, n) =>
          String(Math.round((Number(g) + Number(z) / Number(n)) * 1000) / 1000),
        )
        .replace(/(\d+)\s*\/\s*(\d+)/g, (_t, z, n) =>
          String(Math.round((Number(z) / Number(n)) * 1000) / 1000),
        );

      if (
        /^(etwa|etwas|ca\.?|circa|evtl\.?|optional|nach belieben|je nach geschmack)$/i.test(
          zeileklein,
        )
      ) {
        continue;
      }

      if (/^(etwa|etwas)\b/i.test(zeileklein)) {
        continue;
      }

      // Wird übersprungen, aber nur wenn ganze Zeile betroffen, da auch oft 3-fach konzentriertes Tomatenmark im text stand.
      if (/^(?:\d+-)?fach\s+konzentriert$/i.test(zeileklein)) {
        continue;
      }

      if (/^n\.?\s*b\.?\s+/i.test(zeileklein)) {
        const zutatenName = zeileklein.replace(/^n\.?\s*b\.?\s+/i, '').trim();

        if (zutatenName) {
          const suchbegriff = zutatenName
            .replace(/ä/g, 'ae')
            .replace(/ö/g, 'oe')
            .replace(/ü/g, 'ue')
            .replace(/ß/g, 'ss');

          let katalogName: string | null = null;

          for (const wort of suchbegriff.split(/\s+/)) {
            katalogName = this.findeKatalogEintrag(wort);
            if (katalogName) break;
          }

          if (!katalogName) {
            katalogName = this.findeKatalogEintrag(suchbegriff);
          }

          const katalogEintrag = katalogName
            ? (ZUTATEN_KATALOG[
                katalogName as keyof typeof ZUTATEN_KATALOG
              ] as any)
            : null;

          ergebnisliste.push({
            name:
              katalogName || this.bereinigeNamen(zutatenName) || zutatenName,
            menge_feste_Lebensmittel: 0,
            menge_fluessigkeiten: 0,
            einheit: 'nb',
            kategorie: katalogEintrag?.kategorie ?? 'Sonstiges',
          });
        }

        continue;
      }

      if (/[.!?]$/.test(zeileklein)) {
        this.logger.log(
          `zubereitungszeile verworfen : ${einzelnezeile.trim()}`,
        );
        continue;
      }

      const nlpVergleich = zeileklein
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue')
        .replace(/ß/g, 'ss');

      const einheitenKopf = zeileklein
        .replace(/\([^)]*\)/g, ' ')
        .split(/\s+/)
        .filter(Boolean)
        .reduce((kopf, wort) => {
          const kandidat = kopf ? `${kopf} ${wort}` : wort;
          return kandidat.length <= 25 ? kandidat : kopf;
        }, '');

      const startetMitMenge =
        /^\d+\s*(g|ml|el|tl|bund|pck|stueck|blaetter)?\b|^(eine|ein|gemahlener|gemahlene|frisch gemahlener|frisch gemahlene)\b/i.test(
          nlpVergleich,
        );

      const istNaehrwertzeile =
        /\bkcal\b/.test(zeileklein) ||
        (zeileklein.match(/\d+[.]\d+/g) || []).length > 1;

      if (istNaehrwertzeile) {
        continue;
      }

      const ohneEinheiten = zeileklein.replace(
        /\b(kcal|g|kg|ml|mg|el|tl|pck|stueck|bund)\b/g,
        '',
      );

      if (!/[a-zäöüß]{2,}/.test(ohneEinheiten)) {
        continue;
      }

      if (!startetMitMenge) {
        zeileklein.trim();
        continue;
      }

      let kategorie =
        this.kategorisierungZutatOderZubereitungService.kategorisiereText(
          nlpVergleich,
        );

      if (kategorie === 'zubereitung') {
        const istKurzeZutatenzeile =
          zeileklein.split(/\s+/).length <= 4 &&
          !/[.,;:]$/.test(zeileklein) &&
          !/^\d+\s+(mit|und|die|der|das|den|dann|nun|danach)\b/i.test(
            zeileklein,
          ) &&
          this.findeKatalogEintrag(zeileklein) !== null;

        if (!istKurzeZutatenzeile) {
          this.logger.log(
            `zubereitungszeile verworfen : ${einzelnezeile.trim()}`,
          );
          continue;
        }

        kategorie = 'zutat';
      }

      if (kategorie === 'zutat') {
        const zutatgefunden = nlp(nlpVergleich, einkaufslexikon);
        const nlpTreffer = zutatgefunden.match('#Zutat');

        // Anazahl der Lebensmittel in der gesamtzeile auslesen
        const anzahlLebensmittel = zutatgefunden.numbers().get() as number[];
        const mengeLebensmittel =
          anzahlLebensmittel && anzahlLebensmittel.length > 0
            ? anzahlLebensmittel[0]
            : 1;

        const erkannteZutat = nlpTreffer.text().trim().toLowerCase();
        let erkannteZutatString = ' ';
        let bestePosition = Number.MAX_SAFE_INTEGER;
        let besteLaenge = 0;

        for (const [katalogName, daten] of Object.entries(ZUTATEN_KATALOG)) {
          const zutatDaten = daten as any;
          const begriffe = [
            katalogName,
            ...((zutatDaten.aliase && Array.isArray(zutatDaten.aliase)
              ? zutatDaten.aliase
              : []) as string[]),
          ];

          for (const begriff of begriffe) {
            const begriffKlein = String(begriff).toLowerCase().trim();
            if (!begriffKlein) continue;
            const treffer = new RegExp(`\\b${begriffKlein}\\b`, 'i').exec(
              erkannteZutat,
            );
            if (!treffer) continue;
            if (
              treffer.index < bestePosition ||
              (treffer.index === bestePosition &&
                begriffKlein.length > besteLaenge)
            ) {
              bestePosition = treffer.index;
              besteLaenge = begriffKlein.length;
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

        if (!imKatalogGefunden) {
          const katalogName = this.findeKatalogEintrag(zeileklein);
          if (katalogName) {
            zutatenlisteEintrag = ZUTATEN_KATALOG[
              katalogName as keyof typeof ZUTATEN_KATALOG
            ] as any;
            nameLebensmittelFinal = katalogName;
            imKatalogGefunden = true;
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

          if (/\b(ml|milliliter)\b/i.test(einheitenKopf)) {
            finaleEinheit = 'ml';
            einheitGefunden = true;
          } else if (/\b(pck|packung)\b/i.test(einheitenKopf)) {
            finaleEinheit = 'pck';
            einheitGefunden = true;
          } else if (/\bbund\b/i.test(einheitenKopf)) {
            finaleEinheit = 'bund';
            einheitGefunden = true;
          } else if (/\b(kg|kilogramm)\b/i.test(einheitenKopf)) {
            umrechnungsFaktor = 1000;
            finaleEinheit = 'g';
            einheitGefunden = true;
          } else if (/\bg\b/i.test(einheitenKopf)) {
            finaleEinheit = 'g';
            einheitGefunden = true;
          } else if (/\bstueck\b/i.test(einheitenKopf)) {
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

                const istStueckEinheit = mengeUndEinheit.schluessel.some(
                  (schluessel) => /^(stueck|stück|stk|stck)$/i.test(schluessel),
                );

                if (
                  zutatenlisteEintrag.standardEinheit === 'stueck' &&
                  !istStueckEinheit
                ) {
                  umrechnungsFaktor = 1;
                }

                berechneteMenge = mengeLebensmittel * umrechnungsFaktor;
                finaleEinheit = zutatenlisteEintrag.standardEinheit as any;

                break;
              }
            }
          }

          if (!einheitGefunden) {
            // Stückzahl Berechnung greift (z.B. bei "2 Zwiebeln" oder "4 Eier")
            const stueckGewicht = Number(zutatenlisteEintrag.stueck);
            const hatAnzahlangabe =
              anzahlLebensmittel.length > 0 ||
              /^(eine|ein)\b/i.test(zeileklein);

            if (stueckGewicht > 0 && hatAnzahlangabe) {
              if (zutatenlisteEintrag.standardEinheit === 'stueck') {
                berechneteMenge = mengeLebensmittel;
                finaleEinheit = 'stueck';
              } else {
                berechneteMenge = mengeLebensmittel * stueckGewicht;
                finaleEinheit = 'g'; // In Gramm umgerechnet
              }
              einheitGefunden = true;
            } else if (mengeLebensmittel && hatAnzahlangabe) {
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

          if (
            finaleEinheit === 'g' &&
            zutatenlisteEintrag.standardEinheit === 'ml'
          ) {
            finaleEinheit = 'ml';
          }

          if (einheitGefunden === true) {
            ergebnisliste.push({
              name: nameLebensmittelFinal,
              menge_feste_Lebensmittel:
                finaleEinheit !== 'ml' ? berechneteMenge : 0,
              menge_fluessigkeiten:
                finaleEinheit === 'ml' ? berechneteMenge : 0,
              einheit: finaleEinheit || 'ml',
              kategorie: zutatenlisteEintrag.kategorie || 'Sonstiges',
            });
          }
        }
        if (!imKatalogGefunden) {
          if (
            /^\d+\s*[–-]\s*\d+\s*(?:stk|stueck|stück)\b/i.test(zeileklein) &&
            zeileklein.includes(',')
          ) {
            continue;
          }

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

          if (/\b(ml|milliliter)\b/i.test(einheitenKopf)) {
            finaleEinheit = 'ml';
            einheitGefunden = true;
          } else if (/\b(pck|packung)\b/i.test(einheitenKopf)) {
            finaleEinheit = 'pck';
            einheitGefunden = true;
          } else if (/\bbund\b/i.test(einheitenKopf)) {
            finaleEinheit = 'bund';
            einheitGefunden = true;
          } else if (/\b(kg|kilogramm)\b/i.test(einheitenKopf)) {
            umrechnungsFaktor = 1000;
            finaleEinheit = 'g';
            einheitGefunden = true;
          } else if (/\bg\b/i.test(einheitenKopf)) {
            finaleEinheit = 'g';
            einheitGefunden = true;
          } else if (/\b(el|esslöffel)\b/i.test(einheitenKopf)) {
            umrechnungsFaktor = 15;
            finaleEinheit = 'g';
            einheitGefunden = true;
          } else if (/\btl\b/i.test(einheitenKopf)) {
            umrechnungsFaktor = 5;
            finaleEinheit = 'g';
            einheitGefunden = true;
          } else {
            finaleEinheit = 'stueck';
            einheitGefunden = true;
          }

          berechneteMenge = umrechnungsFaktor * mengeLebensmittel;

          ergebnisliste.push({
            name: this.bereinigeNamen(zeileklein) || zeileklein,
            menge_feste_Lebensmittel:
              finaleEinheit !== 'ml' ? berechneteMenge : 0,
            menge_fluessigkeiten: finaleEinheit === 'ml' ? berechneteMenge : 0,
            einheit: finaleEinheit || 'g',
            kategorie: 'Sonstiges',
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
