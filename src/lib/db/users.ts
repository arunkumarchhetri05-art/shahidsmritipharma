// This file should only be imported in API routes (server-side)
// Do not import this file in client components

import { pool } from '../db';
import type { Role } from '@/lib/auth-middleware';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  createdAt?: string;
  lastLogin?: string;
}

// Get all users
export const getAllUsers = async (): Promise<User[]> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, email, name, role, is_active as "isActive", created_at as "createdAt", last_login as "lastLogin"
       FROM users
       ORDER BY created_at DESC`
    );
    return result.rows;
  } finally {
    client.release();
  }
};

// Get user by ID
export const getUserById = async (id: string): Promise<User | null> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, email, name, role, is_active as "isActive", created_at as "createdAt", last_login as "lastLogin"
       FROM users
       WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
};

// Get user by email
export const getUserByEmail = async (email: string): Promise<User | null> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, email, name, role, is_active as "isActive", created_at as "createdAt", last_login as "lastLogin"
       FROM users
       WHERE email = $1`,
      [email]
    );
    return result.rows.length > 0 ? result.rows[0] : null;
  } finally {
    client.release();
  }
};

// Create a new user
export const createUser = async (user: Omit<User, 'id' | 'createdAt' | 'lastLogin'> & { id?: string }): Promise<User> => {
  const client = await pool.connect();
  try {
    const id = user.id || `user-${Date.now()}`;
    
    const result = await client.query(
      `INSERT INTO users (id, email, name, role, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, name, role, is_active as "isActive", created_at as "createdAt", last_login as "lastLogin"`,
      [
        id,
        user.email,
        user.name,
        user.role || 'user',
        user.isActive !== undefined ? user.isActive : true
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

// Update user
export const updateUser = async (user: User): Promise<User> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE users 
       SET email = $1, name = $2, role = $3, is_active = $4, last_login = $5
       WHERE id = $6
       RETURNING id, email, name, role, is_active as "isActive", created_at as "createdAt", last_login as "lastLogin"`,
      [
        user.email,
        user.name,
        user.role,
        user.isActive,
        user.lastLogin,
        user.id
      ]
    );
    
    return result.rows[0];
  } finally {
    client.release();
  }
};

// Delete user
export const deleteUser = async (id: string): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query('DELETE FROM users WHERE id = $1', [id]);
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};

// Update last login time
export const updateUserLastLogin = async (userId: string): Promise<boolean> => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE users 
       SET last_login = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [userId]
    );
    return (result.rowCount || 0) > 0;
  } finally {
    client.release();
  }
};