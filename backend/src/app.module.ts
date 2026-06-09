import { Module } from '@nestjs/common';
import { EinheitenAuslesenStandardisierenModule } from './einheiten_auslesen_standardisieren/einheiten_auslesen_standardisieren.module';
import { MengeBerrechnenKategorisierenModule } from './menge_berrechnen_kategorisieren/menge_berrechnen_kategorisieren.module';

@Module({
    imports: [EinheitenAuslesenStandardisierenModule, MengeBerrechnenKategorisierenModule],
    controllers: [],
    providers: [],
})
export class AppModule { }
