import { Module } from '@nestjs/common';
import { EinheitenAuslesenStandardisierenModule } from './einheiten_auslesen_standardisieren/einheiten_auslesen_standardisieren.module';
import { MengeBerrechnenKategorisierenModule } from './menge_berrechnen_kategorisieren/menge_berrechnen_kategorisieren.module';
import { KategorisierungZutatOderZubereitungModule } from './kategorisierung_zutat_oder_zubereitung/kategorisierung_zutat_oder_zubereitung.module';

@Module({
  imports: [
    EinheitenAuslesenStandardisierenModule,
    MengeBerrechnenKategorisierenModule,
    KategorisierungZutatOderZubereitungModule,
  ],
  controllers: [],
  providers: [KategorisierungZutatOderZubereitungModule],
})
export class AppModule {}
