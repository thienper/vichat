import { IsBoolean, IsOptional } from 'class-validator';

export class ToggleConnectDto {
  @IsOptional()
  @IsBoolean()
  isConnected?: boolean;
}
