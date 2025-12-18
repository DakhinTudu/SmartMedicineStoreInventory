import { useState } from 'react'
import * as React from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import Layout from '../components/Layout'
import { useStore } from '../contexts/StoreContext'
import { storeApi, UpdateStoreRequest } from '../api/store'
import { useAuth } from '../contexts/AuthContext'

const StoreSettings = () => {
  const { store, isLoading, refetch } = useStore()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState<UpdateStoreRequest>({
    name: '',
    address: '',
    gstNumber: '',
    upiId: '',
    receiverName: '',
    logoUrl: '',
    phone: '',
    email: '',
    primaryColor: '#2563eb',
    secondaryColor: '#1e40af',
  })

  // Update form data when store loads
  React.useEffect(() => {
    if (store) {
      setFormData({
        name: store.name || '',
        address: store.address || '',
        gstNumber: store.gstNumber || '',
        upiId: store.upiId || '',
        receiverName: store.receiverName || '',
        logoUrl: store.logoUrl || '',
        phone: store.phone || '',
        email: store.email || '',
        primaryColor: store.primaryColor || '#2563eb',
        secondaryColor: store.secondaryColor || '#1e40af',
      })
    }
  }, [store])

  const updateStoreMutation = useMutation({
    mutationFn: (data: UpdateStoreRequest) => storeApi.update(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['store', 'current'] })
      refetch()
      alert('Store settings updated successfully!')
    },
    onError: (error: any) => {
      alert(`Error: ${error.response?.data?.message || 'Failed to update store settings'}`)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateStoreMutation.mutate(formData)
  }

  const handleChange = (field: keyof UpdateStoreRequest, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  if (isLoading) {
    return (
      <Layout>
        <div className="p-6">
          <div className="animate-pulse">Loading store settings...</div>
        </div>
      </Layout>
    )
  }

  if (!isAdminOrManager) {
    return (
      <Layout>
        <div className="p-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600">You don't have permission to access store settings.</p>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Store Settings</h1>
            <p className="mt-1 text-sm text-gray-600">Customize your store information and branding</p>
          </div>

          <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
            {/* Store Information */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Store Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Store Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    GST Number
                  </label>
                  <input
                    type="text"
                    value={formData.gstNumber || ''}
                    onChange={(e) => handleChange('gstNumber', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address *
                  </label>
                  <textarea
                    value={formData.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                    required
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone || ''}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    placeholder="+91-9876543210"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => handleChange('email', e.target.value)}
                    placeholder="info@store.com"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Payment Information */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">UPI ID</label>
                  <input
                    type="text"
                    value={formData.upiId || ''}
                    onChange={(e) => handleChange('upiId', e.target.value)}
                    placeholder="your-store@upi"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Receiver Name (for UPI QR)
                  </label>
                  <input
                    type="text"
                    value={formData.receiverName || ''}
                    onChange={(e) => handleChange('receiverName', e.target.value)}
                    placeholder="Store Name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Branding */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Branding</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Logo URL
                  </label>
                  <input
                    type="url"
                    value={formData.logoUrl || ''}
                    onChange={(e) => handleChange('logoUrl', e.target.value)}
                    placeholder="https://example.com/logo.png"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  {formData.logoUrl && (
                    <div className="mt-2">
                      <p className="text-xs text-gray-500 mb-1">Preview:</p>
                      <img
                        src={formData.logoUrl}
                        alt="Logo preview"
                        className="w-20 h-20 object-contain border border-gray-200 rounded-lg"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Primary Color
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={formData.primaryColor || '#2563eb'}
                        onChange={(e) => handleChange('primaryColor', e.target.value)}
                        className="w-16 h-10 border border-gray-300 rounded cursor-pointer"
                      />
                      <input
                        type="text"
                        value={formData.primaryColor || '#2563eb'}
                        onChange={(e) => handleChange('primaryColor', e.target.value)}
                        placeholder="#2563eb"
                        pattern="^#[0-9A-Fa-f]{6}$"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Secondary Color
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={formData.secondaryColor || '#1e40af'}
                        onChange={(e) => handleChange('secondaryColor', e.target.value)}
                        className="w-16 h-10 border border-gray-300 rounded cursor-pointer"
                      />
                      <input
                        type="text"
                        value={formData.secondaryColor || '#1e40af'}
                        onChange={(e) => handleChange('secondaryColor', e.target.value)}
                        placeholder="#1e40af"
                        pattern="^#[0-9A-Fa-f]{6}$"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">Color Preview:</p>
                  <div
                    className="h-12 rounded-lg flex items-center justify-center text-white font-semibold"
                    style={{
                      background: `linear-gradient(to right, ${formData.primaryColor || '#2563eb'}, ${formData.secondaryColor || '#1e40af'})`,
                    }}
                  >
                    {store?.name || 'Store Name'}
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={() => {
                  setFormData({
                    name: store?.name || '',
                    address: store?.address || '',
                    gstNumber: store?.gstNumber || '',
                    upiId: store?.upiId || '',
                    receiverName: store?.receiverName || '',
                    logoUrl: store?.logoUrl || '',
                    phone: store?.phone || '',
                    email: store?.email || '',
                    primaryColor: store?.primaryColor || '#2563eb',
                    secondaryColor: store?.secondaryColor || '#1e40af',
                  })
                }}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={updateStoreMutation.isPending}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {updateStoreMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  )
}

export default StoreSettings

