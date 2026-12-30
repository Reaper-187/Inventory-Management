import { IsEnum, IsOptional } from 'class-validator';

export enum DashboardPeriod {
  WEEK = 'week',
  MONTH = 'month',
}

export class QueryDashboardPeriodDto {
  @IsOptional()
  @IsEnum(DashboardPeriod)
  period: DashboardPeriod = DashboardPeriod.WEEK;
}
