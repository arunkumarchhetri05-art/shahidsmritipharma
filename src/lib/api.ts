// Client-side API service
const API_BASE_URL = '/api';

export const api = {
  // Medicines
  getMedicines: async () => {
    const response = await fetch(`${API_BASE_URL}/medicines`);
    if (!response.ok) {
      throw new Error('Failed to fetch medicines');
    }
    return response.json();
  },

  createMedicine: async (medicine: any) => {
    const response = await fetch(`${API_BASE_URL}/medicines`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(medicine),
    });
    if (!response.ok) {
      throw new Error('Failed to create medicine');
    }
    return response.json();
  },

  updateMedicine: async (medicine: any) => {
    const response = await fetch(`${API_BASE_URL}/medicines?id=${medicine.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(medicine),
    });
    if (!response.ok) {
      throw new Error('Failed to update medicine');
    }
    return response.json();
  },

  deleteMedicine: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/medicines?id=${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error('Failed to delete medicine');
    }
    return response.json();
  },

  updateStock: async (medicineId: string, newStock: number, reason?: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/medicines/stock`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ medicineId, newStock, reason }),
      });
      
      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        console.warn(`Stock update failed for medicine ${medicineId}: ${response.status}`, errJson);
        return { success: false, error: errJson.error || `Status: ${response.status}`, code: errJson.code };
      }
      
      return { success: true, data: await response.json() };
    } catch (error) {
      console.warn(`Stock update error for medicine ${medicineId}:`, error);
      return { success: false, error: error instanceof Error ? error.message : 'Network error' };
    }
  },

  // Sales
  getSales: async () => {
    const response = await fetch(`${API_BASE_URL}/sales`);
    if (!response.ok) {
      throw new Error('Failed to fetch sales');
    }
    return response.json();
  },

  createSale: async (sale: any) => {
    const response = await fetch(`${API_BASE_URL}/sales`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(sale),
    });
    if (!response.ok) {
      throw new Error('Failed to create sale');
    }
    return response.json();
  },

  // Company Info
  getCompanyInfo: async () => {
    const response = await fetch(`${API_BASE_URL}/company`);
    if (!response.ok) {
      throw new Error('Failed to fetch company info');
    }
    return response.json();
  },

  updateCompanyInfo: async (companyInfo: any) => {
    const response = await fetch(`${API_BASE_URL}/company`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(companyInfo),
    });
    if (!response.ok) {
      throw new Error('Failed to update company info');
    }
    return response.json();
  },
};