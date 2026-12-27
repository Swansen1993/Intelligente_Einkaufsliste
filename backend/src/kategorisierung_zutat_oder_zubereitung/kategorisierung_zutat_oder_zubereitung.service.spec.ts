import { KategorisierungZutatOderZubereitungService } from './kategorisierung_zutat_oder_zubereitung.service';

jest.mock('natural', () => ({
  BayesClassifier: jest.fn().mockImplementation(() => ({
    addDocument: jest.fn(),
    train: jest.fn(),
    classify: jest.fn().mockReturnValue('zutat'),
  })),
}));

//Test für die Kategorisierung des Rezepttextes, wird eine Zutat richtig als Zutat klassifiert und wird die Zubereitung als Zubereitungszeile erkannt
describe('KategorisierungZutatOderZubereitungService', () => {
  const service = new KategorisierungZutatOderZubereitungService();

  it('erkennt eine Mengenzeile direkt als Zutat', () => {
    expect(service.kategorisiereText('200 g tomate')).toBe('zutat');
  });

  it('erkennt einen vollständigen Zubereitungssatz', () => {
    expect(service.kategorisiereText('Die Sauce wird gekocht')).toBe(
      'zubereitung',
    );
  });
});
