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
      this.klassifizierer.addDocument(`etwa ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`etwas ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`1 bund ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`2 tl ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`tl ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`400 g ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`gemahlener ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`2 ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`1 el gehackter ${hauptname}`, 'zutat');
      this.klassifizierer.addDocument(`100 ml ${hauptname}`, 'zutat');
    }

    const zutatenMuster = [
      'lebensmittel',
      'irgendwasgutes',
      'unbekannteslebenmittel',
      'platzhalterzutat',
    ];

    for (const muster of zutatenMuster) {
      this.klassifizierer.addDocument(`300 g ${muster}`, 'zutat');
      this.klassifizierer.addDocument(`etwa 100 ml ${muster}`, 'zutat');
      this.klassifizierer.addDocument(`2 bund ${muster}`, 'zutat');
      this.klassifizierer.addDocument(`4 ${muster}`, 'zutat');
      this.klassifizierer.addDocument(`1 el gehackter ${muster}`, 'zutat');
      this.klassifizierer.addDocument(`100 ml ${muster}`, 'zutat');
    }

    const zubereitungstext = [
      'den Ofen auf 180 Grad vorheizen',
      'das Fleisch von allen Seiten gut anbraten',
      'in eine Schüssel geben und verrühren',
      'bei mittlerer Hitze mit Deckel schmoren',
      'fein zerkleinern und hinzufügen',
      'nach Belieben mit Salz abschmecken',
    ];

    for (const zubereitung of zubereitungstext) {
      this.klassifizierer.addDocument(zubereitung, 'zubereitung');
    }
    this.klassifizierer.train();
  }

  public kategorisiereText(zeile: string): 'zutat' | 'zubereitung' {
    if (!zeile.trim()) return 'zubereitung';
    return this.klassifizierer.classify(zeile) as 'zutat' | 'zubereitung';
  }
}
