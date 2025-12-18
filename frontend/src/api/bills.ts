import apiClient from './client'

export interface BillItem {
  medicineId: string
  quantity: number
  unitPrice?: number
  subtotal?: number
}

export interface CreateBillRequest {
  items: BillItem[]
  customerId?: string
  paymentMode?: string
  notes?: string
}

export interface BillItemResponse {
  id: string
  medicineId: string
  medicineName: string
  barcode: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface Bill {
  id: string
  billNumber: string
  createdAt: string
  totalAmount: number
  createdBy: string
  customerId?: string
  customerName?: string
  paymentMode?: string
  notes?: string
  items: BillItemResponse[]
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export const billsApi = {
  create: async (data: CreateBillRequest): Promise<Bill> => {
    const response = await apiClient.post<Bill>('/bills', data)
    return response.data
  },
  getById: async (id: string): Promise<Bill> => {
    const response = await apiClient.get<Bill>(`/bills/${id}`)
    return response.data
  },
  getAll: async (page = 0, size = 20): Promise<PageResponse<Bill>> => {
    const response = await apiClient.get<PageResponse<Bill>>('/bills', {
      params: { page, size },
    })
    return response.data
  },
  downloadPdf: async (id: string): Promise<Blob> => {
    const response = await apiClient.get(`/bills/${id}/pdf`, {
      responseType: 'blob',
    })
    return response.data
  },
}

