import apiClient from './client'

export interface PurchaseItem {
  medicineId: string
  quantity: number
  unitPrice: number
  subtotal?: number
}

export interface Purchase {
  id: string
  supplierId: string
  supplierName: string
  purchaseNumber: string
  purchaseDate: string
  totalAmount: number
  paymentStatus: string
  notes?: string
  createdAt: string
  createdById: string
  createdByUsername: string
  items: PurchaseItem[]
}

export interface PurchaseRequest {
  supplierId: string
  purchaseNumber?: string
  purchaseDate: string
  paymentStatus?: string
  notes?: string
  items: PurchaseItem[]
}

export interface PageResponse<T> {
  content: T
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export const purchasesApi = {
  getAll: async (page = 0, size = 20, startDate?: string, endDate?: string): Promise<PageResponse<Purchase[]>> => {
    const params: any = { page, size }
    if (startDate) params.startDate = startDate
    if (endDate) params.endDate = endDate
    const response = await apiClient.get<PageResponse<Purchase[]>>('/purchases', { params })
    return response.data
  },
  getById: async (id: string): Promise<Purchase> => {
    const response = await apiClient.get<Purchase>(`/purchases/${id}`)
    return response.data
  },
  create: async (data: PurchaseRequest): Promise<Purchase> => {
    const response = await apiClient.post<Purchase>('/purchases', data)
    return response.data
  },
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/purchases/${id}`)
  },
}

