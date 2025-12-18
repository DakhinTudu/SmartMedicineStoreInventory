import apiClient from './client'

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  storeName: string
  address: string
  gstNumber?: string
  adminUsername: string
  adminPassword: string
}

export interface AuthResponse {
  token: string
  refreshToken: string
  userId: string
  storeId: string
  username: string
  role: string
  storeName: string
}

export const authApi = {
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/login', data)
    return response.data
  },
  register: async (data: RegisterRequest): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/stores/register', data)
    return response.data
  },
}

