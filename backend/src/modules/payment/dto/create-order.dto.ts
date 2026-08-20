import { IsInt, Min, Max, IsOptional, IsString } from 'class-validator';

export class CreateOrderDto {
  @IsInt()
  @Min(1)
  packageId: number;

  @IsInt()
  @Min(1)
  @Max(3)
  @IsOptional()
  months?: number = 1;

  @IsString()
  @IsOptional()
  type?: string = 'new'; // new, renew, upgrade
}
