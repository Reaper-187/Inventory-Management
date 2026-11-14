import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DashboardPeriod } from '../dots/query-dashboard-period.dto.js';
import { DateRange, getPeriodRanges } from '../utils/period.util.js';
import { MovementReason } from '../../generated/prisma/enums.js';
import { Prisma } from '../../generated/prisma/client.js';
import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  format,
  isValid,
  parseISO,
  startOfDay,
} from 'date-fns';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(period: DashboardPeriod) {
    const { current, previous } = getPeriodRanges(period);

    const [currentTotals, previousTotals, lowStockCount, outOfStockCount] =
      await Promise.all([
        this.getTotals(current),
        this.getTotals(previous),
        this.prisma.product.count({
          where: {
            archivedAt: null,
            currentStock: { lte: this.prisma.product.fields.minStock },
          },
        }),
        this.prisma.product.count({
          where: { archivedAt: null, currentStock: 0 },
        }),
      ]);

    return {
      currentRange: current,
      previousRange: previous,
      revenue: {
        current: currentTotals.revenue,
        previous: previousTotals.revenue,
      },
      expenses: {
        current: currentTotals.expenses,
        previous: previousTotals.expenses,
      },
      unitsSold: {
        current: currentTotals.unitsSold,
        previous: previousTotals.unitsSold,
      },
      lowStockCount,
      outOfStockCount,
    };
  }

  private async getTotals(range: DateRange) {
    const movements = await this.prisma.stockMovement.findMany({
      where: {
        occurredAt: { gte: range.start, lt: range.end },
        reason: { in: [MovementReason.SALE, MovementReason.PURCHASE] },
      },
      select: {
        reason: true,
        quantity: true,
        salePrice: true,
        purchasePrice: true,
      },
    });

    let revenue = new Prisma.Decimal(0);
    let expenses = new Prisma.Decimal(0);
    let unitsSold = 0;

    for (const movement of movements) {
      if (movement.reason === MovementReason.SALE) {
        const price = movement.salePrice ?? new Prisma.Decimal(0);
        revenue = revenue.plus(price.mul(movement.quantity));
        unitsSold += movement.quantity;
      } else {
        const price = movement.purchasePrice ?? new Prisma.Decimal(0);
        expenses = expenses.plus(price.mul(movement.quantity));
      }
    }

    return {
      revenue: revenue.toDecimalPlaces(2).toNumber(),
      expenses: expenses.toDecimalPlaces(2).toNumber(),
      unitsSold,
    };
  }

  async getTopProducts(period: DashboardPeriod) {
    const { current } = getPeriodRanges(period);

    const grouped = await this.prisma.stockMovement.groupBy({
      by: ['productId'],
      where: {
        reason: MovementReason.SALE,
        occurredAt: { gte: current.start, lt: current.end },
      },
      _sum: { quantity: true },
      orderBy: [{ _sum: { quantity: 'desc' } }, { productId: 'asc' }],
      take: 10,
    });

    const products = await this.prisma.product.findMany({
      where: { id: { in: grouped.map((row) => row.productId) } },
      select: { id: true, name: true, sku: true, archivedAt: true },
    });
    const productById = new Map(products.map((p) => [p.id, p]));

    return grouped.map((row) => {
      const product = productById.get(row.productId);
      return {
        productId: row.productId,
        name: product?.name ?? '',
        sku: product?.sku ?? '',
        archivedAt: product?.archivedAt ?? null,
        unitsSold: row._sum.quantity ?? 0,
      };
    });
  }

  async getCategoryExpenses(period: DashboardPeriod) {
    const { current } = getPeriodRanges(period);

    const movements = await this.prisma.stockMovement.findMany({
      where: {
        reason: MovementReason.PURCHASE,
        occurredAt: { gte: current.start, lt: current.end },
      },
      select: {
        quantity: true,
        purchasePrice: true,
        product: { select: { categoryId: true } },
      },
    });

    const expensesByCategory = new Map<string, Prisma.Decimal>();
    for (const movement of movements) {
      const { categoryId } = movement.product;
      const amount = (movement.purchasePrice ?? new Prisma.Decimal(0)).mul(
        movement.quantity,
      );
      expensesByCategory.set(
        categoryId,
        (expensesByCategory.get(categoryId) ?? new Prisma.Decimal(0)).plus(
          amount,
        ),
      );
    }

    const top = [...expensesByCategory.entries()]
      .sort((a, b) => b[1].comparedTo(a[1]) || a[0].localeCompare(b[0]))
      .slice(0, 3);

    const categories = await this.prisma.category.findMany({
      where: { id: { in: top.map(([id]) => id) } },
      select: { id: true, name: true },
    });
    const nameById = new Map(categories.map((c) => [c.id, c.name]));

    return top.map(([categoryId, total]) => ({
      categoryId,
      name: nameById.get(categoryId) ?? '',
      expenses: total.toDecimalPlaces(2).toNumber(),
    }));
  }

  async getLowStock(limit: number) {
    const where: Prisma.ProductWhereInput = {
      archivedAt: null,
      currentStock: { lte: this.prisma.product.fields.minStock },
    };

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          sku: true,
          currentStock: true,
          minStock: true,
        },
        orderBy: [{ currentStock: 'asc' }, { name: 'asc' }],
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return { data, total };
  }

  async getRevenueChart(from: string, to: string) {
    const start = startOfDay(parseISO(from));
    const lastDay = startOfDay(parseISO(to));

    if (!isValid(start) || !isValid(lastDay)) {
      throw new BadRequestException('Ungültiges Datum');
    }
    if (lastDay < start) {
      throw new BadRequestException('"from" darf nicht nach "to" liegen');
    }
    if (differenceInCalendarDays(lastDay, start) > 365) {
      throw new BadRequestException(
        'Der Zeitraum darf höchstens 366 Tage umfassen',
      );
    }

    const movements = await this.prisma.stockMovement.findMany({
      where: {
        reason: MovementReason.SALE,
        occurredAt: { gte: start, lt: addDays(lastDay, 1) },
      },
      select: { occurredAt: true, quantity: true, salePrice: true },
    });

    const revenueByDay = new Map<string, Prisma.Decimal>();
    for (const movement of movements) {
      const key = format(movement.occurredAt, 'yyyy-MM-dd');
      const amount = (movement.salePrice ?? new Prisma.Decimal(0)).mul(
        movement.quantity,
      );
      revenueByDay.set(
        key,
        (revenueByDay.get(key) ?? new Prisma.Decimal(0)).plus(amount),
      );
    }

    return eachDayOfInterval({ start, end: lastDay }).map((day) => {
      const key = format(day, 'yyyy-MM-dd');
      return {
        date: key,
        revenue: (revenueByDay.get(key) ?? new Prisma.Decimal(0))
          .toDecimalPlaces(2)
          .toNumber(),
      };
    });
  }
}
