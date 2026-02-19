import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import {
  Submission,
  SubmissionStatus,
} from './interfaces/submission.interface';

@Injectable()
export class SubmissionsService {
  private readonly logger = new Logger(SubmissionsService.name);
  private readonly submissions = new Map<string, Submission>();
  private readonly idempotencyIndex = new Map<string, string>();

  async create(
    dto: CreateSubmissionDto,
    idempotencyKey: string,
  ): Promise<Submission> {
    // Idempotency check: return cached result if key already processed
    const existingId = this.idempotencyIndex.get(idempotencyKey);
    if (existingId) {
      const existing = this.submissions.get(existingId)!;
      this.logger.log(
        `Idempotent hit for key=${idempotencyKey}, returning existing submission=${existing.id}`,
      );
      return existing;
    }

    // Simulate random API behavior
    const roll = Math.random();

    if (roll < 0.3) {
      // 30% chance: temporary failure (503)
      this.logger.log(`Mock 503 for key=${idempotencyKey}`);
      throw new HttpException(
        'Service temporarily unavailable',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    if (roll < 0.6) {
      // 30% chance: delayed success (5-10 seconds)
      const delay = 5000 + Math.random() * 5000;
      this.logger.log(
        `Mock delayed success (${Math.round(delay)}ms) for key=${idempotencyKey}`,
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
    }

    // 40% immediate success + 30% delayed success reach here
    const submission: Submission = {
      id: randomUUID(),
      email: dto.email,
      amount: dto.amount,
      status: SubmissionStatus.SUCCESS,
      idempotencyKey,
      createdAt: new Date(),
    };

    this.submissions.set(submission.id, submission);
    this.idempotencyIndex.set(idempotencyKey, submission.id);

    this.logger.log(`Submission created: id=${submission.id}`);
    return submission;
  }

  findAll(): Submission[] {
    return Array.from(this.submissions.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }
}
