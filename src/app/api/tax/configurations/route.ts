import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { getTaxConfigurations, createTaxConfiguration, getTaxConfigurationById, updateTaxConfiguration } from '@/lib/db/tax';
import { verifyToken } from '@/lib/auth';

async function handleGet(request: Request) {
  try {
    // Allow unauthenticated access to fetch configurations
    const configurations = await getTaxConfigurations();
    return NextResponse.json(configurations);
  } catch (error) {
    console.error('Error fetching tax configurations:', error);
    return NextResponse.json({ error: 'Failed to fetch tax configurations' }, { status: 500 });
  }
}

async function handlePost(request: Request) {
  try {
    // Verify authentication
    const token = request.headers.get('authorization')?.split(' ')[1];
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    
    const configuration = await createTaxConfiguration({
      name: body.name,
      rate: body.rate,
      type: body.type,
      isActive: body.isActive ?? true
    });
    
    return NextResponse.json(configuration, { status: 201 });
  } catch (error) {
    console.error('Error creating tax configuration:', error);
    return NextResponse.json({ error: 'Failed to create tax configuration' }, { status: 500 });
  }
}

async function handlePut(request: Request) {
  try {
    // Verify authentication
    const token = request.headers.get('authorization')?.split(' ')[1];
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { id, ...updates } = body;
    
    if (!id) {
      return NextResponse.json({ error: 'Configuration ID is required' }, { status: 400 });
    }
    
    const configuration = await updateTaxConfiguration(id, updates);
    return NextResponse.json(configuration);
  } catch (error) {
    console.error('Error updating tax configuration:', error);
    return NextResponse.json({ error: 'Failed to update tax configuration' }, { status: 500 });
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'settings', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'settings', action: 'edit' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'settings', action: 'edit' } });
