import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../../users/schemas/user.schema';
import { AuthenticatedUser, JwtPayload } from '../../types';
// ─── The shape of data we PUT inside every JWT ───────────────────────────────

// ─── The JWT Strategy ─────────────────────────────────────────────────────────
// Passport calls validate() automatically after it verifies the token signature.
// Whatever you return here gets attached to req.user.
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
    constructor(
        configService: ConfigService,
        @InjectModel(User.name) private userModel: Model<UserDocument>,
    ) {
        super({
            // Extract the Bearer token from the Authorization header
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            // Reject expired tokens
            ignoreExpiration: false,
            // Read the secret from env — never hardcode this
            secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
        });
    }

    async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
        const user = await this.userModel
            .findById(payload.sub)
            .select('email isVerified')
            .lean() // lean() returns a plain object — faster, no Mongoose overhead
            .exec();

        if (!user) {
            throw new UnauthorizedException('User no longer exists');
        }

        // Return only what controllers need — not the whole DB document
        return {
            _id: user._id.toString(),
            email: user.email,
            isVerified: user.isVerified,
        };
    }
}