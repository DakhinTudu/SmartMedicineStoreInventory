import apiClient from './client'

export interface Supplier {
  id: string
  name: string
  contactPerson?: string
  phone?: string
  email?: string
  address?: string
  gstNumber?: string
  createdAt: string
  totalPurchases: number
  totalPurchaseAmount: number
}

export interface SupplierRequest {
  name: string
  contactPerson?: string
  phone?: string
  email?: string
  address?: string
  gstNumber?: string
}

export interface PageResponse<T> {
  content: T
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export const suppliersApi = {
  getAll: async (page = 0, size = 20, search?: string): Promise<PageResponse<Supplier[]>> => {
    const params: any = { page, size }
    if (search) params.search = search
    const response = await apiClient.get<PageResponse<Supplier[]>>('/suppliers', { params })
    return response.data
  },
  getById: async (id: string): Promise<Supplier> => {
    const response = await apiClient.get<Supplier>(`/suppliers/${id}`)
    return response.data
  },
  create: async (data: SupplierRequest): Promise<Supplier> => {
    const response = await apiClient.post<Supplier>('/suppliers', data)
    return response.data
  },
  update: async (id: string, data: Partial<SupplierRequest>): Promise<Supplier> => {
    const response = await apiClient.put<Supplier>(`/suppliers/${id}`, data)
    return response.data
  },
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/suppliers/${id}`)
  },
}

