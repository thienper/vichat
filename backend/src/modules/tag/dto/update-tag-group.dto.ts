import { IsString, IsOptional, MaxLength, Matches, IsInt } from 'class-validator';

export class UpdateTagGroupDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  name?: string;

  @IsOptional()
  @Matches(/^#([A-Fa-f0-9]{6})$/, { message: 'color phải là hex hợp lệ' })
  color?: string;

  @IsOptional()
  @IsInt()
  position?: number;
}