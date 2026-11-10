import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

describe('Dashboard (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.stockMovement.deleteMany();
    await prisma.product.deleteMany();
    await prisma.category.deleteMany();
    await prisma.supplier.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/dashboard/stats liefert auf leerer DB nur Nullen', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/dashboard/stats')
      .expect(200);

    expect(res.body.revenue).toEqual({ current: 0, previous: 0 });
    expect(res.body.expenses).toEqual({ current: 0, previous: 0 });
    expect(res.body.unitsSold).toEqual({ current: 0, previous: 0 });
    expect(res.body.lowStockCount).toBe(0);
    expect(res.body.outOfStockCount).toBe(0);
  });

  it('lehnt einen ungültigen period-Wert mit 400 ab', async () => {
    await request(app.getHttpServer())
      .get('/api/dashboard/stats?period=year')
      .expect(400);
  });
});
