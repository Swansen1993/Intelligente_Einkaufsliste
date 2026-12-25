import { Injectable, OnModuleInit } from '@nestjs/common';
import { BayesClassifier } from 'natural';
import { ZUTATEN_KATALOG } from '../einheiten_auslesen_standardisieren/zutatenkatalog';

@Injectable()
export class KategorisierungZutatOderZubereitungService implements OnModuleInit {
  private klassifizierer = new BayesClassifier();

  onModuleInit() {
    this.trainModell();
  }

  private trainModell() {
    for (const [hauptname, daten] of Object.entries(ZUTATEN_KATALOG)) {
      this.klassifizierer.addDocument(`100 g ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`4 ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`3 el ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`1 bund ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`2 tl ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`tl ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`400 g ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`100 g ${hauptname} 20% Fett`, 'zutat');
      this.klassifizierer.addDocument(`300 g ${hauptname} 40% Fett`, 'zutat');
      this.klassifizierer.addDocument(`200 g ${hauptname} 30% Fett`, 'zutat');
      this.klassifizierer.addDocument(`gemahlener ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`2 ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`1 el gehackter ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`100 ml ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`etwa ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`etwas ${hauptname}`, 'zutat');
    }

    const zutatenMuster = [
      'lebensmittel',
      'irgendwasgutes',
      'unbekannteslebenmittel',
      'platzhalterzutat',
    ];

    for (const muster of zutatenMuster) {
      this.klassifizierer.addDocument(`300 g ${muster}`, 'zutat');
      this.klassifizierer.addDocument(`2 bund ${muster}`, 'zutat');
      this.klassifizierer.addDocument(`4 ${muster}`, 'zutat');
      this.klassifizierer.addDocument(`1 el gehackter ${muster}`, 'zutat');
      this.klassifizierer.addDocument(`100 ml ${muster}`, 'zutat');
      this.klassifizierer.addDocument(`etwa ${muster}`, 'zutat');
      this.klassifizierer.addDocument(`etwas ${muster}`, 'zutat');
    }

    const zahlenHitze = ['20', '40', '10', '60', '30'];
    const stueckePortionen = [
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '11',
      '12',
      '13',
      '14',
      '16',
      '17',
      '18',
      '20',
      '19',
    ];

    const naehrwerteZahlen = [
      '14.82',
      '42.61',
      '38.19',
      '27.54',
      '49.03',
      '11.76',
      '35.48',
      '22.91',
      '47.35',
      '18.62',
      '31.07',
      '45.88',
      '13.24',
      '29.70',
      '41.15',
      '24.63',
      '37.59',
      '16.44',
      '48.20',
      '33.52',
      '6.46',
      '25.3',
      '10.9',
      '3.43',
      '14.6',
      '42.1',
      '38.9',
      '27.4',
      '49.0',
      '11.7',
      '35.5',
      '22.9',
      '47.3',
      '18.6',
      '31.0',
    ];

    const bayesMuster = /\d+[.,]\d+/g;
    this.klassifizierer.addDocument(`${bayesMuster}`, 'zubereitung');

    for (const zahl of naehrwerteZahlen) {
      (this.klassifizierer.addDocument(`eiweiss ${zahl} g`, 'zubereitung'),
        this.klassifizierer.addDocument(`eiweiß ${zahl} g`, 'zubereitung'),
        this.klassifizierer.addDocument(
          `kohlenhydrate ${zahl} g`,
          'zubereitung',
        ),
        this.klassifizierer.addDocument(`${zahl} g`, 'zubereitung'));
    }

    const kcalzahlen = [
      '450',
      '320',
      '650',
      '810',
      '153',
      '250',
      '525',
      '730',
      '963',
    ];

    for (const einzelnekcalzahl of kcalzahlen) {
      this.klassifizierer.addDocument(
        `${einzelnekcalzahl} kcal`,
        'zubereitung',
      );
    }

    const zubereitungstext = [
      'kommentare',
      'in einer bratpfanne',
      'den Ofen auf 180 Grad vorheizen',
      'das Fleisch von allen Seiten gut anbraten',
      'in eine Schüssel geben und verrühren',
      'fein zerkleinern und hinzufügen',
      'nach Belieben mit Salz abschmecken',
      'schneiden',
      'heißluft: etwa 160 °c',
      'zubereitung: 20 min.',
      `etwa ${stueckePortionen} portionen`,
      `etwa ${zahlenHitze} minuten`,
      'zubereitung',
      'zubereitung:',
      'zutaten',
      'heißluft',
      'heißluft:',
      'kochendem salzwasser etwa 2 min.',
      'guss',
      'zubereitung',
      'gelingt leicht',
      'zuckerschoten enden abschneiden, die',
      'olivenöl in einem großen topf erhitzen.',
      'seite',
      'page',
      'blanchieren, anschließend in eiswasser',
      'zubereiten',
      'vorbereiten',
      'einschub',
      'untere schiene',
      'schiene',
      'vorheizen',
      'anrühren',
      'etwa 12 stück',
      'etwa 12 stueck',
      'etwas übung erforderlich',
      'portionen',
      `kcal ${zahlenHitze}`,
      `${zahlenHitze} kcal`,
      ``,
    ];

    for (const zubereitung of zubereitungstext) {
      this.klassifizierer.addDocument(zubereitung, 'zubereitung');
    }

    const kochphrasen = [
      'portionen',
      'portion',
      'minuten',
      'min.',
      'zubereitung',
      'backen',
      'kochen',
      'schmutz',
      'seite',
      'page',
      'gelingt',
      'leicht',
      'heissluft',
      'oberhitze',
      'unterhitze',
      'vorheizen',
      'anbraten',
      'abschmecken',
      'verruehren',
      'stehen',
      'lassen',
      'gießen',
      'beiseite',
      'stellen',
      'schneiden',
      'hacken',
      'geben',
      'zufuegen',
      'erhitzen',
      'mischen',
      'unterruehren',
      'kochen',
      'backen',
      'schmoren',
      'dünsten',
      'verzieren',
      'dekorieren',
      'marinieren',
      'beiseitestellen',
      'ersetzen',
      'ausserdem',
      'anrichten',
      'abwandlung',
      'einweichen',
      'verruehren',
      'stueck',
    ];

    for (const kochphrase of kochphrasen) {
      this.klassifizierer.addDocument(kochphrase, 'zubereitung');
      this.klassifizierer.addDocument(`${kochphrase}.`, 'zubereitung');
      this.klassifizierer.addDocument(`${kochphrase}`, 'zubereitung');
    }

    const zubereitungsphrasen = [
      'den ofen auf',
      'grad vorheizen',
      'von allen seiten',
      'gut anbraten',
      'mit salz und pfeffer',
      'in eine schüssel',
      'im kuehlschrank',
      'durch ein sieb',
      'mit deckel',
      'fein zerkleinern',
      'nach belieben',
      'im backofen',
      'auf dem rost',
      'wie bereite ich',
      'uebung erforderlich',
    ];

    for (const zubereitungsphrase of zubereitungsphrasen) {
      this.klassifizierer.addDocument(zubereitungsphrase, 'zubereitung');
      this.klassifizierer.addDocument(
        `dann ${zubereitungsphrase}`,
        'zubereitung',
      );
    }

    this.klassifizierer.train();
  }

