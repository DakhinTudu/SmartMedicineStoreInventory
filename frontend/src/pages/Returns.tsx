import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import Layout from '../components/Layout'
import { returnsApi, Return, ReturnRequest, ReturnItem } from '../api/returns'
import { billsApi } from '../api/bills'
import { medicinesApi } from '../api/medicines'
import { format } from 'date-fns'

const Returns = () => {
  const [page, setPage] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [viewingReturn, setViewingReturn] = useState<Return | null>(null)
  const [formData, setFormData] = useState<ReturnRequest>({
    billId: '',
    reason: '',
    items: [],
  })
  const [currentItem, setCurrentItem] = useState<ReturnItem>({
    medicineId: '',
    quantity: 1,
    unitPrice: 0,
  })
  const [billSearchTerm, setBillSearchTerm] = useState('')
  const queryClient = useQueryClient()
  const pageSize = 20

  const { data: returns, isLoading } = useQuery({
    queryKey: ['returns', page],
    queryFn: () => returnsApi.getAll(page, pageSize),
  })

  const { data: bills } = useQuery({
    queryKey: ['bills-search', billSearchTerm],
    queryFn: () => billsApi.getAll(0, 20),
    enabled: billSearchTerm.length > 0,
  })

  const { data: medicines } = useQuery({
    queryKey: ['medicines'],
    queryFn: () => medicinesApi.getAll(0, 1000),
  })

  const createMutation = useMutation({
    mutationFn: (data: ReturnRequest) => returnsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['returns'] })
      queryClient.invalidateQueries({ queryKey: ['medicines'] })
      setShowModal(false)
      resetForm()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: returnsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['returns'] })
      queryClient.invalidateQueries({ queryKey: ['medicines'] })
    },
  })

  const resetForm = () => {
    setFormData({ billId: '', reason: '', items: [] })
    setCurrentItem({ medicineId: '', quantity: 1, unitPrice: 0 })
    setBillSearchTerm('')
  }

  const handleAddItem = () => {
    if (!currentItem.medicineId || currentItem.quantity <= 0 || currentItem.unitPrice <= 0) {
      alert('Please fill all item fields')
      return
    }
    const subtotal = currentItem.quantity * currentItem.unitPrice
    setFormData({
      ...formData,
      items: [...formData.items, { ...currentItem, subtotal }],
    })
    setCurrentItem({ medicineId: '', quantity: 1, unitPrice: 0 })
  }

  const handleRemoveItem = (index: number) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index),
    })
  }

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this return? This will reverse stock changes.')) {
      deleteMutation.mutate(id)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (formData.items.length === 0) {
      alert('Please add at least one item')
      return
    }
    createMutation.mutate(formData)
  }

  const totalAmount = formData.items.reduce((sum, item) => sum + (item.subtotal || 0), 0)

  if (isLoading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Returns & Exchanges</h1>
              <p className="mt-1 text-sm text-gray-600">Handle medicine returns</p>
            </div>
            <button
              onClick={() => {
                resetForm()
                setShowModal(true)
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
            >
              + New Return
            </button>
          </div>

          {/* Table */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Return #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Bill Number
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Reason
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {returns?.content.map((returnItem) => (
                    <tr key={returnItem.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{returnItem.returnNumber}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm text-gray-600">{returnItem.billNumber || '-'}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm text-gray-600">
                          {format(new Date(returnItem.returnDate), 'dd MMM yyyy HH:mm')}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm font-semibold text-gray-900">
                          ₹{returnItem.totalAmount.toFixed(2)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm text-gray-600 max-w-xs truncate">
                          {returnItem.reason || '-'}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setViewingReturn(returnItem)}
                            className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                          >
                            View
                          </button>
                          <button
                            onClick={() => handleDelete(returnItem.id)}
                            className="text-red-600 hover:text-red-800 font-medium text-sm"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {returns && returns.totalPages > 1 && (
              <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Showing {page * pageSize + 1} to {Math.min((page + 1) * pageSize, returns.totalElements)} of{' '}
                  {returns.totalElements} returns
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(page - 1)}
                    disabled={page === 0}
                    className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page >= returns.totalPages - 1}
                    className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Return Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">New Return</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bill Number (Optional)</label>
                <input
                  type="text"
                  placeholder="Search bill number..."
                  value={billSearchTerm}
                  onChange={(e) => {
                    setBillSearchTerm(e.target.value)
                    if (e.target.value === '') {
                      setFormData({ ...formData, billId: '' })
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
                {billSearchTerm && bills?.content && bills.content.length > 0 && (
                  <div className="mt-1 border border-gray-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                    {bills.content
                      .filter((bill) => bill.billNumber.toLowerCase().includes(billSearchTerm.toLowerCase()))
                      .map((bill) => (
                        <button
                          key={bill.id}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, billId: bill.id })
                            setBillSearchTerm(bill.billNumber)
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-gray-100 text-sm"
                        >
                          <div className="font-medium">{bill.billNumber}</div>
                          <div className="text-xs text-gray-500">
                            {format(new Date(bill.createdAt), 'dd MMM yyyy')} - ₹{bill.totalAmount.toFixed(2)}
                          </div>
                        </button>
                      ))}
                  </div>
                )}
              </div>

              {/* Add Item */}
              <div className="border-t pt-4">
                <h3 className="font-semibold mb-3">Add Return Items</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Medicine</label>
                    <select
                      value={currentItem.medicineId}
                      onChange={(e) => {
                        const medicine = medicines?.content.find((m) => m.id === e.target.value)
                        setCurrentItem({
                          ...currentItem,
                          medicineId: e.target.value,
                          unitPrice: medicine?.unitPrice || 0,
                        })
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Medicine</option>
                      {medicines?.content.map((medicine) => (
                        <option key={medicine.id} value={medicine.id}>
                          {medicine.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      value={currentItem.quantity}
                      onChange={(e) => setCurrentItem({ ...currentItem, quantity: parseInt(e.target.value) || 1 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Unit Price</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={currentItem.unitPrice}
                      onChange={(e) => setCurrentItem({ ...currentItem, unitPrice: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold"
                    >
                      Add Item
                    </button>
                  </div>
                </div>
              </div>

              {/* Items List */}
              {formData.items.length > 0 && (
                <div className="border-t pt-4">
                  <h3 className="font-semibold mb-3">Return Items ({formData.items.length})</h3>
                  <div className="space-y-2">
                    {formData.items.map((item, index) => {
                      const medicine = medicines?.content.find((m) => m.id === item.medicineId)
                      return (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex-1">
                            <div className="font-medium">{medicine?.name || 'Unknown'}</div>
                            <div className="text-sm text-gray-600">
                              Qty: {item.quantity} × ₹{item.unitPrice.toFixed(2)} = ₹
                              {(item.subtotal || 0).toFixed(2)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(index)}
                            className="text-red-600 hover:text-red-800"
                          >
                            Remove
                          </button>
                        </div>
                      )
                    })}
                  </div>
                  <div className="mt-4 text-right">
                    <div className="text-lg font-bold">Total: ₹{totalAmount.toFixed(2)}</div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Return Reason</label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  rows={3}
                  placeholder="Enter reason for return..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    resetForm()
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || formData.items.length === 0}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold disabled:opacity-50"
                >
                  {createMutation.isPending ? 'Processing...' : 'Create Return'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Return Modal */}
      {viewingReturn && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Return Details</h2>
              <button
                onClick={() => setViewingReturn(null)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <div className="text-sm text-gray-600">Return Number</div>
                <div className="font-semibold">{viewingReturn.returnNumber}</div>
              </div>
              {viewingReturn.billNumber && (
                <div>
                  <div className="text-sm text-gray-600">Bill Number</div>
                  <div className="font-semibold">{viewingReturn.billNumber}</div>
                </div>
              )}
              <div>
                <div className="text-sm text-gray-600">Date</div>
                <div className="font-semibold">
                  {format(new Date(viewingReturn.returnDate), 'dd MMM yyyy HH:mm')}
                </div>
              </div>
              {viewingReturn.reason && (
                <div>
                  <div className="text-sm text-gray-600">Reason</div>
                  <div className="font-semibold">{viewingReturn.reason}</div>
                </div>
              )}
              <div>
                <div className="text-sm text-gray-600">Items</div>
                <div className="mt-2 space-y-2">
                  {viewingReturn.items.map((item, index) => {
                    const medicine = medicines?.content.find((m) => m.id === item.medicineId)
                    return (
                      <div key={index} className="p-3 bg-gray-50 rounded-lg">
                        <div className="font-medium">{medicine?.name || 'Unknown'}</div>
                        <div className="text-sm text-gray-600">
                          Qty: {item.quantity} × ₹{item.unitPrice.toFixed(2)} = ₹
                          {(item.subtotal || 0).toFixed(2)}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="border-t pt-4">
                <div className="text-lg font-bold">Total: ₹{viewingReturn.totalAmount.toFixed(2)}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}

export default Returns

