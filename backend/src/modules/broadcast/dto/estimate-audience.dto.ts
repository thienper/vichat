import { IsOptional, IsString } from 'class-validator';
import { AudienceFilterDto } from './create-campaign.dto';

export class EstimateAudienceDto {
  @IsString()
  @IsOptional()
  platform?: string = 'all';

  @IsString()
  @IsOptional()
  channelId?: string;

  @IsString()
  @IsOptional()
  audienceType?: string = 'all';

  @IsOptional()
  audienceFilter?: AudienceFilterDto;
}