  public kategorisiereText(zeile: string): 'zutat' | 'zubereitung' {
    if (!zeile.trim()) return 'zubereitung';

    const istSatzzeile =
      /\b(ist|sind|wird|werden|wurde|kann|können|soll|sollte|sollen|geeignet|schmeckt|serviert|passt|passen|ergibt|dauert|braucht)\b/i.test(
        zeile,
      );

    if (istSatzzeile) return 'zubereitung';

    if (/\bappetit\b/i.test(zeile)) return 'zubereitung';

    if (
      /^\d+\s+(mit|dann|nun|danach|anschließend|anschliessend)\b/i.test(
        zeile,
      )
    ) {
      return 'zubereitung';
    }

    const istMengenzeileMitEinheit =
      /^\d+([.,]\d+)?\s*(g|kg|ml|el|tl|pck|packung|bund|stueck|stk|tasse|dose|glas|scheibe|stange|kopf|zehe|handvoll|zweig|prise|prisen|schuss|spritzer|stiel|blatt|blaetter|liter|l)\b/.test(
        zeile,
      ) && zeile.trim().split(/\s+/).length <= 6;

    if (istMengenzeileMitEinheit) return 'zutat';

    return this.klassifizierer.classify(zeile) as 'zutat' | 'zubereitung';
  }
}
