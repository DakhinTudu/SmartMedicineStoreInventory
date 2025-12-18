import apiClient from './client'

export interface Medicine {
  id: string
  barcode: string
  name: string
  batchNo: string
  manufacturer: string
  expiryDate: string
  purchaseDate: string
  supplier: string
  unitType: 'TABLET' | 'STRIP' | 'BOX'
  totalUnits: number
  unitPrice: number
  location: string
}

export interface MedicineCreate {
  barcode: string
  name: string
  batchNo: string
  manufacturer: string
  expiryDate: string
  purchaseDate: string
  supplier: string
  unitType: 'TABLET' | 'STRIP' | 'BOX'
  totalUnits: number
  unitPrice: number
  location: string
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export const medicinesApi = {
  getAll: async (page = 0, size = 20): Promise<PageResponse<Medicine>> => {
    const response = await apiClient.get<PageResponse<Medicine>>('/medicines', {
      params: { page, size },
    })
    return response.data
  },
  getById: async (id: string): Promise<Medicine> => {
    const response = await apiClient.get<Medicine>(`/medicines/${id}`)
    return response.data
  },
  getByBarcode: async (barcode: string): Promise<Medicine> => {
    const response = await apiClient.get<Medicine>(`/medicines/barcode/${barcode}`)
    return response.data
  },
  search: async (q: string, page = 0, size = 20): Promise<PageResponse<Medicine>> => {
    const response = await apiClient.get<PageResponse<Medicine>>('/medicines/search', {
      params: { q, page, size },
    })
    return response.data
  },
  create: async (data: MedicineCreate): Promise<Medicine> => {
    const response = await apiClient.post<Medicine>('/medicines', data)
    return response.data
  },
  update: async (id: string, data: MedicineCreate): Promise<Medicine> => {
    const response = await apiClient.put<Medicine>(`/medicines/${id}`, data)
    return response.data
  },
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/medicines/${id}`)
  },
  getExpiring: async (days = 30): Promise<Medicine[]> => {
    const response = await apiClient.get<Medicine[]>('/medicines/expiring', {
      params: { days },
    })
    return response.data
  },
  getLowStock: async (threshold = 5): Promise<Medicine[]> => {
    const response = await apiClient.get<Medicine[]>('/medicines/low-stock', {
      params: { threshold },
    })
    return response.data
  },
  getExpired: async (): Promise<Medicine[]> => {
    const response = await apiClient.get<Medicine[]>('/medicines/expired')
    return response.data
  },
  getWasted: async (): Promise<Medicine[]> => {
    const response = await apiClient.get<Medicine[]>('/medicines/wasted')
    return response.data
  },
}

