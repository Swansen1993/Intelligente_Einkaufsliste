import { Module } from '@nestjs/common';
import { EinheitenAusleseStandaClass } from './einheiten_auslesen_standardisieren.service';
import { EinheitenAuslesenStandardisierenController } from './einheiten_auslesen_standardisieren.controller';
import { KategorisierungZutatOderZubereitungModule } from '../kategorisierung_zutat_oder_zubereitung/kategorisierung_zutat_oder_zubereitung.module';
import { MengeBerrechnenKategorisierenModule } from '../menge_berrechnen_kategorisieren/menge_berrechnen_kategorisieren.module';

@Module({
  controllers: [EinheitenAuslesenStandardisierenController],
  providers: [EinheitenAusleseStandaClass],
  imports: [
    KategorisierungZutatOderZubereitungModule,
    MengeBerrechnenKategorisierenModule,
  ],
})
export class EinheitenAuslesenStandardisierenModule {}
