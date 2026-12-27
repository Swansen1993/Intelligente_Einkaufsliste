import { MengeBerrechnenKategorisierenService } from './menge_berrechnen_kategorisieren.service';

//Objekt der zu testenden Klasse aufbauen
describe('MengeBerrechnenKategorisierenService', () => {
  const service = new MengeBerrechnenKategorisierenService();

  // Funktioniert die Mengenberechnung ?
  it('summiert gleiche Zutaten mit derselben Einheit', () => {
    const ergebnis = service.zusammenfuehren([
      {
        name: 'tomate',
        menge_feste_Lebensmittel: 200,
        menge_fluessigkeiten: 0,
        einheit: 'g',
        kategorie: 'Gemüse',
      },
      {
        name: 'tomate',
        menge_feste_Lebensmittel: 150,
        menge_fluessigkeiten: 0,
        einheit: 'g',
        kategorie: 'Gemüse',
      },
    ]);

    expect(ergebnis).toEqual([
      {
        name: 'tomate',
        menge_feste_Lebensmittel: 350,
        menge_fluessigkeiten: 0,
        einheit: 'g',
        kategorie: 'Gemüse',
      },
    ]);
  });

  // Sobald 2 mengen exisitieren von denen eine mit n.b (nach bedarf) angegeben ist darf diese mengenangabe nicht in die endgüötige
  // Liste mit aufgenommen werden, da dadurch eine Zutat zwei mal in der Liste vorhanden wäre mit verschiedenen Mengenangaben.
  it('entfernt eine Mengenangabe nach Bedarf, wenn eine konkrete Menge existiert', () => {
    const ergebnis = service.zusammenfuehren([
      {
        name: 'salz',
        menge_feste_Lebensmittel: 0,
        menge_fluessigkeiten: 0,
        einheit: 'nb',
        kategorie: 'Gewürze',
      },
      {
        name: 'salz',
        menge_feste_Lebensmittel: 5,
        menge_fluessigkeiten: 0,
        einheit: 'g',
        kategorie: 'Gewürze',
      },
    ]);

    expect(ergebnis).toEqual([
      {
        name: 'salz',
        menge_feste_Lebensmittel: 5,
        menge_fluessigkeiten: 0,
        einheit: 'g',
        kategorie: 'Gewürze',
      },
    ]);
  });
});
