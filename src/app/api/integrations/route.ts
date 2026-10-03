import { withAuth } from '@/lib/auth-middleware';
import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { getApiIntegrations, getApiIntegrationById, createApiIntegration, updateApiIntegration, deleteApiIntegration, executeApiCall } from '@/lib/api/integration-manager';

// GET /api/integrations - Get all API integrations
async function handleGet() {
  try {
    const integrations = await getApiIntegrations();
    return NextResponse.json(integrations);
  } catch (error) {
    console.error('Error fetching API integrations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch API integrations' }, 
      { status: 500 }
    );
  }
}

// POST /api/integrations - Create a new API integration
async function handlePost(request: Request) {
  try {
    const body = await request.json();
    
    const integration = await createApiIntegration({
      name: body.name,
      endpoint: body.endpoint,
      method: body.method,
      headers: body.headers || {},
      authType: body.authType || 'none',
      authValue: body.authValue || '',
      isActive: body.isActive !== undefined ? body.isActive : true
    });
    
    return NextResponse.json(integration, { status: 201 });
  } catch (error) {
    console.error('Error creating API integration:', error);
    return NextResponse.json(
      { error: 'Failed to create API integration' }, 
      { status: 500 }
    );
  }
}

// PUT /api/integrations/:id - Update an API integration
async function handlePut(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    
    if (!id) {
      return NextResponse.json(
        { error: 'Integration ID is required' }, 
        { status: 400 }
      );
    }
    
    const body = await request.json();
    
    const integration = await updateApiIntegration(id, {
      name: body.name,
      endpoint: body.endpoint,
      method: body.method,
      headers: body.headers,
      authType: body.authType,
      authValue: body.authValue,
      isActive: body.isActive
    });
    
    if (!integration) {
      return NextResponse.json(
        { error: 'API integration not found' }, 
        { status: 404 }
      );
    }
    
    return NextResponse.json(integration);
  } catch (error) {
    console.error('Error updating API integration:', error);
    return NextResponse.json(
      { error: 'Failed to update API integration' }, 
      { status: 500 }
    );
  }
}

// DELETE /api/integrations/:id - Delete an API integration
async function handleDelete(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split('/').pop();
    
    if (!id) {
      return NextResponse.json(
        { error: 'Integration ID is required' }, 
        { status: 400 }
      );
    }
    
    const deleted = await deleteApiIntegration(id);
    
    if (!deleted) {
      return NextResponse.json(
        { error: 'API integration not found' }, 
        { status: 404 }
      );
    }
    
    return NextResponse.json({ message: 'API integration deleted successfully' });
  } catch (error) {
    console.error('Error deleting API integration:', error);
    return NextResponse.json(
      { error: 'Failed to delete API integration' }, 
      { status: 500 }
    );
  }
}

// POST /api/integrations/:id/execute - Execute an API call
async function handlePatch(request: Request) {
  try {
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/');
    const id = pathParts[pathParts.length - 2]; // Get the ID before /execute
    
    if (!id) {
      return NextResponse.json(
        { error: 'Integration ID is required' }, 
        { status: 400 }
      );
    }
    
    const body = await request.json();
    
    const result = await executeApiCall(id, body.data);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error executing API call:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to execute API call' }, 
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGet as any, { permission: { module: 'settings', action: 'view' } });
export const POST = withAuth(handlePost as any, { permission: { module: 'settings', action: 'edit' } });
export const PUT = withAuth(handlePut as any, { permission: { module: 'settings', action: 'edit' } });
export const DELETE = withAuth(handleDelete as any, { permission: { module: 'settings', action: 'delete' } });
export const PATCH = withAuth(handlePatch as any, { permission: { module: 'settings', action: 'edit' } });
