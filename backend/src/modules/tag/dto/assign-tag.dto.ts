import { IsArray, IsInt, ArrayMaxSize, IsOptional } from 'class-validator';

/**
 * DTO dùng cho PUT /tag/assign-bulk và PUT /inbox/conversations/:id/tags.
 *
 * Body shape:
 *   {
 *     add?: number[],    // Tag.id cần thêm
 *     remove?: number[], // Tag.id cần xóa
 *     tagIds?: number[]  // Set thẳng (idempotent) — nếu truyền sẽ override add/remove
 *   }
 */
export class AssignTagDto {
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @ArrayMaxSize(50, { message: 'Mỗi lần gán tối đa 50 nhãn' })
  add?: number[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @ArrayMaxSize(50)
  remove?: number[];

  /**
   * Set trực tiếp (thay thế hoàn toàn các nhãn hiện tại). Nếu truyền,
   * service sẽ diff với state hiện tại và sinh add/remove tương ứng.
   */
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @ArrayMaxSize(50)
  tagIds?: number[];
}