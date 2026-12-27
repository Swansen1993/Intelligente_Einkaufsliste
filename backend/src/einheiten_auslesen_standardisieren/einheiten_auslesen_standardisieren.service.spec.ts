import { KategorisierungZutatOderZubereitungService } from '../kategorisierung_zutat_oder_zubereitung/kategorisierung_zutat_oder_zubereitung.service';
import { EinheitenAusleseStandaClass } from './einheiten_auslesen_standardisieren.service';

jest.mock('natural', () => ({
  BayesClassifier: jest.fn().mockImplementation(() => ({
    addDocument: jest.fn(),
    train: jest.fn(),
    classify: jest.fn().mockReturnValue('zutat'),
  })),
}));

describe('EinheitenAuslesenStandardisierenService', () => {
  let service: EinheitenAusleseStandaClass;

  beforeEach(() => {
    service = new EinheitenAusleseStandaClass(
      new KategorisierungZutatOderZubereitungService(),
    );
  });
  // Testen ob die umwandlung der Mengenangaben funktioniert
  it('normalisiert Brüche und Dezimalkommas im PDF-Text', () => {
    expect(service.repariereText('½ Tasse Zucker, 0,5 kg')).toBe(
      '0.5 Tasse Zucker, 0.5 kg',
    );
  });
  // Test ob Zutat und Menge passend ausgelesen werden
  it('liest eine bekannte Zutat mit Menge und Einheit aus', async () => {
    await expect(
      service.analyseundStandardisierung('200 g tomate'),
    ).resolves.toEqual([
      {
        name: 'tomate',
        menge_feste_Lebensmittel: 200,
        menge_fluessigkeiten: 0,
        einheit: 'g',
        kategorie: 'Gemüse',
      },
    ]);
  });
});
