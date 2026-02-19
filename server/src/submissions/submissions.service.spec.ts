import { Test, TestingModule } from '@nestjs/testing';
import { HttpException, HttpStatus } from '@nestjs/common';
import { SubmissionsService } from './submissions.service';

describe('SubmissionsService', () => {
  let service: SubmissionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SubmissionsService],
    }).compile();

    service = module.get<SubmissionsService>(SubmissionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return the same submission for duplicate idempotency keys', async () => {
    // Force deterministic success by mocking Math.random
    jest.spyOn(Math, 'random').mockReturnValue(0.99);

    const dto = { email: 'test@example.com', amount: 100 };
    const first = await service.create(dto, 'key-1');
    const second = await service.create(dto, 'key-1');

    expect(first.id).toBe(second.id);
    expect(service.findAll()).toHaveLength(1);

    jest.restoreAllMocks();
  });

  it('should create separate submissions for different idempotency keys', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.99);

    const dto = { email: 'test@example.com', amount: 100 };
    const first = await service.create(dto, 'key-1');
    const second = await service.create(dto, 'key-2');

    expect(first.id).not.toBe(second.id);
    expect(service.findAll()).toHaveLength(2);

    jest.restoreAllMocks();
  });

  it('should throw 503 when random roll < 0.3', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.1);

    const dto = { email: 'test@example.com', amount: 50 };

    await expect(service.create(dto, 'key-fail')).rejects.toThrow(
      HttpException,
    );

    try {
      await service.create(dto, 'key-fail-2');
    } catch (e) {
      expect((e as HttpException).getStatus()).toBe(
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    jest.restoreAllMocks();
  });

  it('should return submissions sorted newest first', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.99);

    await service.create({ email: 'a@test.com', amount: 10 }, 'k1');
    // Small delay to ensure different timestamps
    await new Promise((r) => setTimeout(r, 10));
    await service.create({ email: 'b@test.com', amount: 20 }, 'k2');

    const all = service.findAll();
    expect(all[0].email).toBe('b@test.com');
    expect(all[1].email).toBe('a@test.com');

    jest.restoreAllMocks();
  });
});
