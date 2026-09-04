import { IsString, IsNotEmpty, MinLength } from 'class-validator';

export class ReplyTicketDto {
  @IsNotEmpty({ message: 'Nội dung phản hồi không được để trống' })
  @IsString()
  @MinLength(1, { message: 'Nội dung phản hồi không được để trống' })
  content: string;
}
