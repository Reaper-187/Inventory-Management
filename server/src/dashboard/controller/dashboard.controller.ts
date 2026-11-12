import { Controller, Get, Query } from '@nestjs/common';
import { DashboardService } from '../service/dashboard.service.js';
import { QueryDashboardPeriodDto } from '../dots/query-dashboard-period.dto.js';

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
}
