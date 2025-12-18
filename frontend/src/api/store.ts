import apiClient from './client'

export interface Store {
  id: string
  name: string
  address: string
  gstNumber?: string
  upiId?: string
  receiverName?: string
  logoUrl?: string
  phone?: string
  email?: string
  primaryColor?: string
  secondaryColor?: string
  createdAt: string
}

export interface UpdateStoreRequest {
  name?: string
  address?: string
  gstNumber?: string
  upiId?: string
  receiverName?: string
  logoUrl?: string
  phone?: string
  email?: string
  primaryColor?: string
  secondaryColor?: string
}

export const storeApi = {
  getCurrent: async (): Promise<Store> => {
    const response = await apiClient.get<Store>('/stores/current')
    return response.data
  },
  update: async (data: UpdateStoreRequest): Promise<Store> => {
    const response = await apiClient.put<Store>('/stores/current', data)
    return response.data
  },
}

