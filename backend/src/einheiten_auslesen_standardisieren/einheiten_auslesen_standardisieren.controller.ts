import { Controller, Post, Body, } from '@nestjs/common';
import { EinheitenAuslesenStandardisierenService } from './einheiten_auslesen_standardisieren.service';
import { CreateEinheitenAuslesenStandardisierenDto } from './dto/create-einheiten_auslesen_standardisieren.dto';


@Controller('einheiten-auslesen-standardisieren')
export class EinheitenAuslesenStandardisierenController {
  constructor(private readonly einheitenAuslesenStandardisierenService: EinheitenAuslesenStandardisierenService) { }

  @Post()
  create(@Body() createEinheitenAuslesenStandardisierenDto: CreateEinheitenAuslesenStandardisierenDto) {
    return this.einheitenAuslesenStandardisierenService.create(createEinheitenAuslesenStandardisierenDto);
  }
}
