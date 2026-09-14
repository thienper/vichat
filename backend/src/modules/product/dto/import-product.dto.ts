import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsBoolean,
  IsOptional,
  IsArray,
  IsIn,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ProductAttributeDto } from './create-product.dto';

export class ImportProductItemDto {
  @IsString()
  @IsNotEmpty({ message: 'Mã sản phẩm không được để trống' })
  code: string;

  @IsString()
  @IsNotEmpty({ message: 'Tên sản phẩm không được để trống' })
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber({}, { message: 'Giá bán phải là số' })
  @Min(0, { message: 'Giá bán không được âm' })
  price: number;

  @IsOptional()
  @IsNumber({}, { message: 'Giá gốc phải là số' })
  @Min(0, { message: 'Giá gốc không được âm' })
  originalPrice?: number;

  @IsOptional()
  @IsString()
  ownerAccount?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imageUrls?: string[];

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsBoolean()
  isSelling?: boolean;

  @IsOptional()
  @IsString()
  @IsIn(['private', 'company'])
  sharingScope?: 'private' | 'company';

  @IsOptional()
  @IsString()
  categoryGroup?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  unlockFeatures?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductAttributeDto)
  customAttributes?: ProductAttributeDto[];
}

export class ImportProductsDto {
  @IsArray({ message: 'Danh sách sản phẩm phải là mảng' })
  @ValidateNested({ each: true })
  @Type(() => ImportProductItemDto)
  items: ImportProductItemDto[];

  @IsOptional()
  @IsString()
  @IsIn(['skip', 'update'], { message: 'Chế độ trùng mã phải là "skip" hoặc "update"' })
  mode?: 'skip' | 'update';
}
