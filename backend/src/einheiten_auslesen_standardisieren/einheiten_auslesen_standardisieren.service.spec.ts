import { Test, TestingModule } from '@nestjs/testing';
import { EinheitenAusleseStandaClass } from './einheiten_auslesen_standardisieren.service';

describe('EinheitenAuslesenStandardisierenService', () => {
  let service: EinheitenAusleseStandaClass;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EinheitenAusleseStandaClass],
    }).compile();

    service = module.get<EinheitenAusleseStandaClass>(
      EinheitenAusleseStandaClass,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
