import { BadRequestException, Controller, Post } from '@nestjs/common';
import {
  AnalysiereZutat,
  EinheitenAusleseStandaClass,
} from './einheiten_auslesen_standardisieren.service';
import { UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { UploadedFiles } from '@nestjs/common';
import { Multer } from 'Multer';

@Controller('einheiten-auslesen-standardisieren')
export class EinheitenAuslesenStandardisierenController {
  constructor(
    private readonly einheitenAuslesenStandardisierenService: EinheitenAusleseStandaClass,
  ) {}

  @Post('berechne')
  @UseInterceptors(FilesInterceptor('rezepte', 5))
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
  }
}
