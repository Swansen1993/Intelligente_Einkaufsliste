import { Module } from '@nestjs/common';
import { MengeBerrechnenKategorisierenService } from './menge_berrechnen_kategorisieren.service';

@Module({
  providers: [MengeBerrechnenKategorisierenService],
  exports: [MengeBerrechnenKategorisierenService],
})
export class MengeBerrechnenKategorisierenModule {}
