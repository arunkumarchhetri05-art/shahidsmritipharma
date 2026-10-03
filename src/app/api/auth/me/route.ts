import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth-middleware';
import { pool } from '@/lib/db';

export async function GET(request: Request) {
  const authResult = await authenticateRequest(request);
  if ('status' in authResult) {
    return authResult;
  }

  const { user } = authResult;

  const client = await pool.connect();
  try {
    const res = await client.query(
      `SELECT id, email, name, role, is_active, must_change_password, last_login, created_at
       FROM public.users
       WHERE id = $1`,
      [user.id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'UserNotFound' }, { status: 404 });
    }

    const row = res.rows[0];
    return NextResponse.json({
      success: true,
      user: {
        id: row.id,
        email: row.email,
        name: row.name,
        role: row.role,
        isActive: row.is_active,
        mustChangePassword: !!row.must_change_password,
        lastLogin: row.last_login,
        createdAt: row.created_at,
      },
    });
  } finally {
    client.release();
  }
}
