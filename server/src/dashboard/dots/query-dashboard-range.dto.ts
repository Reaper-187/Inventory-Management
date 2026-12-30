import { IsDateString } from 'class-validator';

export class QueryDashboardRangeDto {
  @IsDateString()
  from!: string;

  @IsDateString()
  to!: string;
}
