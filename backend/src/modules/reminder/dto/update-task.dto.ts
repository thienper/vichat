import { IsArray, IsDateString, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateTaskDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsDateString()
  dueAt?: string;

  @IsOptional()
  @IsIn(['low', 'normal', 'high'])
  priority?: string;

  @IsOptional()
  @IsIn(['todo', 'doing', 'done'])
  status?: string;

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsString()
  relatedCustomerId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  responseNote?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  proofNote?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  proofImages?: string[];
}

export class RespondTaskDto {
  @IsString()
  @MaxLength(2000)
  responseNote!: string;

  @IsOptional()
  @IsIn(['todo', 'doing', 'done'])
  status?: string;
}

export class CompleteTaskDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  proofNote?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  proofImages?: string[];
}
