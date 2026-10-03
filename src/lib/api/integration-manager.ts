import { pool } from '@/lib/db';

export interface ApiIntegration {
  id: string;
  name: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers: Record<string, string>;
  authType: 'none' | 'basic' | 'bearer' | 'apiKey';
  authValue: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiLog {
  id: string;
  integrationId: string;
  request: string;
  response: string;
  status: number;
  createdAt: Date;
}

// Get all API integrations
export async function getApiIntegrations(): Promise<ApiIntegration[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, endpoint, method, headers, auth_type as "authType", 
              auth_value as "authValue", is_active as "isActive", 
              created_at as "createdAt", updated_at as "updatedAt"
       FROM api_integrations 
       ORDER BY created_at DESC`
    );
    return result.rows.map(row => ({
      ...row,
      headers: row.headers ? JSON.parse(row.headers) : {},
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    }));
  } finally {
    client.release();
  }
}

// Get a specific API integration by ID
export async function getApiIntegrationById(id: string): Promise<ApiIntegration | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, name, endpoint, method, headers, auth_type as "authType", 
              auth_value as "authValue", is_active as "isActive", 
              created_at as "createdAt", updated_at as "updatedAt"
       FROM api_integrations 
       WHERE id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      headers: row.headers ? JSON.parse(row.headers) : {},
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Create a new API integration
export async function createApiIntegration(integration: Omit<ApiIntegration, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiIntegration> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO api_integrations (name, endpoint, method, headers, auth_type, auth_value, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, endpoint, method, headers, auth_type as "authType", 
                auth_value as "authValue", is_active as "isActive", 
                created_at as "createdAt", updated_at as "updatedAt"`,
      [
        integration.name,
        integration.endpoint,
        integration.method,
        JSON.stringify(integration.headers),
        integration.authType,
        integration.authValue,
        integration.isActive
      ]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      headers: row.headers ? JSON.parse(row.headers) : {},
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Update an existing API integration
export async function updateApiIntegration(id: string, integration: Partial<Omit<ApiIntegration, 'id' | 'createdAt' | 'updatedAt'>>): Promise<ApiIntegration | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `UPDATE api_integrations 
       SET name = COALESCE($1, name),
           endpoint = COALESCE($2, endpoint),
           method = COALESCE($3, method),
           headers = COALESCE($4, headers),
           auth_type = COALESCE($5, auth_type),
           auth_value = COALESCE($6, auth_value),
           is_active = COALESCE($7, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING id, name, endpoint, method, headers, auth_type as "authType", 
                auth_value as "authValue", is_active as "isActive", 
                created_at as "createdAt", updated_at as "updatedAt"`,
      [
        integration.name,
        integration.endpoint,
        integration.method,
        integration.headers ? JSON.stringify(integration.headers) : undefined,
        integration.authType,
        integration.authValue,
        integration.isActive,
        id
      ]
    );
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    return {
      ...row,
      headers: row.headers ? JSON.parse(row.headers) : {},
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt)
    };
  } finally {
    client.release();
  }
}

// Delete an API integration
export async function deleteApiIntegration(id: string): Promise<boolean> {
  const client = await pool.connect();
  try {
    const result = await client.query('DELETE FROM api_integrations WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  } finally {
    client.release();
  }
}

// Log API request/response
export async function logApiCall(integrationId: string, request: string, response: string, status: number): Promise<ApiLog> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO api_logs (integration_id, request, response, status)
       VALUES ($1, $2, $3, $4)
       RETURNING id, integration_id as "integrationId", request, response, status, created_at as "createdAt"`,
      [integrationId, request, response, status]
    );
    
    const row = result.rows[0];
    return {
      ...row,
      createdAt: new Date(row.createdAt)
    };
  } finally {
    client.release();
  }
}

// Get API logs for an integration
export async function getApiLogs(integrationId: string, limit: number = 50): Promise<ApiLog[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, integration_id as "integrationId", request, response, status, created_at as "createdAt"
       FROM api_logs 
       WHERE integration_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [integrationId, limit]
    );
    
    return result.rows.map(row => ({
      ...row,
      createdAt: new Date(row.createdAt)
    }));
  } finally {
    client.release();
  }
}

// Execute an API call
export async function executeApiCall(integrationId: string, data?: any): Promise<{ response: any; status: number }> {
  const integration = await getApiIntegrationById(integrationId);
  if (!integration) {
    throw new Error('API integration not found');
  }
  
  if (!integration.isActive) {
    throw new Error('API integration is not active');
  }
  
  // Prepare headers
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...integration.headers
  };
  
  // Add authentication
  switch (integration.authType) {
    case 'basic':
      headers['Authorization'] = `Basic ${integration.authValue}`;
      break;
    case 'bearer':
      headers['Authorization'] = `Bearer ${integration.authValue}`;
      break;
    case 'apiKey':
      headers['X-API-Key'] = integration.authValue;
      break;
  }
  
  // Prepare request options
  const options: RequestInit = {
    method: integration.method,
    headers
  };
  
  // Add body for POST/PUT requests
  if ((integration.method === 'POST' || integration.method === 'PUT') && data) {
    options.body = JSON.stringify(data);
  }
  
  try {
    // Make the API call
    const response = await fetch(integration.endpoint, options);
    const responseData = await response.json();
    
    // Log the API call
    await logApiCall(
      integrationId,
      JSON.stringify({ method: integration.method, url: integration.endpoint, headers, body: options.body }),
      JSON.stringify(responseData),
      response.status
    );
    
    return {
      response: responseData,
      status: response.status
    };
  } catch (error) {
    // Log the error
    await logApiCall(
      integrationId,
      JSON.stringify({ method: integration.method, url: integration.endpoint, headers, body: options.body }),
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      500
    );
    
    throw error;
  }
}