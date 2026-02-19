import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  BadRequestException,
} from '@nestjs/common';
import { SubmissionsService } from './submissions.service';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { Submission } from './interfaces/submission.interface';

@Controller('submissions')
export class SubmissionsController {
  constructor(private readonly submissionsService: SubmissionsService) {}

  @Post()
  async create(
    @Body() dto: CreateSubmissionDto,
    @Headers('idempotency-key') idempotencyKey: string,
  ): Promise<Submission> {
    if (!idempotencyKey) {
      throw new BadRequestException('idempotency-key header is required');
    }
    return this.submissionsService.create(dto, idempotencyKey);
  }

  @Get()
  findAll(): Submission[] {
    return this.submissionsService.findAll();
  }
}
