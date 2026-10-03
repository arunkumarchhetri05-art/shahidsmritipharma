import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { getAllUsers, getUserById, getUserByEmail, createUser, updateUser, deleteUser } from '@/lib/db/users';

// GET /api/users - Get all users or a specific user
async function handleGet(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('id');
  const email = searchParams.get('email');
  
  try {
    if (userId) {
      const user = await getUserById(userId);
      if (user) {
        return NextResponse.json(user);
      } else {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }
    } else if (email) {
      const user = await getUserByEmail(email);
      if (user) {
        return NextResponse.json(user);
      } else {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }
    } else {
      const users = await getAllUsers();
      return NextResponse.json(users);
    }
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' }, 
      { status: 500 }
    );
  }
}

// POST /api/users - Create a new user
async function handlePost(request: Request) {
  try {
    const userData = await request.json();
    const user = await createUser(userData);
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'Failed to create user' }, 
      { status: 500 }
    );
  }
}

// PUT /api/users - Update a user
async function handlePut(request: Request) {
  try {
    const userData = await request.json();
    const user = await updateUser(userData);
    return NextResponse.json(user);
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'Failed to update user' }, 
      { status: 500 }
    );
  }
}

// DELETE /api/users - Delete a user
async function handleDelete(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('id');
  
  if (!userId) {
    return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
  }
  
  try {
    const result = await deleteUser(userId);
    if (result) {
      return NextResponse.json({ message: 'User deleted successfully' });
    } else {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json(
      { error: 'Failed to delete user' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'users', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'users', action: 'create' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'users', action: 'edit' } });
export const DELETE = withAuth(handleDelete as any, { permission: { module: 'users', action: 'delete' } });
