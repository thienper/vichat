import { IsString, IsNotEmpty, IsOptional, IsArray } from 'class-validator';

export class CreateCustomerGroupDto {
  @IsNotEmpty({ message: 'Tên nhóm đối tượng không được để trống' })
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  customerIds?: string[];

  @IsOptional()
  @IsString()
  pipelineStage?: string;
}
