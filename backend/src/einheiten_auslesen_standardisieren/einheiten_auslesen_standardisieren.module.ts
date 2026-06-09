import { Module } from '@nestjs/common';
import { EinheitenAuslesenStandardisierenService } from './einheiten_auslesen_standardisieren.service';
import { EinheitenAuslesenStandardisierenController } from './einheiten_auslesen_standardisieren.controller';

@Module({
  controllers: [EinheitenAuslesenStandardisierenController],
  providers: [EinheitenAuslesenStandardisierenService],
})
export class EinheitenAuslesenStandardisierenModule {}
