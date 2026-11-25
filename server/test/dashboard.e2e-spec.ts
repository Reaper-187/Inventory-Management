import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { MovementReason } from '../src/generated/prisma/enums.js';
import { subMonths } from 'date-fns';

describe('Dashboard (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  // helperfunc => Kategorie + Lieferant, die jedes Produkt braucht
  const createCategory = async (name: string) => {
    return prisma.category.create({
      data: { name },
    });
  };

  const createSupplier = async () => {
    return prisma.supplier.create({
      data: {
        name: 'Test-Lieferant',
        email: 'test@lieferant.de',
      },
    });
  };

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

  it('GET /api/dashboard/top-products liefert ein leeres Array bei leerer DB', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/dashboard/top-products?period=month')
      .expect(200);

    expect(res.body).toEqual([]);
  });

  it('GET /api/dashboard/top-products liefert ein leeres Array bei leerer DB', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/dashboard/top-products?period=month')
      .expect(200);

    expect(res.body).toEqual([]);
  });

  it('GET /api/dashboard/top-products liefert die meistverkauften Produkte sortiert zurück', async () => {
    const category = await createCategory('Test-Category');
    const supplier = await createSupplier();
    const lastMonth = subMonths(new Date(), 1);

    const product1 = await prisma.product.create({
      data: {
        name: 'Tastatur',
        sku: 'SKU-001',
        salePrice: 50,
        purchasePrice: 30,
        currentStock: 10,
        minStock: 2,
        categoryId: category.id,
        supplierId: supplier.id,
      },
    });

    const product2 = await prisma.product.create({
      data: {
        name: 'Maus',
        sku: 'SKU-002',
        salePrice: 25,
        purchasePrice: 10,
        currentStock: 20,
        minStock: 5,
        categoryId: category.id,
        supplierId: supplier.id,
      },
    });

    const product3 = await prisma.product.create({
      data: {
        name: 'Monitor',
        sku: 'SKU-003',
        salePrice: 200,
        purchasePrice: 150,
        currentStock: 5,
        minStock: 1,
        categoryId: category.id,
        supplierId: supplier.id,
      },
    });

    await prisma.stockMovement.createMany({
      data: [
        // Maus: zwei Verkäufe diese Periode -> 5 + 3 = 8 (beweist: Mengen werden summiert)
        {
          productId: product2.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 5,
          salePrice: 25,
        },
        {
          productId: product2.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 3,
          salePrice: 25,
        },
        // Tastatur: ein Verkauf -> 5
        {
          productId: product1.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 5,
          salePrice: 50,
        },
        // Monitor: 3 diese Periode, aber 20 im Vormonat (darf nicht mitzählen)
        {
          productId: product3.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 3,
          salePrice: 200,
        },
        {
          productId: product3.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 20,
          salePrice: 200,
          occurredAt: lastMonth,
        },
      ],
    });

    const res = await request(app.getHttpServer())
      .get('/api/dashboard/top-products?period=month')
      .expect(200);

    expect(res.body).toEqual([
      {
        productId: product2.id,
        name: 'Maus',
        sku: 'SKU-002',
        archivedAt: null,
        unitsSold: 8,
      },
      {
        productId: product1.id,
        name: 'Tastatur',
        sku: 'SKU-001',
        archivedAt: null,
        unitsSold: 5,
      },
      {
        productId: product3.id,
        name: 'Monitor',
        sku: 'SKU-003',
        archivedAt: null,
        unitsSold: 3,
      },
    ]);
  });

  it('GET /api/dashboard/top-products ignoriert andere Bewegungsgründe', async () => {
    const category = await createCategory('Test-Category');
    const supplier = await createSupplier();

    const product = await prisma.product.create({
      data: {
        name: 'Tastatur',
        sku: 'SKU-001',
        salePrice: 50,
        purchasePrice: 30,
        currentStock: 10,
        minStock: 2,
        categoryId: category.id,
        supplierId: supplier.id,
      },
    });

    await prisma.stockMovement.createMany({
      data: [
        {
          productId: product.id,
          type: 'IN',
          reason: 'PURCHASE',
          quantity: 10,
          purchasePrice: 30,
        },
        { productId: product.id, type: 'IN', reason: 'RETURN_IN', quantity: 2 },
        { productId: product.id, type: 'OUT', reason: 'DAMAGE', quantity: 1 },
        {
          productId: product.id,
          type: 'OUT',
          reason: 'CORRECTION',
          quantity: 4,
        },
      ],
    });

    const res = await request(app.getHttpServer())
      .get('/api/dashboard/top-products?period=month')
      .expect(200);

    expect(res.body).toEqual([]);
  });

  it('GET /api/dashboard/top-products zeigt archivierte Produkte mit gesetztem archivedAt', async () => {
    const category = await createCategory('Test-Category');
    const supplier = await createSupplier();

    const product = await prisma.product.create({
      data: {
        name: 'Auslaufmodell',
        sku: 'SKU-001',
        salePrice: 50,
        purchasePrice: 30,
        currentStock: 0,
        minStock: 0,
        archivedAt: new Date(),
        categoryId: category.id,
        supplierId: supplier.id,
      },
    });

    await prisma.stockMovement.create({
      data: {
        productId: product.id,
        type: 'OUT',
        reason: 'SALE',
        quantity: 4,
        salePrice: 50,
      },
    });

    const res = await request(app.getHttpServer())
      .get('/api/dashboard/top-products?period=month')
      .expect(200);

    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe('Auslaufmodell');
    expect(res.body[0].unitsSold).toBe(4);
    expect(res.body[0].archivedAt).not.toBeNull();
  });

  it('GET /api/dashboard/top-products liefert höchstens 10 Produkte', async () => {
    const category = await createCategory('Test-Category');
    const supplier = await createSupplier();

    // 12 Produkte Produkt i verkauft i Stück => Mengen 1- 12
    for (let i = 1; i <= 12; i++) {
      const product = await prisma.product.create({
        data: {
          name: `Produkt ${i}`,
          sku: `SKU-${i}`,
          salePrice: 10,
          purchasePrice: 5,
          currentStock: 100,
          minStock: 0,
          categoryId: category.id,
          supplierId: supplier.id,
        },
      });
      await prisma.stockMovement.create({
        data: {
          productId: product.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: i,
          salePrice: 10,
        },
      });
    }

    const res = await request(app.getHttpServer())
      .get('/api/dashboard/top-products?period=month')
      .expect(200);

    expect(res.body).toHaveLength(10);
    expect(res.body[0].unitsSold).toBe(12); // meistverkauftes zuerst
    expect(res.body[9].unitsSold).toBe(3); // Produkte mit 1 und 2 fallen heraus
  });

  it.each(['week', 'month'])(
    'GET /api/dashboard/stats berechnet alle Werte korrekt (period=%s)',
    async (period) => {
      const category = await createCategory('Test-Category');
      const supplier = await createSupplier();

      // Periodengrenzen dynamisch ermitteln
      const initialRes = await request(app.getHttpServer())
        .get(`/api/dashboard/stats?period=${period}`)
        .expect(200);

      const { currentRange, previousRange } = initialRes.body;

      const currentStart = new Date(currentRange.start);
      const currentEnd = new Date(currentRange.end);
      const previousStart = new Date(previousRange.start);

      // Produkt mit vk und ek
      const product = await prisma.product.create({
        data: {
          name: 'Tastatur',
          sku: 'SKU-001',
          salePrice: 999,
          purchasePrice: 30,
          currentStock: 0,
          minStock: 5,
          categoryId: category.id,
          supplierId: supplier.id,
        },
      });

      // Produkt mit low, aber nicht leerem stock
      await prisma.product.create({
        data: {
          name: 'Maus',
          sku: 'SKU-002',
          salePrice: 25,
          purchasePrice: 10,
          currentStock: 3,
          minStock: 5,
          categoryId: category.id,
          supplierId: supplier.id,
        },
      });

      // Archiviertes Produkt darf nicht mitgezählt werden
      await prisma.product.create({
        data: {
          name: 'Archiviert',
          sku: 'SKU-003',
          salePrice: 50,
          purchasePrice: 30,
          currentStock: 0,
          minStock: 5,
          archivedAt: new Date(),
          categoryId: category.id,
          supplierId: supplier.id,
        },
      });

      // Produkt mit ausreichend Bestand
      await prisma.product.create({
        data: {
          name: 'Monitor',
          sku: 'SKU-004',
          salePrice: 200,
          purchasePrice: 150,
          currentStock: 20,
          minStock: 5,
          categoryId: category.id,
          supplierId: supplier.id,
        },
      });

      await prisma.stockMovement.createMany({
        data: [
          // Aktuelle Periode: Umsatz = 2 * 50 = 100
          {
            productId: product.id,
            type: 'OUT',
            reason: 'SALE',
            quantity: 2,
            salePrice: 50,
            occurredAt: currentStart,
          },

          // Vorperiode: Umsatz = 3 * 40 = 120
          {
            productId: product.id,
            type: 'OUT',
            reason: 'SALE',
            quantity: 3,
            salePrice: 40,
            occurredAt: previousStart,
          },

          // Aktuelle Periode: Ausgaben = 4 * 20 = 80
          // Produkt purchasePrice ist 30, Bewegungspreis aber 20!
          {
            productId: product.id,
            type: 'IN',
            reason: 'PURCHASE',
            quantity: 4,
            purchasePrice: 20,
            occurredAt: currentStart,
          },

          // Vorperiode: Ausgaben = 2 * 15 = 30
          {
            productId: product.id,
            type: 'IN',
            reason: 'PURCHASE',
            quantity: 2,
            purchasePrice: 15,
            occurredAt: previousStart,
          },

          // Andere Bewegungsgründe dürfen nicht einfließen
          {
            productId: product.id,
            type: 'OUT',
            reason: 'DAMAGE',
            quantity: 10,
            salePrice: 500,
            occurredAt: currentStart,
          },
          {
            productId: product.id,
            type: 'IN',
            reason: 'RETURN_IN',
            quantity: 10,
            purchasePrice: 500,
            occurredAt: currentStart,
          },

          // Bewegungen exakt am Ende der aktuellen Periode
          // müssen ausgeschlossen werden (end exklusiv).
          {
            productId: product.id,
            type: 'OUT',
            reason: 'SALE',
            quantity: 100,
            salePrice: 100,
            occurredAt: currentEnd,
          },

          {
            productId: product.id,
            type: 'OUT',
            reason: 'SALE',
            quantity: 100,
            salePrice: 100,
            occurredAt: new Date(previousStart.getTime() - 1),
          },
          {
            productId: product.id,
            type: 'IN',
            reason: 'PURCHASE',
            quantity: 100,
            purchasePrice: 100,
            occurredAt: currentEnd,
          },
        ],
      });

      const res = await request(app.getHttpServer())
        .get(`/api/dashboard/stats?period=${period}`)
        .expect(200);

      // Umsatz
      expect(res.body.revenue).toEqual({
        current: 100,
        previous: 120,
      });

      // Ausgaben anhand der Bewegungspreise
      expect(res.body.expenses).toEqual({
        current: 80,
        previous: 30,
      });

      // Verkaufte Stückzahlen
      expect(res.body.unitsSold).toEqual({
        current: 2,
        previous: 3,
      });

      // Lagerbestände: Ausverkaufte Produkte sind auch Low-Stock
      // Archivierte Produkte werden nicht berücksichtigt
      expect(res.body.lowStockCount).toBe(2);
      expect(res.body.outOfStockCount).toBe(1);

      // Vorperiode endet genau dort, wo die aktuelle beginnt
      expect(new Date(res.body.previousRange.end).getTime()).toBe(
        new Date(res.body.currentRange.start).getTime(),
      );
    },
  );

  it('GET /api/dashboard/category-expenses gibt die drei Kategorien mit den höchsten Ausgaben zurück', async () => {
    const supplier = await createSupplier();

    const categoryA = await createCategory('Kategorie A');
    const categoryB = await createCategory('Kategorie B');
    const categoryC = await createCategory('Kategorie C');
    const categoryD = await createCategory('Kategorie D');

    const productA1 = await prisma.product.create({
      data: {
        name: 'Produkt A1',
        sku: 'TEST-A1',
        salePrice: 50,
        purchasePrice: 30,
        currentStock: 10,
        minStock: 2,
        categoryId: categoryA.id,
        supplierId: supplier.id,
      },
    });

    const productA2 = await prisma.product.create({
      data: {
        name: 'Produkt A2',
        sku: 'TEST-A2',
        salePrice: 50,
        purchasePrice: 30,
        currentStock: 10,
        minStock: 2,
        categoryId: categoryA.id,
        supplierId: supplier.id,
      },
    });

    const productB = await prisma.product.create({
      data: {
        name: 'Produkt B',
        sku: 'TEST-B',
        salePrice: 50,
        purchasePrice: 30,
        currentStock: 10,
        minStock: 2,
        categoryId: categoryB.id,
        supplierId: supplier.id,
      },
    });

    const productC = await prisma.product.create({
      data: {
        name: 'Produkt C',
        sku: 'TEST-C',
        salePrice: 50,
        purchasePrice: 30,
        currentStock: 10,
        minStock: 2,
        categoryId: categoryC.id,
        supplierId: supplier.id,
      },
    });

    const productD = await prisma.product.create({
      data: {
        name: 'Produkt D',
        sku: 'TEST-D',
        salePrice: 50,
        purchasePrice: 30,
        currentStock: 10,
        minStock: 2,
        categoryId: categoryD.id,
        supplierId: supplier.id,
      },
    });

    const { currentRange } = (
      await request(app.getHttpServer())
        .get('/api/dashboard/stats?period=month')
        .expect(200)
    ).body;

    const occurredAt = currentRange.start;

    await prisma.stockMovement.createMany({
      data: [
        // Kategorie A: 2 * 20 + 3 * 10 = 70
        {
          productId: productA1.id,
          type: 'IN',
          reason: 'PURCHASE',
          quantity: 2,
          purchasePrice: 20,
          occurredAt,
        },
        {
          productId: productA2.id,
          type: 'IN',
          reason: 'PURCHASE',
          quantity: 3,
          purchasePrice: 10,
          occurredAt,
        },

        // Kategorie B: 4 * 15 = 60
        {
          productId: productB.id,
          type: 'IN',
          reason: 'PURCHASE',
          quantity: 4,
          purchasePrice: 15,
          occurredAt,
        },

        // Kategorie C: 2 * 20 = 40
        {
          productId: productC.id,
          type: 'IN',
          reason: 'PURCHASE',
          quantity: 2,
          purchasePrice: 20,
          occurredAt,
        },

        // Kategorie D: 1 * 30 = 30
        {
          productId: productD.id,
          type: 'IN',
          reason: 'PURCHASE',
          quantity: 1,
          purchasePrice: 30,
          occurredAt,
        },
      ],
    });

    const res = await request(app.getHttpServer())
      .get('/api/dashboard/category-expenses?period=month')
      .expect(200);

    expect(res.body).toEqual([
      {
        categoryId: categoryA.id,
        name: 'Kategorie A',
        expenses: 70,
      },
      {
        categoryId: categoryB.id,
        name: 'Kategorie B',
        expenses: 60,
      },
      {
        categoryId: categoryC.id,
        name: 'Kategorie C',
        expenses: 40,
      },
    ]);
  });

  it('GET /api/dashboard/category-expenses berücksichtigt nur aktuelle Einkäufe und deren Snapshot-Preise', async () => {
    const supplier = await createSupplier();

    const categoryA = await createCategory('Kategorie A');
    const categoryB = await createCategory('Kategorie B');

    const productA = await prisma.product.create({
      data: {
        name: 'Produkt A',
        sku: 'TEST-FILTER-A',
        salePrice: 50,
        purchasePrice: 30,
        currentStock: 10,
        minStock: 2,
        categoryId: categoryA.id,
        supplierId: supplier.id,
      },
    });

    const productB = await prisma.product.create({
      data: {
        name: 'Produkt B',
        sku: 'TEST-FILTER-B',
        salePrice: 50,
        purchasePrice: 40,
        currentStock: 10,
        minStock: 2,
        categoryId: categoryB.id,
        supplierId: supplier.id,
        archivedAt: new Date(),
      },
    });

    const { currentRange, previousRange } = (
      await request(app.getHttpServer())
        .get('/api/dashboard/stats?period=month')
        .expect(200)
    ).body;

    await prisma.stockMovement.createMany({
      data: [
        // Aktueller Einkauf:
        // 2 * 20 = 40 €
        // Produktpreis ist 30 €, Bewegungspreis ist 20 €
        {
          productId: productA.id,
          type: 'IN',
          reason: 'PURCHASE',
          quantity: 2,
          purchasePrice: 20,
          occurredAt: currentRange.start,
        },

        // Archiviertes Produkt:
        // 3 * 15 = 45 €
        {
          productId: productB.id,
          type: 'IN',
          reason: 'PURCHASE',
          quantity: 3,
          purchasePrice: 15,
          occurredAt: currentRange.start,
        },

        // SALE wird ignoriert
        {
          productId: productA.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 100,
          salePrice: 500,
          occurredAt: currentRange.start,
        },

        // RETURN_IN wird ignoriert
        {
          productId: productA.id,
          type: 'IN',
          reason: 'RETURN_IN',
          quantity: 100,
          purchasePrice: 500,
          occurredAt: currentRange.start,
        },

        // Einkauf aus der Vorperiode wird ignoriert
        {
          productId: productA.id,
          type: 'IN',
          reason: 'PURCHASE',
          quantity: 100,
          purchasePrice: 500,
          occurredAt: previousRange.start,
        },
      ],
    });

    const res = await request(app.getHttpServer())
      .get('/api/dashboard/category-expenses?period=month')
      .expect(200);

    expect(res.body).toEqual([
      {
        categoryId: categoryB.id,
        name: 'Kategorie B',
        expenses: 45,
      },
      {
        categoryId: categoryA.id,
        name: 'Kategorie A',
        expenses: 40,
      },
    ]);
  });

  it('GET /api/dashboard/revenue-chart berechnet den Umsatz pro Tag korrekt', async () => {
    const category = await createCategory('Test-Category');
    const supplier = await createSupplier();

    const product = await prisma.product.create({
      data: {
        name: 'Test-Produkt',
        sku: 'TEST-REVENUE-CHART',
        salePrice: 50,
        purchasePrice: 30,
        currentStock: 10,
        minStock: 2,
        categoryId: category.id,
        supplierId: supplier.id,
      },
    });

    await prisma.stockMovement.createMany({
      data: [
        // 02.03.: Zwei Verkäufe am selben Tag
        {
          productId: product.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 1,
          salePrice: 30.33,
          occurredAt: new Date('2026-03-02T10:00:00'),
        },
        {
          productId: product.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 1,
          salePrice: 19.99,
          occurredAt: new Date('2026-03-02T15:00:00'),
        },

        // 05.03.: Verkauf am letzten Tag um 23:59:59
        {
          productId: product.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 2,
          salePrice: 25.5,
          occurredAt: new Date('2026-03-05T23:59:59'),
        },

        // 05.03.: Weiterer Verkauf am selben Tag
        {
          productId: product.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 1,
          salePrice: 10,
          occurredAt: new Date('2026-03-05T12:00:00'),
        },

        // 06.03. um 00:00:00: darf nicht zählen
        {
          productId: product.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 100,
          salePrice: 500,
          occurredAt: new Date('2026-03-06T00:00:00'),
        },

        // 28.02. um 23:59:59: darf nicht zählen
        {
          productId: product.id,
          type: 'OUT',
          reason: 'SALE',
          quantity: 100,
          salePrice: 500,
          occurredAt: new Date('2026-02-28T23:59:59'),
        },

        // PURCHASE: darf nicht zählen
        {
          productId: product.id,
          type: 'IN',
          reason: 'PURCHASE',
          quantity: 100,
          purchasePrice: 500,
          occurredAt: new Date('2026-03-03T12:00:00'),
        },

        // DAMAGE: darf nicht zählen
        {
          productId: product.id,
          type: 'OUT',
          reason: 'DAMAGE',
          quantity: 100,
          salePrice: 500,
          occurredAt: new Date('2026-03-04T12:00:00'),
        },
      ],
    });

    const res = await request(app.getHttpServer())
      .get('/api/dashboard/revenue-chart?from=2026-03-01&to=2026-03-05')
      .expect(200);

    expect(res.body).toEqual([
      { date: '2026-03-01', revenue: 0 },
      { date: '2026-03-02', revenue: 50.32 },
      { date: '2026-03-03', revenue: 0 },
      { date: '2026-03-04', revenue: 0 },
      { date: '2026-03-05', revenue: 61 },
    ]);

    expect(res.body).toHaveLength(5);
  });

  it('GET /api/dashboard/revenue-chart gibt bei gleichem from und to genau einen Tag zurück', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/dashboard/revenue-chart?from=2026-03-03&to=2026-03-03')
      .expect(200);

    expect(res.body).toEqual([{ date: '2026-03-03', revenue: 0 }]);

    expect(res.body).toHaveLength(1);
  });

  it.each([
    {
      description: 'from liegt nach to',
      query: '?from=2026-03-05&to=2026-03-01',
    },
    {
      description: 'from ist kein gültiges Datum',
      query: '?from=abc&to=2026-03-05',
    },
    {
      description: 'from enthält ein nicht existierendes Datum',
      query: '?from=2026-02-30&to=2026-03-05',
    },
    {
      description: 'Zeitraum umfasst mehr als 366 Tage',
      query: '?from=2025-01-01&to=2026-01-02',
    },
    {
      description: 'from fehlt',
      query: '?to=2026-03-05',
    },
    {
      description: 'to fehlt',
      query: '?from=2026-03-01',
    },
  ])(
    'GET /api/dashboard/revenue-chart liefert 400, wenn $description',
    async ({ query }) => {
      await request(app.getHttpServer())
        .get(`/api/dashboard/revenue-chart${query}`)
        .expect(400);
    },
  );
});
