import { IsBoolean, IsOptional } from 'class-validator';

export class ToggleReceiveDto {
  @IsOptional()
  @IsBoolean()
  receiveMessages?: boolean;
}
