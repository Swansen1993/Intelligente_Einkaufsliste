import { Test, TestingModule } from '@nestjs/testing';
import { EinheitenASClass } from './einheiten_auslesen_standardisieren.service';

describe('EinheitenAuslesenStandardisierenService', () => {
  let service: EinheitenASClass;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EinheitenASClass],
    }).compile();

    service = module.get<EinheitenASClass>(EinheitenASClass);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
