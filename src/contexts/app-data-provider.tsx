"use client";

import React, { createContext, useEffect, useState } from 'react';
import type { Medicine, Sale, CompanyInfo } from '@/lib/types';
import { api } from '@/lib/api';

interface AppDataContextType {
  inventory: Medicine[];
  setInventory: (value: Medicine[] | ((val: Medicine[]) => Medicine[])) => void;
  sales: Sale[];
  updateStock: (medicineId: string, newStock: number, reason?: string) => Promise<void>;
  addSale: (sale: Omit<Sale, 'id'> & { id?: string } | any) => Promise<void>;
  addMedicine: (medicine: Medicine) => Promise<void>;
  updateMedicine: (medicine: Medicine) => Promise<void>;
  deleteMedicine: (id: string) => Promise<void>;
  companyInfo: CompanyInfo;
  updateCompanyInfo: (info: CompanyInfo) => Promise<void>;
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  patientTypes: string[];
  addPatientType: (type: string) => void;
}

export const AppDataContext = createContext<AppDataContextType | undefined>(undefined);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [inventory, setInventory] = useState<Medicine[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [companyInfo, setCompanyInfo] = useState<CompanyInfo>({
    name: 'Shahid Smriti Ayurveda Hospital Pvt. Ltd.',
    logo: '/logo.png',
    pan: '605964428',
    address: 'Balaju, Kathmandu, Nepal',
    currency: 'Rs',
    registrationNumber: 'SSAH-2081/82',
    fiscalYearStart: '2024-07-16',
  });
  const [patientTypes, setPatientTypes] = useState<string[]>([
    'Retail / Walk-in Patient',
    'Prescription Patient',
    'Ayurvedic Doctor Reference',
    'Chronic / Regular Care',
    'Wholesale Buyer'
  ]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load all data
  const loadData = async (silent = false) => {
    try {
      if (!silent && initialLoading) {
        setLoading(true);
      }
      const [medicines, salesData, companyData] = await Promise.all([
        api.getMedicines().catch(() => []),
        api.getSales().catch(() => []),
        api.getCompanyInfo().catch(() => null)
      ]);

      setInventory(medicines || []);
      setSales(salesData || []);
      if (companyData) {
        setCompanyInfo(companyData);
      }
    } catch (err) {
      console.error('Error loading data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setInitialLoading(false);
      setLoading(false);
    }
  };

  // Initialize data on mount
  useEffect(() => {
    loadData();
  }, []);

  const handleAddPatientType = (type: string) => {
    if (!patientTypes.includes(type)) {
      setPatientTypes(prev => [...prev, type]);
    }
  };

  const handleUpdateStock = async (medicineId: string, newStock: number, reason?: string) => {
    try {
      const res = await api.updateStock(medicineId, newStock, reason);
      if (res && (res as any).success === false) {
        throw new Error((res as any).error || 'Failed to update stock');
      }
      setInventory(prevInventory =>
        prevInventory.map(med =>
          med.id === medicineId ? { ...med, stock: newStock } : med
        )
      );
    } catch (err) {
      console.error('Error updating stock:', err);
      setError(err instanceof Error ? err.message : 'Failed to update stock');
      throw err;
    }
  };

  const handleAddSale = async (sale: Omit<Sale, 'id'> & { id?: string } | any) => {
    try {
      // First update local inventory state to avoid race conditions
      const updatedInventory = [...inventory];
      
      // Calculate new stock levels for all items
      for (const item of sale.items) {
        const medIndex = updatedInventory.findIndex(med => med.id === item.medicineId);
        if (medIndex >= 0) {
          const delta = sale.isSalesReturn ? item.quantity : -item.quantity;
          updatedInventory[medIndex] = {
            ...updatedInventory[medIndex],
            stock: Math.max(0, updatedInventory[medIndex].stock + delta)
          };
        }
      }
      
      // Update local state first
      setInventory(updatedInventory);
      
      // Create the sale record (server transaction handles stock deduction automatically)
      const newSale = await api.createSale(sale);
      // Ensure we keep the items in local state even if server returns sale without items
      setSales(prevSales => [{ ...newSale, items: sale.items }, ...prevSales]);
    } catch (err) {
      console.error('Error adding sale:', err);
      setError(err instanceof Error ? err.message : 'Failed to add sale');
      throw err;
    }
  };

  const handleAddMedicine = async (medicine: Medicine) => {
    try {
      const newMedicine = await api.createMedicine(medicine);
      setInventory(prevInventory => [newMedicine, ...prevInventory]);
    } catch (err) {
      console.error('Error adding medicine:', err);
      setError(err instanceof Error ? err.message : 'Failed to add medicine');
      throw err;
    }
  };

  const handleUpdateMedicine = async (medicine: Medicine) => {
    try {
      const updatedMedicine = await api.updateMedicine(medicine);
      setInventory(prevInventory =>
        prevInventory.map(med =>
          med.id === medicine.id ? updatedMedicine : med
        )
      );
    } catch (err) {
      console.error('Error updating medicine:', err);
      setError(err instanceof Error ? err.message : 'Failed to update medicine');
      throw err;
    }
  };

  const handleDeleteMedicine = async (medicineId: string) => {
    try {
      await api.deleteMedicine(medicineId);
      setInventory(prevInventory =>
        prevInventory.filter(med => med.id !== medicineId)
      );
    } catch (err) {
      console.error('Error deleting medicine:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete medicine');
      throw err;
    }
  };
  
  const handleUpdateCompanyInfo = async (info: CompanyInfo) => {
    try {
      const updatedInfo = await api.updateCompanyInfo(info);
      setCompanyInfo(updatedInfo);
    } catch (err) {
      console.error('Error updating company info:', err);
      setError(err instanceof Error ? err.message : 'Failed to update company info');
      throw err;
    }
  };

  const contextValue = {
    inventory,
    setInventory,
    sales,
    updateStock: handleUpdateStock,
    addSale: handleAddSale,
    addMedicine: handleAddMedicine,
    updateMedicine: handleUpdateMedicine,
    deleteMedicine: handleDeleteMedicine,
    companyInfo,
    updateCompanyInfo: handleUpdateCompanyInfo,
    loading,
    error,
    refreshData: loadData,
    patientTypes,
    addPatientType: handleAddPatientType
  };

  // Show loading state on initial app boot only
  if (initialLoading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  // Show error state
  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-500">Error</h2>
          <p className="text-red-300">{error}</p>
          <button 
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded"
            onClick={() => loadData()}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <AppDataContext.Provider value={contextValue}>
      {children}
    </AppDataContext.Provider>
  );
}