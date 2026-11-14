import { Controller, Get, Query } from '@nestjs/common';
import { DashboardService } from '../service/dashboard.service.js';
import { QueryDashboardPeriodDto } from '../dots/query-dashboard-period.dto.js';
import { QueryDashboardLimitDto } from '../dots/query-dashboard-limit.dot.js';
import { QueryDashboardRangeDto } from '../dots/query-dashboard-range.dto.js';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  getStats(@Query() query: QueryDashboardPeriodDto) {
    return this.dashboardService.getStats(query.period);
  }

  @Get('top-products')
  getTopProducts(@Query() query: QueryDashboardPeriodDto) {
    return this.dashboardService.getTopProducts(query.period);
  }

  @Get('category-expenses')
  getCategoryExpenses(@Query() query: QueryDashboardPeriodDto) {
    return this.dashboardService.getCategoryExpenses(query.period);
  }

  @Get('low-stock')
  getLowStock(@Query() query: QueryDashboardLimitDto) {
    return this.dashboardService.getLowStock(query.limit);
  }

  @Get('revenue-chart')
  getRevenueChart(@Query() query: QueryDashboardRangeDto) {
    return this.dashboardService.getRevenueChart(query.from, query.to);
  }
}
