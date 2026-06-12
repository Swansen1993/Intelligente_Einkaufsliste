import { Module } from '@nestjs/common';
import { EinheitenAusleseStandaClass } from './einheiten_auslesen_standardisieren.service';
import { EinheitenAuslesenStandardisierenController } from './einheiten_auslesen_standardisieren.controller';

@Module({
  controllers: [EinheitenAuslesenStandardisierenController],
  providers: [EinheitenAusleseStandaClass],
})
export class EinheitenAuslesenStandardisierenModule {}
