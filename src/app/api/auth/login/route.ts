import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { pool } from '@/lib/db';
import { signAuthToken } from '@/lib/auth-token';
import { checkRateLimit, resetRateLimit } from '@/lib/rate-limiter';

export async function POST(request: Request) {
  try {
    // 1. IP Rate Limiting (10 attempts per minute per IP)
    const forwardedFor = request.headers.get('x-forwarded-for');
    const clientIp = forwardedFor ? forwardedFor.split(',')[0].trim() : '127.0.0.1';
    
    const rateLimitCheck = checkRateLimit(`login-ip-${clientIp}`, 10, 60);
    if (!rateLimitCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'TooManyRequests',
          message: `Too many login attempts. Please wait ${rateLimitCheck.retryAfterSeconds} seconds before trying again.`,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateLimitCheck.retryAfterSeconds || 60),
          },
        }
      );
    }

    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'ValidationError', message: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const client = await pool.connect();
    try {
      // 2. Fetch User Record
      const userRes = await client.query(
        `SELECT id, email, name, role, is_active, password_hash, must_change_password, failed_login_attempts, locked_until
         FROM public.users
         WHERE LOWER(email) = LOWER($1)`,
        [email.trim()]
      );

      if (userRes.rows.length === 0) {
        return NextResponse.json(
          { success: false, error: 'Unauthorized', message: 'Invalid email or password.' },
          { status: 401 }
        );
      }

      const user = userRes.rows[0];

      // 3. Check Active Status
      if (!user.is_active) {
        return NextResponse.json(
          { success: false, error: 'AccountDisabled', message: 'This user account has been deactivated.' },
          { status: 403 }
        );
      }

      // 4. Check Account Lockout
      if (user.locked_until && new Date(user.locked_until) > new Date()) {
        const remainingMinutes = Math.max(1, Math.ceil((new Date(user.locked_until).getTime() - Date.now()) / 60000));
        return NextResponse.json(
          {
            success: false,
            error: 'AccountLocked',
            message: `Account is temporarily locked due to consecutive failed attempts. Please try again in ${remainingMinutes} minute(s).`,
          },
          { status: 401 }
        );
      }

      // 5. Verify Password
      if (!user.password_hash) {
        return NextResponse.json(
          { success: false, error: 'Unauthorized', message: 'Credentials not configured. Please contact administrator.' },
          { status: 401 }
        );
      }

      const passwordValid = await bcrypt.compare(password, user.password_hash);
      if (!passwordValid) {
        const newFailedAttempts = (user.failed_login_attempts || 0) + 1;
        let lockUntilSql = 'NULL';
        let lockMessage = 'Invalid email or password.';

        if (newFailedAttempts >= 5) {
          await client.query(
            `UPDATE public.users 
             SET failed_login_attempts = $1, locked_until = NOW() + INTERVAL '15 minutes'
             WHERE id = $2`,
            [newFailedAttempts, user.id]
          );
          lockMessage = 'Account has been locked for 15 minutes due to 5 consecutive failed login attempts.';
        } else {
          await client.query(
            `UPDATE public.users 
             SET failed_login_attempts = $1
             WHERE id = $2`,
            [newFailedAttempts, user.id]
          );
        }

        return NextResponse.json(
          { success: false, error: 'Unauthorized', message: lockMessage },
          { status: 401 }
        );
      }

      // 6. Successful Login: Reset Failures & Update Last Login
      await client.query(
        `UPDATE public.users
         SET failed_login_attempts = 0, locked_until = NULL, last_login = NOW()
         WHERE id = $1`,
        [user.id]
      );

      resetRateLimit(`login-ip-${clientIp}`);

      // 7. Issue Signed JWT Session Token
      const token = await signAuthToken({
        userId: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        mustChangePassword: !!user.must_change_password,
      });

      const response = NextResponse.json({
        success: true,
        message: 'Authentication successful.',
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          mustChangePassword: !!user.must_change_password,
        },
      });

      // 8. Set HttpOnly Cookie
      response.cookies.set({
        name: 'auth_token',
        value: token,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 86400, // 24 hours
      });

      return response;
    } finally {
      client.release();
    }
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'InternalError', message: 'An unexpected authentication error occurred.' },
      { status: 500 }
    );
  }
}
