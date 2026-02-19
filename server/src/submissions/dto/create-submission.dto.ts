import { IsEmail, IsNumber, IsPositive, IsNotEmpty } from 'class-validator';

export class CreateSubmissionDto {
  @IsEmail()
  email: string;

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  amount: number;
}
