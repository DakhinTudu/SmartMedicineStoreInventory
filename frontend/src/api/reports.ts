import apiClient from './client'
import { Medicine, PageResponse } from './medicines'

export interface SalesReport {
  startDate: string
  endDate: string
  totalBills: number
  totalSales: number
  averageBillAmount: number
}

export interface DashboardStats {
  totalMedicines: number
  lowStockCount: number
  expiringSoonCount: number
  todaySales: number
  todayBills: number
  monthlySales: number
  expiringMedicines: Medicine[]
  lowStockMedicines: Medicine[]
}

export const reportsApi = {
  getSalesReport: async (startDate?: string, endDate?: string): Promise<SalesReport> => {
    const response = await apiClient.get<SalesReport>('/reports/sales', {
      params: { startDate, endDate },
    })
    return response.data
  },
  getDashboardStats: async (): Promise<DashboardStats> => {
    const response = await apiClient.get<DashboardStats>('/reports/dashboard')
    return response.data
  },
  getTopSelling: async (startDate?: string, endDate?: string, page = 0, size = 10): Promise<PageResponse<any[]>> => {
    const response = await apiClient.get<PageResponse<any[]>>('/reports/top-selling', {
      params: { startDate, endDate, page, size },
    })
    return response.data
  },
  getLeastSelling: async (startDate?: string, endDate?: string, page = 0, size = 10): Promise<PageResponse<any[]>> => {
    const response = await apiClient.get<PageResponse<any[]>>('/reports/least-selling', {
      params: { startDate, endDate, page, size },
    })
    return response.data
  },
  getExpired: async (page = 0, size = 20): Promise<PageResponse<Medicine>> => {
    const response = await apiClient.get<PageResponse<Medicine>>('/reports/expired', {
      params: { page, size },
    })
    return response.data
  },
  getWasted: async (page = 0, size = 20): Promise<PageResponse<Medicine>> => {
    const response = await apiClient.get<PageResponse<Medicine>>('/reports/wasted', {
      params: { page, size },
    })
    return response.data
  },
  getGstReport: async (startDate?: string, endDate?: string): Promise<any> => {
    const response = await apiClient.get('/reports/gst', {
      params: { startDate, endDate },
    })
    return response.data
  },
  getProfitLoss: async (startDate?: string, endDate?: string): Promise<any> => {
    const response = await apiClient.get('/reports/profit-loss', {
      params: { startDate, endDate },
    })
    return response.data
  },
  getStockValuation: async (): Promise<any> => {
    const response = await apiClient.get('/reports/stock-valuation')
    return response.data
  },
  getDayEnd: async (date?: string): Promise<any> => {
    const response = await apiClient.get('/reports/day-end', {
      params: { date },
    })
    return response.data
  },
}

