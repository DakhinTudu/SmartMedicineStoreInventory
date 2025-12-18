import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import Layout from '../components/Layout'
import { medicinesApi, Medicine, MedicineCreate } from '../api/medicines'
import { format, differenceInDays } from 'date-fns'

type FilterStatus = 'all' | 'in-stock' | 'low-stock' | 'expiring-soon' | 'expired'
type SortField = 'name' | 'stock' | 'price' | 'expiry' | 'manufacturer'
type SortDirection = 'asc' | 'desc'

const Medicines = () => {
  const [page, setPage] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [sortField, setSortField] = useState<SortField>('name')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [showModal, setShowModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null)
  const [viewingMedicine, setViewingMedicine] = useState<Medicine | null>(null)
  const queryClient = useQueryClient()
  const pageSize = 10

  const { data: rawData, isLoading } = useQuery({
    queryKey: ['medicines', page, searchTerm],
    queryFn: () =>
      searchTerm
        ? medicinesApi.search(searchTerm, page, pageSize * 2) // Fetch more to allow filtering
        : medicinesApi.getAll(page, pageSize * 2),
  })

  // Client-side filtering and sorting
  const getMedicineStatus = (medicine: Medicine): FilterStatus => {
    const daysUntilExpiry = differenceInDays(new Date(medicine.expiryDate), new Date())
    const isExpired = daysUntilExpiry < 0
    const isExpiringSoon = daysUntilExpiry <= 30 && daysUntilExpiry >= 0
    const isLowStock = medicine.totalUnits <= 5

    if (isExpired) return 'expired'
    if (isExpiringSoon) return 'expiring-soon'
    if (isLowStock) return 'low-stock'
    return 'in-stock'
  }

  // Filter and sort all medicines from current page
  const filteredAndSortedMedicines = rawData?.content
    ? [...rawData.content]
        .filter((medicine) => {
          if (filterStatus === 'all') return true
          return getMedicineStatus(medicine) === filterStatus
        })
        .sort((a, b) => {
          let comparison = 0

          switch (sortField) {
            case 'name':
              comparison = a.name.localeCompare(b.name)
              break
            case 'stock':
              comparison = a.totalUnits - b.totalUnits
              break
            case 'price':
              comparison = a.unitPrice - b.unitPrice
              break
            case 'expiry':
              comparison =
                new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
              break
            case 'manufacturer':
              comparison = a.manufacturer.localeCompare(b.manufacturer)
              break
          }

          return sortDirection === 'asc' ? comparison : -comparison
        })
    : []

  const data = rawData
    ? {
        ...rawData,
        content: filteredAndSortedMedicines,
        totalElements: filteredAndSortedMedicines.length,
        totalPages: Math.ceil(filteredAndSortedMedicines.length / pageSize),
      }
    : undefined

  const deleteMutation = useMutation({
    mutationFn: medicinesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medicines'] })
    },
  })

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this medicine?')) {
      deleteMutation.mutate(id)
    }
  }

  const handleEdit = (medicine: Medicine) => {
    setEditingMedicine(medicine)
    setShowModal(true)
  }

  const handleView = (medicine: Medicine) => {
    setViewingMedicine(medicine)
    setShowViewModal(true)
  }

  const getStatusBadge = (medicine: Medicine) => {
    const daysUntilExpiry = differenceInDays(new Date(medicine.expiryDate), new Date())
    const isExpired = daysUntilExpiry < 0
    const isExpiringSoon = daysUntilExpiry <= 30 && daysUntilExpiry >= 0
    const isLowStock = medicine.totalUnits <= 5

    if (isExpired) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
          Expired
        </span>
      )
    }
    if (isExpiringSoon) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 border border-orange-200">
          Expiring Soon
        </span>
      )
    }
    if (isLowStock) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800 border border-yellow-200">
          Low Stock
        </span>
      )
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200">
        In Stock
      </span>
    )
  }

  const getStockColor = (units: number) => {
    if (units <= 5) return 'text-red-600 font-bold'
    if (units <= 20) return 'text-orange-600 font-semibold'
    return 'text-gray-900 font-semibold'
  }

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6 gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">Medicines Inventory</h1>
            <p className="mt-1 text-xs sm:text-sm text-gray-600">
              Manage your medicine stock and track inventory
            </p>
          </div>
          <button
            onClick={() => {
              setEditingMedicine(null)
              setShowModal(true)
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg text-xs sm:text-sm font-semibold shadow-md hover:shadow-lg transition-all flex items-center gap-2 flex-shrink-0"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span className="whitespace-nowrap">Add Medicine</span>
          </button>
        </div>

        {/* Search, Filter and Sort Bar */}
        <div className="mb-6 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search by medicine name or barcode..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                setPage(0)
              }}
              className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            />
          </div>

          {/* Filter and Sort Controls */}
          <div className="flex flex-wrap gap-4 items-center">
            {/* Filter by Status */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700 whitespace-nowrap">Filter:</label>
              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value as FilterStatus)
                  setPage(0)
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
              >
                <option value="all">All Medicines</option>
                <option value="in-stock">In Stock</option>
                <option value="low-stock">Low Stock</option>
                <option value="expiring-soon">Expiring Soon</option>
                <option value="expired">Expired</option>
              </select>
            </div>

            {/* Sort by Field */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700 whitespace-nowrap">Sort by:</label>
              <select
                value={sortField}
                onChange={(e) => {
                  setSortField(e.target.value as SortField)
                  setPage(0)
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
              >
                <option value="name">Name</option>
                <option value="stock">Stock</option>
                <option value="price">Price</option>
                <option value="expiry">Expiry Date</option>
                <option value="manufacturer">Manufacturer</option>
              </select>
            </div>

            {/* Sort Direction */}
            <button
              onClick={() => {
                setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
                setPage(0)
              }}
              className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors bg-white"
              title={`Sort ${sortDirection === 'asc' ? 'Ascending' : 'Descending'}`}
            >
              {sortDirection === 'asc' ? (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                  </svg>
                  <span>Ascending</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h9m5-4v12m0 0l-4-4m4 4l4-4" />
                  </svg>
                  <span>Descending</span>
                </>
              )}
            </button>

            {/* Clear Filters */}
            {(filterStatus !== 'all' || sortField !== 'name' || sortDirection !== 'asc' || searchTerm) && (
              <button
                onClick={() => {
                  setFilterStatus('all')
                  setSortField('name')
                  setSortDirection('asc')
                  setSearchTerm('')
                  setPage(0)
                }}
                className="flex items-center gap-2 px-3 py-2 border border-red-300 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50 transition-colors bg-white"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span>Clear All</span>
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <>
            {/* Table */}
            <div className="bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100">
                <table className="min-w-full divide-y divide-gray-200" style={{ minWidth: '1200px' }}>
                  <thead className="bg-gray-50">
                    <tr>
                      <th
                        scope="col"
                        className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors sticky left-0 bg-gray-50 z-20"
                        onClick={() => {
                          setSortField('name')
                          setSortDirection(sortField === 'name' && sortDirection === 'asc' ? 'desc' : 'asc')
                        }}
                      >
                        <div className="flex items-center gap-1">
                          <span className="truncate">Medicine Name</span>
                          {sortField === 'name' && (
                            <span className="text-blue-600 flex-shrink-0">
                              {sortDirection === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </div>
                      </th>
                      <th scope="col" className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        <span className="truncate">Barcode</span>
                      </th>
                      <th
                        scope="col"
                        className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                        onClick={() => {
                          setSortField('manufacturer')
                          setSortDirection(sortField === 'manufacturer' && sortDirection === 'asc' ? 'desc' : 'asc')
                        }}
                      >
                        <div className="flex items-center gap-1">
                          <span className="truncate">Manufacturer</span>
                          {sortField === 'manufacturer' && (
                            <span className="text-blue-600 flex-shrink-0">
                              {sortDirection === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </div>
                      </th>
                      <th scope="col" className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        <span className="truncate">Batch No</span>
                      </th>
                      <th
                        scope="col"
                        className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                        onClick={() => {
                          setSortField('stock')
                          setSortDirection(sortField === 'stock' && sortDirection === 'asc' ? 'desc' : 'asc')
                        }}
                      >
                        <div className="flex items-center gap-1">
                          <span className="truncate">Stock</span>
                          {sortField === 'stock' && (
                            <span className="text-blue-600 flex-shrink-0">
                              {sortDirection === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </div>
                      </th>
                      <th
                        scope="col"
                        className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                        onClick={() => {
                          setSortField('price')
                          setSortDirection(sortField === 'price' && sortDirection === 'asc' ? 'desc' : 'asc')
                        }}
                      >
                        <div className="flex items-center gap-1">
                          <span className="truncate">Unit Price</span>
                          {sortField === 'price' && (
                            <span className="text-blue-600 flex-shrink-0">
                              {sortDirection === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </div>
                      </th>
                      <th
                        scope="col"
                        className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                        onClick={() => {
                          setSortField('expiry')
                          setSortDirection(sortField === 'expiry' && sortDirection === 'asc' ? 'desc' : 'asc')
                        }}
                      >
                        <div className="flex items-center gap-1">
                          <span className="truncate">Expiry Date</span>
                          {sortField === 'expiry' && (
                            <span className="text-blue-600 flex-shrink-0">
                              {sortDirection === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </div>
                      </th>
                      <th scope="col" className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        <span className="truncate">Location</span>
                      </th>
                      <th scope="col" className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        <span className="truncate">Status</span>
                      </th>
                      <th scope="col" className="px-3 sm:px-4 py-2 sm:py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider sticky right-0 bg-gray-50 z-20">
                        <span className="truncate">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {data?.content && data.content.length > 0 ? (
                      data.content.map((medicine) => {
                        const daysUntilExpiry = differenceInDays(new Date(medicine.expiryDate), new Date())
                        const isExpired = daysUntilExpiry < 0
                        return (
                          <tr key={medicine.id} className="hover:bg-gray-50 transition-colors group">
                            <td className="px-3 sm:px-4 py-2 sm:py-3 whitespace-nowrap sticky left-0 bg-white group-hover:bg-gray-50 z-10">
                              <div className="text-xs sm:text-sm font-semibold text-gray-900 truncate max-w-[150px]" title={medicine.name}>{medicine.name}</div>
                            </td>
                            <td className="px-3 sm:px-4 py-2 sm:py-3 whitespace-nowrap">
                              <div className="text-xs sm:text-sm text-gray-600 font-mono truncate max-w-[120px]" title={medicine.barcode}>{medicine.barcode}</div>
                            </td>
                            <td className="px-3 sm:px-4 py-2 sm:py-3 whitespace-nowrap">
                              <div className="text-xs sm:text-sm text-gray-900 truncate max-w-[120px]" title={medicine.manufacturer}>{medicine.manufacturer}</div>
                            </td>
                            <td className="px-3 sm:px-4 py-2 sm:py-3 whitespace-nowrap">
                              <div className="text-xs sm:text-sm text-gray-900 font-medium">{medicine.batchNo}</div>
                            </td>
                            <td className="px-3 sm:px-4 py-2 sm:py-3 whitespace-nowrap">
                              <div className="flex items-center gap-1 sm:gap-2">
                                <span className={`text-xs sm:text-sm ${getStockColor(medicine.totalUnits)}`}>
                                  {medicine.totalUnits}
                                </span>
                                <span className="text-xs text-gray-500">{medicine.unitType}</span>
                              </div>
                            </td>
                            <td className="px-3 sm:px-4 py-2 sm:py-3 whitespace-nowrap">
                              <div className="text-xs sm:text-sm font-semibold text-gray-900">₹{medicine.unitPrice.toFixed(2)}</div>
                            </td>
                            <td className="px-3 sm:px-4 py-2 sm:py-3 whitespace-nowrap">
                              <div className="text-xs sm:text-sm">
                                <div className={`font-medium ${isExpired ? 'text-red-600' : daysUntilExpiry <= 30 ? 'text-orange-600' : 'text-gray-900'}`}>
                                  {format(new Date(medicine.expiryDate), 'MMM dd, yyyy')}
                                </div>
                                {!isExpired && (
                                  <div className="text-xs text-gray-500 mt-0.5">
                                    {daysUntilExpiry} days left
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-3 sm:px-4 py-2 sm:py-3 whitespace-nowrap">
                              <div className="text-xs sm:text-sm text-gray-600">{medicine.location}</div>
                            </td>
                            <td className="px-3 sm:px-4 py-2 sm:py-3 whitespace-nowrap">
                              {getStatusBadge(medicine)}
                            </td>
                            <td className="px-3 sm:px-4 py-2 sm:py-3 whitespace-nowrap text-right text-sm font-medium sticky right-0 bg-white group-hover:bg-gray-50 z-10">
                              <div className="flex items-center justify-end gap-1 sm:gap-2">
                                <button
                                  onClick={() => handleView(medicine)}
                                  className="text-green-600 hover:text-green-900 p-1 hover:bg-green-50 rounded transition-colors flex-shrink-0"
                                  title="View Details"
                                >
                                  <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                  </svg>
                                </button>
                                <button
                                  onClick={() => handleEdit(medicine)}
                                  className="text-blue-600 hover:text-blue-900 p-1 hover:bg-blue-50 rounded transition-colors flex-shrink-0"
                                  title="Edit"
                                >
                                  <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                  </svg>
                                </button>
                                <button
                                  onClick={() => handleDelete(medicine.id)}
                                  className="text-red-600 hover:text-red-900 p-1 hover:bg-red-50 rounded transition-colors flex-shrink-0"
                                  title="Delete"
                                >
                                  <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    ) : (
                      <tr>
                        <td colSpan={10} className="px-6 py-12 text-center">
                          <div className="flex flex-col items-center">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                            </svg>
                            <h3 className="mt-2 text-sm font-medium text-gray-900">No medicines found</h3>
                            <p className="mt-1 text-sm text-gray-500">
                              {searchTerm ? 'Try adjusting your search terms.' : 'Get started by adding a new medicine.'}
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

            {/* Results Count */}
            {data && (
              <div className="mb-4 text-sm text-gray-600">
                Showing {filteredAndSortedMedicines.length} of {rawData?.totalElements || 0} medicines
                {filterStatus !== 'all' && ` (filtered by ${filterStatus.replace('-', ' ')})`}
              </div>
            )}

            {/* Pagination */}
            {data && data.totalPages > 1 && (
                <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
                  <div className="flex-1 flex justify-between sm:hidden">
                    <button
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      disabled={page === 0}
                      className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setPage((p) => Math.min(data.totalPages - 1, p + 1))}
                      disabled={page >= data.totalPages - 1}
                      className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                  <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm text-gray-700">
                        Showing <span className="font-medium">{page * pageSize + 1}</span> to{' '}
                        <span className="font-medium">
                          {Math.min((page + 1) * pageSize, data.totalElements)}
                        </span>{' '}
                        of <span className="font-medium">{data.totalElements}</span> results
                      </p>
                    </div>
                    <div>
                      <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                        <button
                          onClick={() => setPage((p) => Math.max(0, p - 1))}
                          disabled={page === 0}
                          className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <span className="sr-only">Previous</span>
                          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </button>
                        <div className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                          Page {page + 1} of {data.totalPages}
                        </div>
                        <button
                          onClick={() => setPage((p) => Math.min(data.totalPages - 1, p + 1))}
                          disabled={page >= data.totalPages - 1}
                          className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <span className="sr-only">Next</span>
                          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Medicine Edit/Add Modal */}
        {showModal && (
          <MedicineModal
            medicine={editingMedicine}
            onClose={() => {
              setShowModal(false)
              setEditingMedicine(null)
            }}
          />
        )}

        {/* Medicine View Modal */}
        {showViewModal && viewingMedicine && (
          <MedicineViewModal
            medicine={viewingMedicine}
            onClose={() => {
              setShowViewModal(false)
              setViewingMedicine(null)
            }}
            onEdit={() => {
              setShowViewModal(false)
              setViewingMedicine(null)
              setEditingMedicine(viewingMedicine)
              setShowModal(true)
            }}
          />
        )}
      </div>
    </Layout>
  )
}

const MedicineModal: React.FC<{ medicine: Medicine | null; onClose: () => void }> = ({
  medicine,
  onClose,
}) => {
  const [formData, setFormData] = useState<MedicineCreate>({
    barcode: medicine?.barcode || '',
    name: medicine?.name || '',
    batchNo: medicine?.batchNo || '',
    manufacturer: medicine?.manufacturer || '',
    expiryDate: medicine?.expiryDate ? medicine.expiryDate.split('T')[0] : '',
    purchaseDate: medicine?.purchaseDate ? medicine.purchaseDate.split('T')[0] : '',
    supplier: medicine?.supplier || '',
    unitType: medicine?.unitType || 'TABLET',
    totalUnits: medicine?.totalUnits || 0,
    unitPrice: medicine?.unitPrice || 0,
    location: medicine?.location || '',
  })

  const queryClient = useQueryClient()
  const createMutation = useMutation({
    mutationFn: medicinesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medicines'] })
      onClose()
    },
  })

  const updateMutation = useMutation({
    mutationFn: (data: MedicineCreate) => medicinesApi.update(medicine!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medicines'] })
      onClose()
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (medicine) {
      updateMutation.mutate(formData)
    } else {
      createMutation.mutate(formData)
    }
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
      <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900">
            {medicine ? 'Edit Medicine' : 'Add New Medicine'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Medicine Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="block w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter medicine name"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Barcode *</label>
              <input
                type="text"
                required
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                className="block w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                placeholder="1234567890123"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Batch Number *</label>
              <input
                type="text"
                required
                value={formData.batchNo}
                onChange={(e) => setFormData({ ...formData, batchNo: e.target.value })}
                className="block w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="BATCH001"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Manufacturer *</label>
              <input
                type="text"
                required
                value={formData.manufacturer}
                onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                className="block w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="ABC Pharmaceuticals"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Supplier *</label>
              <input
                type="text"
                required
                value={formData.supplier}
                onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                className="block w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="MedSupply Co."
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Location *</label>
              <input
                type="text"
                required
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="block w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="A1-Shelf1"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Expiry Date *</label>
              <input
                type="date"
                required
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="block w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Purchase Date *</label>
              <input
                type="date"
                required
                value={formData.purchaseDate}
                onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                className="block w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Unit Type *</label>
              <select
                required
                value={formData.unitType}
                onChange={(e) => setFormData({ ...formData, unitType: e.target.value as any })}
                className="block w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="TABLET">TABLET</option>
                <option value="STRIP">STRIP</option>
                <option value="BOX">BOX</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Total Units *</label>
              <input
                type="number"
                required
                min="0"
                value={formData.totalUnits}
                onChange={(e) => setFormData({ ...formData, totalUnits: parseInt(e.target.value) })}
                className="block w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Unit Price (₹) *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.unitPrice}
                onChange={(e) => setFormData({ ...formData, unitPrice: parseFloat(e.target.value) })}
                className="block w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="0.00"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold shadow-md hover:shadow-lg transition-all"
            >
              {medicine ? 'Update Medicine' : 'Add Medicine'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const MedicineViewModal: React.FC<{
  medicine: Medicine
  onClose: () => void
  onEdit: () => void
}> = ({ medicine, onClose, onEdit }) => {
  const daysUntilExpiry = differenceInDays(new Date(medicine.expiryDate), new Date())
  const isExpired = daysUntilExpiry < 0
  const isExpiringSoon = daysUntilExpiry <= 30 && daysUntilExpiry >= 0
  const isLowStock = medicine.totalUnits <= 5

  const getStatusInfo = () => {
    if (isExpired) {
      return {
        label: 'Expired',
        color: 'bg-red-100 text-red-800 border-red-200',
        icon: '⚠️',
      }
    }
    if (isExpiringSoon) {
      return {
        label: 'Expiring Soon',
        color: 'bg-orange-100 text-orange-800 border-orange-200',
        icon: '⏰',
      }
    }
    if (isLowStock) {
      return {
        label: 'Low Stock',
        color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
        icon: '📦',
      }
    }
    return {
      label: 'In Stock',
      color: 'bg-green-100 text-green-800 border-green-200',
      icon: '✅',
    }
  }

  const status = getStatusInfo()

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
      <div className="relative bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-5 flex items-center justify-between rounded-t-xl">
          <div className="flex items-center gap-3">
            <div className="bg-white bg-opacity-20 rounded-full p-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <div>
              <h3 className="text-xl font-bold">Medicine Details</h3>
              <p className="text-blue-100 text-sm">Complete information</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Status Badge */}
          <div className="mb-6">
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border ${status.color}`}>
              <span className="text-lg">{status.icon}</span>
              <span className="font-semibold">{status.label}</span>
            </div>
          </div>

          {/* Medicine Name & Barcode */}
          <div className="mb-6 pb-6 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{medicine.name}</h2>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Barcode:</span>
              <span className="text-sm font-mono bg-gray-100 px-3 py-1 rounded-md">{medicine.barcode}</span>
            </div>
          </div>

          {/* Main Information Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Left Column */}
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Manufacturer</p>
                <p className="text-base font-semibold text-gray-900">{medicine.manufacturer}</p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Batch Number</p>
                <p className="text-base font-semibold text-gray-900">{medicine.batchNo}</p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Supplier</p>
                <p className="text-base font-semibold text-gray-900">{medicine.supplier}</p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Location</p>
                <p className="text-base font-semibold text-gray-900">{medicine.location}</p>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              <div className={`rounded-lg p-4 ${isLowStock ? 'bg-red-50 border-2 border-red-200' : 'bg-gray-50'}`}>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Stock Quantity</p>
                <div className="flex items-baseline gap-2">
                  <p className={`text-2xl font-bold ${isLowStock ? 'text-red-600' : 'text-gray-900'}`}>
                    {medicine.totalUnits}
                  </p>
                  <p className="text-sm text-gray-600">{medicine.unitType}</p>
                </div>
                {isLowStock && (
                  <p className="text-xs text-red-600 mt-1 font-medium">⚠️ Low stock - needs restocking</p>
                )}
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Unit Price</p>
                <p className="text-2xl font-bold text-gray-900">₹{medicine.unitPrice.toFixed(2)}</p>
                <p className="text-xs text-gray-500 mt-1">per {medicine.unitType.toLowerCase()}</p>
              </div>

              <div className={`rounded-lg p-4 ${isExpired || isExpiringSoon ? 'bg-orange-50 border-2 border-orange-200' : 'bg-gray-50'}`}>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Expiry Date</p>
                <p className={`text-lg font-bold ${isExpired ? 'text-red-600' : isExpiringSoon ? 'text-orange-600' : 'text-gray-900'}`}>
                  {format(new Date(medicine.expiryDate), 'MMMM dd, yyyy')}
                </p>
                {!isExpired && (
                  <p className="text-sm text-gray-600 mt-1">
                    {daysUntilExpiry} days remaining
                  </p>
                )}
                {isExpired && (
                  <p className="text-sm text-red-600 mt-1 font-medium">⚠️ This medicine has expired</p>
                )}
                {isExpiringSoon && !isExpired && (
                  <p className="text-sm text-orange-600 mt-1 font-medium">⚠️ Expiring soon</p>
                )}
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Purchase Date</p>
                <p className="text-base font-semibold text-gray-900">
                  {format(new Date(medicine.purchaseDate), 'MMMM dd, yyyy')}
                </p>
              </div>
            </div>
          </div>

          {/* Additional Information */}
          <div className="bg-blue-50 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-sm font-semibold text-blue-900 mb-1">Total Value</p>
                <p className="text-lg font-bold text-blue-700">
                  ₹{(medicine.totalUnits * medicine.unitPrice).toFixed(2)}
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  {medicine.totalUnits} units × ₹{medicine.unitPrice.toFixed(2)} per unit
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
            >
              Close
            </button>
            <button
              onClick={onEdit}
              className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit Medicine
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Medicines
