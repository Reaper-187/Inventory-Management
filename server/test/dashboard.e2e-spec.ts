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

  it('liefert Produkte mit Bestand <= Mindestbestand, niedrigster zuerst', async () => {
    const category = await prisma.category.create({
      data: { name: 'Test-Kategorie' },
    });
    const supplier = await prisma.supplier.create({
      data: { name: 'Test-Lieferant', email: 'test@lieferant.de' },
    });

    await prisma.product.create({
      data: {
        name: 'Niedrig', // Fall: unter dem Mindestbestand
        sku: 'SKU-001',
        salePrice: 10,
        purchasePrice: 5,
        currentStock: 2,
        minStock: 5,
        categoryId: category.id,
        supplierId: supplier.id,
      },
    });

    await prisma.product.create({
      data: {
        name: 'Genug', // Fall: darf NICHT in der Liste stehen
        sku: 'SKU-002',
        salePrice: 10,
        purchasePrice: 5,
        currentStock: 10,
        minStock: 5,
        categoryId: category.id,
        supplierId: supplier.id,
      },
    });

    await prisma.product.create({
      data: {
        name: 'Grenzwert', // Fall: unter low-stock
        sku: 'SKU-003',
        salePrice: 10,
        purchasePrice: 5,
        currentStock: 5,
        minStock: 5,
        categoryId: category.id,
        supplierId: supplier.id,
      },
    });

    await prisma.product.create({
      data: {
        name: 'Ausverkauft', // Fall: kommt unter low-stock
        sku: 'SKU-004',
        salePrice: 10,
        purchasePrice: 5,
        currentStock: 0,
        minStock: 5,
        categoryId: category.id,
        supplierId: supplier.id,
      },
    });

    await prisma.product.create({
      data: {
        name: 'Archiviert', // Fall: kommt nicht unter low-stock
        sku: 'SKU-005',
        salePrice: 10,
        purchasePrice: 5,
        currentStock: 0,
        minStock: 5,
        archivedAt: new Date(),
        categoryId: category.id,
        supplierId: supplier.id,
      },
    });

    const res = await request(app.getHttpServer())
      .get('/api/dashboard/low-stock')
      .expect(200);

    expect(res.body.data.map((p) => p.name)).toEqual([
      'Ausverkauft',
      'Niedrig',
      'Grenzwert',
    ]);
    expect(res.body.total).toBe(3);
  });

  it.each(['0', '51', 'abc'])('lehnt limit=%s mit 400 ab', async (limit) => {
    await request(app.getHttpServer())
      .get(`/api/dashboard/low-stock?limit=${limit}`)
      .expect(400);
  });
});
