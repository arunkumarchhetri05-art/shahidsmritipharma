import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { pool } from '@/lib/db';
import { authenticateRequest } from '@/lib/auth-middleware';
import { signAuthToken } from '@/lib/auth-token';

export async function POST(request: Request) {
  const authResult = await authenticateRequest(request);
  if ('status' in authResult) {
    return authResult;
  }

  const { user } = authResult;

  try {
    const body = await request.json();
    const { currentPassword, newPassword } = body;

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'ValidationError', message: 'Current password and new password are required.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { success: false, error: 'ValidationError', message: 'New password must be at least 8 characters long.' },
        { status: 400 }
      );
    }

    const client = await pool.connect();
    try {
      const userRes = await client.query(
        `SELECT id, email, name, role, password_hash FROM public.users WHERE id = $1`,
        [user.id]
      );

      if (userRes.rows.length === 0) {
        return NextResponse.json({ success: false, error: 'UserNotFound' }, { status: 404 });
      }

      const dbUser = userRes.rows[0];

      // If user already has a password, verify current password
      if (dbUser.password_hash) {
        const matches = await bcrypt.compare(currentPassword, dbUser.password_hash);
        if (!matches) {
          return NextResponse.json(
            { success: false, error: 'Unauthorized', message: 'Current password is incorrect.' },
            { status: 401 }
          );
        }
      }

      const salt = bcrypt.genSaltSync(12);
      const newPasswordHash = bcrypt.hashSync(newPassword, salt);

      await client.query(
        `UPDATE public.users
         SET password_hash = $1, must_change_password = false, failed_login_attempts = 0, locked_until = NULL
         WHERE id = $2`,
        [newPasswordHash, user.id]
      );

      // Re-issue JWT session with mustChangePassword = false
      const updatedToken = await signAuthToken({
        userId: dbUser.id,
        email: dbUser.email,
        role: dbUser.role,
        name: dbUser.name,
        mustChangePassword: false,
      });

      const response = NextResponse.json({
        success: true,
        message: 'Password successfully updated.',
        mustChangePassword: false,
      });

      response.cookies.set({
        name: 'auth_token',
        value: updatedToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 86400,
      });

      return response;
    } finally {
      client.release();
    }
  } catch (error: any) {
    console.error('Change password error:', error);
    return NextResponse.json(
      { success: false, error: 'InternalError', message: 'Failed to update password.' },
      { status: 500 }
    );
  }
}
