import { Test, TestingModule } from '@nestjs/testing';
import { MengeBerrechnenKategorisierenService } from './menge_berrechnen_kategorisieren.service';

describe('MengeBerrechnenKategorisierenService', () => {
  let service: MengeBerrechnenKategorisierenService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MengeBerrechnenKategorisierenService],
    }).compile();

    service = module.get<MengeBerrechnenKategorisierenService>(MengeBerrechnenKategorisierenService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
