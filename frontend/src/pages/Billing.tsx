import { useState, useRef, useEffect, useCallback } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import Layout from '../components/Layout'
import { medicinesApi, Medicine } from '../api/medicines'
import { billsApi, BillItem, Bill, CreateBillRequest } from '../api/bills'
import { customersApi } from '../api/customers'
import { reportsApi } from '../api/reports'
import apiClient from '../api/client'
import { Html5Qrcode } from 'html5-qrcode'

interface CartItem extends BillItem {
  medicineName: string
  barcode: string
  availableStock: number
}

const Billing = () => {
  const [barcodeInput, setBarcodeInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [showUpiQr, setShowUpiQr] = useState(false)
  const [showQrModal, setShowQrModal] = useState(false)
  const [upiQrUrl, setUpiQrUrl] = useState<string | null>(null)
  const [isGeneratingQr, setIsGeneratingQr] = useState(false)
  const [lastQrAmount, setLastQrAmount] = useState<number>(0)
  const [useCamera, setUseCamera] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [lastScannedBarcode, setLastScannedBarcode] = useState<string | null>(null)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('')
  const [paymentMode, setPaymentMode] = useState<string>('CASH')
  const [notes, setNotes] = useState<string>('')
  const [customerSearchTerm, setCustomerSearchTerm] = useState<string>('')
  const barcodeInputRef = useRef<HTMLInputElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const barcodeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const qrCodeScannerRef = useRef<Html5Qrcode | null>(null)
  const scannerContainerRef = useRef<HTMLDivElement>(null)

  const { data: searchResults, refetch: searchMedicines } = useQuery({
    queryKey: ['medicines-search', searchTerm],
    queryFn: () => medicinesApi.search(searchTerm, 0, 10),
    enabled: false,
  })

  const { data: customerSearchResults } = useQuery({
    queryKey: ['customers-search', customerSearchTerm],
    queryFn: () => customersApi.getAll(0, 10, customerSearchTerm || undefined),
    enabled: customerSearchTerm.length > 0,
  })

  // Fetch top selling medicines for quick add
  const { data: topSellingData } = useQuery({
    queryKey: ['top-selling-quick'],
    queryFn: () => reportsApi.getTopSelling(undefined, undefined, 0, 6),
  })

  // Fetch all medicines to match with top selling
  const { data: medicines } = useQuery({
    queryKey: ['medicines-all'],
    queryFn: () => medicinesApi.getAll(0, 1000),
  })

  const [createdBillId, setCreatedBillId] = useState<string | null>(null)
  const [createdBillNumber, setCreatedBillNumber] = useState<string | null>(null)

  const createBillMutation = useMutation<Bill, Error, CreateBillRequest>({
    mutationFn: billsApi.create,
    onSuccess: (bill) => {
      setCreatedBillId(bill.id)
      setCreatedBillNumber(bill.billNumber)
      setShowUpiQr(true)
      // Regenerate QR code with transaction reference (bill number)
      const total = calculateTotal()
      if (total > 0) {
        generateUpiQr(total, bill.billNumber)
      }
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to create bill')
    },
  })

  const generateUpiQr = async (amount: number, billReference?: string) => {
    if (amount <= 0) {
      setUpiQrUrl(null)
      return
    }
    
    // Don't regenerate if amount and bill reference haven't changed
    if (amount === lastQrAmount && upiQrUrl && !billReference) {
      return
    }

    setIsGeneratingQr(true)
    try {
      // Encode the note parameter properly
      const note = encodeURIComponent('Payment')
      
      // Build query string with transaction reference if available
      let queryString = `amount=${amount}&note=${note}`
      if (billReference) {
        // Format transaction reference: Convert BILL-YYYYMMDD-00001 to BILL_YYYYMMDD_00001
        const transactionRef = billReference.replace(/-/g, '_')
        queryString += `&transactionRef=${encodeURIComponent(transactionRef)}`
      }
      
      const response = await apiClient.get(`/bills/upi-qr?${queryString}`, {
        responseType: 'blob',
      })
      
      // Check if response is valid
      if (!response.data || response.data.size === 0) {
        throw new Error('Empty QR code response')
      }
      
      // Revoke old URL to free memory
      if (upiQrUrl) {
        URL.revokeObjectURL(upiQrUrl)
      }
      
      const url = URL.createObjectURL(response.data)
      setUpiQrUrl(url)
      setLastQrAmount(amount)
      console.log('QR code generated successfully for amount:', amount, 'with reference:', billReference)
    } catch (error: any) {
      console.error('Failed to generate UPI QR code:', error)
      console.error('Error details:', error.response?.data || error.message)
      setUpiQrUrl(null)
      // Show user-friendly error
      if (error.response?.status === 401) {
        alert('Please login again to generate payment QR code')
      } else if (error.response?.status >= 500) {
        alert('Server error. Please try again.')
      }
    } finally {
      setIsGeneratingQr(false)
    }
  }

  // Generate/update QR code when cart total changes (before bill creation)
  // After bill creation, use bill number as transaction reference
  useEffect(() => {
    const total = calculateTotal()
    if (total > 0 && !createdBillNumber) {
      // Generate QR without transaction reference (before bill creation)
      generateUpiQr(total)
    } else if (total > 0 && createdBillNumber) {
      // Regenerate QR with transaction reference (after bill creation)
      generateUpiQr(total, createdBillNumber)
    } else {
      if (upiQrUrl) {
        URL.revokeObjectURL(upiQrUrl)
        setUpiQrUrl(null)
      }
      setLastQrAmount(0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, createdBillNumber])

  // Cleanup QR URL on unmount
  useEffect(() => {
    return () => {
      if (upiQrUrl) {
        URL.revokeObjectURL(upiQrUrl)
      }
    }
  }, [upiQrUrl])

  useEffect(() => {
    barcodeInputRef.current?.focus()
  }, [])

  // Handle barcode scanner input (physical scanners send data quickly + Enter)
  const handleBarcodeInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setBarcodeInput(value)

    // Clear any existing timeout
    if (barcodeTimeoutRef.current) {
      clearTimeout(barcodeTimeoutRef.current)
    }

    // If input is detected (scanner typically sends data fast), wait a bit then auto-submit
    // This handles physical barcode scanners that send data + Enter key
    barcodeTimeoutRef.current = setTimeout(() => {
      if (value.trim().length > 0) {
        handleBarcodeScan(value.trim())
      }
    }, 100) // Small delay to catch full barcode
  }

  const handleBarcodeScan = async (barcode: string) => {
    if (!barcode.trim()) return

    // Prevent duplicate scans of the same barcode
    if (lastScannedBarcode === barcode.trim() && isScanning) {
      console.log('Duplicate scan ignored:', barcode)
      return
    }

    setIsScanning(true)
    setLastScannedBarcode(barcode.trim())
    console.log('Processing barcode:', barcode.trim())

    try {
      const medicine = await medicinesApi.getByBarcode(barcode.trim())
      console.log('Medicine found:', medicine.name)
      
      // Check stock availability before adding
      if (medicine.totalUnits <= 0) {
        alert(`⚠️ ${medicine.name} is out of stock!`)
        setIsScanning(false)
        setLastScannedBarcode(null)
        if (!useCamera) {
          setBarcodeInput('')
          barcodeInputRef.current?.focus()
        }
        return
      }
      
      // Add to cart
      addToCart(medicine)
      console.log('Medicine added to cart:', medicine.name)
      
      // Show success feedback
      if (useCamera) {
        // Keep camera running for next scan, just show success
        setTimeout(() => {
          setIsScanning(false)
          setLastScannedBarcode(null)
        }, 1000)
      } else {
      setBarcodeInput('')
      barcodeInputRef.current?.focus()
        setIsScanning(false)
        setLastScannedBarcode(null)
      }
    } catch (error: any) {
      // Show user-friendly error message
      console.error('Barcode scan error:', error)
      if (barcode.trim().length > 0) {
        if (error.response?.status === 404) {
          alert(`❌ Medicine not found with barcode: ${barcode.trim()}\n\nPlease check the barcode or search by medicine name.`)
        } else {
          alert(`❌ Error: ${error.response?.data?.message || 'Failed to fetch medicine'}`)
        }
      }
      setIsScanning(false)
      setLastScannedBarcode(null)
      if (!useCamera) {
      setBarcodeInput('')
        barcodeInputRef.current?.focus()
      }
    }
  }

  // Auto-search when typing medicine name
  useEffect(() => {
    if (searchTerm.trim().length > 2) {
      const timer = setTimeout(() => {
        searchMedicines()
      }, 300)
      return () => clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm])

  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!barcodeInput.trim()) return
    handleBarcodeScan(barcodeInput.trim())
  }

  const addToCart = useCallback((medicine: Medicine) => {
    const existingItem = cart.find((item) => item.medicineId === medicine.id)

    if (existingItem) {
      // Check if adding one more would exceed stock
      if (existingItem.quantity + 1 > medicine.totalUnits) {
        alert(`⚠️ Only ${medicine.totalUnits} units available for ${medicine.name}`)
        return
      }
      setCart(
        cart.map((item) =>
          item.medicineId === medicine.id
            ? { ...item, quantity: item.quantity + 1, availableStock: medicine.totalUnits }
            : item
        )
      )
    } else {
      const newItem: CartItem = {
        medicineId: medicine.id,
        quantity: 1,
        unitPrice: medicine.unitPrice,
        medicineName: medicine.name,
        barcode: medicine.barcode,
        availableStock: medicine.totalUnits,
      }
      setCart([...cart, newItem])
    }
    setSearchTerm('')
    searchInputRef.current?.focus()
  }, [cart])

  const updateQuantity = (medicineId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart(cart.filter((item) => item.medicineId !== medicineId))
      return
    }

    const item = cart.find((item) => item.medicineId === medicineId)
    if (item && quantity > item.availableStock) {
      alert(`Only ${item.availableStock} units available`)
      return
    }

    setCart(
      cart.map((item) =>
        item.medicineId === medicineId ? { ...item, quantity } : item
      )
    )
  }

  const removeFromCart = (medicineId: string) => {
    setCart(cart.filter((item) => item.medicineId !== medicineId))
  }

  const calculateTotal = () => {
    return cart.reduce(
      (total, item) => total + (item.unitPrice || 0) * item.quantity,
      0
    )
  }

  const handleCheckout = () => {
    if (cart.length === 0) {
      alert('Cart is empty')
      return
    }

    const billItems: BillItem[] = cart.map((item) => ({
      medicineId: item.medicineId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    }))

    const billRequest: CreateBillRequest = {
      items: billItems,
      customerId: selectedCustomerId || undefined,
      paymentMode: paymentMode,
      notes: notes || undefined,
    }

    createBillMutation.mutate(billRequest)
  }

  const handleNewBill = async () => {
    await stopCameraScanning()
    setCart([])
    setSelectedCustomerId('')
    setPaymentMode('CASH')
    setNotes('')
    setCustomerSearchTerm('')
     setShowUpiQr(false)
     setShowQrModal(false)
     setUpiQrUrl(null)
     setCreatedBillId(null)
     setCreatedBillNumber(null)
     setLastQrAmount(0)
     setBarcodeInput('')
     setSearchTerm('')
     barcodeInputRef.current?.focus()
   }

  const handlePrintBill = async () => {
    if (!createdBillId) return
    try {
      const blob = await billsApi.downloadPdf(createdBillId)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `bill-${createdBillId}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      alert('Failed to download bill')
    }
  }

  // Camera scanning functions
  const startCameraScanning = async () => {
    if (!scannerContainerRef.current) {
      setCameraError('Scanner container not found. Please try again.')
      setUseCamera(false)
      return
    }

    try {
      setCameraError(null)
      const html5QrCode = new Html5Qrcode(scannerContainerRef.current.id)
      qrCodeScannerRef.current = html5QrCode

      // Configure scanner - html5-qrcode automatically detects QR codes and many barcode formats
      const config = {
        fps: 10,
        qrbox: { width: 300, height: 300 }, // Larger scan area for better detection
        aspectRatio: 1.0,
        disableFlip: false,
        // Enable verbose logging to see what's happening
        verbose: true,
      }

      console.log('Starting camera scanner with config:', config)

      await html5QrCode.start(
        { facingMode: 'environment' }, // Use back camera on mobile, default on desktop
        config,
        (decodedText, decodedResult) => {
          // Successfully scanned barcode/QR code
          console.log('✅✅✅ CODE DETECTED BY CAMERA:', decodedText)
          console.log('Full decoded result:', decodedResult)
          
          // Prevent duplicate scans within 2 seconds
          if (lastScannedBarcode === decodedText && isScanning) {
            console.log('⏭️ Duplicate scan ignored:', decodedText)
            return
          }
          
          // Process the barcode immediately (camera continues running)
          console.log('Calling handleBarcodeScan with:', decodedText)
          handleBarcodeScan(decodedText).catch((error) => {
            console.error('❌ Error processing barcode:', error)
            setIsScanning(false)
            setLastScannedBarcode(null)
          })
        },
        (errorMessage) => {
          // These errors are normal - just means no code detected yet
          // Only log occasionally to avoid spam
          if (Math.random() < 0.01) { // Log 1% of errors to avoid console spam
            console.debug('Scanning in progress...', errorMessage.substring(0, 50))
          }
        }
      )
      console.log('Camera started successfully!')
    } catch (error: any) {
      console.error('Camera error:', error)
      let errorMsg = 'Failed to start camera. '
      if (error.message) {
        if (error.message.includes('Permission') || error.message.includes('permission')) {
          errorMsg += 'Please allow camera access in your browser settings.'
        } else if (error.message.includes('NotFoundError') || error.message.includes('NotReadableError')) {
          errorMsg += 'Camera not found or already in use by another application.'
        } else if (error.message.includes('NotAllowedError')) {
          errorMsg += 'Camera access denied. Please allow camera permission and try again.'
        } else {
          errorMsg += error.message
        }
      } else {
        errorMsg += 'Please check your camera permissions.'
      }
      setCameraError(errorMsg)
      setUseCamera(false)
      if (qrCodeScannerRef.current) {
        try {
          await qrCodeScannerRef.current.stop()
        } catch (e) {
          // Ignore stop errors
        }
        qrCodeScannerRef.current = null
      }
    }
  }

  const stopCameraScanning = async () => {
    if (qrCodeScannerRef.current) {
      try {
        await qrCodeScannerRef.current.stop()
        await qrCodeScannerRef.current.clear()
      } catch (error) {
        console.error('Error stopping camera:', error)
      }
      qrCodeScannerRef.current = null
    }
    setUseCamera(false)
    setCameraError(null)
  }

  const toggleCamera = async () => {
    if (useCamera) {
      await stopCameraScanning()
    } else {
      // Set useCamera to true first so the container renders
      setUseCamera(true)
      // Camera will start via useEffect when container is ready
    }
  }

  // Start camera when container is ready (after useCamera becomes true)
  useEffect(() => {
    if (useCamera && !qrCodeScannerRef.current) {
      // Wait for React to render the container in DOM
      const timer = setTimeout(() => {
        if (scannerContainerRef.current && scannerContainerRef.current.id === 'barcode-scanner') {
          console.log('Starting camera scan, container found:', scannerContainerRef.current.id)
          startCameraScanning()
        } else {
          console.error('Scanner container not found or not ready')
          setCameraError('Camera container not ready. Please try again.')
          setUseCamera(false)
        }
      }, 500) // Give React more time to render
      return () => clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useCamera])

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      stopCameraScanning()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Layout>
      <div className="h-screen flex flex-col bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b shadow-sm px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Quick Billing</h1>
              <p className="text-xs sm:text-sm text-gray-600">Fast checkout system</p>
            </div>
            <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto">
              <div className="flex-1 sm:flex-none text-center sm:text-right bg-blue-50 sm:bg-transparent rounded-lg sm:rounded-none p-2 sm:p-0">
                <p className="text-xs sm:text-sm text-gray-600">Items</p>
                <p className="text-xl sm:text-2xl font-bold text-blue-600">{cart.length}</p>
              </div>
              <div className="flex-1 sm:flex-none text-center sm:text-right bg-green-50 sm:bg-transparent rounded-lg sm:rounded-none p-2 sm:p-0 border-l sm:border-l-0 sm:pl-4">
                <p className="text-xs sm:text-sm text-gray-600">Total</p>
                <p className="text-xl sm:text-2xl font-bold text-green-600">₹{calculateTotal().toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Panel - Product Entry */}
          <div className="flex-1 flex flex-col bg-white lg:border-r">
            {/* Barcode Scanner - Always on top */}
            <div className="p-4 sm:p-6 border-b bg-gradient-to-r from-blue-50 to-blue-100">
              {/* Camera Scanner Toggle */}
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleCamera}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                      useCamera
                        ? 'bg-red-600 hover:bg-red-700 text-white'
                        : 'bg-white hover:bg-gray-100 text-gray-700 border border-gray-300'
                    }`}
                  >
                    {useCamera ? (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        Stop Camera
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        Use Camera
                      </>
                    )}
                  </button>
                  {cameraError && (
                    <span className="text-xs text-red-600">{cameraError}</span>
                  )}
                </div>
              </div>

              {/* Camera Scanner View */}
              {useCamera ? (
                <div className="relative">
                  <div
                    id="barcode-scanner"
                    ref={scannerContainerRef}
                    className="w-full max-w-md mx-auto bg-black rounded-lg overflow-hidden flex items-center justify-center"
                    style={{ minHeight: '300px' }}
                  >
                    {!qrCodeScannerRef.current && (
                      <div className="text-white text-center p-4">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
                        <p>Starting camera...</p>
                        <p className="text-xs mt-2 text-gray-300">Please allow camera access when prompted</p>
                      </div>
                    )}
                    {isScanning && (
                      <div className="absolute inset-0 bg-green-500 bg-opacity-30 flex items-center justify-center z-10 backdrop-blur-sm">
                        <div className="bg-green-600 text-white px-6 py-4 rounded-lg shadow-2xl">
                          <div className="flex items-center gap-3">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                            <div>
                              <p className="font-bold text-lg">Scanning barcode...</p>
                              <p className="text-xs mt-1 opacity-90">{lastScannedBarcode}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  <p className="text-center text-sm text-gray-600 mt-2">
                    {isScanning ? (
                      <span className="text-green-600 font-semibold">Processing barcode...</span>
                    ) : (
                      'Point camera at barcode to scan'
                    )}
                  </p>
                  {lastScannedBarcode && !isScanning && (
                    <p className="text-center text-xs text-green-600 mt-1 font-medium">
                      ✓ Last scanned: {lastScannedBarcode}
                    </p>
                  )}
                  {cameraError && (
                    <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded text-xs text-red-600 text-center">
                      <p className="font-semibold mb-1">⚠️ Camera Error</p>
                      <p>{cameraError}</p>
                      <button
                        onClick={() => {
                          setCameraError(null)
                          setUseCamera(false)
                        }}
                        className="mt-2 px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                      >
                        Close
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Manual Input Form */
                <form onSubmit={handleBarcodeSubmit} className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                      <svg className="h-5 w-5 sm:h-6 sm:w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                      </svg>
                    </div>
                  <input
                    ref={barcodeInputRef}
                    type="text"
                    value={barcodeInput}
                      onChange={handleBarcodeInputChange}
                      onKeyDown={(e) => {
                        // Handle Enter key from barcode scanner
                        if (e.key === 'Enter' && barcodeInput.trim()) {
                          e.preventDefault()
                          handleBarcodeScan(barcodeInput.trim())
                        }
                      }}
                      placeholder="Scan barcode (auto-adds) or type manually..."
                      className="w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-4 text-base sm:text-lg border-2 border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    autoFocus
                  />
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-base sm:text-lg shadow-lg hover:shadow-xl transition-all"
                  >
                    Add
                  </button>
              </form>
              )}
            </div>

            {/* Medicine Name Search */}
            <div className="p-4 sm:p-6 border-b">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 sm:h-6 sm:w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                  <input
                  ref={searchInputRef}
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Type medicine name..."
                  className="w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-4 text-base sm:text-lg border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Search Results */}
              {searchResults && searchResults.content.length > 0 && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto">
                  {searchResults.content.map((medicine) => (
                  <button
                      key={medicine.id}
                      onClick={() => addToCart(medicine)}
                      className="text-left p-3 sm:p-4 bg-white border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:shadow-md transition-all"
                  >
                      <p className="font-semibold text-sm sm:text-base text-gray-900">{medicine.name}</p>
                      <p className="text-xs sm:text-sm text-gray-600 mt-1">
                        Stock: {medicine.totalUnits} • ₹{medicine.unitPrice}
                      </p>
                  </button>
                  ))}
                </div>
              )}

              {/* Frequently Sold Medicines */}
              {!searchTerm && topSellingData && topSellingData.content && topSellingData.content.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <span className="text-lg">🔥</span>
                    Frequently Sold Medicines
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
                    {topSellingData.content.slice(0, 6).map((item: any, index: number) => {
                      const medicineName = item[1] || 'Unknown'
                      // Find the medicine in the medicines list to get full details
                      const medicine = medicines?.content.find((m: Medicine) => 
                        m.name.toLowerCase() === medicineName.toLowerCase()
                      )
                      
                      if (!medicine) return null

                      return (
                        <button
                          key={`${medicine.id}-${index}`}
                          onClick={() => addToCart(medicine)}
                          disabled={medicine.totalUnits === 0}
                          className="group relative p-3 bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-lg hover:border-blue-500 hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <div className="text-center">
                            <p className="font-semibold text-xs sm:text-sm text-gray-900 line-clamp-2 mb-1 min-h-[2.5rem]">
                            {medicine.name}
                          </p>
                            <p className="text-xs text-gray-600 mb-2">
                              ₹{medicine.unitPrice}
                            </p>
                            {medicine.totalUnits > 0 ? (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                Stock: {medicine.totalUnits}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                Out of Stock
                              </span>
                            )}
                            <div className="mt-2">
                              <span className="inline-flex items-center justify-center w-full px-2 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded hover:bg-blue-700 transition-colors">
                                + Add
                              </span>
                            </div>
                            <div className="absolute top-1 right-1 bg-yellow-400 text-yellow-900 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                              #{index + 1}
                            </div>
                        </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
          </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <svg className="w-16 h-16 sm:w-24 sm:h-24 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                  <p className="text-lg sm:text-xl">Cart is empty</p>
                  <p className="text-xs sm:text-sm mt-2 text-center">Scan barcode or search medicine to add items</p>
                </div>
              ) : (
                <div className="space-y-3 pb-4">
                    {cart.map((item) => (
                      <div
                        key={item.medicineId}
                      className="bg-white border-2 border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-all"
                    >
                      {/* Medicine Name and Remove Button */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1 min-w-0 pr-2">
                          <p className="font-bold text-base text-gray-900 mb-1 break-words">{item.medicineName}</p>
                          <p className="text-xs text-gray-600">Barcode: {item.barcode}</p>
                        </div>
                        <button
                          onClick={() => removeFromCart(item.medicineId)}
                          className="text-red-600 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                          aria-label="Remove item"
                        >
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>

                      {/* Quantity Controls - Mobile Optimized */}
                      <div className="space-y-3">
                        {/* Quantity Selector */}
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">Quantity:</span>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => updateQuantity(item.medicineId, item.quantity - 1)}
                              className="w-12 h-12 rounded-lg border-2 border-gray-300 hover:border-blue-500 bg-white flex items-center justify-center font-bold text-xl transition-colors active:bg-gray-100"
                              aria-label="Decrease quantity"
                            >
                              −
                            </button>
                            <input
                              type="number"
                              value={item.quantity}
                              onChange={(e) =>
                                updateQuantity(
                                  item.medicineId,
                                  parseInt(e.target.value) || 0
                                )
                              }
                              min="1"
                              max={item.availableStock}
                              className="w-20 h-12 text-center border-2 border-gray-300 rounded-lg text-lg font-bold focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                            <button
                              onClick={() => updateQuantity(item.medicineId, item.quantity + 1)}
                              disabled={item.quantity >= item.availableStock}
                              className="w-12 h-12 rounded-lg border-2 border-gray-300 hover:border-blue-500 bg-white flex items-center justify-center font-bold text-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed active:bg-gray-100"
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Price Information */}
                        <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                          <div className="text-sm text-gray-600">
                            <span>Unit Price: ₹{(item.unitPrice || 0).toFixed(2)}</span>
                            <span className="mx-2">×</span>
                            <span>{item.quantity}</span>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold text-gray-900">
                              ₹{((item.unitPrice || 0) * item.quantity).toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-500">Total</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel - Checkout */}
          <div className="w-full lg:w-96 bg-white lg:border-l border-t lg:border-t-0 flex flex-col lg:sticky lg:top-0 lg:h-screen">
            <div className="p-4 sm:p-6 border-b bg-gradient-to-r from-green-50 to-green-100 flex-shrink-0">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4">Checkout</h2>
              <div className="space-y-2">
                <div className="flex justify-between text-base sm:text-lg">
                  <span className="text-gray-700">Items:</span>
                  <span className="font-semibold">{cart.length}</span>
                </div>
                <div className="flex justify-between text-xl sm:text-2xl font-bold text-gray-900 pt-2 border-t">
                  <span>Total:</span>
                  <span className="text-green-600">₹{calculateTotal().toFixed(2)}</span>
                </div>
              </div>
            </div>

             <div className="flex-1 overflow-y-auto p-4 sm:p-6">
               {/* UPI QR Code - Always shown when cart has items */}
               {cart.length > 0 && (
                 <div className="mb-6">
                   <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-lg p-3 sm:p-4 border-2 border-green-200">
                     <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-3 text-center">
                       💳 Pay via UPI
                     </h3>
                     {isGeneratingQr ? (
                       <div className="flex justify-center items-center h-48 sm:h-64">
                         <div className="text-center">
                           <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-green-600 mx-auto mb-2"></div>
                           <p className="text-xs sm:text-sm text-gray-600">Generating QR Code...</p>
                         </div>
                       </div>
                     ) : upiQrUrl ? (
                       <div className="flex flex-col items-center w-full">
                         <button
                           onClick={() => setShowQrModal(true)}
                           className="bg-white p-2 sm:p-3 rounded-lg shadow-lg mb-3 hover:shadow-xl transition-all cursor-pointer w-full flex justify-center"
                         >
                           <img 
                             src={upiQrUrl} 
                             alt="UPI QR Code" 
                             className="w-full max-w-[200px] h-auto aspect-square object-contain"
                           />
                         </button>
                         <p className="text-xs sm:text-sm text-gray-600 text-center">
                           Scan to pay ₹{calculateTotal().toFixed(2)}
                         </p>
                         <p className="text-xs text-gray-500 text-center mt-1">
                           Click QR code to enlarge
                         </p>
                       </div>
                     ) : (
                       <div className="flex justify-center items-center h-48 sm:h-64">
                         <p className="text-xs sm:text-sm text-gray-500">Preparing payment QR code...</p>
                       </div>
                     )}
                   </div>
                 </div>
               )}

              {/* Checkout Section - Always visible */}
              <div className="sticky bottom-0 bg-white pt-4 border-t border-gray-200 -mx-4 sm:-mx-6 px-4 sm:px-6 pb-4 sm:pb-6">
                {!showUpiQr ? (
                  <div className="space-y-4">
                    {/* Customer Selection */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Customer (Optional)</label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Search customer by name or phone..."
                          value={customerSearchTerm}
                          onChange={(e) => {
                            setCustomerSearchTerm(e.target.value)
                            if (e.target.value === '') {
                              setSelectedCustomerId('')
                            }
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                        />
                        {customerSearchTerm && customerSearchResults?.content && customerSearchResults.content.length > 0 && (
                          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                            {customerSearchResults.content.map((customer) => (
                              <button
                                key={customer.id}
                                type="button"
                                onClick={() => {
                                  setSelectedCustomerId(customer.id)
                                  setCustomerSearchTerm(customer.name)
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-100 text-sm"
                              >
                                <div className="font-medium">{customer.name}</div>
                                {customer.phone && <div className="text-xs text-gray-500">{customer.phone}</div>}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Payment Mode */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Payment Mode *</label>
                      <select
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                      >
                        <option value="CASH">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="CARD">Card</option>
                        <option value="CREDIT">Credit</option>
                      </select>
                  </div>

                    {/* Notes */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={2}
                        placeholder="Add any notes..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                    </div>

                    <button
                      onClick={handleCheckout}
                      disabled={cart.length === 0 || createBillMutation.isPending}
                      className="w-full bg-green-600 hover:bg-green-700 text-white py-4 rounded-lg font-bold text-lg shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {createBillMutation.isPending ? (
                        <span className="flex items-center justify-center gap-2">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                          Processing...
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Generate Bill
                        </span>
                      )}
                    </button>
                    <p className="text-center text-xs text-gray-500">
                      Generate bill after payment (UPI or Cash)
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-center mb-4">
                      <div className="inline-block p-3 bg-green-100 rounded-full mb-3">
                        <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-1">Bill Generated!</h3>
                      <p className="text-sm text-gray-600 mb-2">Bill #{createdBillNumber}</p>
                      {upiQrUrl && (
                        <p className="text-xs text-gray-500">Payment received</p>
                      )}
                    </div>

                    {/* Show QR Code Button if available */}
                    {upiQrUrl && (
                      <button
                        onClick={() => setShowQrModal(true)}
                        className="w-full bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white py-3 rounded-lg font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                        </svg>
                        View UPI QR Code
                      </button>
                    )}

                    <div className="space-y-3">
                      <button
                        onClick={handlePrintBill}
                        disabled={!createdBillId}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                        </svg>
                        Print Bill
                      </button>
                      <button
                        onClick={handleNewBill}
                        className="w-full bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-semibold shadow-md hover:shadow-lg transition-all"
                      >
                        New Bill
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* QR Code Modal - Compact Card Style */}
      {showQrModal && upiQrUrl && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-3 sm:p-4" onClick={() => setShowQrModal(false)}>
          <div className="bg-white rounded-lg sm:rounded-xl max-w-sm w-full p-4 sm:p-5 relative shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {/* Close Button */}
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white p-2 rounded-full shadow-lg hover:shadow-xl transition-all z-50"
              aria-label="Close"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Compact Card Layout */}
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              {/* QR Code - Left Side */}
              <div className="flex-shrink-0">
                <div className="bg-white p-2 rounded-lg shadow-md border-2 border-green-200">
                  <img 
                    src={upiQrUrl} 
                    alt="UPI QR Code" 
                    className="w-40 h-40 sm:w-44 sm:h-44"
                  />
                </div>
              </div>

              {/* Details - Right Side */}
              <div className="flex-1 text-center sm:text-left w-full sm:w-auto">
                <h3 className="text-lg font-bold text-gray-900 mb-2">💳 Pay via UPI</h3>
                
                {/* Amount */}
                <div className="mb-3">
                  <div className="text-sm text-gray-600 mb-1">Amount</div>
                  <div className="text-2xl font-bold text-green-600">
                    ₹{calculateTotal().toFixed(2)}
                  </div>
                  {createdBillNumber && (
                    <div className="text-xs text-gray-500 mt-1">Bill: {createdBillNumber}</div>
                  )}
                </div>

                {/* Quick Instructions */}
                <div className="text-xs text-gray-600 mb-3 space-y-0.5">
                  <div>1. Open UPI app</div>
                  <div>2. Scan QR code</div>
                  <div>3. Confirm payment</div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowQrModal(false)}
                    className="flex-1 px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg text-xs font-semibold transition-colors"
                  >
                    Close
                  </button>
                  {createdBillId && (
                    <button
                      onClick={handlePrintBill}
                      className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
                    >
                      Print
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}

export default Billing

