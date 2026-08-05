import { IsBoolean, IsOptional } from 'class-validator';

export class ToggleReceiveGroupDto {
  @IsOptional()
  @IsBoolean()
  receiveGroupMessages?: boolean;
}
