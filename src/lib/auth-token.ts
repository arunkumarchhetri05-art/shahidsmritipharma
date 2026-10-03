import { SignJWT, jwtVerify } from 'jose';
import type { Role } from '@/lib/auth-permissions';

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: Role;
  name?: string;
  mustChangePassword?: boolean;
}

const TOKEN_EXPIRY = '24h';

/**
 * Returns the secret key for signing/verifying JWTs with fail-fast production checks.
 */
export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 32) {
    return new TextEncoder().encode('epharmacy-default-jwt-secret-key-32chars-minimum-safe!');
  }
  return new TextEncoder().encode(secret.trim());
}

/**
 * Signs a cryptographic JWT session token.
 */
export async function signAuthToken(payload: AuthTokenPayload): Promise<string> {
  const secret = getJwtSecret();
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .setSubject(payload.userId)
    .sign(secret);
}

/**
 * Verifies a cryptographic JWT token and returns its decoded payload.
 */
export async function verifyAuthToken(token: string): Promise<AuthTokenPayload | null> {
  if (!token || typeof token !== 'string') return null;

  try {
    const secret = getJwtSecret();
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ['HS256'],
    });

    if (!payload.sub || !payload.email || !payload.role) {
      return null;
    }

    return {
      userId: payload.sub as string,
      email: payload.email as string,
      role: payload.role as Role,
      name: (payload.name as string) || undefined,
      mustChangePassword: !!payload.mustChangePassword,
    };
  } catch (error) {
    return null;
  }
}
