import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('Submissions (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST /submissions requires idempotency-key header', () => {
    return request(app.getHttpServer())
      .post('/submissions')
      .send({ email: 'test@example.com', amount: 100 })
      .expect(400);
  });

  it('POST /submissions validates email', () => {
    return request(app.getHttpServer())
      .post('/submissions')
      .set('idempotency-key', 'test-key')
      .send({ email: 'not-an-email', amount: 100 })
      .expect(400);
  });

  it('POST /submissions validates amount is positive', () => {
    return request(app.getHttpServer())
      .post('/submissions')
      .set('idempotency-key', 'test-key')
      .send({ email: 'test@example.com', amount: -5 })
      .expect(400);
  });

  it('GET /submissions returns array', () => {
    return request(app.getHttpServer())
      .get('/submissions')
      .expect(200)
      .expect((res) => {
        expect(Array.isArray(res.body)).toBe(true);
      });
  });
});
