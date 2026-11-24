import { IsString, IsNotEmpty, IsOptional, IsNumber, IsIn, Min, Max } from 'class-validator';
import type { ArchMode } from '../vector-store/hybrid-retrieval.service';

export class VectorSearchTestDto {
  @IsString()
  @IsNotEmpty()
  query: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(20)
  topK?: number;

  @IsOptional()
  @IsIn(['ARCH-D', 'ARCH-C', 'ARCH-B', 'ARCH-A'])
  archMode?: ArchMode;

  @IsOptional()
  @IsString()
  sourceType?: string;
}
