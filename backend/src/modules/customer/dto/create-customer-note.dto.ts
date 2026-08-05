import { IsString, IsNotEmpty } from 'class-validator';

export class CreateCustomerNoteDto {
  @IsNotEmpty({ message: 'Nội dung ghi chú không được để trống' })
  @IsString()
  content: string;
}
