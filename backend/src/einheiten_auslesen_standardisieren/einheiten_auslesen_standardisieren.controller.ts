import { BadRequestException, Controller, Post } from '@nestjs/common';
import {
  AnalysiereZutat,
  EinheitenAusleseStandaClass,
} from './einheiten_auslesen_standardisieren.service';
import { UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { UploadedFiles } from '@nestjs/common';
import { Multer } from 'multer';
import { MengeBerrechnenKategorisierenService } from '../menge_berrechnen_kategorisieren/menge_berrechnen_kategorisieren.service';

@Controller('einheiten-auslesen-standardisieren')
export class EinheitenAuslesenStandardisierenController {
  constructor(
    private readonly einheitenAuslesenStandardisierenService: EinheitenAusleseStandaClass,
    private readonly mengeBerrechnenKategorisierenService: MengeBerrechnenKategorisierenService,
  ) {}

  @Post('berechne')
  @UseInterceptors(FilesInterceptor('rezepte', 30))
  async dateienAuslesen(@UploadedFiles() files: Array<Express.Multer.File>) {
    if (!files || files.length === 0) {
      throw new BadRequestException(
        'FEHLER! Es wurden keine Dateien hochgeladen ',
      );
    }
    console.log(
      `Das Backend hat ${files.length} Datei erfolgreich hochgeladen`,
    );

    const dateienLebensmittelsammeln: AnalysiereZutat[] = [];

    for (const einzelneDatei of files) {
      console.log(`Verarbeitete Datei ${einzelneDatei.originalname}`);

      try {
        const pdfTextExtraktion =
          await this.einheitenAuslesenStandardisierenService.extrahierePDFText(
            einzelneDatei.buffer,
          );

        const reparierterStickyTest =
          this.einheitenAuslesenStandardisierenService.repariereText(
            pdfTextExtraktion,
          );

        console.log('--- START ROHTEXT AUS PDF ---');
        console.log(reparierterStickyTest);
        console.log('--- ENDE ROHTEXT AUS PDF ---');

        const lebensmittelPDF =
          await this.einheitenAuslesenStandardisierenService.analyseundStandardisierung(
            pdfTextExtraktion,
          );

        dateienLebensmittelsammeln.push(...lebensmittelPDF);
      } catch (error) {
        console.log(error);
      }
    }
    console.log(
      `"Verarbeitung abgeschlossen es wurden ${dateienLebensmittelsammeln.length} Zutaten gefunden`,
    );

    const einkaufsliste =
      this.mengeBerrechnenKategorisierenService.zusammenfuehren(
        dateienLebensmittelsammeln,
      );

    console.log(`--- GESAMTERGEBNIS (${einkaufsliste.length} Zutaten) ---`);
    console.table(
      einkaufsliste.map((z) => ({
        Name: z.name,
        'Fest (g)': z.menge_feste_Lebensmittel,
        'Flüssig (ml)': z.menge_fluessigkeiten,
        Einheit: z.einheit,
        Kategorie: z.kategorie,
      })),
    );

    return einkaufsliste;
  }
}
