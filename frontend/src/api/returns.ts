import apiClient from './client'

export interface ReturnItem {
  medicineId: string
  quantity: number
  unitPrice: number
  subtotal?: number
}

export interface Return {
  id: string
  billId?: string
  billNumber?: string
  returnNumber: string
  returnDate: string
  totalAmount: number
  reason?: string
  createdById: string
  createdByUsername: string
  items: ReturnItem[]
}

export interface ReturnRequest {
  billId?: string
  returnNumber?: string
  reason?: string
  items: ReturnItem[]
}

export interface PageResponse<T> {
  content: T
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export const returnsApi = {
  getAll: async (page = 0, size = 20, startDate?: string, endDate?: string): Promise<PageResponse<Return[]>> => {
    const params: any = { page, size }
    if (startDate) params.startDate = startDate
    if (endDate) params.endDate = endDate
    const response = await apiClient.get<PageResponse<Return[]>>('/returns', { params })
    return response.data
  },
  getById: async (id: string): Promise<Return> => {
    const response = await apiClient.get<Return>(`/returns/${id}`)
    return response.data
  },
  create: async (data: ReturnRequest): Promise<Return> => {
    const response = await apiClient.post<Return>('/returns', data)
    return response.data
  },
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/returns/${id}`)
  },
}

