export interface JwtPayload {
    sub: string;
    email: string;
    iat?: number;
    exp?: number;
}

export interface AuthenticatedUser {
    _id: string;
    email: string;
    isVerified: boolean;
}

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export interface SignupResponse {
    message: string;
    email: string;
}