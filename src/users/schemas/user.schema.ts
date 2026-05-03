import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// ─── Document type ────────────────────────────────────────────────────────────
// HydratedDocument gives you full Mongoose methods (save, toObject, etc.)
// plus all your typed fields.
export type UserDocument = HydratedDocument<User>;

export enum UserRole {
    ADMIN = 'admin',
    USER = 'user',
    SUPER_ADMIN = 'super_admin',
}
// ─── Schema ───────────────────────────────────────────────────────────────────
@Schema({ timestamps: true }) // adds createdAt & updatedAt automatically
export class User {
    @Prop({ required: true, unique: true, lowercase: true, trim: true })
    email!: string;

    @Prop({ required: true })
    password!: string; // always store hashed — never plaintext

    @Prop({ default: false })
    isVerified!: boolean;

    @Prop({ type: String, enum: UserRole, default: UserRole.USER })
    role!: UserRole;

    // 6-digit code sent to email
    @Prop({ type: String, default: null })
    verificationCode!: string | null;

    // The JWT token that wraps the code — expires so old links die
    @Prop({ type: String, default: null })
    verificationToken!: string | null;

    // When the code expires (we check this server-side too)
    @Prop({ type: Date, default: null })
    verificationExpires!: Date | null;

    @Prop({ type: String, default: null })
    refreshToken!: string | null; // stored hashed
}

export const UserSchema = SchemaFactory.createForClass(User);
