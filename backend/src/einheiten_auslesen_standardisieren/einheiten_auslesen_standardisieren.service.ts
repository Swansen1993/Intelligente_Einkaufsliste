import { Injectable } from '@nestjs/common';
import { CreateEinheitenAuslesenStandardisierenDto } from './dto/create-einheiten_auslesen_standardisieren.dto';


@Injectable()
export class EinheitenAuslesenStandardisierenService {
  create(createEinheitenAuslesenStandardisierenDto: CreateEinheitenAuslesenStandardisierenDto) {
    return 'This action adds a new einheitenAuslesenStandardisieren';
  }
}
