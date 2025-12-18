import apiClient from './client'

export interface Customer {
  id: string
  name: string
  phone?: string
  email?: string
  address?: string
  createdAt: string
  totalPurchases: number
  totalSpent: number
}

export interface CustomerRequest {
  name: string
  phone?: string
  email?: string
  address?: string
}

export interface PageResponse<T> {
  content: T
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export const customersApi = {
  getAll: async (page = 0, size = 20, search?: string): Promise<PageResponse<Customer[]>> => {
    const params: any = { page, size }
    if (search) params.search = search
    const response = await apiClient.get<PageResponse<Customer[]>>('/customers', { params })
    return response.data
  },
  getById: async (id: string): Promise<Customer> => {
    const response = await apiClient.get<Customer>(`/customers/${id}`)
    return response.data
  },
  create: async (data: CustomerRequest): Promise<Customer> => {
    const response = await apiClient.post<Customer>('/customers', data)
    return response.data
  },
  update: async (id: string, data: Partial<CustomerRequest>): Promise<Customer> => {
    const response = await apiClient.put<Customer>(`/customers/${id}`, data)
    return response.data
  },
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/customers/${id}`)
  },
}

