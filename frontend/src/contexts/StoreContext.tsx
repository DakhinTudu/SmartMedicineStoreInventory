import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Store, storeApi } from '../api/store'
import { useAuth } from './AuthContext'

interface StoreContextType {
  store: Store | null
  isLoading: boolean
  refetch: () => void
}

const StoreContext = createContext<StoreContextType | undefined>(undefined)

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth()
  const [store, setStore] = useState<Store | null>(null)

  const { data, isLoading, refetch: queryRefetch } = useQuery<Store | null>({
    queryKey: ['store', 'current'],
    queryFn: async () => {
      try {
        return await storeApi.getCurrent()
      } catch (err: any) {
        // If 401 or 403, user might not be authenticated yet - that's ok
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          return null
        }
        // For other errors, return null but log
        if (err?.response?.status !== 401 && err?.response?.status !== 403) {
          console.warn('Failed to fetch store data:', err)
        }
        return null
      }
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    retry: (failureCount, error: any) => {
      // Don't retry on auth errors
      if (error?.response?.status === 401 || error?.response?.status === 403) {
        return false
      }
      return failureCount < 1
    },
  })

  useEffect(() => {
    if (data) {
      setStore(data)
      // Apply store colors to document root
      if (data.primaryColor || data.secondaryColor) {
        const root = document.documentElement
        if (data.primaryColor) {
          root.style.setProperty('--store-primary', data.primaryColor)
        }
        if (data.secondaryColor) {
          root.style.setProperty('--store-secondary', data.secondaryColor)
        }
      }
    } else {
      setStore(null)
    }
  }, [data])

  const refetch = () => {
    queryRefetch()
  }

  return (
    <StoreContext.Provider value={{ store, isLoading, refetch }}>
      {children}
    </StoreContext.Provider>
  )
}

export const useStore = () => {
  const context = useContext(StoreContext)
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider')
  }
  return context
}

