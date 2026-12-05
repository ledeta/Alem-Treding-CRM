'use client'
// Refund system implementation - updated
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import React from 'react'
import { X, LogOut, Users, BarChart3, CheckCircle, Clock, DollarSign, CreditCard, Target, AlertCircle, User } from 'lucide-react'
import AdminLayout from '@/components/AdminLayout'
import { useAuthStore } from '@/store/auth-store'
import { buildApiUrl } from '@/lib/api-config'

// Runtime backend URL detection - works on Render without env vars
const getBackendUrl = () => {
  if (typeof window !== 'undefined') {
    const h = window.location.hostname
    if (h.endsWith('.onrender.com') && !h.includes('backend')) {
      return 'https://alem-crm-backend.onrender.com'
    }
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002'
}
const API_BASE_URL = getBackendUrl()

interface Customer {
  id: string
  name: string
}

interface UploadedCustomer {
  name: string
  matched: boolean
  inDatabase: boolean
  [key: string]: any
}

export default function SalesDashboard() {
  const router = useRouter()
  const { logout: zustandLogout } = useAuthStore()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [uploadedCustomers, setUploadedCustomers] = useState<UploadedCustomer[]>([])
  const [uploadProgress, setUploadProgress] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState<UploadedCustomer | null>(null)
  const [showPayModal, setShowPayModal] = useState(false)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [selectedBank, setSelectedBank] = useState('CBE')
  const [paymentReference, setPaymentReference] = useState('')
  const [additionalPayment, setAdditionalPayment] = useState('')
  const [additionalBanks, setAdditionalBanks] = useState<Array<{bank: string, amount: string, reason: string, verifyStatus: 'idle'|'loading'|'verified'|'failed', verifyData: any, verifyAccount: string}>>([])
  const [paymentNotes, setPaymentNotes] = useState('')
  const [payModalRef, setPayModalRef] = useState<HTMLDivElement | null>(null)
  const [showCreditModal, setShowCreditModal] = useState(false)
  const [creditAmount, setCreditAmount] = useState('')
  const [creditReason, setCreditReason] = useState('')
  const [showRefundModal, setShowRefundModal] = useState(false)
  const [refundAmount, setRefundAmount] = useState('')
  const [refundReason, setRefundReason] = useState('')
  const [refundTransactionId, setRefundTransactionId] = useState('')
  const [refundItems, setRefundItems] = useState<Array<{name: string, quantity: number, price: number}>>([])
  const [refundItemName, setRefundItemName] = useState('')
  const [refundItemQuantity, setRefundItemQuantity] = useState('')
  const [refundItemPrice, setRefundItemPrice] = useState('')
  const [confirmedTransactions, setConfirmedTransactions] = useState<any[]>([])
  const mountedRef = useRef(false)
  
  // Customer search states
  const [showSearchModal, setShowSearchModal] = useState(false)
  const [searchCustomerQuery, setSearchCustomerQuery] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [selectedSearchCustomer, setSelectedSearchCustomer] = useState<any>(null)
  const [isSearching, setIsSearching] = useState(false)
  
  // Rejected transactions states
  const [rejectedTransactions, setRejectedTransactions] = useState<any[]>([])
  const [selectedRejectedTransaction, setSelectedRejectedTransaction] = useState<any | null>(null)
  const [showRejectedModal, setShowRejectedModal] = useState(false)

  // Payment verification states
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'loading' | 'verified' | 'failed'>('idle')
  const [verifyData, setVerifyData] = useState<any | null>(null)
  const [verifyAccount, setVerifyAccount] = useState('')
  const [showAccountSuggestions, setShowAccountSuggestions] = useState(false)
  const [savedAccounts, setSavedAccounts] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('saved_verify_accounts') || '[]') } catch { return [] }
  })

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    zustandLogout()
    router.push('/login')
  }

  // Load data on component mount
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      
      // Load confirmed transactions
      const stored = localStorage.getItem('confirmed_transactions')
      if (stored) {
        try {
          const allTransactions = JSON.parse(stored)
          setConfirmedTransactions(allTransactions)
          
          // Filter rejected transactions and map customerData to customer
          const rejected = allTransactions
            .filter((t: any) => t.approvalStatus === 'rejected')
            .map((t: any) => ({
              ...t,
              customer: t.customerData || t.customer // Use customerData if available
            }))
          setRejectedTransactions(rejected)
          console.log('🔴 Loaded rejected transactions:', rejected.length)
        } catch (error) {
          console.error('Error loading confirmed transactions:', error)
        }
      }
      
      // Load uploaded customers from localStorage
      const uploadedStored = localStorage.getItem('uploaded_customers_persist')
      if (uploadedStored) {
        try {
          setUploadedCustomers(JSON.parse(uploadedStored))
        } catch (error) {
          console.error('Error loading uploaded customers:', error)
        }
      }
      
      // Load customers from backend
      loadCustomers()
    }
    
    // Listen for payment rejection events
    const handlePaymentRejected = () => {
      console.log('🔔 Payment rejection event received!')
      // Small delay to ensure localStorage is updated
      setTimeout(() => {
        // Reload transactions to get updated rejection status
        const stored = localStorage.getItem('confirmed_transactions')
        if (stored) {
          try {
            const allTransactions = JSON.parse(stored)
            setConfirmedTransactions(allTransactions)
            
            // Filter rejected transactions and map customerData to customer
            const rejected = allTransactions
              .filter((t: any) => t.approvalStatus === 'rejected')
              .map((t: any) => ({
                ...t,
                customer: t.customerData || t.customer // Use customerData if available
              }))
            setRejectedTransactions(rejected)
            console.log('🔴 Reloaded rejected transactions:', rejected.length)
          } catch (error) {
            console.error('Error reloading transactions:', error)
          }
        }
        
        const uploadedStored = localStorage.getItem('uploaded_customers_persist')
        if (uploadedStored) {
          try {
            const customers = JSON.parse(uploadedStored)
            console.log('✅ Reloading customers, count:', customers.length)
            setUploadedCustomers(customers)
          } catch (error) {
            console.error('Error reloading customers:', error)
          }
        }
      }, 100)
    }
    
    // Listen for localStorage changes (works across tabs)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'uploaded_customers_persist') {
        console.log('🔔 Storage change detected for uploaded customers')
        handlePaymentRejected()
      }
    }
    
    // Poll for changes every 2 seconds (for same-tab updates)
    const pollInterval = setInterval(() => {
      const uploadedStored = localStorage.getItem('uploaded_customers_persist')
      if (uploadedStored) {
        try {
          const customers = JSON.parse(uploadedStored)
          // Only update if count changed or if there are rejected customers
          const hasRejected = customers.some((c: any) => c._isRejectedPayment)
          const currentHasRejected = uploadedCustomers.some((c: any) => c._isRejectedPayment)
          
          if (customers.length !== uploadedCustomers.length || (hasRejected && !currentHasRejected)) {
            console.log('🔄 Auto-refresh: Customer list changed, updating...')
            setUploadedCustomers(customers)
          }
        } catch (error) {
          console.error('Error polling customers:', error)
        }
      }
    }, 2000)
    
    window.addEventListener('paymentRejected', handlePaymentRejected)
    window.addEventListener('storage', handleStorageChange)
    
    return () => {
      window.removeEventListener('paymentRejected', handlePaymentRejected)
      window.removeEventListener('storage', handleStorageChange)
      clearInterval(pollInterval)
    }
  }, [uploadedCustomers.length])

  useEffect(() => {
    loadCustomers()
  }, [])

  // Persist uploaded customers to localStorage whenever they change
  useEffect(() => {
    if (uploadedCustomers.length > 0) {
      localStorage.setItem('uploaded_customers_persist', JSON.stringify(uploadedCustomers))
    }
  }, [uploadedCustomers])

  const loadCustomers = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/customers?page=1&limit=1000`)
      if (response.ok) {
        const data = await response.json()
        const list = (data.data || []).map((c: any) => ({
          id: c.id?.toString() || '',
          name: c.name || 'Unknown'
        }))
        setCustomers(list)
      }
    } catch (error) {
      console.error('Error loading customers:', error)
    } finally {
      setLoading(false)
    }
  }

  const searchCustomerInDatabase = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }
    
    setIsSearching(true)
    try {
      // Load customers using EXACT same function as admin page
      const storedTransactions = localStorage.getItem('confirmed_transactions')
      
      if (!storedTransactions) {
        console.log('⚠️ No confirmed transactions in localStorage')
        setSearchResults([])
        setIsSearching(false)
        return
      }

      const transactions = JSON.parse(storedTransactions)
      console.log('🔍 Total transactions in localStorage:', transactions.length)
      
      const customerMap = new Map()

      // Use EXACT same logic as admin customers page (line 1082-1148)
      transactions.forEach((trans, index) => {
        // Debug first few transactions
        if (index < 3) {
          console.log(`📋 Transaction ${index}:`, {
            customerName: trans.customerName,
            customer: trans.customer,
            amount: trans.amount,
            type: trans.type,
            approvalStatus: trans.approvalStatus
          })
        }

        // ONLY process APPROVED transactions
        if (trans.approvalStatus !== 'approved') {
          return
        }

        const customerName = (trans.customerName || trans.customer || 'Unknown').toLowerCase().trim()

        if (!customerMap.has(customerName)) {
          const now = new Date().toISOString()
          customerMap.set(customerName, {
            name: trans.customerName || trans.customer || 'Unknown',
            email: 'info@customer.local',
            phone: trans.customerPhone || '+251-9-XX-XX-XXXX',
            address: trans.customerAddress || 'Address not provided',
            city: 'Addis Ababa',
            balance: 0,
            status: 'Active',
            transactions: [],
            lastTransaction: now,
            memberSince: now,
            totalPurchases: 0,
            totalCredits: 0,
            totalRefunds: 0,
          })
        }

        const customer = customerMap.get(customerName)
        customer.transactions.push(trans)

        const amount = parseFloat(trans.amount) || 0
        
        // Debug balance calculation
        const beforeBalance = customer.balance
        
        // NEW BALANCE LOGIC:
        // Positive balance (+) = Customer owes us (credits)
        // Negative balance (-) = We owe customer (refunds/additional payments)
        
        if (trans.type === 'Payment') {
          // Regular purchase with items - no balance change
          customer.totalPurchases += 1
          console.log(`💰 Payment: ${amount} | Balance: ${beforeBalance} (no change)`)
        } else if (trans.type === 'Credit') {
          if (trans.isRefundCredit) {
            // Refund - we owe customer, DECREASE balance (make it negative)
            customer.balance -= amount
            customer.totalRefunds += amount
            console.log(`🔄 Refund: ${amount} | Balance: ${beforeBalance} → ${customer.balance} (we owe customer)`)
          } else if (trans.transactionType === 'Pay Credit') {
            // Customer paying off their debt - DECREASE balance
            customer.balance -= amount
            console.log(`💳 Pay Credit: ${amount} | Balance: ${beforeBalance} → ${customer.balance} (debt paid)`)
          } else {
            // Customer buying on credit - INCREASE balance (they owe us)
            customer.balance += amount
            console.log(`💳 Credit Purchase: ${amount} | Balance: ${beforeBalance} → ${customer.balance} (customer owes us)`)
          }
          customer.totalCredits += amount
        }

        if (new Date(trans.date) > new Date(customer.lastTransaction)) {
          customer.lastTransaction = trans.date
        }

        if (new Date(trans.date) < new Date(customer.memberSince)) {
          customer.memberSince = trans.date
        }
      })

      const allCustomers = Array.from(customerMap.values()).sort((a, b) => b.balance - a.balance)
      
      console.log('👥 All customers with balances:', allCustomers.map(c => ({
        name: c.name,
        balance: c.balance,
        totalCredits: c.totalCredits
      })))
      
      // Filter by search query
      const filtered = allCustomers.filter((c: any) => 
        c.name.toLowerCase().includes(query.toLowerCase())
      )
      
      console.log('✅ Filtered customers:', filtered.map(c => ({
        name: c.name,
        balance: c.balance,
        totalCredits: c.totalCredits
      })))
      
      setSearchResults(filtered)
    } catch (error) {
      console.error('❌ Error searching customers:', error)
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }

  const handleExcelUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setUploadProgress(10)

    try {
      const XLSX = await import('xlsx')
      const reader = new FileReader()

      reader.onload = (e) => {
        setUploadProgress(30)
        const data = e.target?.result
        const workbook = XLSX.read(data, { type: 'array' })
        const worksheet = workbook.Sheets[workbook.SheetNames[0]]
        const jsonData = XLSX.utils.sheet_to_json(worksheet)

        setUploadProgress(50)

        const possibleColumns = ['Customers', 'Customer', 'Name', 'Customer Name', 'name', 'customers']
        let customerColumn = ''

        if (jsonData.length > 0) {
          const firstRow = jsonData[0] as Record<string, any>
          const allColumns = Object.keys(firstRow)
          
          console.log('🔍 Excel Debug Info:')
          console.log('All columns:', allColumns)
          console.log('First row data:', firstRow)
          
          // Try to find a column with standard customer names
          customerColumn = possibleColumns.find(col => col in firstRow) || ''
          
          // If not found, use smart detection:
          // 1. Prefer the LAST column (usually contains customer/buyer names)
          // 2. Skip columns with only numbers
          // 3. Look for columns with text values (containing letters)
          if (!customerColumn && allColumns.length > 0) {
            // Start from the last column and work backwards
            for (let i = allColumns.length - 1; i >= 0; i--) {
              const col = allColumns[i]
              const sampleValue = String(firstRow[col] || '').trim()
              
              // Check if value contains letters (not just numbers)
              if (sampleValue && /[a-zA-Z]/.test(sampleValue)) {
                customerColumn = col
                console.log(`✅ Selected column "${col}" with sample value: "${sampleValue}"`)
                break
              }
            }
            
            // Fallback: use last column if no text column found
            if (!customerColumn) {
              customerColumn = allColumns[allColumns.length - 1]
              console.log(`⚠️ Fallback to last column: "${customerColumn}"`)
            }
          }
          
          console.log(`📋 Final customer column: "${customerColumn}"`)
        }

        const extractedCustomers: UploadedCustomer[] = jsonData
          .map((row: any, index: number) => {
            const customerName = row[customerColumn]?.toString().trim() || ''
            if (!customerName) return null

            const inDatabase = customers.some(c => 
              c.name.toLowerCase() === customerName.toLowerCase()
            )

            return {
              ...row,
              _uploadId: `${Date.now()}_${index}`, // Unique ID for each uploaded customer
              name: customerName,
              matched: inDatabase,
              inDatabase: inDatabase
            }
          })
          .filter((item): item is UploadedCustomer => item !== null)

        setUploadProgress(80)
        setUploadedCustomers(extractedCustomers)
        setUploadProgress(100)

        setTimeout(() => setUploadProgress(0), 2000)
      }

      reader.readAsArrayBuffer(file)
    } catch (error) {
      console.error('Error reading Excel file:', error)
      alert('Error reading Excel file. Please make sure it\'s a valid Excel file.')
      setUploadProgress(0)
    }
  }

  return (
    <AdminLayout>
      <div style={{ 
        paddingBottom: '1rem', 
        background: 'linear-gradient(135deg, #f8fafc 0%, #f0f4f8 100%)', 
        minHeight: '100vh',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif',
      }}>
        {/* Bright Premium Header */}
        <div style={{
          background: 'linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)',
          color: '#1e293b',
          padding: '1.2rem 1.5rem',
          marginBottom: '1.2rem',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
          borderBottom: '1px solid rgba(59, 130, 246, 0.08)',
          position: 'relative',
          overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: '150px',
            height: '150px',
            background: 'radial-gradient(circle, rgba(59, 130, 246, 0.05) 0%, transparent 70%)',
            borderRadius: '50%',
            pointerEvents: 'none',
          }} />

          <div style={{ maxWidth: '1400px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1.5rem' }}>
              <div>
                <h1 style={{
                  fontSize: '1.3rem',
                  fontWeight: '900',
                  margin: 0,
                  color: '#0f172a',
                  letterSpacing: '-0.02em',
                }}>
                  Sales Dashboard
                </h1>
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
              }}>
                {/* Logout Button - Simple & Professional */}
                <button
                  onClick={handleLogout}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 1rem',
                    background: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '0.8rem',
                    transition: 'all 0.2s ease',
                    boxShadow: 'none',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#2563eb'
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(59, 130, 246, 0.2)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#3b82f6'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 1.5rem' }}>
          {/* KPI Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '1rem',
            marginBottom: '1.5rem',
          }}>
            <PremiumKPICard 
              icon={<Users size={20} color="#3b82f6" />}
              label="Total Customers" 
              value={new Set(uploadedCustomers.map(c => c.name.toLowerCase())).size}
              color="#3b82f6"
              trend={new Set(uploadedCustomers.map(c => c.name.toLowerCase())).size > 0 ? "Active" : "Empty"}
            />
            <PremiumKPICard 
              icon={<BarChart3 size={20} color="#10b981" />}
              label="Uploaded Items" 
              value={uploadedCustomers.length}
              color="#10b981"
              trend={uploadedCustomers.length > 0 ? "Ready" : "Pending"}
            />
            <PremiumKPICard 
              icon={<CheckCircle size={20} color="#8b5cf6" />}
              label="Approved Payments" 
              value={confirmedTransactions.filter(t => t.approvalStatus === 'approved').length}
              color="#8b5cf6"
              trend="Completed"
            />
            <PremiumKPICard 
              icon={<Clock size={20} color="#f59e0b" />}
              label="Pending Approval" 
              value={confirmedTransactions.filter(t => t.approvalStatus === 'pending' || !t.approvalStatus).length}
              color="#f59e0b"
              trend="Waiting"
            />
          </div>

          {/* PROFESSIONAL MODERN UPLOAD SECTION */}
          {uploadedCustomers.length === 0 && (
            <div style={{
              background: 'linear-gradient(135deg, #ffffff 0%, #f9fafb 100%)',
              borderRadius: '16px',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.06)',
              border: '1px solid #e5e7eb',
              overflow: 'hidden',
              marginBottom: '2rem',
              padding: '3rem 2.5rem',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif',
            }}>
              <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                <h3 style={{
                  fontSize: '1.75rem',
                  fontWeight: '950',
                  color: '#0f172a',
                  margin: '0 0 1rem 0',
                  letterSpacing: '-0.03em',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif',
                }}>
                  Upload Customer Data
                </h3>
                <p style={{
                  fontSize: '0.95rem',
                  color: '#64748b',
                  margin: 0,
                  fontWeight: '500',
                }}>
                  Upload Excel file or search existing customers
                </p>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto auto',
                gap: '1rem',
                alignItems: 'center',
              }}>
                <label style={{
                  position: 'relative',
                  cursor: 'pointer',
                }}>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleExcelUpload}
                    style={{ display: 'none' }}
                  />
                  <div
                    style={{
                      padding: '2rem',
                      border: '2px dashed #3b82f6',
                      borderRadius: '12px',
                      background: '#f0f4ff',
                      transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                      cursor: 'pointer',
                      position: 'relative',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#eff6ff'
                      e.currentTarget.style.borderColor = '#2563eb'
                      e.currentTarget.style.transform = 'translateY(-2px)'
                      e.currentTarget.style.boxShadow = '0 8px 16px rgba(59, 130, 246, 0.12)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = '#f0f4ff'
                      e.currentTarget.style.borderColor = '#3b82f6'
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.boxShadow = 'none'
                    }}
                    onClick={(e) => {
                      const input = (e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement)
                      input?.click()
                    }}
                  >
                    <p style={{
                      fontSize: '1.1rem',
                      fontWeight: '850',
                      color: '#3b82f6',
                      margin: 0,
                      letterSpacing: '-0.02em',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif',
                    }}>
                      Drop file here or click to browse
                    </p>
                  </div>
                </label>

                <button
                  onClick={(e) => {
                    const allInputs = document.querySelectorAll('input[type="file"]')
                    const fileInput = allInputs[allInputs.length - 1] as HTMLInputElement
                    fileInput?.click()
                  }}
                  style={{
                    padding: '1.2rem 2.8rem',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    fontWeight: '800',
                    fontSize: '0.95rem',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    letterSpacing: '0.05em',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 6px 20px rgba(59, 130, 246, 0.3)',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)'
                    e.currentTarget.style.boxShadow = '0 10px 30px rgba(59, 130, 246, 0.4)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0) scale(1)'
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(59, 130, 246, 0.3)'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="17 8 12 3 7 8"/>
                      <line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                    <span>UPLOAD FILE</span>
                  </span>
                </button>
                
                <button
                  onClick={() => setShowSearchModal(true)}
                  title="Search Customer"
                  style={{
                    width: '58px',
                    height: '58px',
                    padding: 0,
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '14px',
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    boxShadow: '0 6px 20px rgba(16, 185, 129, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-3px) scale(1.05)'
                    e.currentTarget.style.boxShadow = '0 12px 35px rgba(16, 185, 129, 0.45)'
                    e.currentTarget.style.background = 'linear-gradient(135deg, #059669 0%, #047857 100%)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0) scale(1)'
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.35)'
                    e.currentTarget.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                  }}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"/>
                    <path d="m21 21-4.35-4.35"/>
                  </svg>
                  <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'radial-gradient(circle at center, rgba(255,255,255,0.2) 0%, transparent 70%)',
                    opacity: 0,
                    transition: 'opacity 0.3s ease',
                    pointerEvents: 'none',
                  }} />
                </button>
              </div>

              {uploadProgress > 0 && uploadProgress < 100 && (
                <div style={{ marginTop: '2rem' }}>
                  <div style={{
                    width: '100%',
                    height: '8px',
                    background: '#e5e7eb',
                    borderRadius: '4px',
                    overflow: 'hidden',
                    marginBottom: '0.75rem',
                  }}>
                    <div style={{
                      width: `${uploadProgress}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)',
                      transition: 'width 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
                      borderRadius: '4px',
                    }} />
                  </div>
                  <p style={{ 
                    fontSize: '0.85rem', 
                    color: '#6b7280', 
                    margin: 0, 
                    fontWeight: '700',
                    fontFamily: 'inherit',
                    letterSpacing: '0.01em',
                  }}>
                    {uploadProgress}% uploading...
                  </p>
                </div>
              )}

              {uploadProgress === 100 && (
                <div style={{
                  marginTop: '2rem',
                  padding: '1rem 1.5rem',
                  background: '#ecfdf5',
                  border: '1px solid #d1fae5',
                  borderRadius: '10px',
                  color: '#065f46',
                  fontSize: '0.95rem',
                  fontWeight: '800',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  animation: 'slideIn 0.4s ease-out',
                  fontFamily: 'inherit',
                  letterSpacing: '0.01em',
                }}>
                  <CheckCircle size={20} color="#065f46" />
                  File uploaded successfully!
                </div>
              )}
            </div>
          )}

          {uploadedCustomers.length > 0 && (
            <div style={{
              background: 'white',
              borderRadius: '16px',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
              border: '1px solid rgba(0, 0, 0, 0.05)',
              overflow: 'hidden',
            }}>
              <div style={{
                padding: '2rem 2rem 1.5rem 2rem',
              }}>
                <h3 style={{
                  fontSize: '1.3rem',
                  fontWeight: '800',
                  color: '#0f172a',
                  margin: '0 0 1.5rem 0',
                  letterSpacing: '-0.01em',
                }}>
                  Customers List
                </h3>

                <div style={{
                  display: 'flex',
                  gap: '1rem',
                  alignItems: 'center',
                }}>
                  <div style={{
                    flex: 1,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                  }}>
                    <input
                      type="text"
                      placeholder="Search customers..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.85rem 1rem',
                        border: '1.5px solid #e2e8f0',
                        borderRadius: '10px',
                        fontSize: '0.95rem',
                        background: '#f8fafc',
                        outline: 'none',
                        transition: 'all 0.2s ease',
                        fontFamily: 'inherit',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#3b82f6'
                        e.currentTarget.style.background = 'white'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#e2e8f0'
                        e.currentTarget.style.background = '#f8fafc'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    />
                  </div>

                  {uploadedCustomers.length === 0 && (
                    <button
                      onClick={() => {
                        // Clear uploaded customers
                        localStorage.removeItem('uploaded_customers_persist')
                        setUploadedCustomers([])
                        setSearchQuery('')
                        setSelectedCustomer(null)
                      }}
                      style={{
                        padding: '0.85rem 1.5rem',
                        background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        transition: 'all 0.2s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        fontFamily: 'inherit',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)'
                        e.currentTarget.style.boxShadow = '0 8px 16px rgba(99, 102, 241, 0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      New Upload
                    </button>
                  )}
                </div>
              </div>

              <div style={{
                padding: '0 2rem 2rem 2rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
              }}>
                {(() => {
                  // AGGRESSIVE DEDUPLICATION: Get unique customer names
                  const seen = new Set<string>()
                  const uniqueCustomers: (UploadedCustomer & { _allDuplicates?: UploadedCustomer[] })[] = []
                  
                  uploadedCustomers.forEach(customer => {
                    const nameLower = customer.name.toLowerCase()
                    const isRejected = (customer as any)._isRejectedPayment
                    
                    // Create unique key: name + rejected status
                    const uniqueKey = `${nameLower}_${isRejected ? 'rejected' : 'normal'}`
                    
                    if (!seen.has(uniqueKey)) {
                      seen.add(uniqueKey)
                      // Get ALL duplicates for this customer (matching both name AND rejected status)
                      const allDuplicates = uploadedCustomers.filter(
                        c => c.name.toLowerCase() === nameLower && 
                             (c as any)._isRejectedPayment === isRejected
                      )
                      const deduped = {
                        ...customer,
                        _allDuplicates: allDuplicates
                      }
                      uniqueCustomers.push(deduped)
                    }
                  })
                  
                  // Sort: Rejected customers first, then normal customers
                  return uniqueCustomers
                    .filter(customer => 
                      customer.name.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .sort((a, b) => {
                      const aRejected = (a as any)._isRejectedPayment ? 1 : 0
                      const bRejected = (b as any)._isRejectedPayment ? 1 : 0
                      // Rejected (1) comes before normal (0), so reverse order
                      return bRejected - aRejected
                    })
                    .map((customer, index) => (
                  <div
                    key={index}
                    onClick={() => setSelectedCustomer(customer)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1.25rem',
                      padding: '1rem 1.5rem',
                      background: '#ffffff',
                      borderRadius: '16px',
                      border: '1px solid #e5e7eb',
                      transition: 'all 0.3s ease',
                      cursor: 'pointer',
                      position: 'relative',
                      overflow: 'visible',
                      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(168, 85, 247, 0.15)'
                      e.currentTarget.style.borderColor = '#e9d5ff'
                      e.currentTarget.style.backgroundColor = '#faf5ff'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)'
                      e.currentTarget.style.borderColor = '#e5e7eb'
                      e.currentTarget.style.backgroundColor = '#ffffff'
                    }}
                  >
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #a855f7 0%, #d946ef 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontWeight: '900',
                      fontSize: '0.9rem',
                      flexShrink: 0,
                      boxShadow: '0 4px 15px rgba(168, 85, 247, 0.3)',
                    }}>
                      {customer.name.charAt(0).toUpperCase() + customer.name.charAt(1).toLowerCase()}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{
                        fontSize: '0.95rem',
                        fontWeight: '600',
                        color: '#1f2937',
                        margin: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        letterSpacing: '-0.01em',
                      }}>
                        {customer.name}
                      </p>
                      {(customer as any)._isRejectedPayment && (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          marginTop: '0.4rem',
                          padding: '0.25rem 0.6rem',
                          background: '#fee2e2',
                          color: '#dc2626',
                          borderRadius: '6px',
                          fontSize: '0.7rem',
                          fontWeight: '700',
                          border: '1px solid #fecaca',
                        }}>
                          Payment Rejected - Resubmit
                        </span>
                      )}
                    </div>

                    {customer.matched && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #a855f7 0%, #d946ef 100%)',
                        color: 'white',
                        fontSize: '0.85rem',
                        fontWeight: '900',
                        boxShadow: '0 2px 8px rgba(168, 85, 247, 0.25)',
                        flexShrink: 0,
                      }}>
                        ✓
                      </div>
                    )}
                  </div>
                    ))
                })()}
              </div>

              <div style={{
                background: 'linear-gradient(135deg, #f8fafc 0%, #f3f4f6 100%)',
                borderTop: '1px solid #e2e8f0',
                borderRadius: '0 0 16px 16px',
                padding: '1.25rem 2rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.85rem',
                color: '#64748b',
                fontWeight: '600',
              }}>
                <span style={{display: 'flex', alignItems: 'center', gap: '6px'}}><CheckCircle size={14} color="#3b82f6" /> Showing <strong style={{ color: '#3b82f6' }}>{new Set(uploadedCustomers.map(c => c.name.toLowerCase())).size}</strong> unique customers</span>
              </div>
            </div>
          )}
        </div>

        {selectedCustomer && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            backdropFilter: 'blur(4px)',
            padding: '1rem',
          }}>
            <div style={{
              background: 'white',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '420px',
              maxHeight: '75vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
              overflow: 'hidden',
            }}>
              {/* Modal Header - Red gradient for rejected, normal for regular */}
              <div style={{
                background: (selectedCustomer as any)?._isRejectedPayment
                  ? 'linear-gradient(135deg, #dc2626 0%, #b91c1c 50%, #991b1b 100%)'
                  : 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)',
                padding: '1.25rem 1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {/* Avatar circle */}
                  <div style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                    fontWeight: 900,
                    color: 'white',
                    flexShrink: 0,
                    border: '2px solid rgba(255,255,255,0.3)'
                  }}>
                    {selectedCustomer.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 style={{
                      fontSize: '1.1rem',
                      fontWeight: '900',
                      color: 'white',
                      margin: 0,
                      letterSpacing: '-0.01em',
                    }}>
                      {selectedCustomer.name}
                    </h2>
                    <p style={{
                      fontSize: '0.8rem',
                      color: 'rgba(255,255,255,0.8)',
                      margin: '3px 0 0 0',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      {(selectedCustomer as any)?._isRejectedPayment ? (
                        <>
                          <span style={{
                            background: 'rgba(255,255,255,0.2)',
                            padding: '2px 8px',
                            borderRadius: '20px',
                            fontSize: '10px',
                            fontWeight: 800,
                            letterSpacing: '0.05em',
                            textTransform: 'uppercase'
                          }}>⛔ Payment Rejected</span>
                        </>
                      ) : 'Customer Details'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCustomer(null)}
                  style={{
                    background: 'rgba(255,255,255,0.2)',
                    border: '1px solid rgba(255,255,255,0.3)',
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s ease',
                    color: 'white',
                    flexShrink: 0,
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.35)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.2)' }}
                >
                  <X size={18} />
                </button>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem', WebkitOverflowScrolling: 'touch' as any }}>
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  {(() => {
                    // Check if this is a rejected customer
                    const isRejectedCustomer = (selectedCustomer as any)?._isRejectedPayment
                    const rejectedTransaction = (selectedCustomer as any)?._rejectedTransaction
                    
                    // REJECTED CUSTOMER: Lookup Excel fields from confirmed_transactions localStorage
                    if (isRejectedCustomer) {
                      // Get confirmed_transactions from localStorage
                      const stored = localStorage.getItem('confirmed_transactions')
                      let excelFields: Array<[string, any]> = []
                      
                      if (stored) {
                        try {
                          const confirmedTransactions = JSON.parse(stored)
                          
                          // Find matching transaction by customer name
                          const matchedTransaction = confirmedTransactions.find((t: any) => {
                            const tCustomerName = (t.customer?.name || t.customerData?.name || t.customerName || '').toLowerCase().trim()
                            const selectedCustomerName = selectedCustomer.name.toLowerCase().trim()
                            return tCustomerName === selectedCustomerName
                          })
                          
                          if (matchedTransaction) {
                            // Extract Excel fields from ALL _allDuplicates items
                            const customerObj = matchedTransaction.customer || matchedTransaction.customerData
                            const allDuplicates = customerObj?._allDuplicates || [customerObj]
                            
                            if (allDuplicates.length > 0) {
                              
                              // Extract fields from each duplicate
                              const metadataFields = ['_rejectedTransaction', '_isRejectedPayment', 'matched', 'inDatabase', '_allDuplicates', '_uploadId']
                              
                              allDuplicates.forEach((excelData: any, idx: number) => {
                                const fields: Array<[string, any]> = []
                                for (const [key, value] of Object.entries(excelData)) {
                                  if (metadataFields.includes(key)) continue
                                  if (value === null || value === undefined) continue
                                  if (typeof value === 'object') continue
                                  const stringValue = String(value).trim()
                                  if (stringValue.length > 0) {
                                    fields.push([key, stringValue])
                                  }
                                }
                                if (fields.length > 0) {
                                  excelFields.push([`__copy_${idx}__`, idx] as any)
                                  excelFields.push(...fields)
                                }
                              })
                            } else {
                              console.warn('⚠️ No Excel data found in matched transaction')
                            }
                          } else {
                            console.warn('⚠️ No matching transaction found for customer:', selectedCustomer.name)
                          }
                        } catch (error) {
                          console.error('❌ Error parsing confirmed_transactions:', error)
                        }
                      } else {
                        console.warn('⚠️ No confirmed_transactions in localStorage')
                      }
                      
                      // If no Excel fields found, show debug info
                      if (excelFields.length === 0) {
                        return (
                          <div style={{
                            padding: '2rem',
                            background: 'linear-gradient(135deg, #fef2f2 0%, #fff1f2 100%)',
                            borderRadius: '16px',
                            border: '2px solid #fca5a5',
                            textAlign: 'center'
                          }}>
                            <div style={{ fontSize: '40px', marginBottom: '12px' }}>📭</div>
                            <div style={{ color: '#dc2626', fontWeight: 800, fontSize: '15px', marginBottom: '6px' }}>
                              No Transaction Details Found
                            </div>
                            <div style={{ color: '#9f1239', fontSize: '13px' }}>
                              No Excel data was found for <strong>{selectedCustomer.name}</strong>
                            </div>
                          </div>
                        )
                      }
                      
                      // Display Excel fields - clean minimal design
                      return (() => {
                        const copies: Array<Array<[string, any]>> = []
                        let cur: Array<[string, any]> = []
                        for (const [k, v] of excelFields) {
                          if (k.startsWith('__copy_')) { if (cur.length) copies.push(cur); cur = [] }
                          else cur.push([k, v])
                        }
                        if (cur.length) copies.push(cur)

                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {copies.map((fields, ci) => (
                              <div key={ci}>
                                {copies.length > 1 && (
                                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#6366f1', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                                    Item {ci + 1}
                                  </div>
                                )}
                                <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                                  {fields.map(([key, value], i) => (
                                    <div key={key} style={{
                                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                      padding: '7px 12px', background: i % 2 === 0 ? 'white' : '#fafafa',
                                      borderBottom: i < fields.length - 1 ? '1px solid #f1f5f9' : 'none',
                                      gap: '8px',
                                    }}>
                                      <span style={{ fontSize: '10px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em', flexShrink: 0 }}>
                                        {key.replace(/_/g, ' ')}
                                      </span>
                                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', textAlign: 'right', wordBreak: 'break-word' }}>
                                        {value}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )
                      })()
                    }
                    
                    // NORMAL CUSTOMER: Handle regular uploaded customers with _allDuplicates
                    const allDuplicates = (selectedCustomer as any)?._allDuplicates || [selectedCustomer]
                    
                    // Check if we have displayable data
                    const hasAnyData = allDuplicates.some((dup: any) => {
                      return Object.entries(dup).some(([key, value]) => {
                        if (key.startsWith('_') || ['name', 'matched', 'inDatabase'].includes(key)) return false
                        if (value === null || value === undefined || typeof value === 'object') return false
                        return String(value).trim().length > 0
                      })
                    })
                    
                    // If no data, show debug
                    if (!hasAnyData) {
                      return (
                        <div style={{
                          padding: '2rem',
                          background: '#1f2937',
                          color: '#10b981',
                          borderRadius: '16px',
                          border: '2px solid #ef4444',
                          fontFamily: 'monospace',
                          fontSize: '11px',
                          maxHeight: '500px',
                          overflowY: 'auto'
                        }}>
                          <div style={{ color: '#ef4444', fontWeight: 800, marginBottom: '12px', fontSize: '14px' }}>
                            🚨 NO ITEM DETAILS AVAILABLE
                          </div>
                          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#10b981' }}>
                            {JSON.stringify(selectedCustomer, null, 2)}
                          </pre>
                        </div>
                      )
                    }
                    
                    // Display normal customer data
                    return allDuplicates.map((duplicate: any, idx: number) => (
                      <div key={idx} style={{
                        padding: '1.5rem',
                        background: idx === 0 ? 'linear-gradient(135deg, #dbeafe 0%, #eff6ff 100%)' : '#f8fafc',
                        borderRadius: '12px',
                        border: idx === 0 ? '2px solid #93c5fd' : '1px solid #e2e8f0',
                        position: 'relative',
                      }}>
                        {allDuplicates.length > 1 && (
                          <div style={{
                            position: 'absolute',
                            top: '0.75rem',
                            right: '0.75rem',
                            background: '#3b82f6',
                            color: 'white',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '6px',
                            fontSize: '0.7rem',
                            fontWeight: '800',
                          }}>
                            Copy {idx + 1}
                          </div>
                        )}
                        
                        <div style={{ display: 'grid', gap: '1rem', marginTop: idx === 0 && allDuplicates.length > 1 ? '1.5rem' : '0' }}>
                          {Object.entries(duplicate)
                            .filter(([key]) => !key.startsWith('_') && !['name', 'matched', 'inDatabase'].includes(key))
                            .map(([key, value]) => {
                              // Skip if value is object, array, null, or undefined
                              if (value === null || value === undefined || typeof value === 'object') {
                                return null
                              }
                              
                              // Skip empty values
                              const stringValue = String(value).trim()
                              if (!stringValue) {
                                return null
                              }
                              
                              // Color coding based on field type
                              const lowerKey = key.toLowerCase()
                              const isItemName = lowerKey.includes('item')
                              const isQty = lowerKey.includes('qty') || lowerKey.includes('quantity')
                              const isPrice = lowerKey.includes('price') || lowerKey.includes('selling')
                              const isTotal = lowerKey === 'total' || lowerKey.includes('total')
                              const isPurchase = lowerKey.includes('purchase')
                              
                              // Determine color
                              let color = '#64748b' // default gray
                              if (isItemName) color = '#e11d48' // red
                              else if (isQty) color = '#059669' // green
                              else if (isPrice) color = '#2563eb' // blue
                              else if (isPurchase) color = '#dc2626' // dark red
                              else if (isTotal) color = '#7c3aed' // purple
                              
                              return (
                                <div key={key} style={{
                                  padding: '0.85rem 1rem',
                                  background: 'rgba(255, 255, 255, 0.6)',
                                  borderRadius: '10px',
                                  border: '1px solid rgba(255, 255, 255, 0.8)',
                                }}>
                                  <p style={{
                                    fontSize: '0.7rem',
                                    fontWeight: '800',
                                    color: color,
                                    margin: '0 0 0.35rem 0',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                  }}>
                                    {String(key).replace(/_/g, ' ')}
                                  </p>
                                  <p style={{
                                    fontSize: '0.95rem',
                                    fontWeight: '800',
                                    color: '#1f2937',
                                    margin: 0,
                                  }}>
                                    {stringValue}
                                  </p>
                                </div>
                              )
                            })}
                        </div>
                      </div>
                    ))
                  })()}

                  {(() => {
                    // Calculate TOTAL from ALL duplicates
                    const allDuplicates = (selectedCustomer as any)?._allDuplicates || [selectedCustomer]
                    let totalQty = 0
                    let totalAmount = 0
                    
                    allDuplicates.forEach((dup: any) => {
                      for (const [key, val] of Object.entries(dup)) {
                        const lowerKey = key.toLowerCase()
                        if (lowerKey.includes('qty') || lowerKey.includes('quantity')) {
                          totalQty += isNaN(parseFloat(val)) ? 0 : parseFloat(val)
                        }
                        if (lowerKey === 'total' || (lowerKey.includes('total') && !lowerKey.includes('qty'))) {
                          totalAmount += isNaN(parseFloat(val)) ? 0 : parseFloat(val)
                        }
                      }
                    })
                    
                    return totalAmount > 0 ? (
                      <div style={{
                        padding: '1.5rem',
                        background: 'linear-gradient(135deg, #dcfce7 0%, #f0fdf4 100%)',
                        borderRadius: '12px',
                        border: '2px solid #86efac',
                        textAlign: 'center',
                        marginTop: '1rem',
                      }}>
                        <p style={{
                          fontSize: '0.7rem',
                          fontWeight: '800',
                          color: '#15803d',
                          margin: '0 0 0.5rem 0',
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                        }}>
                          TOTAL ALL ITEMS ({allDuplicates.length} copies)
                        </p>
                        <p style={{
                          fontSize: '1.5rem',
                          fontWeight: '900',
                          color: '#16a34a',
                          margin: 0,
                        }}>
                          {totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </p>
                        <p style={{
                          fontSize: '0.8rem',
                          fontWeight: '700',
                          color: '#22c55e',
                          margin: '0.5rem 0 0 0',
                        }}>
                          Qty: {totalQty} | Copies: {allDuplicates.length}
                        </p>
                      </div>
                    ) : null
                  })()}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '1.25rem', padding: '0 0 1rem 0' }}>
                    <button
                      onClick={() => {
                        // AGGRESSIVE: Calculate TOTAL from ALL DUPLICATES
                        const allDuplicates = (selectedCustomer as any)?._allDuplicates || [selectedCustomer]
                        let totalAmount = 0
                        
                        allDuplicates.forEach((dup: any) => {
                          for (const [key, val] of Object.entries(dup)) {
                            const lowerKey = key.toLowerCase()
                            if (lowerKey === 'total' || (lowerKey.includes('total') && !lowerKey.includes('qty'))) {
                              totalAmount += isNaN(parseFloat(val)) ? 0 : parseFloat(val)
                            }
                          }
                        })
                        
                        // Fallback: if no total found, calculate from first duplicate
                        if (totalAmount === 0) {
                          for (const [key, val] of Object.entries(selectedCustomer)) {
                            const lowerKey = key.toLowerCase()
                            if (lowerKey.includes('qty') || lowerKey.includes('quantity')) {
                              const qty = isNaN(parseFloat(val)) ? 0 : parseFloat(val)
                              
                              for (const [k2, v2] of Object.entries(selectedCustomer)) {
                                if (k2.toLowerCase().includes('price') || k2.toLowerCase().includes('selling')) {
                                  const price = isNaN(parseFloat(v2)) ? 0 : parseFloat(v2)
                                  totalAmount = qty * price * allDuplicates.length
                                  break
                                }
                              }
                              break
                            }
                          }
                        }
                        
                        setPaymentAmount(totalAmount.toString())
                        setShowPayModal(true)
                      }}
                      style={{
                        padding: '1rem',
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        fontWeight: '700',
                        fontSize: '0.9rem',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)'
                        e.currentTarget.style.boxShadow = '0 8px 16px rgba(16, 185, 129, 0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <CreditCard size={16} style={{marginRight: '6px'}} /> Payment
                    </button>
                    <button
                      onClick={() => {
                        // AGGRESSIVE: Calculate TOTAL from ALL DUPLICATES
                        const allDuplicates = (selectedCustomer as any)?._allDuplicates || [selectedCustomer]
                        let totalAmount = 0
                        
                        allDuplicates.forEach((dup: any) => {
                          for (const [key, val] of Object.entries(dup)) {
                            const lowerKey = key.toLowerCase()
                            if (lowerKey === 'total' || (lowerKey.includes('total') && !lowerKey.includes('qty'))) {
                              totalAmount += isNaN(parseFloat(val)) ? 0 : parseFloat(val)
                            }
                          }
                        })
                        
                        // Fallback: if no total found, calculate from first duplicate
                        if (totalAmount === 0) {
                          for (const [key, val] of Object.entries(selectedCustomer)) {
                            const lowerKey = key.toLowerCase()
                            if (lowerKey.includes('qty') || lowerKey.includes('quantity')) {
                              const qty = isNaN(parseFloat(val)) ? 0 : parseFloat(val)
                              
                              for (const [k2, v2] of Object.entries(selectedCustomer)) {
                                if (k2.toLowerCase().includes('price') || k2.toLowerCase().includes('selling')) {
                                  const price = isNaN(parseFloat(v2)) ? 0 : parseFloat(v2)
                                  totalAmount = qty * price * allDuplicates.length
                                  break
                                }
                              }
                              break
                            }
                          }
                        }
                        
                        setCreditAmount(totalAmount.toString())
                        setShowCreditModal(true)
                      }}
                      style={{
                        padding: '1rem',
                        background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        fontWeight: '700',
                        fontSize: '0.9rem',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)'
                        e.currentTarget.style.boxShadow = '0 8px 16px rgba(59, 130, 246, 0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <DollarSign size={16} style={{marginRight: '6px'}} /> Credit
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {showPayModal && selectedCustomer && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1001,
            backdropFilter: 'blur(4px)',
            padding: '1rem',
          }}>
            <div style={{
              background: 'white',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '500px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
              border: '1px solid rgba(0, 0, 0, 0.05)',
              overflow: 'hidden',
            }}>
              <div style={{
                background: 'linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)',
                padding: '2rem 2rem 1.5rem 2rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                position: 'sticky',
                top: 0,
                zIndex: 10,
              }}>
                <div>
                  <h2 style={{
                    fontSize: '1.5rem',
                    fontWeight: '900',
                    color: '#0f172a',
                    margin: 0,
                    letterSpacing: '-0.01em',
                  }}>
                    Payment Confirmation
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
                    <p style={{
                      fontSize: '0.85rem',
                      color: '#64748b',
                      margin: 0,
                      fontWeight: '600',
                    }}>
                      {selectedCustomer.name}
                    </p>
                    {paymentAmount && (
                      <span style={{
                        fontSize: '0.9rem',
                        fontWeight: '800',
                        color: '#2563eb',
                        background: '#dbeafe',
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                      }}>
                        {(() => {
                          const mainAmount = parseFloat(paymentAmount) || 0
                          const additionalBankTotal = additionalBanks.reduce((sum, bank) => sum + (parseFloat(bank.amount) || 0), 0)
                          const total = mainAmount + additionalBankTotal
                          return total.toLocaleString('en-US', { minimumFractionDigits: 2 })
                        })()}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setShowPayModal(false)}
                  style={{
                    background: '#f1f5f9',
                    border: 'none',
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s ease',
                    color: '#64748b',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#e2e8f0'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#f1f5f9'
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
                <div style={{ display: 'grid', gap: '1.5rem' }}>
                  
                  {/* Simple Items Price Display - Clean & Visible */}
                  {(() => {
                    // Calculate total items price from selected customer's duplicates
                    const allDuplicates = uploadedCustomers.filter(c => c.name === selectedCustomer?.name) || []
                    const totalItemsPrice = allDuplicates.reduce((sum: number, item: any) => {
                      const price = parseFloat(String(item['Selling Price'] || item['selling price'] || item['Price'] || item['price'] || 0))
                      const qty = parseFloat(String(item['Total Qty'] || item['total qty'] || item['Qty'] || item['qty'] || item['Quantity'] || item['quantity'] || 1))
                      return sum + (price * qty)
                    }, 0)

                    return (
                      <div style={{
                        padding: '1rem 1.25rem',
                        background: '#f8fafc',
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}>
                        <span style={{fontSize: '0.9rem', fontWeight: '600', color: '#64748b'}}>
                          Total Items Price
                        </span>
                        <span style={{fontSize: '1.1rem', fontWeight: '800', color: '#0f172a'}}>
                          {totalItemsPrice > 0 ? totalItemsPrice.toLocaleString('en-US', { minimumFractionDigits: 2 }) : '0.00'} ETB
                        </span>
                      </div>
                    )
                  })()}

                  <div>
                    <label style={{
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      color: '#64748b',
                      display: 'block',
                      marginBottom: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Amount (ብር)
                    </label>
                    <input
                      type="number"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder="Enter amount"
                      style={{
                        width: '100%',
                        padding: '0.85rem 1rem',
                        border: '1.5px solid #e2e8f0',
                        borderRadius: '12px',
                        fontSize: '1rem',
                        background: '#f8fafc',
                        outline: 'none',
                        transition: 'all 0.2s ease',
                        fontFamily: 'inherit',
                        fontWeight: '600',
                        boxSizing: 'border-box',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#3b82f6'
                        e.currentTarget.style.background = 'white'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#e2e8f0'
                        e.currentTarget.style.background = '#f8fafc'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    />
                  </div>

                  {/* BANK SELECTION DROPDOWN */}
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      Select Bank
                    </label>
                    <div style={{ position: 'relative' }}>
                      <select
                        value={selectedBank}
                        onChange={(e) => { setSelectedBank(e.target.value); setVerifyStatus('idle'); setVerifyData(null); }}
                        style={{
                          width: '100%',
                          padding: '0.85rem 2.5rem 0.85rem 1rem',
                          border: '1.5px solid #e2e8f0',
                          borderRadius: '12px',
                          fontSize: '0.95rem',
                          fontWeight: 700,
                          color: '#0f172a',
                          background: 'white',
                          outline: 'none',
                          cursor: 'pointer',
                          appearance: 'none',
                          fontFamily: 'inherit',
                          boxSizing: 'border-box',
                          transition: 'border-color 0.2s',
                        }}
                        onFocus={(e) => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.1)' }}
                        onBlur={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = 'none' }}
                      >
                        <option value="CBE">CBE — Commercial Bank of Ethiopia</option>
                        <option value="BOA">BOA — Bank of Abyssinia</option>
                        <option value="Dashen">Dashen Bank</option>
                        <option value="Awash">Awash Bank</option>
                        <option value="Cash">Cash</option>
                      </select>
                      {/* Custom dropdown arrow */}
                      <div style={{
                        position: 'absolute', right: '14px', top: '50%',
                        transform: 'translateY(-50%)', pointerEvents: 'none',
                        color: '#6366f1', fontSize: '14px',
                      }}>
                        ▼
                      </div>
                    </div>
                  </div>

                  {/* VERIFY PAYMENT SECTION */}
                  <div style={{ background: '#f8fafc', borderRadius: '14px', border: '1.5px solid #e2e8f0', padding: '16px', display: 'grid', gap: '12px' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                      </svg>
                      Payment Verification
                    </div>

                    {/* Transaction ID row */}
                    <div>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '5px' }}>
                        Transaction ID *
                      </label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input type="text" value={paymentReference}
                          onChange={(e) => { setPaymentReference(e.target.value); setVerifyStatus('idle'); setVerifyData(null); }}
                          placeholder={
                            selectedBank === 'CBE' ? 'FT26326L38T6 or receipt link' :
                            selectedBank === 'BOA' ? 'BOA slip link or ref' :
                            selectedBank === 'Dashen' ? '387ETAP2522000WK' :
                            selectedBank === 'Awash' ? 'Share link from SMS' :
                            selectedBank === 'Cash' ? 'No verification needed' :
                            'Enter transaction ID'
                          }
                          style={{
                            flex: 1, padding: '0.8rem 1rem',
                            border: verifyStatus === 'verified' ? '1.5px solid #22c55e' :
                                    verifyStatus === 'failed' ? '1.5px solid #ef4444' : '1.5px solid #cbd5e1',
                            borderRadius: '10px', fontSize: '0.9rem',
                            background: verifyStatus === 'verified' ? '#f0fdf4' :
                                        verifyStatus === 'failed' ? '#fef2f2' : 'white',
                            outline: 'none', fontFamily: 'inherit', fontWeight: 600,
                            boxSizing: 'border-box', transition: 'all 0.2s',
                          }} />
                        <button
                          onClick={async () => {
                            if (!paymentReference.trim() || selectedBank === 'Cash') return
                            setVerifyStatus('loading'); setVerifyData(null)
                            try {
                              const ctrl = new AbortController()
                              const tid = setTimeout(() => ctrl.abort(), 25000)
                              const res = await fetch('/api/verify-payment', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ transactionId: paymentReference.trim(), bank: selectedBank, account: verifyAccount.trim() }),
                                signal: ctrl.signal,
                              })
                              clearTimeout(tid)
                              const result = await res.json()
                              console.log('🔍 DEBUG - Verification Result:', result)
                              if (result.success && result.verified) {
                                setVerifyStatus('verified'); setVerifyData(result.data)
                                console.log('🔍 DEBUG - Stored Verify Data:', result.data)
                                console.log('🔍 DEBUG - Receiver Name from Verify:', result.data?.receiver_name)
                                // Save account number for future use
                                if (verifyAccount.trim()) {
                                  const updated = [verifyAccount.trim(), ...savedAccounts.filter(a => a !== verifyAccount.trim())].slice(0, 10)
                                  setSavedAccounts(updated)
                                  localStorage.setItem('saved_verify_accounts', JSON.stringify(updated))
                                }
                              } else {
                                setVerifyStatus('failed')
                                setVerifyData({ error: result.error, hint: result.hint, fallbackUrl: result.fallbackUrl })
                              }
                            } catch (e: any) {
                              setVerifyStatus('failed')
                              setVerifyData({ error: e?.name === 'AbortError' ? 'Timed out. Try again.' : 'Network error. Check connection.' })
                            }
                          }}
                          disabled={!paymentReference.trim() || verifyStatus === 'loading' || selectedBank === 'Cash'}
                          style={{
                            padding: '0.8rem 1rem', borderRadius: '10px', border: 'none',
                            cursor: (!paymentReference.trim() || selectedBank === 'Cash') ? 'not-allowed' : 'pointer',
                            fontWeight: 800, fontSize: '0.78rem', whiteSpace: 'nowrap', minWidth: '80px',
                            transition: 'all 0.2s',
                            background: verifyStatus === 'verified' ? 'linear-gradient(135deg,#22c55e,#16a34a)' :
                                        verifyStatus === 'failed' ? 'linear-gradient(135deg,#ef4444,#dc2626)' :
                                        verifyStatus === 'loading' ? '#94a3b8' :
                                        selectedBank === 'Cash' ? '#d1d5db' :
                                        'linear-gradient(135deg,#f59e0b,#d97706)',
                            color: 'white',
                          }}>
                          {verifyStatus === 'loading' ? (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}>
                              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                            </svg>
                          ) : verifyStatus === 'verified' ? (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                          ) : verifyStatus === 'failed' ? (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <line x1="18" y1="6" x2="6" y2="18"></line>
                              <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                          ) : selectedBank === 'Cash' ? '—' : (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="11" cy="11" r="8"></circle>
                              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Account Number */}
                    <div>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '5px' }}>
                        Account Number <span style={{ color: '#94a3b8', fontWeight: 500 }}>(optional)</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <input type="text" value={verifyAccount}
                          onChange={(e) => {
                            setVerifyAccount(e.target.value)
                            setVerifyStatus('idle')
                            setVerifyData(null)
                            setShowAccountSuggestions(true)
                          }}
                          onFocus={() => setShowAccountSuggestions(true)}
                          onBlur={() => setTimeout(() => setShowAccountSuggestions(false), 150)}
                          placeholder={selectedBank === 'CBE' ? 'Last 8 digits e.g. 57401608' : selectedBank === 'BOA' ? 'Last 5 digits e.g. 06171' : 'Account number (if required)'}
                          style={{
                            width: '100%', padding: '0.8rem 1rem', border: '1.5px solid #cbd5e1',
                            borderRadius: '10px', fontSize: '0.9rem', background: 'white',
                            outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
                            transition: 'border-color 0.2s',
                          }}
                          onFocusCapture={(e) => e.currentTarget.style.borderColor = '#6366f1'}
                          onBlurCapture={(e) => e.currentTarget.style.borderColor = '#cbd5e1'}
                        />

                        {/* Autocomplete dropdown */}
                        {showAccountSuggestions && savedAccounts.filter(a =>
                          a.includes(verifyAccount.trim()) || verifyAccount.trim() === ''
                        ).length > 0 && (
                          <div style={{
                            position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0,
                            background: 'white', borderRadius: '10px', zIndex: 50,
                            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                            border: '1px solid #e2e8f0', overflow: 'hidden',
                          }}>
                            <div style={{ padding: '6px 12px', fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', background: '#f8fafc', borderBottom: '1px solid #f1f5f9' }}>
                              Recent Accounts
                            </div>
                            {savedAccounts.filter(a =>
                              a.includes(verifyAccount.trim()) || verifyAccount.trim() === ''
                            ).map((account, i) => (
                              <div
                                key={i}
                                onMouseDown={() => {
                                  setVerifyAccount(account)
                                  setShowAccountSuggestions(false)
                                  setVerifyStatus('idle')
                                  setVerifyData(null)
                                }}
                                style={{
                                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                  padding: '10px 14px', cursor: 'pointer',
                                  borderBottom: i < savedAccounts.filter(a => a.includes(verifyAccount.trim()) || verifyAccount.trim() === '').length - 1 ? '1px solid #f8fafc' : 'none',
                                  transition: 'background 0.1s',
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#f5f3ff'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                      <rect x="2" y="5" width="20" height="14" rx="2"></rect>
                                      <line x1="2" y1="10" x2="22" y2="10"></line>
                                    </svg>
                                  </div>
                                  <span style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', letterSpacing: '0.02em' }}>{account}</span>
                                </div>
                                <button
                                  onMouseDown={(e) => {
                                    e.stopPropagation()
                                    const updated = savedAccounts.filter(a => a !== account)
                                    setSavedAccounts(updated)
                                    localStorage.setItem('saved_verify_accounts', JSON.stringify(updated))
                                  }}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#cbd5e1', padding: '2px', borderRadius: '4px', display: 'flex', alignItems: 'center' }}
                                  onMouseEnter={(e) => { e.currentTarget.style.color = '#ef4444' }}
                                  onMouseLeave={(e) => { e.currentTarget.style.color = '#cbd5e1' }}
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                  </svg>
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Verified result */}
                    {verifyStatus === 'verified' && verifyData && (
                      <div style={{ background: 'linear-gradient(135deg,#f0fdf4,#dcfce7)', border: '1.5px solid #86efac', borderRadius: '10px', padding: '12px' }}>
                        <div style={{ fontWeight: 800, color: '#15803d', fontSize: '0.85rem', marginBottom: '8px' }}>✅ Transaction Verified</div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                          {[
                            { label: 'Payer', value: verifyData.payer_name },
                            { label: 'Amount', value: verifyData.amount ? `${Number(verifyData.amount).toLocaleString()} ETB` : null },
                            { label: 'Receiver', value: verifyData.receiver_name },
                            { label: 'Date', value: verifyData.date },
                          ].filter(f => f.value).map(f => (
                            <div key={f.label} style={{ background: 'white', padding: '7px 10px', borderRadius: '7px', border: '1px solid #bbf7d0' }}>
                              <div style={{ fontSize: '9px', color: '#6b7280', fontWeight: 700, textTransform: 'uppercase' }}>{f.label}</div>
                              <div style={{ fontSize: '12px', fontWeight: 800, color: '#111827' }}>{f.value}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Failed result */}
                    {verifyStatus === 'failed' && verifyData && (
                      <div style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', borderRadius: '10px', padding: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                          <span>⚠️</span>
                          <div>
                            <div style={{ fontSize: '0.82rem', color: '#dc2626', fontWeight: 700 }}>{verifyData.error || 'Could not verify. You can still submit manually.'}</div>
                            {verifyData.hint && <div style={{ marginTop: '5px', fontSize: '0.74rem', color: '#854d0e', background: '#fef9c3', padding: '5px 8px', borderRadius: '6px', fontWeight: 600 }}>💡 {verifyData.hint}</div>}
                            {verifyData.fallbackUrl && (
                              <div style={{ marginTop: '8px' }}>
                                <a href={verifyData.fallbackUrl} target="_blank" rel="noopener noreferrer"
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', background: '#2563eb', color: 'white', borderRadius: '8px', fontSize: '0.78rem', fontWeight: 700, textDecoration: 'none' }}>
                                  🔗 Open Official Receipt Page
                                </a>
                                <div style={{ marginTop: '5px', fontSize: '0.72rem', color: '#6b7280' }}>
                                  Open the receipt, verify the amount and receiver, then come back to confirm payment.
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Additional Banks */}
                  {additionalBanks.map((bankPayment, index) => (
                    <div key={index} style={{ padding: '1rem', background: '#f8fafc', borderRadius: '12px', border: '1.5px solid #e2e8f0', marginTop: '0.75rem' }}>
                      {/* Header */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                          Bank #{index + 2}
                        </span>
                        <button onClick={() => setAdditionalBanks(additionalBanks.filter((_, i) => i !== index))}
                          style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '0.3rem 0.75rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>
                          Remove
                        </button>
                      </div>

                      <div style={{ display: 'grid', gap: '0.75rem' }}>
                        {/* Bank + Amount row */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                          <div>
                            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Bank</label>
                            <div style={{ position: 'relative' }}>
                              <select value={bankPayment.bank}
                                onChange={(e) => { const u = [...additionalBanks]; u[index].bank = e.target.value; u[index].verifyStatus = 'idle'; u[index].verifyData = null; setAdditionalBanks(u) }}
                                style={{ width: '100%', padding: '0.7rem 1.5rem 0.7rem 0.75rem', border: '1.5px solid #e2e8f0', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', background: 'white', outline: 'none', cursor: 'pointer', appearance: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}>
                                <option value="CBE">CBE</option>
                                <option value="BOA">BOA</option>
                                <option value="Dashen">Dashen</option>
                                <option value="Awash">Awash</option>
                                <option value="Cash">Cash</option>
                              </select>
                              <div style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#6366f1', fontSize: '10px' }}>▼</div>
                            </div>
                          </div>
                          <div>
                            <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Amount (ብር)</label>
                            <input type="number" value={bankPayment.amount}
                              onChange={(e) => { const u = [...additionalBanks]; u[index].amount = e.target.value; setAdditionalBanks(u) }}
                              placeholder="0.00"
                              style={{ width: '100%', padding: '0.7rem 0.75rem', border: '1.5px solid #e2e8f0', borderRadius: '8px', fontSize: '0.85rem', background: 'white', outline: 'none', fontFamily: 'inherit', fontWeight: 600, boxSizing: 'border-box' }} />
                          </div>
                        </div>

                        {/* Transaction ID + Verify */}
                        <div style={{ background: 'white', borderRadius: '10px', border: '1.5px solid #e2e8f0', padding: '10px' }}>
                          <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '8px' }}>
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                            Verify Payment
                          </div>
                          <div style={{ display: 'flex', gap: '6px', marginBottom: '6px' }}>
                            <input type="text" value={bankPayment.reason}
                              onChange={(e) => { const u = [...additionalBanks]; u[index].reason = e.target.value; u[index].verifyStatus = 'idle'; u[index].verifyData = null; setAdditionalBanks(u) }}
                              placeholder={bankPayment.bank === 'CBE' ? 'FT... or receipt link' : bankPayment.bank === 'BOA' ? 'BOA ref' : bankPayment.bank === 'Dashen' ? '16-char ref' : 'Transaction ID'}
                              style={{ flex: 1, padding: '0.65rem 0.75rem', border: `1.5px solid ${bankPayment.verifyStatus === 'verified' ? '#22c55e' : bankPayment.verifyStatus === 'failed' ? '#ef4444' : '#cbd5e1'}`, borderRadius: '8px', fontSize: '0.85rem', background: bankPayment.verifyStatus === 'verified' ? '#f0fdf4' : bankPayment.verifyStatus === 'failed' ? '#fef2f2' : 'white', outline: 'none', fontFamily: 'inherit', fontWeight: 600, boxSizing: 'border-box' }} />
                            <button onClick={async () => {
                                if (!bankPayment.reason.trim() || bankPayment.bank === 'Cash') return
                                const u = [...additionalBanks]; u[index].verifyStatus = 'loading'; u[index].verifyData = null; setAdditionalBanks(u)
                                try {
                                  const ctrl = new AbortController(); const tid = setTimeout(() => ctrl.abort(), 25000)
                                  const res = await fetch('/api/verify-payment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transactionId: bankPayment.reason.trim(), bank: bankPayment.bank, account: bankPayment.verifyAccount }), signal: ctrl.signal })
                                  clearTimeout(tid)
                                  const result = await res.json()
                                  const u2 = [...additionalBanks]
                                  if (result.success && result.verified) {
                                    u2[index].verifyStatus = 'verified'; u2[index].verifyData = result.data
                                    if (result.data?.amount) { u2[index].amount = String(result.data.amount) }
                                  } else { u2[index].verifyStatus = 'failed'; u2[index].verifyData = { error: result.error, fallbackUrl: result.fallbackUrl } }
                                  setAdditionalBanks(u2)
                                } catch (e: any) {
                                  const u2 = [...additionalBanks]; u2[index].verifyStatus = 'failed'; u2[index].verifyData = { error: e?.name === 'AbortError' ? 'Timed out.' : 'Network error.' }; setAdditionalBanks(u2)
                                }
                              }}
                              disabled={!bankPayment.reason.trim() || bankPayment.verifyStatus === 'loading' || bankPayment.bank === 'Cash'}
                              style={{ padding: '0.65rem 0.75rem', borderRadius: '8px', border: 'none', cursor: (!bankPayment.reason.trim() || bankPayment.bank === 'Cash') ? 'not-allowed' : 'pointer', fontWeight: 800, minWidth: '56px', background: bankPayment.verifyStatus === 'verified' ? 'linear-gradient(135deg,#22c55e,#16a34a)' : bankPayment.verifyStatus === 'failed' ? 'linear-gradient(135deg,#ef4444,#dc2626)' : bankPayment.verifyStatus === 'loading' ? '#94a3b8' : bankPayment.bank === 'Cash' ? '#d1d5db' : 'linear-gradient(135deg,#f59e0b,#d97706)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {bankPayment.verifyStatus === 'loading' ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                                : bankPayment.verifyStatus === 'verified' ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                                : bankPayment.verifyStatus === 'failed' ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                                : bankPayment.bank === 'Cash' ? <span style={{ fontSize: '12px' }}>—</span>
                                : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>}
                            </button>
                          </div>
                          {/* Account number */}
                          <input type="text" value={bankPayment.verifyAccount || ''}
                            onChange={(e) => { const u = [...additionalBanks]; u[index].verifyAccount = e.target.value; u[index].verifyStatus = 'idle'; u[index].verifyData = null; setAdditionalBanks(u) }}
                            placeholder={bankPayment.bank === 'CBE' ? 'Last 8 digits (optional)' : bankPayment.bank === 'BOA' ? 'Last 5 digits (optional)' : 'Account number (optional)'}
                            style={{ width: '100%', padding: '0.6rem 0.75rem', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem', background: '#f8fafc', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}
                            onFocus={(e) => e.currentTarget.style.borderColor = '#6366f1'}
                            onBlur={(e) => e.currentTarget.style.borderColor = '#cbd5e1'} />
                          {/* Result */}
                          {bankPayment.verifyStatus === 'verified' && bankPayment.verifyData && (
                            <div style={{ marginTop: '8px', padding: '8px 10px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px' }}>
                              <div style={{ fontWeight: 800, color: '#15803d', fontSize: '0.76rem', marginBottom: '5px' }}>✓ Verified</div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                                {[{ l: 'Payer', v: bankPayment.verifyData.payer_name }, { l: 'Amount', v: bankPayment.verifyData.amount ? `${Number(bankPayment.verifyData.amount).toLocaleString()} ETB` : null }, { l: 'Receiver', v: bankPayment.verifyData.receiver_name }].filter(f => f.v).map(f => (
                                  <div key={f.l} style={{ background: 'white', padding: '4px 8px', borderRadius: '5px', border: '1px solid #bbf7d0' }}>
                                    <div style={{ fontSize: '8px', color: '#6b7280', fontWeight: 700, textTransform: 'uppercase' }}>{f.l}</div>
                                    <div style={{ fontSize: '11px', fontWeight: 800, color: '#111827' }}>{f.v}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {bankPayment.verifyStatus === 'failed' && bankPayment.verifyData && (
                            <div style={{ marginTop: '8px', padding: '7px 10px', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px' }}>
                              <div style={{ fontSize: '0.76rem', color: '#dc2626', fontWeight: 700 }}>{bankPayment.verifyData.error || 'Could not verify.'}</div>
                              {bankPayment.verifyData.fallbackUrl && <a href={bankPayment.verifyData.fallbackUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.72rem', color: '#2563eb', fontWeight: 700 }}>🔗 Open receipt page</a>}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Add Bank Button */}
                  <button
                    onClick={() => {
                      setAdditionalBanks([...additionalBanks, { bank: 'CBE', amount: '', reason: '', verifyStatus: 'idle', verifyData: null, verifyAccount: '' }])
                    }}
                    style={{
                      width: '100%',
                      padding: '0.85rem',
                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '12px',
                      fontSize: '0.9rem',
                      fontWeight: '800',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      marginTop: '0.5rem',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)'
                      e.currentTarget.style.boxShadow = '0 8px 16px rgba(16, 185, 129, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.boxShadow = 'none'
                    }}
                  >
                    <span style={{ fontSize: '1.1rem' }}>+</span>
                    Add Bank
                  </button>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        color: '#64748b',
                        display: 'block',
                        marginBottom: '0.5rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}>
                        Additional Amount
                      </label>
                      <input
                        type="number"
                        value={additionalPayment}
                        onChange={(e) => setAdditionalPayment(e.target.value)}
                        placeholder="0.00"
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          border: '1.5px solid #e2e8f0',
                          borderRadius: '10px',
                          fontSize: '0.9rem',
                          background: '#f8fafc',
                          outline: 'none',
                          transition: 'all 0.2s ease',
                          fontFamily: 'inherit',
                          fontWeight: '600',
                          boxSizing: 'border-box',
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = '#3b82f6'
                          e.currentTarget.style.background = 'white'
                          e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)'
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = '#e2e8f0'
                          e.currentTarget.style.background = '#f8fafc'
                          e.currentTarget.style.boxShadow = 'none'
                        }}
                      />
                    </div>

                    <div>
                      <label style={{
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        color: '#64748b',
                        display: 'block',
                        marginBottom: '0.5rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}>
                        Transaction ID (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="Additional transaction ID (optional)"
                        style={{
                          width: '100%',
                          padding: '0.65rem 0.85rem',
                          border: '1.5px solid #e2e8f0',
                          borderRadius: '10px',
                          fontSize: '0.9rem',
                          background: '#f8fafc',
                          outline: 'none',
                          transition: 'all 0.2s ease',
                          fontFamily: 'inherit',
                          fontWeight: '600',
                          boxSizing: 'border-box',
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = '#3b82f6'
                          e.currentTarget.style.background = 'white'
                          e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)'
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = '#e2e8f0'
                          e.currentTarget.style.background = '#f8fafc'
                          e.currentTarget.style.boxShadow = 'none'
                        }}
                      />
                    </div>
                  </div>

                  {/* Payment Notes/Reason - Big Optional Textarea */}
                  <div>
                    <label style={{
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      color: '#64748b',
                      display: 'block',
                      marginBottom: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Payment Notes/Reason
                    </label>
                    <textarea
                      value={paymentNotes}
                      onChange={(e) => setPaymentNotes(e.target.value)}
                      placeholder="Enter any additional notes, payment reason, or remarks"
                      rows={4}
                      style={{
                        width: '100%',
                        padding: '0.85rem 1rem',
                        border: '1.5px solid #e2e8f0',
                        borderRadius: '12px',
                        fontSize: '1rem',
                        background: '#f8fafc',
                        outline: 'none',
                        transition: 'all 0.2s ease',
                        fontFamily: 'inherit',
                        resize: 'vertical',
                        boxSizing: 'border-box',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#3b82f6'
                        e.currentTarget.style.background = 'white'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#e2e8f0'
                        e.currentTarget.style.background = '#f8fafc'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    />
                  </div>

                </div>
              </div>

              <div style={{
                padding: '2rem',
                borderTop: '1px solid #e2e8f0',
                background: '#f8fafc',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '1.5rem',
              }}>
                <button
                  onClick={() => setShowPayModal(false)}
                  style={{
                    padding: '1rem 1.5rem',
                    background: '#f1f5f9',
                    color: '#64748b',
                    border: '1.5px solid #e2e8f0',
                    borderRadius: '10px',
                    fontWeight: '800',
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#e2e8f0'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#f1f5f9'
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (paymentAmount && selectedCustomer && paymentReference.trim()) {
                      // Check if all additional bank transaction IDs are filled
                      const allTransactionIDsFilled = additionalBanks.every(bank => bank.reason && bank.reason.trim() !== '')
                      
                      if (!allTransactionIDsFilled) {
                        alert('⚠️ Please enter Transaction ID for all bank payments!')
                        return
                      }
                      
                      // AGGRESSIVE: Get ALL duplicates for this customer
                      const allDuplicates = (selectedCustomer as any)?._allDuplicates || [selectedCustomer]
                      
                      // Calculate total amount from all banks
                      const mainAmount = parseFloat(paymentAmount) || 0
                      const additionalBankTotal = additionalBanks.reduce((sum, bank) => sum + (parseFloat(bank.amount) || 0), 0)
                      const totalAmount = mainAmount + additionalBankTotal

                      // PARTIAL PAYMENT: Check if verified amount < customer's total amount
                      // If verified amount is less, pay verified amount and add difference as credit
                      const verifiedAmount = verifyData?.amount ? parseFloat(String(verifyData.amount)) : mainAmount
                      const customerTotalAmount = parseFloat(
                        Object.entries(selectedCustomer).find(([k]) => k.toLowerCase() === 'total')?.[1] as string || String(totalAmount)
                      ) || totalAmount
                      
                      const creditAmount = customerTotalAmount > totalAmount ? customerTotalAmount - totalAmount : 0
                      
                      if (creditAmount > 0) {
                        // Add credit transaction for the remaining amount
                        const creditTransaction = {
                          id: Date.now() + 9999,
                          type: 'Credit',
                          customer: selectedCustomer.name,
                          customerName: selectedCustomer.name,
                          amount: String(creditAmount),
                          bank: selectedBank,
                          reason: `Credit balance from partial payment (Paid: ${totalAmount.toLocaleString()} ብር, Total: ${customerTotalAmount.toLocaleString()} ብር, Credit: ${creditAmount.toLocaleString()} ብར)`,
                          date: new Date().toISOString(),
                          status: 'Approved',
                          approvalStatus: 'approved',
                          source: 'warehouse',
                          isCredit: true,
                          customerData: { ...selectedCustomer, _allDuplicates: allDuplicates },
                        }
                        const existingTrans = JSON.parse(localStorage.getItem('confirmed_transactions') || '[]')
                        localStorage.setItem('confirmed_transactions', JSON.stringify([...existingTrans, creditTransaction]))
                        console.log(`💳 Credit added: ${creditAmount} ብར for ${selectedCustomer.name}`)
                      }
                      
                      // Create SEPARATE transactions for EACH bank payment
                      const transactions = []
                      
                      const isCash = selectedBank === 'Cash'
                      const autoApprove = !isCash // Bank transfers are auto-approved
                      
                      console.log('🔍 DEBUG - Verify Data:', verifyData)
                      console.log('🔍 DEBUG - Receiver Name:', verifyData?.receiver_name)
                      
                      // Main bank payment
                      transactions.push({
                        id: Date.now(),
                        type: 'Payment',
                        customer: selectedCustomer.name,
                        customerName: selectedCustomer.name,
                        amount: paymentAmount,
                        bank: selectedBank,
                        receiverName: verifyData?.receiver_name || '', // ONLY store verified receiver name
                        reason: paymentReference,
                        additional: additionalPayment,
                        status: autoApprove ? 'Approved' : 'Pending',
                        approvalStatus: autoApprove ? 'approved' : 'pending',
                        date: new Date().toISOString(),
                        source: 'warehouse',
                        itemsCount: allDuplicates.length,
                        items: allDuplicates.map((dup: any) => ({
                          itemName: Object.entries(dup).find(([k]) => k.toLowerCase().includes('item'))?.[1] || 'N/A',
                          quantity: Object.entries(dup).find(([k]) => k.toLowerCase().includes('qty') || k.toLowerCase().includes('quantity'))?.[1] || 0,
                          price: Object.entries(dup).find(([k]) => k.toLowerCase().includes('price') || k.toLowerCase().includes('selling'))?.[1] || 0,
                          total: Object.entries(dup).find(([k]) => k.toLowerCase() === 'total')?.[1] || 0,
                        })),
                        isMultiBankPayment: additionalBanks.length > 0,
                        totalPaymentAmount: totalAmount.toString(),
                        bankNumber: 1,
                        totalBanks: 1 + additionalBanks.length,
                        customerData: {
                          ...selectedCustomer,
                          _allDuplicates: allDuplicates,
                        },
                      })
                      
                      console.log('🔍 DEBUG - Transaction Created:', transactions[0])
                      
                      // Additional bank payments
                      additionalBanks.forEach((bankPayment, index) => {
                        transactions.push({
                          id: Date.now() + index + 1,
                          type: 'Payment',
                          customer: selectedCustomer.name,
                          customerName: selectedCustomer.name,
                          amount: bankPayment.amount,
                          bank: bankPayment.bank,
                          reason: bankPayment.reason,
                          additional: '',
                          status: bankPayment.bank === 'Cash' ? 'Pending' : 'Approved',
                          approvalStatus: bankPayment.bank === 'Cash' ? 'pending' : 'approved',
                          date: new Date().toISOString(),
                          source: 'warehouse',
                          itemsCount: allDuplicates.length,
                          items: allDuplicates.map((dup: any) => ({
                            itemName: Object.entries(dup).find(([k]) => k.toLowerCase().includes('item'))?.[1] || 'N/A',
                            quantity: Object.entries(dup).find(([k]) => k.toLowerCase().includes('qty') || k.toLowerCase().includes('quantity'))?.[1] || 0,
                            price: Object.entries(dup).find(([k]) => k.toLowerCase().includes('price') || k.toLowerCase().includes('selling'))?.[1] || 0,
                            total: Object.entries(dup).find(([k]) => k.toLowerCase() === 'total')?.[1] || 0,
                          })),
                          isMultiBankPayment: true,
                          totalPaymentAmount: totalAmount.toString(),
                          bankNumber: index + 2,
                          totalBanks: 1 + additionalBanks.length,
                          // Store complete customer data for restoration if rejected
                          customerData: {
                            ...selectedCustomer,
                            _allDuplicates: allDuplicates,
                          },
                        })
                      })
                      
                      // Save ALL transactions to confirmed transactions
                      const existing = JSON.parse(localStorage.getItem('confirmed_transactions') || '[]')
                      const updated = [...existing, ...transactions]
                      localStorage.setItem('confirmed_transactions', JSON.stringify(updated))
                      
                      // ============================================================
                      // DEDUCT SOLD ITEMS FROM INVENTORY - ULTRA AGGRESSIVE
                      // ============================================================
                      try {
                        const storedItems = JSON.parse(localStorage.getItem('dashboard_items') || '[]')
                        if (storedItems.length > 0) {
                          // Build sold items map from ALL duplicates
                          const soldItemsMap: Record<string, number> = {}
                          
                          allDuplicates.forEach((dup: any) => {
                            let soldItemName = ''
                            let soldQty = 0
                            
                            // EXACT field names from Excel
                            if (dup['Item Name']) soldItemName = String(dup['Item Name']).trim()
                            else if (dup['item name']) soldItemName = String(dup['item name']).trim()
                            else if (dup['ItemName']) soldItemName = String(dup['ItemName']).trim()
                            else if (dup['Product']) soldItemName = String(dup['Product']).trim()
                            else if (dup['product name']) soldItemName = String(dup['product name']).trim()
                            
                            if (dup['Total Qty']) soldQty = parseFloat(String(dup['Total Qty'])) || 0
                            else if (dup['total qty']) soldQty = parseFloat(String(dup['total qty'])) || 0
                            else if (dup['Qty']) soldQty = parseFloat(String(dup['Qty'])) || 0
                            else if (dup['qty']) soldQty = parseFloat(String(dup['qty'])) || 0
                            else if (dup['Quantity']) soldQty = parseFloat(String(dup['Quantity'])) || 0
                            else if (dup['quantity']) soldQty = parseFloat(String(dup['quantity'])) || 0
                            
                            // Fallback: scan all keys
                            if (!soldItemName || !soldQty) {
                              for (const [k, v] of Object.entries(dup)) {
                                const lk = k.toLowerCase().trim()
                                const sv = String(v || '').trim()
                                if (!soldItemName && sv.length > 1 && typeof v === 'string') {
                                  if (lk === 'item name' || lk === 'item' || lk === 'itemname' ||
                                      lk === 'product' || lk === 'product name') {
                                    soldItemName = sv
                                  }
                                }
                                if (!soldQty && sv && !isNaN(Number(sv)) && Number(sv) > 0) {
                                  if (lk === 'total qty' || lk === 'qty' || lk === 'quantity' ||
                                      lk === 'totalqty' || lk.includes('qty')) {
                                    soldQty = parseFloat(sv) || 0
                                  }
                                }
                              }
                            }
                            
                            console.log(`🔍 dup itemName="${soldItemName}" qty=${soldQty} allKeys=${Object.keys(dup).join(',')}`)
                            
                            if (soldItemName && soldQty > 0) {
                              const key = soldItemName.toLowerCase().trim()
                              soldItemsMap[key] = (soldItemsMap[key] || 0) + soldQty
                            }
                          })
                          
                          // Also try from transaction items array
                          const firstTransaction = transactions[0]
                          if (firstTransaction?.items) {
                            firstTransaction.items.forEach((item: any) => {
                              const name = (item.itemName || item.name || '').toLowerCase().trim()
                              const qty = parseFloat(String(item.quantity || item.qty || 0)) || 0
                              if (name && name !== 'n/a' && qty > 0) {
                                soldItemsMap[name] = (soldItemsMap[name] || 0) + qty
                              }
                            })
                          }
                          
                          console.log('📦 soldItemsMap:', JSON.stringify(soldItemsMap))
                          
                          if (Object.keys(soldItemsMap).length > 0) {
                            const updatedInventory = storedItems.map((inventoryItem: any) => {
                              const invKey = inventoryItem.name.toLowerCase().trim()
                              // Try exact match first, then partial match
                              const exactQty = soldItemsMap[invKey]
                              const partialKey = Object.keys(soldItemsMap).find(k => 
                                invKey.includes(k) || k.includes(invKey)
                              )
                              const deductQty = exactQty || (partialKey ? soldItemsMap[partialKey] : 0)
                              
                              if (deductQty > 0) {
                                const newStock = Math.max(0, (inventoryItem.stock || 0) - deductQty)
                                console.log(`✅ Deducting ${deductQty} from "${inventoryItem.name}": ${inventoryItem.stock} → ${newStock}`)
                                return { ...inventoryItem, stock: newStock }
                              }
                              return inventoryItem
                            })
                            
                            localStorage.setItem('dashboard_items', JSON.stringify(updatedInventory))
                            window.dispatchEvent(new CustomEvent('inventoryUpdated'))
                            console.log('✅ Inventory updated after sale:', Object.keys(soldItemsMap))
                          } else {
                            console.warn('⚠️ No items found to deduct.')
                          console.log('allDuplicates full:', JSON.stringify(allDuplicates))
                          console.log('selectedCustomer keys:', Object.keys(selectedCustomer))
                          }
                        }
                      } catch (invErr) {
                        console.error('Error updating inventory:', invErr)
                      }
                      // ============================================================
                      
                      // Only save CASH payments to payment_requests (needs admin approval)
                      // Bank transfers are auto-approved - go directly to confirmed_transactions only
                      const cashTransactions = transactions.filter(t => t.bank === 'Cash')
                      if (cashTransactions.length > 0) {
                        const existingPaymentRequests = JSON.parse(localStorage.getItem('payment_requests') || '[]')
                        const updatedPaymentRequests = [...existingPaymentRequests, ...cashTransactions]
                        localStorage.setItem('payment_requests', JSON.stringify(updatedPaymentRequests))
                        console.log('💾 Cash payment saved to payment_requests for admin review')
                      }
                      
                      // Fire event to update customers section for bank transfer auto-approvals
                      if (autoApprove) {
                        window.dispatchEvent(new CustomEvent('transactionApproved', {
                          detail: { transaction: transactions[0], allTransactions: updated }
                        }))
                      }
                      
                      // AGGRESSIVE: Remove ALL duplicates of this customer
                      const customerNameLower = selectedCustomer.name.toLowerCase()
                      const updatedCustomers = uploadedCustomers.filter(c => c.name.toLowerCase() !== customerNameLower)
                      setUploadedCustomers(updatedCustomers)
                      localStorage.setItem('uploaded_customers_persist', JSON.stringify(updatedCustomers))
                      
                      // Build success message
                      let bankDetails = `🏦 ${selectedBank}: ${parseFloat(paymentAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                      if (additionalBanks.length > 0) {
                        additionalBanks.forEach(b => {
                          bankDetails += `\n🏦 ${b.bank}: ${parseFloat(b.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                        })
                      }
                      
                      // Show success message
                      alert(`✅ Payment Submitted!\n\n👤 Customer: ${selectedCustomer.name}\n💰 Paid: ${totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} ብር\n\n${bankDetails}\n\n📦 Items: ${allDuplicates.length} copies\n${creditAmount > 0 ? `\n💳 Credit Added: ${creditAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} ብར (remaining balance added to credit)` : ''}\n\n${autoApprove ? '✅ Payment auto-approved (bank transfer)!' : '⏳ Cash payment pending admin approval!'}`)
                      
                      setShowPayModal(false)
                      setSelectedCustomer(null)
                      setPaymentAmount('')
                      setSelectedBank('CBE')
                      setPaymentReference('')
                      setAdditionalPayment('')
                      setAdditionalBanks([])
                      setPaymentNotes('')
                    }
                  }}
                  disabled={!paymentAmount || !paymentReference.trim() || additionalBanks.some(bank => !bank.reason || !bank.reason.trim()) || (selectedBank !== 'Cash' && verifyStatus !== 'verified')}
                  style={{
                    padding: '1rem',
                    background: (!paymentAmount || !paymentReference.trim() || additionalBanks.some(bank => !bank.reason || !bank.reason.trim()) || (selectedBank !== 'Cash' && verifyStatus !== 'verified'))
                      ? '#94a3b8' 
                      : verifyStatus === 'verified' ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
                      : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: '800',
                    fontSize: '0.9rem',
                    cursor: (!paymentAmount || !paymentReference.trim() || additionalBanks.some(bank => !bank.reason || !bank.reason.trim()) || (selectedBank !== 'Cash' && verifyStatus !== 'verified'))
                      ? 'not-allowed' 
                      : 'pointer',
                    transition: 'all 0.3s ease',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    padding: '1rem 1.5rem',
                    opacity: (!paymentAmount || !paymentReference.trim() || additionalBanks.some(bank => !bank.reason || !bank.reason.trim()) || (selectedBank !== 'Cash' && verifyStatus !== 'verified')) 
                      ? 0.6 
                      : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!paymentAmount || !paymentReference.trim() || additionalBanks.some(bank => !bank.reason || !bank.reason.trim()) || (selectedBank !== 'Cash' && verifyStatus !== 'verified')) return
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 12px 24px rgba(37, 99, 235, 0.35)'
                  }}
                  onMouseLeave={(e) => {
                    if (!paymentAmount || !paymentReference.trim() || additionalBanks.some(bank => !bank.reason || !bank.reason.trim()) || (selectedBank !== 'Cash' && verifyStatus !== 'verified')) return
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  ✓ Confirm Payment
                </button>
              </div>
            </div>
          </div>
        )}

        {showCreditModal && selectedCustomer && (
          <div 
            onClick={() => setShowCreditModal(false)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10001,
              backdropFilter: 'blur(4px)',
              padding: '1rem',
            }}>
            <div 
              onClick={(e) => e.stopPropagation()}
              style={{
              background: 'white',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '500px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
              border: '1px solid rgba(0, 0, 0, 0.05)',
              overflow: 'hidden',
            }}>
              <div style={{
                background: 'linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)',
                padding: '2rem 2rem 1.5rem 2rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                position: 'sticky',
                top: 0,
                zIndex: 10,
              }}>
                <div>
                  <h2 style={{
                    fontSize: '1.5rem',
                    fontWeight: '900',
                    color: '#0f172a',
                    margin: 0,
                    letterSpacing: '-0.01em',
                  }}>
                    Credit Request
                  </h2>
                  <p style={{
                    fontSize: '0.85rem',
                    color: '#64748b',
                    margin: '0.5rem 0 0 0',
                    fontWeight: '600',
                  }}>
                    {selectedCustomer.name}
                  </p>
                </div>
                <button
                  onClick={() => setShowCreditModal(false)}
                  style={{
                    background: '#f1f5f9',
                    border: 'none',
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s ease',
                    color: '#64748b',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#e2e8f0'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#f1f5f9'
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
                <div style={{ display: 'grid', gap: '1.5rem' }}>
                  <div>
                    <label style={{
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      color: '#64748b',
                      display: 'block',
                      marginBottom: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Credit Amount (ብር)
                    </label>
                    <input
                      type="number"
                      value={creditAmount}
                      onChange={(e) => setCreditAmount(e.target.value)}
                      placeholder="Enter credit amount"
                      style={{
                        width: '100%',
                        padding: '0.85rem 1rem',
                        border: '1.5px solid #e2e8f0',
                        borderRadius: '12px',
                        fontSize: '1rem',
                        background: '#f8fafc',
                        outline: 'none',
                        transition: 'all 0.2s ease',
                        fontFamily: 'inherit',
                        fontWeight: '600',
                        boxSizing: 'border-box',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#3b82f6'
                        e.currentTarget.style.background = 'white'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#e2e8f0'
                        e.currentTarget.style.background = '#f8fafc'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      color: '#64748b',
                      display: 'block',
                      marginBottom: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Transaction ID
                    </label>
                    <input
                      type="text"
                      value={creditReason}
                      onChange={(e) => setCreditReason(e.target.value)}
                      placeholder="Enter transaction ID"
                      style={{
                        width: '100%',
                        padding: '0.85rem 1rem',
                        border: '1.5px solid #e2e8f0',
                        borderRadius: '12px',
                        fontSize: '1rem',
                        background: '#f8fafc',
                        outline: 'none',
                        transition: 'all 0.2s ease',
                        fontFamily: 'inherit',
                        fontWeight: '600',
                        boxSizing: 'border-box',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#3b82f6'
                        e.currentTarget.style.background = 'white'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#e2e8f0'
                        e.currentTarget.style.background = '#f8fafc'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    />
                  </div>

                  <div style={{
                    padding: '1.5rem',
                    background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)',
                    borderRadius: '12px',
                    border: '1px solid #93c5fd',
                  }}>
                    <p style={{
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      color: '#1e40af',
                      margin: '0 0 0.75rem 0',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Credit Summary
                    </p>
                    <p style={{
                      fontSize: '1.75rem',
                      fontWeight: '900',
                      color: '#1e40af',
                      margin: 0,
                    }}>
                      {creditAmount ? `${parseFloat(creditAmount).toLocaleString()} ብር` : '0 ብር'}
                    </p>
                  </div>
                </div>
              </div>

              <div style={{
                padding: '2rem',
                borderTop: '1px solid #e2e8f0',
                background: '#f8fafc',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '1rem',
              }}>
                <button
                  onClick={() => setShowCreditModal(false)}
                  style={{
                    padding: '1rem',
                    background: '#f1f5f9',
                    color: '#64748b',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#e2e8f0'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#f1f5f9'
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    alert('🔵 DEBUG: Confirm Credit button clicked! Check console for details.');
                    if (creditAmount && selectedCustomer) {
                      // AGGRESSIVE: Get ALL duplicates for this customer
                      const allDuplicates = (selectedCustomer as any)?._allDuplicates || [selectedCustomer]
                      
                      // PAY CREDIT: Customer uses existing credit to pay off balance
                      // Single Credit transaction: balance -= amount, totalCredits += amount
                      
                      const paymentAmount = parseFloat(creditAmount)
                      const currentBalance = parseFloat(selectedCustomer.balance || '0')
                      const currentCredit = parseFloat(selectedCustomer.totalCredits || '0')
                      
                      // Create single Credit transaction
                      const creditPaymentTransaction = {
                        id: Date.now(),
                        type: 'Credit', // Credit type: subtracts from balance, adds to totalCredits
                        transactionType: 'Pay Credit',
                        customerName: selectedCustomer.name,
                        customer: selectedCustomer.name,
                        amount: creditAmount,
                        bank: '',
                        reason: creditReason,
                        transactionId: creditReason,
                        status: 'Pending',
                        date: new Date().toISOString(),
                        approvalStatus: 'pending',
                        source: 'warehouse', // Mark as warehouse source
                        requestedBy: localStorage.getItem('user_email') || 'sales',
                        requestedAt: new Date().toISOString(),
                        itemsCount: allDuplicates.length,
                        items: allDuplicates.map((dup: any) => ({
                          itemName: Object.entries(dup).find(([k]) => k.toLowerCase().includes('item'))?.[1] || 'N/A',
                          quantity: Object.entries(dup).find(([k]) => k.toLowerCase().includes('qty') || k.toLowerCase().includes('quantity'))?.[1] || 0,
                          price: Object.entries(dup).find(([k]) => k.toLowerCase().includes('price') || k.toLowerCase().includes('selling'))?.[1] || 0,
                          total: Object.entries(dup).find(([k]) => k.toLowerCase() === 'total')?.[1] || 0,
                        })),
                        // Store complete customer data for restoration if rejected
                        customerData: {
                          ...selectedCustomer,
                          _allDuplicates: allDuplicates,
                        },
                      }
                      
                      console.log('🔥 PAY CREDIT - Single Credit transaction:')
                      console.log('   Transaction:', creditPaymentTransaction)
                      console.log('   Effect: balance -= amount, totalCredits += amount')
                      console.log('   Balance: ' + currentBalance + ' - ' + paymentAmount + ' = ' + (currentBalance - paymentAmount))
                      console.log('   Credits: ' + currentCredit + ' + ' + paymentAmount + ' = ' + (currentCredit + paymentAmount))
                      
                      // Save transaction
                      const existing = JSON.parse(localStorage.getItem('confirmed_transactions') || '[]')
                      const updated = [...existing, creditPaymentTransaction]
                      localStorage.setItem('confirmed_transactions', JSON.stringify(updated))
                      
                      // ALSO save to payment_requests for admin warehouse requests section (NOT shop_payment_requests)
                      const existingPaymentRequests = JSON.parse(localStorage.getItem('payment_requests') || '[]')
                      const updatedPaymentRequests = [...existingPaymentRequests, creditPaymentTransaction]
                      localStorage.setItem('payment_requests', JSON.stringify(updatedPaymentRequests))
                      
                      console.log('💾 Transaction saved. PENDING admin approval')
                      console.log('💾 Credit request also saved to payment_requests (warehouse) for admin review')
                      
                      // Show success
                      const newBalance = currentBalance - paymentAmount
                      const newCredit = currentCredit + paymentAmount
                      
                      alert(`✅ Pay Credit Request Submitted!\n\n👤 Customer: ${selectedCustomer.name}\n💳 Credit Used: ${paymentAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} ብር\n🔢 Transaction ID: ${creditReason || 'N/A'}\n\n⏳ Status: PENDING APPROVAL\n\n📊 After Approval:\n• Balance: ${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} → ${newBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} ብር\n• Credits: ${currentCredit.toLocaleString('en-US', { minimumFractionDigits: 2 })} → ${newCredit.toLocaleString('en-US', { minimumFractionDigits: 2 })} ብር`)
                      
                      setShowCreditModal(false)
                      setSelectedCustomer(null)
                      setCreditAmount('')
                      setCreditReason('')
                    }
                  }}
                  style={{
                    padding: '1rem',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 8px 16px rgba(59, 130, 246, 0.3)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  ✓ Confirm Credit
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Refund Modal */}
        {showRefundModal && selectedCustomer && (
          <div 
            onClick={() => setShowRefundModal(false)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10002,
              backdropFilter: 'blur(4px)',
              padding: '1rem',
            }}
          >
            <div 
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'white',
                borderRadius: '20px',
                width: '100%',
                maxWidth: '500px',
                maxHeight: '90vh',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
                border: '1px solid rgba(0, 0, 0, 0.05)',
                overflow: 'hidden',
              }}
            >
              {/* Header */}
              <div style={{
                background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)',
                padding: '2rem 2rem 1.5rem 2rem',
                borderBottom: '1px solid #fecaca',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <div>
                  <h2 style={{
                    fontSize: '1.5rem',
                    fontWeight: '900',
                    color: '#991b1b',
                    margin: 0,
                    letterSpacing: '-0.01em',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="8" x2="12" y2="12"></line>
                      <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    Refund Request
                  </h2>
                  <p style={{
                    fontSize: '0.85rem',
                    color: '#b91c1c',
                    margin: '0.5rem 0 0 0',
                    fontWeight: '600',
                  }}>
                    {selectedCustomer.name}
                  </p>
                </div>
                <button
                  onClick={() => setShowRefundModal(false)}
                  style={{
                    background: '#fee2e2',
                    border: 'none',
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s ease',
                    color: '#991b1b',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#fecaca'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#fee2e2'
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
                <div style={{ display: 'grid', gap: '1.5rem' }}>
                  {/* Warning Banner */}
                  <div style={{
                    padding: '1rem 1.25rem',
                    background: '#fef3c7',
                    borderLeft: '4px solid #f59e0b',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.75rem',
                  }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: '2px' }}>
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                      <line x1="12" y1="9" x2="12" y2="13"></line>
                      <line x1="12" y1="17" x2="12.01" y2="17"></line>
                    </svg>
                    <div>
                      <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: '700', color: '#92400e' }}>
                        Refund Confirmation Required
                      </p>
                      <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: '#78350f', lineHeight: '1.5' }}>
                        This action will deduct the amount from customer's balance and mark it as a refund.
                      </p>
                    </div>
                  </div>

                  {/* Amount Input */}
                  <div>
                    <label style={{
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      color: '#64748b',
                      display: 'block',
                      marginBottom: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Refund Amount (ብር)
                    </label>
                    <input
                      type="number"
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(e.target.value)}
                      placeholder="Enter refund amount"
                      style={{
                        width: '100%',
                        padding: '0.85rem 1rem',
                        border: '1.5px solid #fecaca',
                        borderRadius: '12px',
                        fontSize: '1rem',
                        background: '#fef2f2',
                        outline: 'none',
                        transition: 'all 0.2s ease',
                        fontFamily: 'inherit',
                        fontWeight: '600',
                        boxSizing: 'border-box',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#ef4444'
                        e.currentTarget.style.background = 'white'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#fecaca'
                        e.currentTarget.style.background = '#fef2f2'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    />
                  </div>

                  {/* Transaction ID Input */}
                  <div>
                    <label style={{
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      color: '#64748b',
                      display: 'block',
                      marginBottom: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Transaction ID
                    </label>
                    <input
                      type="text"
                      value={refundTransactionId}
                      onChange={(e) => setRefundTransactionId(e.target.value)}
                      placeholder="Enter transaction ID"
                      style={{
                        width: '100%',
                        padding: '0.85rem 1rem',
                        border: '1.5px solid #fecaca',
                        borderRadius: '12px',
                        fontSize: '1rem',
                        background: '#fef2f2',
                        outline: 'none',
                        transition: 'all 0.2s ease',
                        fontFamily: 'inherit',
                        fontWeight: '600',
                        boxSizing: 'border-box',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#ef4444'
                        e.currentTarget.style.background = 'white'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#fecaca'
                        e.currentTarget.style.background = '#fef2f2'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    />
                  </div>

                  {/* Items Section */}
                  <div>
                    <label style={{
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      color: '#64748b',
                      display: 'block',
                      marginBottom: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Refund Items
                    </label>
                    
                    {/* Add Item Form */}
                    <div style={{
                      padding: '1rem',
                      background: '#fef2f2',
                      borderRadius: '12px',
                      border: '1.5px solid #fecaca',
                      marginBottom: '1rem',
                    }}>
                      <div style={{ display: 'grid', gap: '0.75rem' }}>
                        <input
                          type="text"
                          value={refundItemName}
                          onChange={(e) => setRefundItemName(e.target.value)}
                          placeholder="Item name"
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            border: '1px solid #fecaca',
                            borderRadius: '8px',
                            fontSize: '0.9rem',
                            background: 'white',
                            outline: 'none',
                            boxSizing: 'border-box',
                          }}
                        />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                          <input
                            type="number"
                            value={refundItemQuantity}
                            onChange={(e) => setRefundItemQuantity(e.target.value)}
                            placeholder="Quantity"
                            style={{
                              width: '100%',
                              padding: '0.75rem',
                              border: '1px solid #fecaca',
                              borderRadius: '8px',
                              fontSize: '0.9rem',
                              background: 'white',
                              outline: 'none',
                              boxSizing: 'border-box',
                            }}
                          />
                          <input
                            type="number"
                            value={refundItemPrice}
                            onChange={(e) => setRefundItemPrice(e.target.value)}
                            placeholder="Price per item"
                            style={{
                              width: '100%',
                              padding: '0.75rem',
                              border: '1px solid #fecaca',
                              borderRadius: '8px',
                              fontSize: '0.9rem',
                              background: 'white',
                              outline: 'none',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                        <button
                          onClick={() => {
                            if (refundItemName && refundItemQuantity && refundItemPrice) {
                              const newItem = {
                                name: refundItemName,
                                quantity: parseFloat(refundItemQuantity),
                                price: parseFloat(refundItemPrice),
                              }
                              setRefundItems([...refundItems, newItem])
                              setRefundItemName('')
                              setRefundItemQuantity('')
                              setRefundItemPrice('')
                            }
                          }}
                          disabled={!refundItemName || !refundItemQuantity || !refundItemPrice}
                          style={{
                            padding: '0.75rem',
                            background: refundItemName && refundItemQuantity && refundItemPrice ? '#ef4444' : '#cbd5e1',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            fontWeight: '600',
                            fontSize: '0.85rem',
                            cursor: refundItemName && refundItemQuantity && refundItemPrice ? 'pointer' : 'not-allowed',
                          }}
                        >
                          Add Item
                        </button>
                      </div>
                    </div>

                    {/* Items List */}
                    {refundItems.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {refundItems.map((item, idx) => (
                          <div
                            key={idx}
                            style={{
                              padding: '0.75rem',
                              background: 'white',
                              borderRadius: '8px',
                              border: '1px solid #fecaca',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '0.9rem', fontWeight: '600', color: '#111827' }}>
                                {item.name}
                              </div>
                              <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                                Qty: {item.quantity} × {item.price.toLocaleString()} ብር = {(item.quantity * item.price).toLocaleString()} ብር
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                setRefundItems(refundItems.filter((_, i) => i !== idx))
                              }}
                              style={{
                                background: '#fee2e2',
                                color: '#991b1b',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '0.5rem',
                                cursor: 'pointer',
                                fontSize: '0.8rem',
                                fontWeight: '600',
                              }}
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Reason Input */}
                  <div>
                    <label style={{
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      color: '#64748b',
                      display: 'block',
                      marginBottom: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Refund Reason
                    </label>
                    <textarea
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      placeholder="Describe why this refund is being issued..."
                      style={{
                        width: '100%',
                        padding: '0.85rem 1rem',
                        border: '1.5px solid #fecaca',
                        borderRadius: '12px',
                        fontSize: '1rem',
                        background: '#fef2f2',
                        outline: 'none',
                        transition: 'all 0.2s ease',
                        fontFamily: 'inherit',
                        fontWeight: '600',
                        boxSizing: 'border-box',
                        minHeight: '100px',
                        resize: 'vertical',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#ef4444'
                        e.currentTarget.style.background = 'white'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#fecaca'
                        e.currentTarget.style.background = '#fef2f2'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    />
                  </div>

                  {/* Summary */}
                  <div style={{
                    padding: '1.5rem',
                    background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)',
                    borderRadius: '12px',
                    border: '1px solid #fca5a5',
                  }}>
                    <p style={{
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      color: '#991b1b',
                      margin: '0 0 0.75rem 0',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Refund Amount
                    </p>
                    <p style={{
                      fontSize: '1.75rem',
                      fontWeight: '900',
                      color: '#991b1b',
                      margin: 0,
                    }}>
                      {refundAmount ? `${parseFloat(refundAmount).toLocaleString()} ብር` : '0 ብር'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div style={{
                padding: '2rem',
                borderTop: '1px solid #fecaca',
                background: '#fef2f2',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '1rem',
              }}>
                <button
                  onClick={() => setShowRefundModal(false)}
                  style={{
                    padding: '1rem',
                    background: '#f1f5f9',
                    color: '#64748b',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#e2e8f0'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#f1f5f9'
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (refundAmount && selectedCustomer && refundReason) {
                      // Calculate total amount from items
                      const calculatedAmount = refundItems.reduce((sum, item) => sum + (item.quantity * item.price), 0)
                      const finalAmount = refundItems.length > 0 ? calculatedAmount : parseFloat(refundAmount)
                      
                      // Create refund request for payment_requests (warehouse requests)
                      const refundRequest = {
                        id: Date.now(),
                        type: 'Refund',
                        customerName: selectedCustomer.name,
                        customer: selectedCustomer.name,
                        amount: finalAmount,
                        transactionId: refundTransactionId,
                        reason: refundReason,
                        items: refundItems.length > 0 ? refundItems : undefined,
                        status: 'Pending',
                        approvalStatus: 'pending',
                        date: new Date().toISOString(),
                        requestedBy: localStorage.getItem('user_email') || 'sales',
                        requestedAt: new Date().toISOString(),
                        isRefund: true,
                      }
                      
                      console.log('🔥 REFUND REQUEST - Saving to payment_requests:', refundRequest)
                      
                      // Save to payment_requests (warehouse requests)
                      const existingRequests = JSON.parse(localStorage.getItem('payment_requests') || '[]')
                      const updatedRequests = [...existingRequests, refundRequest]
                      localStorage.setItem('payment_requests', JSON.stringify(updatedRequests))
                      
                      console.log('💾 Refund request saved to warehouse requests')
                      console.log('📋 Total requests:', updatedRequests.length)
                      
                      // Trigger event for admin payments page
                      window.dispatchEvent(new Event('storage'))
                      
                      // Show success message
                      const itemsText = refundItems.length > 0 
                        ? `\n📦 Items:\n${refundItems.map(item => `  • ${item.name} (${item.quantity} × ${item.price.toLocaleString()} ብር)`).join('\n')}`
                        : ''
                      
                      alert(`✅ Refund Request Submitted!\n\n👤 Customer: ${selectedCustomer.name}\n💸 Refund: ${finalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} ብር${itemsText}\n🔢 Transaction ID: ${refundTransactionId}\n📝 Reason: ${refundReason}\n\n⏳ Status: PENDING\n\n📋 This refund request has been sent to admin warehouse requests for approval.\nBalance will be updated after admin approval.`)
                      
                      setShowRefundModal(false)
                      setSelectedCustomer(null)
                      setSelectedSearchCustomer(null)
                      setRefundAmount('')
                      setRefundReason('')
                      setRefundTransactionId('')
                      setRefundItems([])
                      setRefundItemName('')
                      setRefundItemQuantity('')
                      setRefundItemPrice('')
                    }
                  }}
                  disabled={!refundAmount || !refundTransactionId || !refundReason}
                  style={{
                    padding: '1rem',
                    background: !refundAmount || !refundTransactionId || !refundReason ? '#cbd5e1' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '0.9rem',
                    cursor: !refundAmount || !refundTransactionId || !refundReason ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s ease',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    opacity: !refundAmount || !refundTransactionId || !refundReason ? 0.6 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (refundAmount && refundTransactionId && refundReason) {
                      e.currentTarget.style.transform = 'translateY(-2px)'
                      e.currentTarget.style.boxShadow = '0 8px 16px rgba(239, 68, 68, 0.3)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  ✓ Process Refund
                </button>
              </div>
            </div>
          </div>
        )}

        {/* REJECTED TRANSACTION MODAL - Detailed View */}
        {showRejectedModal && selectedRejectedTransaction && (
          <div
            onClick={() => {
              setShowRejectedModal(false)
              setSelectedRejectedTransaction(null)
            }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10000,
              padding: '20px'
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                background: 'white',
                borderRadius: '20px',
                width: '100%',
                maxWidth: '500px',
                maxHeight: '90vh',
                overflow: 'auto',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                position: 'relative'
              }}
            >
              {/* Header */}
              <div style={{
                padding: '24px 24px 20px',
                borderBottom: '2px solid #f1f5f9',
                position: 'sticky',
                top: 0,
                background: 'white',
                zIndex: 1,
                borderRadius: '20px 20px 0 0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <div style={{
                    background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)',
                    borderRadius: '12px',
                    width: '42px',
                    height: '42px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <User size={22} color="#dc2626" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h2 style={{
                      margin: 0,
                      fontSize: '20px',
                      fontWeight: 800,
                      color: '#0f172a',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {selectedRejectedTransaction.customerName || selectedRejectedTransaction.customer || 'Unknown Customer'}
                    </h2>
                    <p style={{
                      margin: '2px 0 0 0',
                      fontSize: '12px',
                      color: '#64748b',
                      fontWeight: 600
                    }}>
                      {selectedRejectedTransaction.items?.length || 0} Item{selectedRejectedTransaction.items?.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setShowRejectedModal(false)
                      setSelectedRejectedTransaction(null)
                    }}
                    style={{
                      background: '#f1f5f9',
                      border: 'none',
                      borderRadius: '10px',
                      width: '36px',
                      height: '36px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      flexShrink: 0
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#e2e8f0'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = '#f1f5f9'
                    }}
                  >
                    <X size={18} color="#64748b" />
                  </button>
                </div>

                {/* Rejected Warning Badge */}
                <div style={{
                  background: '#fef2f2',
                  border: '1.5px solid #fecaca',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginTop: '12px'
                }}>
                  <AlertCircle size={16} color="#dc2626" />
                  <span style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#dc2626',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    ❌ Request Rejected - Resubmit Required
                  </span>
                </div>
              </div>

              {/* Content */}
              <div style={{ padding: '24px' }}>
                {/* Total Amount Card */}
                <div style={{
                  background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                  borderRadius: '16px',
                  padding: '20px',
                  marginBottom: '24px',
                  border: '2px solid #a7f3d0'
                }}>
                  <p style={{
                    margin: '0 0 6px 0',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#059669',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Total Amount
                  </p>
                  <h3 style={{
                    margin: 0,
                    fontSize: '32px',
                    fontWeight: 900,
                    color: '#065f46',
                    letterSpacing: '-0.02em'
                  }}>
                    {parseFloat(selectedRejectedTransaction.amount || 0).toLocaleString()} ብር
                  </h3>
                </div>

                {/* Customer Data - All Copies from Excel */}
                {(() => {
                  const customer = selectedRejectedTransaction.customer
                  const customerData = selectedRejectedTransaction.customerData || customer
                  const allDuplicates = customerData?._allDuplicates || customer?._allDuplicates || []
                  
                  // AGGRESSIVE DEBUG - Log everything
                  console.log('🔥 AGGRESSIVE DEBUG - Full Transaction:', JSON.stringify(selectedRejectedTransaction, null, 2))
                  console.log('🔥 customer:', customer)
                  console.log('🔥 customerData:', customerData)
                  console.log('🔥 allDuplicates length:', allDuplicates.length)
                  console.log('🔥 items:', selectedRejectedTransaction.items)
                  
                  // ULTRA AGGRESSIVE: Try every possible location for Excel data
                  let excelDataSource = null
                  let excelData = []
                  
                  // Try 1: allDuplicates
                  if (allDuplicates.length > 0) {
                    excelDataSource = 'allDuplicates'
                    excelData = allDuplicates
                    console.log('✅ Found data in allDuplicates')
                  }
                  // Try 2: customerData direct fields
                  else if (customerData) {
                    const directFields = Object.entries(customerData)
                      .filter(([key]) => !key.startsWith('_') && !['name', 'matched', 'inDatabase'].includes(key))
                      .filter(([, value]) => {
                        if (value === null || value === undefined) return false
                        if (typeof value === 'object') return false
                        return String(value).trim().length > 0
                      })
                    
                    if (directFields.length > 0) {
                      excelDataSource = 'customerData direct fields'
                      // Convert to object for display
                      excelData = [Object.fromEntries(directFields)]
                      console.log('✅ Found data in customerData direct fields:', directFields)
                    }
                  }
                  // Try 3: customer direct fields
                  if (excelData.length === 0 && customer) {
                    const directFields = Object.entries(customer)
                      .filter(([key]) => !key.startsWith('_') && !['name', 'matched', 'inDatabase'].includes(key))
                      .filter(([, value]) => {
                        if (value === null || value === undefined) return false
                        if (typeof value === 'object') return false
                        return String(value).trim().length > 0
                      })
                    
                    if (directFields.length > 0) {
                      excelDataSource = 'customer direct fields'
                      excelData = [Object.fromEntries(directFields)]
                      console.log('✅ Found data in customer direct fields:', directFields)
                    }
                  }
                  
                  console.log('🔥 Final excelDataSource:', excelDataSource)
                  console.log('🔥 Final excelData:', excelData)
                  
                  // DISPLAY EXCEL DATA if we found any
                  if (excelData.length > 0) {
                    return excelData.map((duplicate: any, idx: number) => (
                      <div key={idx} style={{
                        marginBottom: '24px',
                        padding: '16px',
                        background: idx === 0 ? 'linear-gradient(135deg, #dbeafe 0%, #eff6ff 100%)' : '#f8fafc',
                        borderRadius: '12px',
                        border: idx === 0 ? '2px solid #93c5fd' : '1px solid #e2e8f0',
                      }}>
                        {excelData.length > 1 && (
                          <div style={{
                            display: 'inline-block',
                            background: '#3b82f6',
                            color: 'white',
                            padding: '4px 12px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 800,
                            marginBottom: '12px',
                          }}>
                            Copy {idx + 1} of {excelData.length}
                          </div>
                        )}
                        
                        <div style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          color: '#64748b',
                          marginBottom: '12px',
                          textTransform: 'uppercase',
                        }}>
                          Data Source: {excelDataSource}
                        </div>
                        
                        <div style={{ display: 'grid', gap: '12px' }}>
                          {Object.entries(duplicate)
                            .filter(([key]) => !key.startsWith('_') && !['name', 'matched', 'inDatabase'].includes(key))
                            .map(([key, value]) => {
                              if (value === null || value === undefined || typeof value === 'object') return null
                              const stringValue = String(value).trim()
                              if (!stringValue) return null
                              
                              const lowerKey = key.toLowerCase()
                              const isItemName = lowerKey.includes('item') || lowerKey.includes('product')
                              const isQuantity = lowerKey.includes('quantity') || lowerKey.includes('qty')
                              const isPrice = lowerKey.includes('price') || lowerKey.includes('rate') || lowerKey.includes('selling')
                              const isTotal = lowerKey.includes('total')
                              
                              let bgColor = '#f8fafc'
                              let textColor = '#0f172a'
                              
                              if (isItemName) {
                                bgColor = 'linear-gradient(135deg, #dbeafe 0%, #eff6ff 100%)'
                                textColor = '#1e40af'
                              } else if (isQuantity) {
                                bgColor = 'linear-gradient(135deg, #fef3c7 0%, #fef9c3 100%)'
                                textColor = '#92400e'
                              } else if (isPrice) {
                                bgColor = 'linear-gradient(135deg, #d1fae5 0%, #ecfdf5 100%)'
                                textColor = '#065f46'
                              } else if (isTotal) {
                                bgColor = 'linear-gradient(135deg, #e9d5ff 0%, #f3e8ff 100%)'
                                textColor = '#6b21a8'
                              }
                              
                              return (
                                <div key={key} style={{
                                  background: bgColor,
                                  padding: '12px',
                                  borderRadius: '8px',
                                  border: '2px solid rgba(0,0,0,0.05)'
                                }}>
                                  <div style={{
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    marginBottom: '4px',
                                    letterSpacing: '0.05em'
                                  }}>
                                    {key}
                                  </div>
                                  <div style={{
                                    fontSize: '15px',
                                    fontWeight: 800,
                                    color: textColor,
                                    wordBreak: 'break-word'
                                  }}>
                                    {stringValue}
                                  </div>
                                </div>
                              )
                            })}
                        </div>
                      </div>
                    ))
                  }
                  
                  // Fallback: if no Excel data found anywhere, use items array
                  if (allDuplicates.length === 0) {
                    const items = selectedRejectedTransaction.items || []
                    
                    console.log('⚠️ NO EXCEL DATA FOUND - Falling back to items array')
                    console.log('⚠️ Items array:', items)
                    
                    // EMERGENCY: Show raw transaction data for debugging
                    if (items.length === 0) {
                      return (
                        <div style={{ marginBottom: '24px' }}>
                          <div style={{
                            padding: '1rem',
                            textAlign: 'center',
                            background: '#fef2f2',
                            borderRadius: '12px',
                            marginBottom: '16px'
                          }}>
                            <p style={{
                              fontSize: '0.9rem',
                              color: '#dc2626',
                              margin: 0,
                              fontWeight: 600
                            }}>
                              No item details available in standard locations.
                            </p>
                          </div>
                          
                          {/* EMERGENCY DEBUG DISPLAY */}
                          <div style={{
                            background: '#1f2937',
                            color: '#10b981',
                            padding: '16px',
                            borderRadius: '12px',
                            border: '2px solid #ef4444',
                            fontFamily: 'monospace',
                            fontSize: '11px',
                            overflowX: 'auto',
                            maxHeight: '400px',
                            overflowY: 'auto'
                          }}>
                            <div style={{ color: '#ef4444', fontWeight: 800, marginBottom: '12px' }}>
                              🚨 EMERGENCY DEBUG DATA:
                            </div>
                            <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                              {JSON.stringify(selectedRejectedTransaction, null, 2)}
                            </pre>
                          </div>
                        </div>
                      )
                    }
                    
                    // Display items in simple format
                    return (
                      <div style={{ marginBottom: '24px' }}>
                        <h4 style={{
                          margin: '0 0 12px 0',
                          fontSize: '11px',
                          fontWeight: 800,
                          color: '#0f172a',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>
                          Items ({items.length})
                        </h4>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {items.map((item: any, index: number) => {
                            const itemName = item.itemName || item.name || 'Unknown Item'
                            const quantity = parseFloat(item.quantity || 0)
                            const price = parseFloat(item.price || 0)
                            const total = parseFloat(item.total || 0)
                            
                            return (
                              <div
                                key={index}
                                style={{
                                  background: 'white',
                                  border: '2px solid #e2e8f0',
                                  borderRadius: '12px',
                                  padding: '16px',
                                }}
                              >
                                <div style={{
                                  display: 'inline-block',
                                  background: '#3b82f6',
                                  color: 'white',
                                  padding: '4px 10px',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                  fontWeight: 800,
                                  marginBottom: '12px',
                                }}>
                                  Item #{index + 1}
                                </div>

                                <div style={{ marginBottom: '12px' }}>
                                  <div style={{
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    marginBottom: '4px'
                                  }}>
                                    Item Name
                                  </div>
                                  <div style={{
                                    fontSize: '16px',
                                    fontWeight: 800,
                                    color: '#0f172a'
                                  }}>
                                    {itemName}
                                  </div>
                                </div>

                                <div style={{
                                  display: 'grid',
                                  gridTemplateColumns: 'repeat(3, 1fr)',
                                  gap: '12px'
                                }}>
                                  <div style={{
                                    background: '#f8fafc',
                                    padding: '10px',
                                    borderRadius: '8px'
                                  }}>
                                    <div style={{
                                      fontSize: '10px',
                                      fontWeight: 700,
                                      color: '#64748b',
                                      marginBottom: '4px'
                                    }}>
                                      Quantity
                                    </div>
                                    <div style={{
                                      fontSize: '16px',
                                      fontWeight: 800,
                                      color: '#2563eb'
                                    }}>
                                      {quantity}
                                    </div>
                                  </div>

                                  <div style={{
                                    background: '#f8fafc',
                                    padding: '10px',
                                    borderRadius: '8px'
                                  }}>
                                    <div style={{
                                      fontSize: '10px',
                                      fontWeight: 700,
                                      color: '#64748b',
                                      marginBottom: '4px'
                                    }}>
                                      Price
                                    </div>
                                    <div style={{
                                      fontSize: '14px',
                                      fontWeight: 800,
                                      color: '#059669'
                                    }}>
                                      {price.toLocaleString()} ብር
                                    </div>
                                  </div>

                                  <div style={{
                                    background: '#f8fafc',
                                    padding: '10px',
                                    borderRadius: '8px'
                                  }}>
                                    <div style={{
                                      fontSize: '10px',
                                      fontWeight: 700,
                                      color: '#64748b',
                                      marginBottom: '4px'
                                    }}>
                                      Total
                                    </div>
                                    <div style={{
                                      fontSize: '14px',
                                      fontWeight: 800,
                                      color: '#7c3aed'
                                    }}>
                                      {total.toLocaleString()} ብር
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>

                        <div style={{
                          marginTop: '16px',
                          padding: '16px',
                          background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                          borderRadius: '12px',
                          border: '2px solid #a7f3d0'
                        }}>
                          <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}>
                            <span style={{
                              fontSize: '13px',
                              fontWeight: 800,
                              color: '#059669',
                              textTransform: 'uppercase',
                            }}>
                              Total ({items.length} items):
                            </span>
                            <span style={{
                              fontSize: '20px',
                              fontWeight: 900,
                              color: '#059669'
                            }}>
                              {items.reduce((sum: number, item: any) => sum + parseFloat(item.total || 0), 0).toLocaleString()} ብር
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  }

                  return (
                    <div style={{ marginBottom: '24px' }}>
                      <h4 style={{
                        margin: '0 0 12px 0',
                        fontSize: '11px',
                        fontWeight: 800,
                        color: '#0f172a',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}>
                        Customer Data - All Copies from Excel ({allDuplicates.length})
                      </h4>

                      {/* All Customer Data Copies */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {allDuplicates.map((duplicate: any, index: number) => {
                          const itemName = duplicate['ITEM NAME'] || duplicate.itemName || 'Unknown Item'
                          const quantity = parseFloat(duplicate.QUANTITY || duplicate.quantity || 0)
                          const sellingPrice = parseFloat(duplicate['SELLING PRICE'] || duplicate.sellingPrice || 0)
                          const total = parseFloat(duplicate.TOTAL || duplicate.total || 0)
                          const totalPurchase = parseFloat(duplicate['TOTAL PURCHASE'] || duplicate.totalPurchase || 0)
                          
                          return (
                            <div
                              key={index}
                              style={{
                                background: 'white',
                                border: '2px solid #e2e8f0',
                                borderRadius: '12px',
                                padding: '16px',
                                transition: 'all 0.2s'
                              }}
                            >
                              {/* Copy Number Badge */}
                              <div style={{
                                display: 'inline-block',
                                background: '#3b82f6',
                                color: 'white',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: 800,
                                marginBottom: '12px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px'
                              }}>
                                Copy #{index + 1}
                              </div>

                              {/* Item Name */}
                              <div style={{ marginBottom: '12px' }}>
                                <div style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  color: '#64748b',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.05em',
                                  marginBottom: '4px'
                                }}>
                                  Item Name
                                </div>
                                <div style={{
                                  fontSize: '16px',
                                  fontWeight: 800,
                                  color: '#0f172a'
                                }}>
                                  {itemName}
                                </div>
                              </div>

                              {/* Grid of Values */}
                              <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(2, 1fr)',
                                gap: '12px'
                              }}>
                                {/* Quantity */}
                                <div style={{
                                  background: '#f8fafc',
                                  padding: '10px',
                                  borderRadius: '8px'
                                }}>
                                  <div style={{
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    marginBottom: '4px'
                                  }}>
                                    Quantity
                                  </div>
                                  <div style={{
                                    fontSize: '18px',
                                    fontWeight: 800,
                                    color: '#2563eb'
                                  }}>
                                    {quantity}
                                  </div>
                                </div>

                                {/* Selling Price */}
                                <div style={{
                                  background: '#f8fafc',
                                  padding: '10px',
                                  borderRadius: '8px'
                                }}>
                                  <div style={{
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    marginBottom: '4px'
                                  }}>
                                    Selling Price
                                  </div>
                                  <div style={{
                                    fontSize: '16px',
                                    fontWeight: 800,
                                    color: '#059669'
                                  }}>
                                    {sellingPrice.toLocaleString()} ብር
                                  </div>
                                </div>

                                {/* Total */}
                                <div style={{
                                  background: '#f8fafc',
                                  padding: '10px',
                                  borderRadius: '8px'
                                }}>
                                  <div style={{
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    marginBottom: '4px'
                                  }}>
                                    Total
                                  </div>
                                  <div style={{
                                    fontSize: '16px',
                                    fontWeight: 800,
                                    color: '#7c3aed'
                                  }}>
                                    {total.toLocaleString()} ብር
                                  </div>
                                </div>

                                {/* Total Purchase */}
                                <div style={{
                                  background: '#f8fafc',
                                  padding: '10px',
                                  borderRadius: '8px'
                                }}>
                                  <div style={{
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    marginBottom: '4px'
                                  }}>
                                    Total Purchase
                                  </div>
                                  <div style={{
                                    fontSize: '16px',
                                    fontWeight: 800,
                                    color: '#dc2626'
                                  }}>
                                    {totalPurchase.toLocaleString()} ብר
                                  </div>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      {/* Grand Total - Sum of all copies */}
                      <div style={{
                        marginTop: '16px',
                        padding: '16px',
                        background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                        borderRadius: '12px',
                        border: '2px solid #a7f3d0'
                      }}>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <span style={{
                            fontSize: '13px',
                            fontWeight: 800,
                            color: '#059669',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}>
                            Grand Total ({allDuplicates.length} copies):
                          </span>
                          <span style={{
                            fontSize: '20px',
                            fontWeight: 900,
                            color: '#059669'
                          }}>
                            {allDuplicates.reduce((sum: number, dup: any) => {
                              return sum + parseFloat(dup.TOTAL || dup.total || 0)
                            }, 0).toLocaleString()} ብር
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })()}

                {/* Action Buttons */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '12px'
                }}>
                  <button
                    onClick={() => {
                      // Calculate total from all duplicates
                      const allDuplicates = selectedRejectedTransaction.customer?._allDuplicates || []
                      const total = allDuplicates.reduce((sum: number, dup: any) => {
                        const dupTotal = parseFloat(dup.TOTAL || dup.total || 0)
                        return sum + dupTotal
                      }, 0)

                      // Prepare data for resubmission as payment
                      setPaymentAmount(total.toString())
                      setShowRejectedModal(false)
                      setShowPayModal(true)
                    }}
                    style={{
                      padding: '16px',
                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '12px',
                      fontWeight: 800,
                      fontSize: '14px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)'
                      e.currentTarget.style.boxShadow = '0 8px 20px rgba(16, 185, 129, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.boxShadow = 'none'
                    }}
                  >
                    <CreditCard size={18} />
                    PAYMENT
                  </button>
                  <button
                    onClick={() => {
                      // Calculate total from all duplicates
                      const allDuplicates = selectedRejectedTransaction.customer?._allDuplicates || []
                      const total = allDuplicates.reduce((sum: number, dup: any) => {
                        const dupTotal = parseFloat(dup.TOTAL || dup.total || 0)
                        return sum + dupTotal
                      }, 0)

                      // Prepare data for resubmission as credit
                      setCreditAmount(total.toString())
                      setShowRejectedModal(false)
                      setShowCreditModal(true)
                    }}
                    style={{
                      padding: '16px',
                      background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '12px',
                      fontWeight: 800,
                      fontSize: '14px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)'
                      e.currentTarget.style.boxShadow = '0 8px 20px rgba(59, 130, 246, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)'
                      e.currentTarget.style.boxShadow = 'none'
                    }}
                  >
                    <DollarSign size={18} />
                    CREDIT
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <style>{`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
          @keyframes float {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-15px); }
          }
          @keyframes slideIn {
            from {
              opacity: 0;
              transform: translateY(-10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}</style>
        
        {/* ULTRA AGGRESSIVE STORAGE CLEAR */}
        <script dangerouslySetInnerHTML={{__html: `
          (function() {
            try {
              // Clear localStorage completely
              const localStorageKeys = Object.keys(localStorage);
              localStorageKeys.forEach(key => {
                if (key.includes('customer') || key.includes('upload') || key.includes('temp')) {
                  localStorage.removeItem(key);
                }
              });
              
              // Clear sessionStorage completely
              const sessionStorageKeys = Object.keys(sessionStorage);
              sessionStorageKeys.forEach(key => {
                if (key.includes('customer') || key.includes('upload') || key.includes('temp')) {
                  sessionStorage.removeItem(key);
                }
              });
              
              // Clear IndexedDB
              if (window.indexedDB) {
                indexedDB.databases?.().then(databases => {
                  databases.forEach(db => {
                    indexedDB.deleteDatabase(db.name);
                  });
                });
              }
              
              // Disable any cache API
              if ('caches' in window) {
                caches.keys().then(cacheNames => {
                  cacheNames.forEach(cacheName => {
                    caches.delete(cacheName);
                  });
                });
              }
              
              console.log('✓ ULTRA AGGRESSIVE STORAGE CLEARED');
            } catch(e) {
              console.error('Storage clear error:', e);
            }
          })();
        `}} />
      </div>

      {/* Search Customer Modal */}
      {showSearchModal && (
        <div
          onClick={() => setShowSearchModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'white',
              borderRadius: '16px',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              maxWidth: '600px',
              width: '100%',
              maxHeight: '80vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div style={{
              padding: '1.5rem',
              borderBottom: '1px solid #e5e7eb',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: 'white'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                  Search Customer
                </h3>
                <button
                  onClick={() => setShowSearchModal(false)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.2)',
                    border: 'none',
                    color: 'white',
                    cursor: 'pointer',
                    width: '32px',
                    height: '32px',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.2rem',
                    fontWeight: '700'
                  }}
                >
                  ×
                </button>
              </div>
            </div>

            <div style={{ padding: '1.5rem' }}>
              <input
                type="text"
                placeholder="Type customer name..."
                value={searchCustomerQuery}
                onChange={(e) => {
                  setSearchCustomerQuery(e.target.value)
                  searchCustomerInDatabase(e.target.value)
                }}
                autoFocus
                style={{
                  width: '100%',
                  padding: '0.9rem 1.2rem',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  fontSize: '1rem',
                  outline: 'none',
                  transition: 'all 0.2s',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#10b981'
                  e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)'
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = '#e5e7eb'
                  e.currentTarget.style.boxShadow = 'none'
                }}
              />
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '0 1.5rem 1.5rem', maxHeight: '400px' }}>
              {isSearching ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#9ca3af' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    margin: '0 auto 1rem',
                    border: '4px solid #e5e7eb',
                    borderTop: '4px solid #10b981',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                  }} />
                  <p style={{ margin: 0, fontWeight: '600' }}>Searching customers...</p>
                </div>
              ) : searchResults.length > 0 ? (
                <div>
                  <div style={{
                    padding: '0.75rem 1rem',
                    background: '#ecfdf5',
                    borderRadius: '8px',
                    marginBottom: '1rem',
                    border: '1px solid #d1fae5',
                  }}>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#059669', fontWeight: '700' }}>
                      ✓ Found {searchResults.length} customer{searchResults.length !== 1 ? 's' : ''} from admin database
                    </p>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {searchResults.map((customer, index) => {
                    // Extract customer data
                    const customerId = customer.id || customer._id || index
                    const customerName = customer.name || customer.customerName || customer.Name || `Customer ${customerId}`
                    const customerPhone = customer.phone || customer.phoneNumber || customer.Phone || ''
                    const customerBalance = parseFloat(customer.balance || '0')
                    const customerCredit = parseFloat(customer.totalCredits || '0')
                    
                    return (
                    <div
                      key={customerId}
                      onClick={() => {
                        console.log('Selected customer:', customer)
                        setSelectedSearchCustomer(customer)
                        setShowSearchModal(false)
                      }}
                      style={{
                        padding: '1rem 1.25rem',
                        background: '#f9fafb',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        border: '1px solid #e5e7eb'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#10b98110'
                        e.currentTarget.style.borderColor = '#10b981'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#f9fafb'
                        e.currentTarget.style.borderColor = '#e5e7eb'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{
                          width: '48px',
                          height: '48px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontWeight: '900',
                          fontSize: '1.1rem',
                          boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
                        }}>
                          {customerName.charAt(0).toUpperCase()}
                        </div>
                        <div style={{ flex: 1 }}>
                          <p style={{ margin: 0, fontWeight: '700', color: '#111827', fontSize: '1rem', letterSpacing: '-0.01em' }}>
                            {customerName}
                          </p>
                          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.4rem' }}>
                            <p style={{ margin: 0, fontSize: '0.85rem', color: '#10b981', fontWeight: '700' }}>
                              💰 {customerBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} ብር
                            </p>
                            {customerCredit > 0 && (
                              <p style={{ margin: 0, fontSize: '0.85rem', color: '#f59e0b', fontWeight: '700' }}>
                                💳 {customerCredit.toLocaleString('en-US', { minimumFractionDigits: 2 })} ብር
                              </p>
                            )}
                          </div>
                        </div>
                        <div style={{
                          padding: '0.5rem 1rem',
                          background: '#10b98115',
                          color: '#059669',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: '800',
                        }}>
                          View →
                        </div>
                      </div>
                    </div>
                    )
                  })}
                  </div>
                </div>
              ) : searchCustomerQuery.trim() ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
                  <p>No customers found</p>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
                  <p>Start typing to search customers...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Selected Search Customer Detail Modal */}
      {selectedSearchCustomer && !showCreditModal && !showRefundModal && (() => {
        console.log('🔍 Selected Search Customer Object:', selectedSearchCustomer)
        console.log('📊 Raw balance:', selectedSearchCustomer.balance)
        console.log('📊 Raw totalCredits:', selectedSearchCustomer.totalCredits)
        
        const customerName = selectedSearchCustomer.name || 'Unknown Customer'
        const customerPhone = selectedSearchCustomer.phone || ''
        const customerAddress = selectedSearchCustomer.address || ''
        const customerBalance = parseFloat(selectedSearchCustomer.balance || '0')
        const customerCredit = parseFloat(selectedSearchCustomer.totalCredits || '0')
        
        console.log('💰 Parsed balance:', customerBalance)
        console.log('💳 Parsed credit:', customerCredit)
        
        return (
        <div
          onClick={() => setSelectedSearchCustomer(null)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'white',
              borderRadius: '12px',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
              maxWidth: '500px',
              width: '100%',
              maxHeight: '85vh',
              overflow: 'auto',
            }}
          >
            {/* Header */}
            <div style={{
              padding: '1.5rem',
              borderBottom: '1px solid #e5e7eb',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ 
                  margin: 0, 
                  fontSize: '1.5rem', 
                  fontWeight: '700', 
                  color: '#111827',
                }}>
                  {customerName}
                </h2>
                <button
                  onClick={() => setSelectedSearchCustomer(null)}
                  style={{
                    background: '#f3f4f6',
                    border: 'none',
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#6b7280',
                    fontSize: '1.25rem',
                  }}
                >
                  ×
                </button>
              </div>
            </div>

            {/* Content */}
            <div style={{ padding: '1.5rem' }}>
              {/* Balance & Credit */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '1rem',
                marginBottom: '1.5rem',
              }}>
                <div style={{
                  background: '#10b981',
                  borderRadius: '8px',
                  padding: '1.25rem',
                  color: 'white',
                }}>
                  <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.9, marginBottom: '0.5rem' }}>
                    Balance
                  </p>
                  <p style={{ margin: 0, fontSize: '1.75rem', fontWeight: '700' }}>
                    {customerBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', opacity: 0.9 }}>
                    ETB
                  </p>
                </div>

                <div style={{
                  background: '#f59e0b',
                  borderRadius: '8px',
                  padding: '1.25rem',
                  color: 'white',
                }}>
                  <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.9, marginBottom: '0.5rem' }}>
                    Credit
                  </p>
                  <p style={{ margin: 0, fontSize: '1.75rem', fontWeight: '700' }}>
                    {customerCredit.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', opacity: 0.9 }}>
                    ETB
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.75rem',
                marginBottom: '1.5rem',
              }}>
                <button
                  onClick={() => {
                    setSelectedSearchCustomer(null) // Close detail modal immediately
                    setSelectedCustomer(selectedSearchCustomer) // Pass customer to credit modal
                    setShowCreditModal(true) // Open credit modal
                  }}
                  style={{
                    padding: '1rem',
                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontWeight: '700',
                    fontSize: '0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 8px 20px rgba(59, 130, 246, 0.35)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.25)'
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                    <line x1="1" y1="10" x2="23" y2="10"></line>
                  </svg>
                  Pay Credit
                </button>

                <button
                  onClick={() => {
                    setSelectedSearchCustomer(null) // Close detail modal immediately
                    setSelectedCustomer(selectedSearchCustomer) // Pass customer to refund modal
                    setShowRefundModal(true) // Open refund modal
                  }}
                  style={{
                    padding: '1rem',
                    background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontWeight: '700',
                    fontSize: '0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 8px 20px rgba(239, 68, 68, 0.35)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(239, 68, 68, 0.25)'
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    <line x1="10" y1="11" x2="10" y2="17"></line>
                    <line x1="14" y1="11" x2="14" y2="17"></line>
                  </svg>
                  Refund
                </button>
              </div>

              {/* Contact Info */}
              {(customerPhone || customerAddress) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {customerPhone && (
                    <div style={{
                      padding: '1rem',
                      background: '#f9fafb',
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                    }}>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>
                        Phone
                      </p>
                      <p style={{ margin: 0, fontSize: '0.95rem', color: '#111827', fontWeight: '600' }}>
                        {customerPhone}
                      </p>
                    </div>
                  )}

                  {customerAddress && (
                    <div style={{
                      padding: '1rem',
                      background: '#f9fafb',
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                    }}>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.25rem' }}>
                        Address
                      </p>
                      <p style={{ margin: 0, fontSize: '0.95rem', color: '#111827', fontWeight: '600' }}>
                        {customerAddress}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        )
      })()}
    </AdminLayout>
  )
}

function PremiumKPICard({ icon, label, value, color, trend }: any) {
  return (
    <div style={{
      background: 'white',
      borderRadius: '12px',
      padding: '1rem',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
      border: '1px solid rgba(0, 0, 0, 0.03)',
      transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
      cursor: 'pointer',
      position: 'relative',
      overflow: 'hidden',
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = 'translateY(-4px)'
      e.currentTarget.style.boxShadow = '0 8px 16px rgba(0, 0, 0, 0.08)'
      e.currentTarget.style.borderColor = color
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'translateY(0)'
      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.04)'
      e.currentTarget.style.borderColor = 'rgba(0, 0, 0, 0.03)'
    }}
    >
      <div style={{
        position: 'absolute',
        top: '-30px',
        right: '-30px',
        width: '100px',
        height: '100px',
        background: `radial-gradient(circle, ${color}10 0%, transparent 70%)`,
        borderRadius: '50%',
        pointerEvents: 'none',
      }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
          <span style={{
            fontSize: '0.7rem',
            fontWeight: '500',
            color: '#475569',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif',
          }}>
            {label}
          </span>
          <div style={{
            width: '35px',
            height: '35px',
            borderRadius: '10px',
            background: `${color}15`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.1rem',
            fontWeight: 'bold',
          }}>
            {icon}
          </div>
        </div>

        <div style={{ marginBottom: '0.75rem' }}>
          <p style={{
            fontSize: '1.75rem',
            fontWeight: '950',
            margin: 0,
            color: '#0f172a',
            letterSpacing: '-0.03em',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif',
          }}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
        </div>
      </div>
    </div>
  )
}
