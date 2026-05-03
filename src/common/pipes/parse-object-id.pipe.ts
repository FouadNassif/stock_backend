import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
} from '@nestjs/common';
import { Types } from 'mongoose';

// ─── What this pipe does ──────────────────────────────────────────────────────
// Takes a raw string from a route param (e.g. /users/:id)
// Checks if it's a valid MongoDB ObjectId
// If valid   → converts it to a Types.ObjectId and passes it through
// If invalid → throws a 400 BadRequestException immediately
// The controller method never runs with a bad id

@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, Types.ObjectId> {
  transform(value: string, _metadata: ArgumentMetadata): Types.ObjectId {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(`${value} is not a valid MongoDB ObjectId`);
    }
    return new Types.ObjectId(value);
  }
}