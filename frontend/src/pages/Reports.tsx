import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Layout from '../components/Layout'
import { reportsApi } from '../api/reports'
import { Medicine } from '../api/medicines'
import { format, subDays, startOfMonth } from 'date-fns'

const Reports = () => {
  const [startDate, setStartDate] = useState(
    format(startOfMonth(new Date()), 'yyyy-MM-dd')
  )
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  
  // Pagination states
  const [topSellingPage, setTopSellingPage] = useState(0)
  const [leastSellingPage, setLeastSellingPage] = useState(0)
  const [expiredPage, setExpiredPage] = useState(0)
  const [wastedPage, setWastedPage] = useState(0)

  const { data: salesReport, isLoading: salesLoading } = useQuery({
    queryKey: ['sales-report', startDate, endDate],
    queryFn: () => reportsApi.getSalesReport(startDate, endDate),
  })

  const { data: topSelling, isLoading: topSellingLoading } = useQuery({
    queryKey: ['top-selling', startDate, endDate, topSellingPage],
    queryFn: () => reportsApi.getTopSelling(startDate, endDate, topSellingPage, 10),
  })

  const { data: leastSelling, isLoading: leastSellingLoading } = useQuery({
    queryKey: ['least-selling', startDate, endDate, leastSellingPage],
    queryFn: () => reportsApi.getLeastSelling(startDate, endDate, leastSellingPage, 10),
  })

  const { data: expiredMedicines, isLoading: expiredLoading } = useQuery({
    queryKey: ['expired-medicines', expiredPage],
    queryFn: () => reportsApi.getExpired(expiredPage, 20),
  })

  const { data: wastedMedicines, isLoading: wastedLoading } = useQuery({
    queryKey: ['wasted-medicines', wastedPage],
    queryFn: () => reportsApi.getWasted(wastedPage, 20),
  })

  const { data: gstReport, isLoading: gstLoading } = useQuery({
    queryKey: ['gst-report', startDate, endDate],
    queryFn: () => reportsApi.getGstReport(startDate, endDate),
  })

  const { data: profitLoss, isLoading: profitLossLoading } = useQuery({
    queryKey: ['profit-loss', startDate, endDate],
    queryFn: () => reportsApi.getProfitLoss(startDate, endDate),
  })

  const { data: stockValuation, isLoading: stockValuationLoading } = useQuery({
    queryKey: ['stock-valuation'],
    queryFn: () => reportsApi.getStockValuation(),
  })

  const [dayEndDate, setDayEndDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const { data: dayEndReport, isLoading: dayEndLoading } = useQuery({
    queryKey: ['day-end', dayEndDate],
    queryFn: () => reportsApi.getDayEnd(dayEndDate),
  })

  const handleDateRangeChange = (days: number) => {
    const end = new Date()
    const start = subDays(end, days)
    setStartDate(format(start, 'yyyy-MM-dd'))
    setEndDate(format(end, 'yyyy-MM-dd'))
    // Reset pagination when date changes
    setTopSellingPage(0)
    setLeastSellingPage(0)
  }

  return (
    <Layout>
      <div className="p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="mt-2 text-sm text-gray-600">Comprehensive insights into your store performance</p>
        </div>

        {/* Date Range Selector */}
        <div className="bg-white shadow rounded-lg p-4 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1 w-full sm:w-auto min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
            <div className="flex-1 w-full sm:w-auto min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <button
                onClick={() => handleDateRangeChange(7)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
              >
                Last 7 Days
              </button>
              <button
                onClick={() => handleDateRangeChange(30)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
              >
                Last 30 Days
              </button>
              <button
                onClick={() => handleDateRangeChange(90)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
              >
                Last 90 Days
              </button>
            </div>
          </div>
        </div>

        {/* Sales Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-6">
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
            <h3 className="text-sm font-medium opacity-90 mb-2">Total Sales</h3>
            {salesLoading ? (
              <div className="animate-pulse bg-white bg-opacity-20 h-8 rounded"></div>
            ) : (
              <p className="text-3xl font-bold">
                ₹{salesReport?.totalSales?.toFixed(2) || '0.00'}
              </p>
            )}
          </div>
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
            <h3 className="text-sm font-medium opacity-90 mb-2">Total Bills</h3>
            {salesLoading ? (
              <div className="animate-pulse bg-white bg-opacity-20 h-8 rounded"></div>
            ) : (
              <p className="text-3xl font-bold">{salesReport?.totalBills || 0}</p>
            )}
          </div>
          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white">
            <h3 className="text-sm font-medium opacity-90 mb-2">Average Bill</h3>
            {salesLoading ? (
              <div className="animate-pulse bg-white bg-opacity-20 h-8 rounded"></div>
            ) : (
              <p className="text-3xl font-bold">
                ₹{salesReport?.averageBillAmount?.toFixed(2) || '0.00'}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Top Selling Medicines */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="bg-gradient-to-r from-green-50 to-green-100 px-4 sm:px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">🏆 Top Selling Medicines</h3>
            </div>
            <div className="p-4 sm:p-6">
              {topSellingLoading ? (
                <div className="text-center text-gray-500 py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
                </div>
              ) : topSelling && topSelling.content && topSelling.content.length > 0 ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Rank
                          </th>
                          <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Medicine
                          </th>
                          <th className="px-3 sm:px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            Qty Sold
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {topSelling.content.map((item: any, index: number) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-3 sm:px-4 py-3 whitespace-nowrap">
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-green-100 text-green-800 text-xs font-bold">
                                {topSellingPage * 10 + index + 1}
                              </span>
                            </td>
                            <td className="px-3 sm:px-4 py-3 text-sm text-gray-900">{item[1] || 'N/A'}</td>
                            <td className="px-3 sm:px-4 py-3 text-sm text-gray-900 font-semibold text-right">
                              {item[0] || 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {topSelling.totalPages > 1 && (
                    <div className="mt-4 flex items-center justify-between">
                      <div className="text-xs text-gray-500">
                        Page {topSellingPage + 1} of {topSelling.totalPages}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setTopSellingPage(p => Math.max(0, p - 1))}
                          disabled={topSellingPage === 0}
                          className="px-3 py-1 text-xs border rounded disabled:opacity-50"
                        >
                          Prev
                        </button>
                        <button
                          onClick={() => setTopSellingPage(p => Math.min(topSelling.totalPages - 1, p + 1))}
                          disabled={topSellingPage >= topSelling.totalPages - 1}
                          className="px-3 py-1 text-xs border rounded disabled:opacity-50"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-500 text-center py-8">No data available</p>
              )}
            </div>
          </div>

          {/* Least Selling Medicines */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="bg-gradient-to-r from-orange-50 to-orange-100 px-4 sm:px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">📉 Least Selling Medicines</h3>
            </div>
            <div className="p-4 sm:p-6">
              {leastSellingLoading ? (
                <div className="text-center text-gray-500 py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
                </div>
              ) : leastSelling && leastSelling.content && leastSelling.content.length > 0 ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Rank
                          </th>
                          <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Medicine
                          </th>
                          <th className="px-3 sm:px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            Qty Sold
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {leastSelling.content.map((item: any, index: number) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-3 sm:px-4 py-3 whitespace-nowrap">
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-orange-100 text-orange-800 text-xs font-bold">
                                {leastSellingPage * 10 + index + 1}
                              </span>
                            </td>
                            <td className="px-3 sm:px-4 py-3 text-sm text-gray-900">{item[1] || 'N/A'}</td>
                            <td className="px-3 sm:px-4 py-3 text-sm text-gray-900 font-semibold text-right">
                              {item[0] || 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {leastSelling.totalPages > 1 && (
                    <div className="mt-4 flex items-center justify-between">
                      <div className="text-xs text-gray-500">
                        Page {leastSellingPage + 1} of {leastSelling.totalPages}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setLeastSellingPage(p => Math.max(0, p - 1))}
                          disabled={leastSellingPage === 0}
                          className="px-3 py-1 text-xs border rounded disabled:opacity-50"
                        >
                          Prev
                        </button>
                        <button
                          onClick={() => setLeastSellingPage(p => Math.min(leastSelling.totalPages - 1, p + 1))}
                          disabled={leastSellingPage >= leastSelling.totalPages - 1}
                          className="px-3 py-1 text-xs border rounded disabled:opacity-50"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-500 text-center py-8">No data available</p>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Expired Medicines */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="bg-gradient-to-r from-red-50 to-red-100 px-4 sm:px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">🛑 Expired Medicines</h3>
            </div>
            <div className="p-4 sm:p-6">
              {expiredLoading ? (
                <div className="text-center text-gray-500 py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto"></div>
                </div>
              ) : expiredMedicines && expiredMedicines.content && expiredMedicines.content.length > 0 ? (
                <>
                  <div className="mb-4 text-sm text-gray-600">
                    Total: {expiredMedicines.totalElements} expired medicines
                  </div>
                  <div className="overflow-x-auto max-h-96">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Medicine
                          </th>
                          <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Batch
                          </th>
                          <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Expiry
                          </th>
                          <th className="px-3 sm:px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            Stock
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {expiredMedicines.content.map((medicine: Medicine) => (
                          <tr key={medicine.id} className="bg-red-50 hover:bg-red-100">
                            <td className="px-3 sm:px-4 py-3 text-sm font-medium text-gray-900">{medicine.name}</td>
                            <td className="px-3 sm:px-4 py-3 text-sm text-gray-500">{medicine.batchNo}</td>
                            <td className="px-3 sm:px-4 py-3 text-sm text-red-600 font-semibold">
                              {format(new Date(medicine.expiryDate), 'MMM dd, yyyy')}
                            </td>
                            <td className="px-3 sm:px-4 py-3 text-sm text-gray-500 text-right">
                              {medicine.totalUnits} {medicine.unitType}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {expiredMedicines.totalPages > 1 && (
                    <div className="mt-4 flex items-center justify-between">
                      <div className="text-xs text-gray-500">
                        Page {expiredPage + 1} of {expiredMedicines.totalPages}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setExpiredPage(p => Math.max(0, p - 1))}
                          disabled={expiredPage === 0}
                          className="px-3 py-1 text-xs border rounded disabled:opacity-50"
                        >
                          Prev
                        </button>
                        <button
                          onClick={() => setExpiredPage(p => Math.min(expiredMedicines.totalPages - 1, p + 1))}
                          disabled={expiredPage >= expiredMedicines.totalPages - 1}
                          className="px-3 py-1 text-xs border rounded disabled:opacity-50"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-500 text-center py-8">No expired medicines</p>
              )}
            </div>
          </div>

          {/* Wasted Medicines */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="bg-gradient-to-r from-orange-50 to-orange-100 px-4 sm:px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">💸 Wasted Medicines</h3>
              <p className="text-xs text-gray-600 mt-1">Expired with remaining stock</p>
            </div>
            <div className="p-4 sm:p-6">
              {wastedLoading ? (
                <div className="text-center text-gray-500 py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
                </div>
              ) : wastedMedicines && wastedMedicines.content && wastedMedicines.content.length > 0 ? (
                <>
                  <div className="mb-4 text-sm text-gray-600">
                    Total: {wastedMedicines.totalElements} wasted medicines
                  </div>
                  <div className="overflow-x-auto max-h-96">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Medicine
                          </th>
                          <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Batch
                          </th>
                          <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Expiry
                          </th>
                          <th className="px-3 sm:px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            Stock
                          </th>
                          <th className="px-3 sm:px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            Value Lost
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {wastedMedicines.content.map((medicine: Medicine) => {
                          const valueLost = medicine.totalUnits * medicine.unitPrice
                          return (
                            <tr key={medicine.id} className="bg-orange-50 hover:bg-orange-100">
                              <td className="px-3 sm:px-4 py-3 text-sm font-medium text-gray-900">{medicine.name}</td>
                              <td className="px-3 sm:px-4 py-3 text-sm text-gray-500">{medicine.batchNo}</td>
                              <td className="px-3 sm:px-4 py-3 text-sm text-red-600 font-semibold">
                                {format(new Date(medicine.expiryDate), 'MMM dd, yyyy')}
                              </td>
                              <td className="px-3 sm:px-4 py-3 text-sm text-gray-500 text-right">
                                {medicine.totalUnits} {medicine.unitType}
                              </td>
                              <td className="px-3 sm:px-4 py-3 text-sm font-bold text-red-600 text-right">
                                ₹{valueLost.toFixed(2)}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  {wastedMedicines.totalPages > 1 && (
                    <div className="mt-4 flex items-center justify-between">
                      <div className="text-xs text-gray-500">
                        Page {wastedPage + 1} of {wastedMedicines.totalPages}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setWastedPage(p => Math.max(0, p - 1))}
                          disabled={wastedPage === 0}
                          className="px-3 py-1 text-xs border rounded disabled:opacity-50"
                        >
                          Prev
                        </button>
                        <button
                          onClick={() => setWastedPage(p => Math.min(wastedMedicines.totalPages - 1, p + 1))}
                          disabled={wastedPage >= wastedMedicines.totalPages - 1}
                          className="px-3 py-1 text-xs border rounded disabled:opacity-50"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-500 text-center py-8">No wasted medicines</p>
              )}
            </div>
          </div>
        </div>

        {/* Enhanced Reports Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* GST Report */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-50 to-indigo-100 px-4 sm:px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">📋 GST Report</h3>
            </div>
            <div className="p-4 sm:p-6">
              {gstLoading ? (
                <div className="text-center text-gray-500 py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                </div>
              ) : gstReport ? (
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Sales:</span>
                    <span className="font-semibold">₹{gstReport.totalSales?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Purchases:</span>
                    <span className="font-semibold">₹{gstReport.totalPurchases?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-sm font-medium text-gray-700">GST Collected:</span>
                    <span className="font-semibold text-green-600">
                      ₹{gstReport.totalGstCollected?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-700">GST Paid:</span>
                    <span className="font-semibold text-red-600">
                      ₹{gstReport.totalGstPaid?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-sm font-bold text-gray-900">Net GST:</span>
                    <span className="font-bold text-indigo-600">
                      ₹{gstReport.netGst?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500 text-center py-8">No GST data available</p>
              )}
            </div>
          </div>

          {/* Profit/Loss Report */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 px-4 sm:px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">💰 Profit/Loss Report</h3>
            </div>
            <div className="p-4 sm:p-6">
              {profitLossLoading ? (
                <div className="text-center text-gray-500 py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto"></div>
                </div>
              ) : profitLoss ? (
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Sales:</span>
                    <span className="font-semibold">₹{profitLoss.totalSales?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Purchases:</span>
                    <span className="font-semibold">₹{profitLoss.totalPurchases?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Returns:</span>
                    <span className="font-semibold">₹{profitLoss.totalReturns?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-sm font-medium text-gray-700">Gross Profit:</span>
                    <span className="font-semibold text-green-600">
                      ₹{profitLoss.grossProfit?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-sm font-bold text-gray-900">Net Profit:</span>
                    <span
                      className={`font-bold ${
                        (profitLoss.netProfit || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      ₹{profitLoss.netProfit?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Profit Margin:</span>
                    <span className="font-semibold">
                      {profitLoss.profitMargin?.toFixed(2) || '0.00'}%
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500 text-center py-8">No profit/loss data available</p>
              )}
            </div>
          </div>
        </div>

        {/* Stock Valuation & Day-End Report */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Stock Valuation */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="bg-gradient-to-r from-amber-50 to-amber-100 px-4 sm:px-6 py-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">📦 Stock Valuation</h3>
            </div>
            <div className="p-4 sm:p-6">
              {stockValuationLoading ? (
                <div className="text-center text-gray-500 py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600 mx-auto"></div>
                </div>
              ) : stockValuation ? (
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Medicines:</span>
                    <span className="font-semibold">{stockValuation.totalMedicines || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Units:</span>
                    <span className="font-semibold">{stockValuation.totalUnits || 0}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-sm font-medium text-gray-700">Value at Purchase:</span>
                    <span className="font-semibold text-blue-600">
                      ₹{stockValuation.totalStockValueAtPurchase?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="text-sm font-bold text-gray-900">Value at Sale:</span>
                    <span className="font-bold text-green-600">
                      ₹{stockValuation.totalStockValueAtSale?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500 text-center py-8">No stock valuation data available</p>
              )}
            </div>
          </div>

          {/* Day-End Report */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="bg-gradient-to-r from-cyan-50 to-cyan-100 px-4 sm:px-6 py-4 border-b">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">🌅 Day-End Report</h3>
                <input
                  type="date"
                  value={dayEndDate}
                  onChange={(e) => setDayEndDate(e.target.value)}
                  className="text-xs px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>
            <div className="p-4 sm:p-6">
              {dayEndLoading ? (
                <div className="text-center text-gray-500 py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600 mx-auto"></div>
                </div>
              ) : dayEndReport ? (
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Sales:</span>
                    <span className="font-semibold">₹{dayEndReport.totalSales?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Bills:</span>
                    <span className="font-semibold">{dayEndReport.totalBills || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Returns:</span>
                    <span className="font-semibold">₹{dayEndReport.totalReturns?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Purchases:</span>
                    <span className="font-semibold">₹{dayEndReport.totalPurchases?.toFixed(2) || '0.00'}</span>
                  </div>
                  {dayEndReport.salesByPaymentMode && (
                    <div className="border-t pt-2 mt-2">
                      <div className="text-xs font-medium text-gray-700 mb-2">Payment Modes:</div>
                      <div className="space-y-1 text-xs">
                        {Object.entries(dayEndReport.salesByPaymentMode).map(([mode, amount]: [string, any]) => (
                          <div key={mode} className="flex justify-between">
                            <span className="text-gray-600">{mode}:</span>
                            <span className="font-semibold">₹{amount?.toFixed(2) || '0.00'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-500 text-center py-8">No day-end data available</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

export default Reports
