import {
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateUserDto } from './dto/create-user.dto';
import { FindUsersQueryDto } from './dto/find-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
    constructor(
        @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    ) { }

    async create(createUserDto: CreateUserDto): Promise<UserDocument> {
        try {
            const createdUser = new this.userModel(createUserDto);
            return await createdUser.save();
        } catch (error: unknown) {
            this.handleMongoError(error);
            throw error;
        }
    }

    async findAll(query: FindUsersQueryDto): Promise<UserDocument[]> {
        const filter: Record<string, unknown> = {};

        if (query.role) {
            filter.role = query.role;
        }

        if (query.skill) {
            filter.skills = { $in: [query.skill] };
        }

        return this.userModel.find(filter).sort({ createdAt: -1 }).exec();
    }

    async findOne(id: Types.ObjectId): Promise<UserDocument> {
        const user = await this.userModel.findById(id).exec();

        if (!user) {
            throw new NotFoundException('User not found.');
        }

        return user;
    }

    async update(
        id: Types.ObjectId,
        updateUserDto: UpdateUserDto,
    ): Promise<UserDocument> {
        try {
            const user = await this.userModel
                .findByIdAndUpdate(id, updateUserDto, {
                    new: true,
                    runValidators: true,
                })
                .exec();
            if (!user) {
                throw new NotFoundException('User not found.');
            }

            return user;
        } catch (error: unknown) {
            this.handleMongoError(error);
            throw error;
        }
    }

    async remove(id: Types.ObjectId): Promise<{ deleted: boolean; id: string }> {
        const result = await this.userModel.findByIdAndDelete(id).exec();

        if (!result) {
            throw new NotFoundException('User not found.');
        }

        return { deleted: true, id: id.toHexString() };
    }

    private handleMongoError(error: unknown): void {
        const mongoError = error as { code?: number };

        if (mongoError.code === 11000) {
            throw new ConflictException('A user with this email already exists.');
        }
    }
}
