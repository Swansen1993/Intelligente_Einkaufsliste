import * as fs from 'fs';
import * as path from 'path';
import { EinheitenAusleseStandaClass } from './src/einheiten_auslesen_standardisieren/einheiten_auslesen_standardisieren.service';
import { KategorisierungZutatOderZubereitungService } from './src/kategorisierung_zutat_oder_zubereitung/kategorisierung_zutat_oder_zubereitung.service';
(async () => {
  const kat = new KategorisierungZutatOderZubereitungService(); kat.onModuleInit();
  const svc = new EinheitenAusleseStandaClass(kat);
  const dir = process.env.HOME + '/Desktop/RezepteAlsPDF';
  const dateien = fs.readdirSync(dir).filter(x => x.endsWith('.pdf')).sort();
  let gesamt = 0;
  for (const f of dateien) {
    const res = await svc.analyseundStandardisierung(await svc.extrahierePDFText(fs.readFileSync(path.join(dir, f))));
    gesamt += res.length;
    console.log('### ' + f + ' -> ' + res.length);
    for (const z of res) console.log('  ' + z.name + ' | ' + z.menge_feste_Lebensmittel + '/' + z.menge_fluessigkeiten + ' ' + z.einheit);
  }
  console.log('### DATEIEN: ' + dateien.length + ' | GESAMT: ' + gesamt);
})();
