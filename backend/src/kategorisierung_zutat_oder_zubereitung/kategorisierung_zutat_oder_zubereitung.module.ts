import { Module } from '@nestjs/common';
import { KategorisierungZutatOderZubereitungService } from './kategorisierung_zutat_oder_zubereitung.service';

@Module({
  providers: [KategorisierungZutatOderZubereitungService],
  exports: [KategorisierungZutatOderZubereitungService],
})
export class KategorisierungZutatOderZubereitungModule {}
