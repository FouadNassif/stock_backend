import {
    ArrayMaxSize,
    IsArray,
    IsEmail,
    IsEnum,
    IsInt,
    IsOptional,
    IsString,
    MaxLength,
    Min,
    MinLength,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { UserRole } from '../schemas/user.schema';

class UserProfileDto {
    @IsOptional()
    @IsString()
    @MaxLength(500)
    bio?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    experienceYears?: number;
}

export class CreateUserDto {
    @IsString()
    @MinLength(2)
    @MaxLength(80)
    name!: string;

    @IsEmail()
    email!: string;

    @IsOptional()
    @IsEnum(UserRole)
    role?: UserRole;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(20)
    @IsString({ each: true })
    skills?: string[];

    @IsOptional()
    @ValidateNested()
    @Type(() => UserProfileDto)
    profile?: UserProfileDto;
}
