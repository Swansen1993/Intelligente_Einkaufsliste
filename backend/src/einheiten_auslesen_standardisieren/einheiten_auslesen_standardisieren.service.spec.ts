import { Test, TestingModule } from '@nestjs/testing';
import { EinheitenAuslesenStandardisierenService } from './einheiten_auslesen_standardisieren.service';

describe('EinheitenAuslesenStandardisierenService', () => {
  let service: EinheitenAuslesenStandardisierenService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EinheitenAuslesenStandardisierenService],
    }).compile();

    service = module.get<EinheitenAuslesenStandardisierenService>(EinheitenAuslesenStandardisierenService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
