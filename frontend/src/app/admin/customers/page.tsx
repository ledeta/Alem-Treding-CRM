'use client'
// Updated: Professional search with SVG icons - v2

import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import AdminBottomNav from '@/components/AdminBottomNav'
import { Users, Mail, Phone, MapPin, DollarSign, CreditCard, ShoppingCart, RotateCcw, X, Edit2, Check, XCircle, TrendingUp, Search } from 'lucide-react'

interface Transaction {
  id: number
  customer: string
  customerName: string
  type: 'Payment' | 'Credit'
  amount: string
  date: string
  status: 'Approved' | 'Pending' | 'Rejected'
  approvalStatus: 'pending' | 'approved' | 'rejected'
  bank?: string
  reason?: string
  itemsCount?: number
  items?: Array<{
    itemName: string
    quantity: number | string
    price: number | string
    total: number | string
  }>
}

interface Customer {
  name: string
  email: string
  phone: string
  address: string
  city: string
  balance: number
  status: 'Active' | 'Inactive'
  transactions: Transaction[]
  lastTransaction: string
  memberSince: string
  totalPurchases: number
  totalCredits: number
  totalRefunds: number
}

const CustomerDetailModal = ({ customer, onClose, items }: { customer: Customer | null; onClose: () => void; items: Array<{id: number; name: string; category: string; stock: number; price: number}> }) => {
  if (!customer) return null

  const [editingField, setEditingField] = useState<string | null>(null)
  const [editValues, setEditValues] = useState({
    email: customer.email,
    phone: customer.phone,
    address: customer.address,
    city: customer.city,
  })
  const [showRefundsModal, setShowRefundsModal] = useState(false)

  // Load customer refunds from localStorage
  const getCustomerRefunds = () => {
    try {
      const storedRefunds = localStorage.getItem('approved_refunds')
      if (storedRefunds) {
        const allRefunds = JSON.parse(storedRefunds)
        // Filter refunds for this specific customer
        return allRefunds.filter((refund: any) => refund.customerName === customer.name)
      }
    } catch (error) {
      console.error('Error loading refunds:', error)
    }
    return []
  }

  const customerRefunds = getCustomerRefunds()
  const totalRefunds = customerRefunds.reduce((sum: number, refund: any) => sum + (parseFloat(refund.amount) || 0), 0)

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr)
      return date.toLocaleDateString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    } catch {
      return dateStr
    }
  }

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString('en-US', { minimumFractionDigits: 0 })} ብር`
  }

  const handleSaveEdit = (field: string) => {
    console.log(`Saved ${field}:`, editValues[field as keyof typeof editValues])
    setEditingField(null)
  }

  const handleCancelEdit = () => {
    setEditValues({
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
    })
    setEditingField(null)
  }

  return (
    <div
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
        zIndex: 1000,
        padding: '1rem',
        overflow: 'auto',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'white',
          borderRadius: '16px',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          maxWidth: '600px',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          margin: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Purple Gradient */}
        <div
          style={{
            background: 'linear-gradient(135deg, #a855f7 0%, #d946ef 100%)',
            color: 'white',
            padding: '1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: 'none',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '700' }}>{customer.name}</h2>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              color: 'white',
              padding: '0.5rem',
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'
            }}
          >
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '1.5rem' }}>
          {/* Contact Information Section */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>
              Contact Information
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
              {/* Email */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <Mail size={18} style={{ color: '#a855f7', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, marginBottom: '0.25rem', fontWeight: '500' }}>Email</p>
                  {editingField === 'email' ? (
                    <input
                      type="email"
                      value={editValues.email}
                      onChange={(e) => setEditValues({ ...editValues, email: e.target.value })}
                      style={{
                        fontSize: '0.85rem',
                        color: '#1f2937',
                        fontWeight: '500',
                        padding: '0.5rem 0.6rem',
                        border: '2px solid #a855f7',
                        borderRadius: '6px',
                        width: '100%',
                        fontFamily: 'inherit',
                        outline: 'none',
                        backgroundColor: 'white',
                      }}
                      autoFocus
                    />
                  ) : (
                    <p style={{ fontSize: '0.85rem', color: '#1f2937', margin: 0, fontWeight: '500' }}>{customer.email}</p>
                  )}
                </div>
                {editingField === 'email' ? (
                  <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                    <button
                      onClick={() => handleSaveEdit('email')}
                      style={{
                        width: '32px',
                        height: '32px',
                        padding: 0,
                        background: '#10b981',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#059669'
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(16, 185, 129, 0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#10b981'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <Check size={16} />
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      style={{
                        width: '32px',
                        height: '32px',
                        padding: 0,
                        background: '#ef4444',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#dc2626'
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(239, 68, 68, 0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#ef4444'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('email')}
                    style={{
                      width: '32px',
                      height: '32px',
                      padding: 0,
                      background: '#a855f7',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#9333ea'
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(168, 85, 247, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = '#a855f7'
                      e.currentTarget.style.boxShadow = 'none'
                    }}
                  >
                    <Edit2 size={16} />
                  </button>
                )}
              </div>

              {/* Phone */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <Phone size={18} style={{ color: '#a855f7', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, marginBottom: '0.25rem', fontWeight: '500' }}>Phone</p>
                  {editingField === 'phone' ? (
                    <input
                      type="tel"
                      value={editValues.phone}
                      onChange={(e) => setEditValues({ ...editValues, phone: e.target.value })}
                      style={{
                        fontSize: '0.85rem',
                        color: '#1f2937',
                        fontWeight: '500',
                        padding: '0.5rem 0.6rem',
                        border: '2px solid #a855f7',
                        borderRadius: '6px',
                        width: '100%',
                        fontFamily: 'inherit',
                        outline: 'none',
                        backgroundColor: 'white',
                      }}
                      autoFocus
                    />
                  ) : (
                    <p style={{ fontSize: '0.85rem', color: '#1f2937', margin: 0, fontWeight: '500' }}>{customer.phone}</p>
                  )}
                </div>
                {editingField === 'phone' ? (
                  <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                    <button
                      onClick={() => handleSaveEdit('phone')}
                      style={{
                        width: '32px',
                        height: '32px',
                        padding: 0,
                        background: '#10b981',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#059669'
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(16, 185, 129, 0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#10b981'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <Check size={16} />
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      style={{
                        width: '32px',
                        height: '32px',
                        padding: 0,
                        background: '#ef4444',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#dc2626'
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(239, 68, 68, 0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#ef4444'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('phone')}
                    style={{
                      width: '32px',
                      height: '32px',
                      padding: 0,
                      background: '#a855f7',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#9333ea'
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(168, 85, 247, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = '#a855f7'
                      e.currentTarget.style.boxShadow = 'none'
                    }}
                  >
                    <Edit2 size={16} />
                  </button>
                )}
              </div>

              {/* Address */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <MapPin size={18} style={{ color: '#a855f7', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, marginBottom: '0.25rem', fontWeight: '500' }}>Address</p>
                  {editingField === 'address' ? (
                    <input
                      type="text"
                      value={editValues.address}
                      onChange={(e) => setEditValues({ ...editValues, address: e.target.value })}
                      style={{
                        fontSize: '0.85rem',
                        color: '#1f2937',
                        fontWeight: '500',
                        padding: '0.5rem 0.6rem',
                        border: '2px solid #a855f7',
                        borderRadius: '6px',
                        width: '100%',
                        fontFamily: 'inherit',
                        outline: 'none',
                        backgroundColor: 'white',
                      }}
                      autoFocus
                    />
                  ) : (
                    <p style={{ fontSize: '0.85rem', color: '#1f2937', margin: 0, fontWeight: '500' }}>{customer.address}</p>
                  )}
                </div>
                {editingField === 'address' ? (
                  <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                    <button
                      onClick={() => handleSaveEdit('address')}
                      style={{
                        width: '32px',
                        height: '32px',
                        padding: 0,
                        background: '#10b981',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#059669'
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(16, 185, 129, 0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#10b981'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <Check size={16} />
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      style={{
                        width: '32px',
                        height: '32px',
                        padding: 0,
                        background: '#ef4444',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#dc2626'
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(239, 68, 68, 0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#ef4444'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('address')}
                    style={{
                      width: '32px',
                      height: '32px',
                      padding: 0,
                      background: '#a855f7',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#9333ea'
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(168, 85, 247, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = '#a855f7'
                      e.currentTarget.style.boxShadow = 'none'
                    }}
                  >
                    <Edit2 size={16} />
                  </button>
                )}
              </div>

              {/* City */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <MapPin size={18} style={{ color: '#a855f7', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, marginBottom: '0.25rem', fontWeight: '500' }}>City</p>
                  {editingField === 'city' ? (
                    <input
                      type="text"
                      value={editValues.city}
                      onChange={(e) => setEditValues({ ...editValues, city: e.target.value })}
                      style={{
                        fontSize: '0.85rem',
                        color: '#1f2937',
                        fontWeight: '500',
                        padding: '0.5rem 0.6rem',
                        border: '2px solid #a855f7',
                        borderRadius: '6px',
                        width: '100%',
                        fontFamily: 'inherit',
                        outline: 'none',
                        backgroundColor: 'white',
                      }}
                      autoFocus
                    />
                  ) : (
                    <p style={{ fontSize: '0.85rem', color: '#1f2937', margin: 0, fontWeight: '500' }}>{customer.city}</p>
                  )}
                </div>
                {editingField === 'city' ? (
                  <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                    <button
                      onClick={() => handleSaveEdit('city')}
                      style={{
                        width: '32px',
                        height: '32px',
                        padding: 0,
                        background: '#10b981',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#059669'
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(16, 185, 129, 0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#10b981'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <Check size={16} />
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      style={{
                        width: '32px',
                        height: '32px',
                        padding: 0,
                        background: '#ef4444',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#dc2626'
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(239, 68, 68, 0.3)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#ef4444'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingField('city')}
                    style={{
                      width: '32px',
                      height: '32px',
                      padding: 0,
                      background: '#a855f7',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#9333ea'
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(168, 85, 247, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = '#a855f7'
                      e.currentTarget.style.boxShadow = 'none'
                    }}
                  >
                    <Edit2 size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Financial Dashboard - Minimized Professional Cards */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '0.85rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>
              Financial Overview
              <button
                onClick={() => {
                  console.log('🔍 DEBUG CUSTOMER DATA:', customer)
                  console.log('💰 Credits:', customer.totalCredits)
                  console.log('💵 Refunds:', customer.totalRefunds)
                  const stored = localStorage.getItem('uploaded_customers_persist')
                  if (stored) {
                    const list = JSON.parse(stored)
                    const found = list.find((c: any) => c.name?.toLowerCase().trim() === customer.name?.toLowerCase().trim())
                    console.log('📦 Found in uploaded_customers_persist:', found)
                  }
                }}
                style={{ marginLeft: '10px', fontSize: '0.7rem', padding: '2px 8px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
              >
                Debug
              </button>
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
              {/* Total Purchased Card */}
              <div
                style={{
                  background: 'white',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                  transition: 'all 0.2s ease',
                  cursor: 'default',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', background: '#ede9fe', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <DollarSign size={18} style={{ color: '#7c3aed' }} />
                  </div>
                  <p style={{ fontSize: '0.7rem', color: '#6b7280', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.025em' }}>
                    Total Purchased
                  </p>
                </div>
                <p style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1f2937', margin: 0 }}>
                  {formatCurrency(
                    customer.transactions
                      .filter(t => t.type === 'Payment' && t.approvalStatus === 'approved')
                      .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0)
                  )}
                </p>
              </div>

              {/* Purchases Count Card */}
              <div
                style={{
                  background: 'white',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                  transition: 'all 0.2s ease',
                  cursor: 'default',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', background: '#fce7f3', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ShoppingCart size={18} style={{ color: '#db2777' }} />
                  </div>
                  <p style={{ fontSize: '0.7rem', color: '#6b7280', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.025em' }}>
                    Purchases
                  </p>
                </div>
                <p style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1f2937', margin: 0 }}>
                  {customer.totalPurchases}
                </p>
              </div>

              {/* Credits Card */}
              <div
                style={{
                  background: 'white',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                  transition: 'all 0.2s ease',
                  cursor: 'default',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', background: '#dbeafe', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CreditCard size={18} style={{ color: '#2563eb' }} />
                  </div>
                  <p style={{ fontSize: '0.7rem', color: '#6b7280', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.025em' }}>
                    Credits
                  </p>
                </div>
                <p style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1f2937', margin: 0 }}>
                  {formatCurrency(customer.totalCredits)}
                </p>
              </div>

              {/* Refunds Card */}
              <div
                onClick={() => setShowRefundsModal(true)}
                style={{
                  background: 'white',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(217, 119, 6, 0.2)'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.borderColor = '#d97706'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)'
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.borderColor = '#e5e7eb'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', background: '#fef3c7', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <RotateCcw size={18} style={{ color: '#d97706' }} />
                  </div>
                  <p style={{ fontSize: '0.7rem', color: '#6b7280', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.025em' }}>
                    Refunds
                  </p>
                </div>
                <p style={{ fontSize: '1.25rem', fontWeight: '700', color: '#1f2937', margin: 0 }}>
                  {formatCurrency(totalRefunds)}
                </p>
                {customerRefunds.length > 0 && (
                  <p style={{ fontSize: '0.65rem', color: '#9ca3af', margin: 0, marginTop: '0.25rem' }}>
                    {customerRefunds.length} transaction{customerRefunds.length !== 1 ? 's' : ''}
                  </p>
                )}
              </div>

              {/* Profit Card */}
              <div
                style={{
                  background: 'white',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                  transition: 'all 0.2s ease',
                  cursor: 'default',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', background: '#d1fae5', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <TrendingUp size={18} style={{ color: '#10b981' }} />
                  </div>
                  <p style={{ fontSize: '0.7rem', color: '#6b7280', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.025em' }}>
                    Profit
                  </p>
                </div>
                <p style={{ fontSize: '1.25rem', fontWeight: '700', color: '#10b981', margin: 0 }}>
                  {(() => {
                    // Calculate profit from all approved payment transactions
                    let totalProfit = 0
                    
                    console.log('🎯 Calculating profit for customer:', customer.name)
                    console.log('📦 Available inventory items:', items)
                    
                    const approvedPayments = customer.transactions.filter(t => 
                      t.type === 'Payment' && t.approvalStatus === 'approved'
                    )
                    
                    console.log('💰 Approved payments:', approvedPayments.length)
                    
                    approvedPayments.forEach(trans => {
                      console.log('📄 Transaction:', trans)
                      
                      if (trans.items && trans.items.length > 0) {
                        console.log('  ✅ Has items:', trans.items)
                        
                        trans.items.forEach(transItem => {
                          // Find the actual cost price from items inventory
                          const itemName = transItem.itemName || transItem.name || ''
                          if (!itemName) return
                          const inventoryItem = items.find(i => 
                            i.name.toLowerCase().trim() === itemName.toLowerCase().trim()
                          )
                          
                          console.log('    🔍 Looking for:', transItem.itemName)
                          console.log('    🎯 Found inventory item:', inventoryItem)
                          
                          if (inventoryItem) {
                            const quantity = parseFloat(String(transItem.quantity)) || 0
                            const customerPaidPrice = parseFloat(String(transItem.price)) || 0
                            const actualCostPrice = inventoryItem.price || 0
                            
                            // Profit = (customer paid price - actual cost price) * quantity
                            const itemProfit = (customerPaidPrice - actualCostPrice) * quantity
                            
                            console.log('    📊 Quantity:', quantity)
                            console.log('    💵 Customer paid:', customerPaidPrice)
                            console.log('    💰 Actual cost:', actualCostPrice)
                            console.log('    📈 Profit:', itemProfit)
                            
                            totalProfit += itemProfit
                          } else {
                            console.log('    ❌ Item not found in inventory')
                          }
                        })
                      } else {
                        console.log('  ⚠️ No items in transaction')
                      }
                    })
                    
                    console.log('💎 Total profit:', totalProfit)
                    
                    return formatCurrency(totalProfit)
                  })()}
                </p>
              </div>
            </div>
          </div>

          {/* All Transactions Section */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>
              All Transactions
            </h3>
            {customer.transactions.length === 0 ? (
              <p style={{ color: '#9ca3af', fontSize: '0.85rem', margin: 0 }}>No transactions found</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '300px', overflow: 'auto' }}>
                {customer.transactions.map((trans, idx) => (
                  <div key={idx} style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.25rem 0.75rem',
                            background: trans.type === 'Payment' ? '#dbeafe' : '#fef3c7',
                            color: trans.type === 'Payment' ? '#0284c7' : '#ca8a04',
                            borderRadius: '6px',
                            fontSize: '0.7rem',
                            fontWeight: '600',
                          }}
                        >
                          {trans.type}
                        </span>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.25rem 0.75rem',
                            background:
                              trans.approvalStatus === 'approved'
                                ? '#dcfce7'
                                : trans.approvalStatus === 'pending'
                                  ? '#fef3c7'
                                  : '#fee2e2',
                            color:
                              trans.approvalStatus === 'approved'
                                ? '#16a34a'
                                : trans.approvalStatus === 'pending'
                                  ? '#ca8a04'
                                  : '#dc2626',
                            borderRadius: '6px',
                            fontSize: '0.7rem',
                            fontWeight: '600',
                          }}
                        >
                          {trans.approvalStatus ? (trans.approvalStatus.charAt(0).toUpperCase() + trans.approvalStatus.slice(1)) : 'Pending'}
                        </span>
                        {trans.itemsCount && trans.itemsCount > 0 && (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.25rem 0.75rem',
                              background: '#e0e7ff',
                              color: '#4f46e5',
                              borderRadius: '6px',
                              fontSize: '0.7rem',
                              fontWeight: '600',
                            }}
                          >
                            📦 {trans.itemsCount} {trans.itemsCount === 1 ? 'item' : 'items'}
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: '0.85rem', fontWeight: '700', color: '#1f2937', margin: 0 }}>
                        {formatCurrency(parseFloat(trans.amount))}
                      </p>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0 0 0.5rem 0' }}>{formatDate(trans.date)}</p>
                    
                    {/* Items List - Individual Display */}
                    {trans.items && trans.items.length > 0 && (
                      <div style={{ 
                        marginTop: '0.75rem', 
                        padding: '0.75rem', 
                        background: 'white', 
                        borderRadius: '6px',
                        border: '1px solid #e5e7eb'
                      }}>
                        <p style={{ 
                          fontSize: '0.7rem', 
                          fontWeight: '700', 
                          color: '#6b7280', 
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          margin: '0 0 0.5rem 0'
                        }}>
                          Items Purchased ({trans.items.length})
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {trans.items.map((item, itemIdx) => (
                            <div 
                              key={itemIdx} 
                              style={{ 
                                padding: '0.6rem',
                                background: '#f9fafb',
                                borderRadius: '4px',
                                border: '1px solid #e5e7eb'
                              }}
                            >
                              <div style={{ 
                                display: 'flex', 
                                justifyContent: 'space-between', 
                                alignItems: 'flex-start',
                                marginBottom: '0.4rem'
                              }}>
                                <p style={{ 
                                  margin: 0, 
                                  fontWeight: '700', 
                                  color: '#1f2937',
                                  fontSize: '0.8rem'
                                }}>
                                  {item.itemName}
                                </p>
                                <span style={{ 
                                  background: '#e0e7ff',
                                  color: '#4f46e5',
                                  padding: '0.15rem 0.5rem',
                                  borderRadius: '4px',
                                  fontSize: '0.65rem',
                                  fontWeight: '700',
                                  whiteSpace: 'nowrap',
                                  marginLeft: '0.5rem'
                                }}>
                                  #{itemIdx + 1}
                                </span>
                              </div>
                              <div style={{ 
                                display: 'grid', 
                                gridTemplateColumns: '1fr 1fr 1fr', 
                                gap: '0.5rem',
                                fontSize: '0.7rem'
                              }}>
                                <div>
                                  <p style={{ 
                                    margin: 0, 
                                    color: '#6b7280', 
                                    fontWeight: '600',
                                    marginBottom: '0.2rem'
                                  }}>
                                    Quantity
                                  </p>
                                  <p style={{ 
                                    margin: 0, 
                                    color: '#1f2937', 
                                    fontWeight: '700',
                                    fontSize: '0.75rem'
                                  }}>
                                    {item.quantity}
                                  </p>
                                </div>
                                <div>
                                  <p style={{ 
                                    margin: 0, 
                                    color: '#6b7280', 
                                    fontWeight: '600',
                                    marginBottom: '0.2rem'
                                  }}>
                                    Unit Price
                                  </p>
                                  <p style={{ 
                                    margin: 0, 
                                    color: '#1f2937', 
                                    fontWeight: '700',
                                    fontSize: '0.75rem'
                                  }}>
                                    {formatCurrency(parseFloat(String(item.price)))}
                                  </p>
                                </div>
                                <div>
                                  <p style={{ 
                                    margin: 0, 
                                    color: '#6b7280', 
                                    fontWeight: '600',
                                    marginBottom: '0.2rem'
                                  }}>
                                    Total
                                  </p>
                                  <p style={{ 
                                    margin: 0, 
                                    color: '#a855f7', 
                                    fontWeight: '800',
                                    fontSize: '0.8rem'
                                  }}>
                                    {formatCurrency(parseFloat(String(item.total)))}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Additional Info Section */}
          <div>
            <h3 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>
              Additional Info
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, marginBottom: '0.25rem', fontWeight: '500' }}>
                  Last Transaction
                </p>
                <p style={{ fontSize: '0.85rem', color: '#1f2937', margin: 0, fontWeight: '500' }}>{formatDate(customer.lastTransaction)}</p>
              </div>
              <div style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, marginBottom: '0.25rem', fontWeight: '500' }}>
                  Member Since
                </p>
                <p style={{ fontSize: '0.85rem', color: '#1f2937', margin: 0, fontWeight: '500' }}>{formatDate(customer.memberSince)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Refunds History Modal */}
      {showRefundsModal && (
        <div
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
            zIndex: 1100,
            padding: '1rem',
          }}
          onClick={() => setShowRefundsModal(false)}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '12px',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
              maxWidth: '500px',
              width: '100%',
              maxHeight: '75vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                background: '#f59e0b',
                color: 'white',
                padding: '1rem 1.25rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '600' }}>
                  Refund History
                </h3>
                <p style={{ margin: 0, fontSize: '0.8rem', opacity: 0.95, marginTop: '0.15rem' }}>
                  {customer.name}
                </p>
              </div>
              <button
                onClick={() => setShowRefundsModal(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'white',
                  padding: '0.25rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Content */}
            <div style={{ flex: 1, overflow: 'auto', padding: '1.25rem' }}>
              {/* Summary */}
              <div
                style={{
                  background: '#fffbeb',
                  padding: '1rem',
                  borderRadius: '8px',
                  marginBottom: '1.25rem',
                  border: '1px solid #fde68a',
                }}
              >
                <p style={{ fontSize: '0.75rem', color: '#92400e', margin: 0, fontWeight: '600', textTransform: 'uppercase' }}>
                  Total Refunds
                </p>
                <p style={{ fontSize: '1.5rem', fontWeight: '700', color: '#b45309', margin: 0, marginTop: '0.25rem' }}>
                  {formatCurrency(totalRefunds)}
                </p>
                <p style={{ fontSize: '0.75rem', color: '#92400e', margin: 0, marginTop: '0.5rem' }}>
                  {customerRefunds.length} Transaction{customerRefunds.length !== 1 ? 's' : ''}
                </p>
              </div>

              {/* Refunds List */}
              {customerRefunds.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '1.5rem' }}>
                  <RotateCcw size={40} style={{ color: '#d1d5db', marginBottom: '0.75rem' }} />
                  <p style={{ fontSize: '0.9rem', color: '#6b7280', margin: 0, fontWeight: '500' }}>
                    No refund transactions yet
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {customerRefunds.map((refund: any, index: number) => (
                    <div
                      key={refund.id || index}
                      style={{
                        background: 'white',
                        padding: '0.875rem',
                        borderRadius: '6px',
                        border: '1px solid #e5e7eb',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                        <div style={{ flex: 1 }}>
                          <p style={{ fontSize: '0.85rem', color: '#1f2937', margin: 0, fontWeight: '600' }}>
                            {refund.bank || 'Refund'}
                          </p>
                          {refund.reason && (
                            <p style={{ fontSize: '0.8rem', color: '#6b7280', margin: 0, marginTop: '0.25rem' }}>
                              {refund.reason}
                            </p>
                          )}
                          <p style={{ fontSize: '0.7rem', color: '#9ca3af', margin: 0, marginTop: '0.35rem' }}>
                            {formatDate(refund.date || refund.approvedDate)}
                          </p>
                        </div>
                        <p style={{ fontSize: '1rem', fontWeight: '700', color: '#f59e0b', margin: 0 }}>
                          {formatCurrency(parseFloat(refund.amount || 0))}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function CustomersPage() {
  const searchParams = useSearchParams()
  const [activeTab, setActiveTab] = useState<'all' | 'no-visits' | 'credit' | 'items'>('all')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  
  // Items state - initialize from localStorage if available
  const [items, setItems] = useState(() => {
    try {
      const stored = localStorage.getItem('dashboard_items')
      if (stored) {
        const rawItems = JSON.parse(stored)
        // ALWAYS merge on load - no condition check
        const map = new Map<string, any>()
        rawItems.forEach((item: any) => {
          const key = item.name.toLowerCase().trim().replace(/\s+/g, ' ')
          if (map.has(key)) {
            const ex = map.get(key)!
            const ph = ex.priceHistory || [{ price: ex.price, stock: ex.stock, date: ex.importedAt || new Date().toISOString() }]
            const exists = ph.some((p: any) => p.price === item.price && p.stock === item.stock)
            if (!exists) ph.push({ price: item.price, stock: item.stock, date: new Date().toISOString() })
            ex.stock += item.stock
            ex.price = item.price
            ex.priceHistory = ph
          } else {
            map.set(key, { ...item, priceHistory: item.priceHistory || [{ price: item.price, stock: item.stock, date: item.importedAt || new Date().toISOString() }] })
          }
        })
        const merged = Array.from(map.values())
        // Always save merged - even if same count (prices may have been wrong)
        localStorage.setItem('dashboard_items', JSON.stringify(merged))
        return merged
      }
    } catch (e) {
      console.error('Error loading items from localStorage:', e)
    }
    // Default items
    return [
      { id: 1, name: 'Samsung S26 Ultra', category: 'General', stock: 6, price: 154.00 },
      { id: 2, name: 'rggh', category: 'General', stock: 45, price: 4566.00 },
      { id: 3, name: 'sdfhg', category: 'General', stock: 6, price: 4564.00 },
    ]
  })
  const [searchItem, setSearchItem] = useState('')
  const [showAddItemModal, setShowAddItemModal] = useState(false)
  const [editingItemId, setEditingItemId] = useState<number | null>(null)
  const [newItem, setNewItem] = useState({ name: '', category: 'General', stock: 0, price: 0 })
  const [selectedItem, setSelectedItem] = useState<any | null>(null)
  const [selectedSoldItem, setSelectedSoldItem] = useState<any | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isUploading, setIsUploading] = useState(false)

  // Helper: merge duplicate item names aggressively
  const mergeAllDuplicates = (rawItems: any[]): any[] => {
    const map = new Map<string, any>()
    rawItems.forEach((item: any) => {
      // Ultra-aggressive key: lowercase, trim, remove extra spaces, remove special chars
      const key = item.name.toLowerCase().trim().replace(/\s+/g, ' ').replace(/[^\w\s]/g, '')
      if (map.has(key)) {
        const ex = map.get(key)!
        const ph: any[] = ex.priceHistory || [{ price: ex.price, stock: ex.stock }]
        const exists = ph.some((p: any) => p.price === item.price && p.stock === item.stock)
        if (!exists) ph.push({ price: item.price, stock: item.stock, date: new Date().toISOString() })
        ex.stock += item.stock
        ex.price = item.price
        ex.priceHistory = ph
      } else {
        map.set(key, { ...item, priceHistory: item.priceHistory || [{ price: item.price, stock: item.stock, date: item.importedAt || new Date().toISOString() }] })
      }
    })
    return Array.from(map.values()).map((item, i) => ({ ...item, id: item.id || Date.now() + i }))
  }

  // Auto-merge on mount
  useEffect(() => {
    const stored = localStorage.getItem('dashboard_items')
    if (!stored) return
    try {
      const rawItems = JSON.parse(stored)
      const merged = mergeAllDuplicates(rawItems)
      // ALWAYS set - no condition, forces re-render with merged data
      localStorage.setItem('dashboard_items', JSON.stringify(merged))
      setItems(merged)
    } catch (e) {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Check URL parameters for tab navigation
  useEffect(() => {
    const tab = searchParams.get('tab')
    if (tab === 'no-visits' || tab === 'credit' || tab === 'items') {
      setActiveTab(tab as 'all' | 'no-visits' | 'credit' | 'items')
    }
  }, [searchParams])

  useEffect(() => {
    loadCustomers()

    const handleUpdate = () => loadCustomers()
    window.addEventListener('transactionApproved', handleUpdate)
    window.addEventListener('customerApproved', handleUpdate)
    window.addEventListener('storage', handleUpdate)

    return () => {
      window.removeEventListener('transactionApproved', handleUpdate)
      window.removeEventListener('customerApproved', handleUpdate)
      window.removeEventListener('storage', handleUpdate)
    }
  }, [])

  // Sync items to localStorage whenever they change (for dashboard access)
  useEffect(() => {
    localStorage.setItem('dashboard_items', JSON.stringify(items))
  }, [items])

  const loadCustomers = () => {
    try {
      setIsLoading(true)
      const storedTransactions = localStorage.getItem('confirmed_transactions')

      if (!storedTransactions) {
        setCustomers([])
        setIsLoading(false)
        return
      }

      const transactions: Transaction[] = JSON.parse(storedTransactions)
      const customerMap = new Map<string, Customer>()

      transactions.forEach((trans) => {
        // ONLY process APPROVED transactions - and SKIP shop requests
        if (trans.approvalStatus !== 'approved') {
          return // Skip pending or rejected transactions
        }
        
        // Skip shop requests - they should NOT appear in customers section
        if ((trans as any).source === 'shop' || (trans as any).isShopRequest === true) {
          return
        }

        const customerName = (trans.customerName || trans.customer || 'Unknown').toLowerCase().trim()

        if (!customerMap.has(customerName)) {
          const now = new Date().toISOString()
          customerMap.set(customerName, {
            name: trans.customerName || trans.customer || 'Unknown',
            email: 'info@customer.local',
            phone: '+251-9-XX-XX-XXXX',
            address: 'Address not provided',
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

        const customer = customerMap.get(customerName)!
        customer.transactions.push(trans)

        const amount = parseFloat(trans.amount) || 0
        
        // NEW BALANCE LOGIC:
        // Positive balance (+) = Customer owes us (credits)
        // Negative balance (-) = We owe customer (refunds/additional payments)
        
        if (trans.type === 'Payment') {
          // Regular purchase with items - no balance change
          customer.totalPurchases += 1
        } else if (trans.type === 'Credit') {
          if (trans.isRefundCredit) {
            // Refund - we owe customer, DECREASE balance (make it negative)
            customer.balance -= amount
            customer.totalRefunds += amount
          } else if (trans.transactionType === 'Pay Credit') {
            // Customer paying off their debt - DECREASE balance
            customer.balance -= amount
          } else {
            // Customer buying on credit - INCREASE balance (they owe us)
            customer.balance += amount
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

      const customersArray = Array.from(customerMap.values()).sort((a, b) => b.balance - a.balance)
      
      // AGGRESSIVE: Load credit/refund from uploaded_customers_persist (Sales page saves here)
      console.log('🔍 ADMIN: Loading credit/refund from localStorage...')
      try {
        const uploadedCustomersStored = localStorage.getItem('uploaded_customers_persist')
        console.log('📦 uploaded_customers_persist exists:', !!uploadedCustomersStored)
        
        if (uploadedCustomersStored) {
          const uploadedCustomersList = JSON.parse(uploadedCustomersStored)
          console.log('📋 Total uploaded customers:', uploadedCustomersList.length)
          console.log('📋 Sample uploaded customer:', uploadedCustomersList[0])
          
          // Match customers and copy credit/refund values
          customersArray.forEach(customer => {
            const uploadedCustomer = uploadedCustomersList.find((uc: any) => 
              uc.name?.toLowerCase().trim() === customer.name?.toLowerCase().trim()
            )
            
            if (uploadedCustomer) {
              console.log(`🎯 MATCH FOUND for "${customer.name}":`, {
                credit: uploadedCustomer.credit,
                refund: uploadedCustomer.refund
              })
              
              // Override with actual credit/refund from Sales page
              customer.totalCredits = parseFloat(uploadedCustomer.credit || 0)
              customer.totalRefunds = parseFloat(uploadedCustomer.refund || 0)
              
              console.log(`✅ SET VALUES:`, {
                totalCredits: customer.totalCredits,
                totalRefunds: customer.totalRefunds
              })
            } else {
              console.log(`❌ NO MATCH for "${customer.name}"`)
            }
          })
        } else {
          console.log('⚠️ uploaded_customers_persist is empty!')
        }
      } catch (error) {
        console.error('❌ Error loading credit/refund from uploaded_customers:', error)
      }
      
      console.log('📊 Final customers array:', customersArray.map(c => ({
        name: c.name,
        totalCredits: c.totalCredits,
        totalRefunds: c.totalRefunds
      })))
      
      setCustomers(customersArray)
      console.log('✅ Loaded customers with approved transactions:', customersArray.length)
    } catch (error) {
      console.error('Error loading customers:', error)
      setCustomers([])
    } finally {
      setIsLoading(false)
    }
  }

  const getFilteredCustomers = () => {
    const now = new Date()
    const fifteenDaysAgo = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000)

    let filtered = customers

    // Filter by tab
    switch (activeTab) {
      case 'no-visits':
        filtered = filtered.filter((c) => new Date(c.lastTransaction) < fifteenDaysAgo)
        break
      case 'credit':
        filtered = filtered.filter((c) => c.totalCredits > 0)
        break
      default:
        // 'all' - no additional filtering
        break
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim()
      filtered = filtered.filter((customer) => {
        return (
          customer.name.toLowerCase().includes(query) ||
          customer.email.toLowerCase().includes(query) ||
          customer.phone.toLowerCase().includes(query) ||
          customer.address.toLowerCase().includes(query) ||
          customer.city.toLowerCase().includes(query)
        )
      })
    }

    return filtered
  }

  const filteredCustomers = getFilteredCustomers()
  const totalRevenue = customers.reduce((sum, c) => sum + c.balance, 0)

  // Items handlers
  const handleAddItem = () => {
    if (newItem.name && newItem.stock >= 0 && newItem.price > 0) {
      // Check if item with same name already exists
      const existingIndex = items.findIndex(i => i.name.toLowerCase().trim() === newItem.name.toLowerCase().trim())
      
      let updatedItems
      if (existingIndex !== -1) {
        // Merge: increase stock, store price history
        updatedItems = items.map((item, idx) => {
          if (idx === existingIndex) {
            const priceHistory = item.priceHistory || [{ price: item.price, stock: item.stock }]
            priceHistory.push({ price: newItem.price, stock: newItem.stock, date: new Date().toISOString() })
            return {
              ...item,
              stock: item.stock + newItem.stock,
              priceHistory,
            }
          }
          return item
        })
      } else {
        // New item
        const item = {
          id: Math.max(...items.map(i => i.id), 0) + 1,
          ...newItem,
          priceHistory: [{ price: newItem.price, stock: newItem.stock, date: new Date().toISOString() }]
        }
        updatedItems = [...items, item]
      }
      
      setItems(updatedItems)
      localStorage.setItem('dashboard_items', JSON.stringify(updatedItems))
      setNewItem({ name: '', category: 'General', stock: 0, price: 0 })
      setShowAddItemModal(false)
      alert(existingIndex !== -1 ? `Stock updated! Total quantity increased.` : 'Item added successfully!')
    } else {
      alert('Please fill in all fields correctly')
    }
  }

  const handleDeleteItem = (id: number) => {
    if (confirm('Are you sure you want to delete this item?')) {
      const updatedItems = items.filter(item => item.id !== id)
      setItems(updatedItems)
      // Save to localStorage for dashboard access
      localStorage.setItem('dashboard_items', JSON.stringify(updatedItems))
      alert('Item deleted successfully!')
    }
  }

  const handleEditItem = (id: number) => {
    const item = items.find(i => i.id === id)
    if (item) {
      setNewItem(item)
      setEditingItemId(id)
      setShowAddItemModal(true)
    }
  }

  const handleSaveEditItem = () => {
    if (newItem.name && newItem.stock >= 0 && newItem.price > 0) {
      const updatedItems = items.map(item => item.id === editingItemId ? { ...newItem, id: editingItemId } : item)
      setItems(updatedItems)
      // Save to localStorage for dashboard access
      localStorage.setItem('dashboard_items', JSON.stringify(updatedItems))
      setNewItem({ name: '', category: 'General', stock: 0, price: 0 })
      setEditingItemId(null)
      setShowAddItemModal(false)
      alert('Item updated successfully!')
    } else {
      alert('Please fill in all fields correctly')
    }
  }

  const handleExcelUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      alert('Please upload only Excel files (.xlsx or .xls)')
      return
    }

    setIsUploading(true)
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

        const possibleColumns = {
          name: ['Item Name', 'Name', 'item name', 'name', 'ItemName', 'Product'],
          category: ['Category', 'category', 'Type', 'type'],
          stock: ['Stock', 'stock', 'Quantity', 'Qty'],
          price: ['Price', 'price', 'Price (ብር)', 'Amount']
        }

        let columnMapping: any = {}
        
        if (jsonData.length > 0) {
          const firstRow = jsonData[0] as Record<string, any>
          const allColumns = Object.keys(firstRow)

          for (const [field, variants] of Object.entries(possibleColumns)) {
            for (const col of allColumns) {
              if (variants.some(v => col.toLowerCase().includes(v.toLowerCase()))) {
                columnMapping[field] = col
                break
              }
            }
          }
        }

        const newItems = jsonData
          .map((row: any) => {
            const name = row[columnMapping.name]?.toString().trim()
            const category = row[columnMapping.category]?.toString().trim() || 'General'
            const stock = parseInt(row[columnMapping.stock]) || 1 // Default to 1 if not specified
            const price = parseFloat(row[columnMapping.price]) || 0

            if (!name || price <= 0) return null

            return {
              name,
              category,
              stock,
              price
            }
          })
          .filter((item): item is NonNullable<typeof item> => item !== null)

        setUploadProgress(80)

        if (newItems.length === 0) {
          alert('No valid items found. Required columns:\n- Item Name\n- Stock\n- Price (ብር)')
          setIsUploading(false)
          setUploadProgress(0)
          return
        }

        // Group items by name, sum quantities, track price history
        const itemsMap = new Map<string, { id: number; name: string; category: string; stock: number; price: number; priceHistory: Array<{price: number, stock: number}> }>()
        
        // First, add existing items to the map
        items.forEach(item => {
          const key = item.name.toLowerCase().trim()
          itemsMap.set(key, {
            ...item,
            priceHistory: item.priceHistory || [{ price: item.price, stock: item.stock, date: item.importedAt || new Date().toISOString() }]
          })
        })
        
        // Then, merge new items from Excel
        newItems.forEach(item => {
          const key = item.name.toLowerCase().trim()
          if (itemsMap.has(key)) {
            const existing = itemsMap.get(key)!
            // Add to stock
            existing.stock += item.stock
            // Store price history entry
            const ph = existing.priceHistory || []
            ph.push({ price: item.price, stock: item.stock, date: new Date().toISOString() })
            existing.priceHistory = ph
            // Keep the latest price as the display price
            existing.price = item.price
          } else {
            itemsMap.set(key, {
              ...item,
              id: Date.now() + Math.random(),
              priceHistory: [{ price: item.price, stock: item.stock, date: new Date().toISOString() }]
            })
          }
        })
        
        // Convert map back to array with unique IDs
        const mergedItems = Array.from(itemsMap.values()).map((item, index) => ({
          ...item,
          id: Date.now() + index
        }))

        // Final aggressive merge pass to catch any remaining duplicates
        const finalItems = mergeAllDuplicates(mergedItems)

        setItems(finalItems)
        localStorage.setItem('dashboard_items', JSON.stringify(finalItems))

        setUploadProgress(100)
        
        const uploadedCount = newItems.length
        const uniqueItemsCount = finalItems.length
        const message = uploadedCount === uniqueItemsCount
          ? `✅ Successfully uploaded ${uploadedCount} items!`
          : `✅ Successfully uploaded ${uploadedCount} items!\n📦 Grouped into ${uniqueItemsCount} unique items with combined stock.`
        
        alert(message)

        setTimeout(() => {
          setUploadProgress(0)
          setIsUploading(false)
        }, 1000)
      }

      reader.onerror = () => {
        alert('Error reading file')
        setIsUploading(false)
        setUploadProgress(0)
      }

      reader.readAsArrayBuffer(file)
    } catch (error) {
      alert('Error processing file')
      setIsUploading(false)
      setUploadProgress(0)
    }

    event.target.value = ''
  }

  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(searchItem.toLowerCase())
  )

  // Compute sold items from confirmed_transactions
  const soldMap = (() => {
    try {
      const transactions = JSON.parse(localStorage.getItem('confirmed_transactions') || '[]')
      const map = new Map<string, { totalQty: number, totalRevenue: number, sales: any[] }>()
      transactions.filter((t: any) => t.approvalStatus === 'approved').forEach((t: any) => {
        // Check all possible item data locations
        const tItemSources = [
          t.items || [],
          t.customerData?._allDuplicates || [],
          t.customerData ? [t.customerData] : [],
        ]
        tItemSources.flat().forEach((item: any) => {
          if (!item || typeof item !== 'object') return
          // Try all possible field names for item name
          const name = (
            item.itemName || item.name || item['Item Name'] || item['item name'] ||
            item['ItemName'] || item.productName || item.product || ''
          ).trim().toLowerCase()
          if (!name) return
          // Try all possible field names for quantity
          const qty = parseFloat(String(
            item.quantity || item.qty || item['Total Qty'] || item['total qty'] ||
            item['Qty'] || item.totalQty || item.amount || 0
          )) || 0
          // Try all possible field names for price
          const price = parseFloat(String(
            item.price || item['Selling Price'] || item['selling price'] ||
            item.sellingPrice || item.unitPrice || 0
          )) || 0
          if (!map.has(name)) map.set(name, { totalQty: 0, totalRevenue: 0, sales: [] })
          const entry = map.get(name)!
          entry.totalQty += qty
          entry.totalRevenue += qty * price
          entry.sales.push({
            customer: t.customerName || t.customer || 'Unknown',
            qty, price,
            date: t.date,
            bank: t.bank || '',
          })
        })
      })
      return map
    } catch { return new Map() }
  })()

  return (
    <>
      <div style={{ background: '#f5f7fa', minHeight: '100vh', paddingBottom: '140px' }}>
        {/* Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
            color: 'white',
            padding: '1.5rem 1.25rem',
            boxShadow: '0 2px 8px rgba(168, 85, 247, 0.2)',
          }}
        >
          <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Users size={28} />
              <h1 style={{ fontSize: '1.75rem', fontWeight: '800', margin: 0 }}>Customers</h1>
            </div>
          </div>
        </div>

        <div style={{ padding: '1.5rem', maxWidth: '1400px', margin: '0 auto' }}>
          {/* Stats Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: 'white', padding: '1rem', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)' }}>
              <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, marginBottom: '0.5rem', fontWeight: '600', textTransform: 'uppercase' }}>
                Total Customers
              </p>
              <p style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1f2937', margin: 0 }}>{customers.length}</p>
            </div>
            <div style={{ background: 'white', padding: '1rem', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)' }}>
              <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, marginBottom: '0.5rem', fontWeight: '600', textTransform: 'uppercase' }}>
                No Visits (15+ Days)
              </p>
              <p style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1f2937', margin: 0 }}>
                {customers.filter((c) => new Date(c.lastTransaction) < new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)).length}
              </p>
            </div>
            <div style={{ background: 'white', padding: '1rem', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)' }}>
              <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0, marginBottom: '0.5rem', fontWeight: '600', textTransform: 'uppercase' }}>
                Total Revenue
              </p>
              <p style={{ fontSize: '1.5rem', fontWeight: '800', color: '#10b981', margin: 0 }}>
                {totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 0 })} ብር
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', background: 'white', padding: '0.75rem', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)', flexWrap: 'wrap' }}>
            {['all', 'no-visits', 'credit', 'items'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                style={{
                  padding: '0.65rem 1.25rem',
                  background: activeTab === tab ? '#a855f7' : 'white',
                  color: activeTab === tab ? 'white' : '#6b7280',
                  border: activeTab === tab ? 'none' : '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  transition: 'all 0.2s ease',
                }}
              >
                {tab === 'all' ? 'All Customers' : tab === 'no-visits' ? 'No Visits' : tab === 'credit' ? 'Credit' : 'Items'}
              </button>
            ))}
          </div>

          {/* Search Bar - Only show when not on Items tab */}
          {activeTab !== 'items' && (
            <div style={{ 
              marginBottom: '1.5rem', 
              background: 'linear-gradient(135deg, #ffffff 0%, #f9fafb 100%)', 
              padding: '1.25rem', 
              borderRadius: '12px', 
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
              border: '1px solid #e5e7eb'
            }}>
              <div style={{ position: 'relative', display: 'flex', gap: '12px', alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder="Search customers by name, email, phone, address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      // Search is automatic via searchQuery state
                    }
                  }}
                  style={{
                    flex: 1,
                    padding: '0.95rem 1rem',
                    border: '2px solid #e5e7eb',
                    borderRadius: '12px',
                    fontSize: '0.95rem',
                    outline: 'none',
                    background: 'white',
                    fontFamily: 'inherit',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box',
                    fontWeight: '500',
                    color: '#1f2937'
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#a855f7'
                    e.currentTarget.style.boxShadow = '0 0 0 4px rgba(168, 85, 247, 0.1)'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                />
                
                {/* Professional Search Button */}
                <button
                  onClick={() => {
                    // Search is automatic, this is just visual
                  }}
                  style={{
                    padding: '0.95rem 1.5rem',
                    background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
                    border: 'none',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 4px 12px rgba(168, 85, 247, 0.3)',
                    minWidth: '120px',
                    fontWeight: '600',
                    fontSize: '0.95rem',
                    color: 'white'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(168, 85, 247, 0.4)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(168, 85, 247, 0.3)'
                  }}
                  onMouseDown={(e) => {
                    e.currentTarget.style.transform = 'scale(0.98)'
                  }}
                  onMouseUp={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                  }}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8"></circle>
                    <path d="m21 21-4.35-4.35"></path>
                  </svg>
                  <span>Search</span>
                </button>
                
                {/* Clear Button - only shows when there's text */}
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    style={{
                      padding: '0.95rem',
                      background: '#f3f4f6',
                      border: 'none',
                      borderRadius: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      minWidth: '48px',
                      height: '48px'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#ef4444'
                      const svg = e.currentTarget.querySelector('svg')
                      if (svg) svg.setAttribute('stroke', 'white')
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = '#f3f4f6'
                      const svg = e.currentTarget.querySelector('svg')
                      if (svg) svg.setAttribute('stroke', '#6b7280')
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#6b7280"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </button>
                )}
              </div>
              {searchQuery && (
                <div style={{ 
                  marginTop: '0.75rem', 
                  fontSize: '0.85rem', 
                  color: '#6b7280',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <span style={{ fontWeight: '600' }}>
                    {filteredCustomers.length} {filteredCustomers.length === 1 ? 'customer' : 'customers'} found
                  </span>
                  {filteredCustomers.length === 0 && (
                    <span style={{ color: '#ef4444' }}>- Try a different search term</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Customers List View - Only show when not on Items tab */}
          {activeTab !== 'items' ? (
            isLoading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#9ca3af' }}>
              <p>Loading customers...</p>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#9ca3af', background: 'white', borderRadius: '10px' }}>
              <p>No customers found</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {filteredCustomers.map((customer, idx) => {
                // Calculate days since last transaction
                const daysSinceLastTransaction = (activeTab === 'no-visits' || activeTab === 'credit')
                  ? Math.floor((new Date().getTime() - new Date(customer.lastTransaction).getTime()) / (1000 * 60 * 60 * 24))
                  : 0

                return (
                <div
                  key={idx}
                  style={{
                    background: activeTab === 'no-visits' ? '#fef2f2' : 'white',
                    borderRadius: '8px',
                    border: activeTab === 'no-visits' ? '2px solid #fca5a5' : '1px solid #e5e7eb',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '1rem',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = activeTab === 'no-visits' 
                      ? '0 4px 12px rgba(220, 38, 38, 0.15)' 
                      : '0 4px 12px rgba(0, 0, 0, 0.08)'
                    e.currentTarget.style.borderColor = activeTab === 'no-visits' ? '#f87171' : '#a855f7'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = 'none'
                    e.currentTarget.style.borderColor = activeTab === 'no-visits' ? '#fca5a5' : '#e5e7eb'
                  }}
                >
                  {/* Avatar */}
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      background: activeTab === 'no-visits' 
                        ? 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)'
                        : 'linear-gradient(135deg, #a855f7 0%, #d946ef 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontWeight: '700',
                      fontSize: '1rem',
                      flexShrink: 0,
                      marginRight: '1rem',
                    }}
                  >
                    {customer.name.charAt(0).toUpperCase()}
                  </div>

                  {/* Customer Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <p style={{ fontSize: '0.95rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>
                        {customer.name}
                      </p>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.15rem 0.6rem',
                          background: customer.status === 'Active' ? '#dcfce7' : '#fee2e2',
                          color: customer.status === 'Active' ? '#16a34a' : '#dc2626',
                          borderRadius: '6px',
                          fontSize: '0.7rem',
                          fontWeight: '600',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {customer.status}
                      </span>
                      {activeTab === 'no-visits' && (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.25rem 0.65rem',
                            background: '#fee2e2',
                            color: '#dc2626',
                            borderRadius: '6px',
                            fontSize: '0.7rem',
                            fontWeight: '700',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          ⚠️ {daysSinceLastTransaction} days ago
                        </span>
                      )}
                      {activeTab === 'credit' && (
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.25rem 0.65rem',
                            background: '#fef3c7',
                            color: '#b45309',
                            borderRadius: '6px',
                            fontSize: '0.7rem',
                            fontWeight: '700',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          💳 Credit
                        </span>
                      )}
                    </div>
                    <p style={{ display: 'none' }}>
                      {customer.email} • {customer.phone}
                    </p>
                    {activeTab === 'no-visits' && (
                      <p style={{ display: 'none' }}>hidden</p>
                    )}
                    {activeTab === 'credit' && (
                      <p style={{ display: 'none' }}>hidden</p>
                    )}
                  </div>

                  {/* Waiting Days - hidden */}
                  {activeTab === 'no-visits' && (<div style={{ display: 'none' }}>
                    <p>{daysSinceLastTransaction}</p>
                  </div>)}

                  {/* Credit Amount - hidden */}
                  {activeTab === 'credit' && (<div style={{ display: 'none' }}>
                    <p>{customer.totalCredits}</p>
                    <p>{daysSinceLastTransaction}</p>
                  </div>)}

                  {/* Transactions Count - hidden */}
                  <div style={{ display: 'none' }}>
                    <p>{customer.transactions.length}</p>
                  </div>

                  {/* Balance - hidden */}
                  <div style={{ display: 'none' }}>
                    <p>{customer.balance}</p>
                  </div>

                  {/* Action Button */}
                  <button
                    onClick={() => setSelectedCustomer(customer)}
                    style={{
                      padding: '0.45rem 1rem',
                      background: '#6366f1',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.85' }}
                    onMouseLeave={(e) => { e.currentTarget.style.opacity = '1' }}
                  >
                    View Details
                  </button>
                </div>
              )})}
            </div>
          )
          ) : null}

      {/* Items Section - Only show when on Items tab */}
      {activeTab === 'items' && (
      <div style={{ padding: '1.5rem', maxWidth: '1400px', margin: '0 auto', marginTop: '2rem' }}>
        <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)', overflow: 'hidden' }}>
          {/* Header */}
          <div style={{ padding: '1.5rem', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', color: '#111827' }}>Items & Inventory</h2>
              <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: '#6b7280' }}>Manage stock and product inventory</p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleExcelUpload}
                style={{ display: 'none' }}
                id="excel-upload-input"
              />
              <label
                htmlFor="excel-upload-input"
                style={{
                  padding: '0.75rem 1.5rem',
                  background: isUploading 
                    ? 'linear-gradient(135deg, #94a3b8 0%, #64748b 100%)' 
                    : 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: '700',
                  cursor: isUploading ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  boxShadow: isUploading ? 'none' : '0 4px 14px rgba(14, 165, 233, 0.25)',
                  position: 'relative',
                  overflow: 'hidden',
                  letterSpacing: '0.02em',
                }}
                onMouseEnter={(e) => {
                  if (!isUploading) {
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(14, 165, 233, 0.4)'
                    e.currentTarget.style.transform = 'translateY(-2px)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isUploading) {
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(14, 165, 233, 0.25)'
                    e.currentTarget.style.transform = 'translateY(0)'
                  }
                }}
              >
                {isUploading && (
                  <div style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    height: '100%',
                    width: `${uploadProgress}%`,
                    background: 'rgba(255, 255, 255, 0.2)',
                    transition: 'width 0.3s ease',
                  }} />
                )}
                <svg 
                  width="18" 
                  height="18" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2.5" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                  style={{ 
                    position: 'relative', 
                    zIndex: 1,
                    animation: isUploading ? 'spin 1s linear infinite' : 'none'
                  }}
                >
                  {isUploading ? (
                    <>
                      <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
                    </>
                  ) : (
                    <>
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="17 8 12 3 7 8"></polyline>
                      <line x1="12" y1="3" x2="12" y2="15"></line>
                    </>
                  )}
                </svg>
                <span style={{ position: 'relative', zIndex: 1, fontWeight: '700' }}>
                  {isUploading ? `Uploading ${uploadProgress}%` : 'Upload Excel'}
                </span>
              </label>
              <button
                onClick={() => {
                  setEditingItemId(null)
                  setNewItem({ name: '', category: 'General', stock: 0, price: 0 })
                  setShowAddItemModal(true)
                }}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  boxShadow: '0 4px 14px rgba(168, 85, 247, 0.25)',
                  letterSpacing: '0.02em',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 8px 24px rgba(168, 85, 247, 0.4)'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(168, 85, 247, 0.25)'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                <svg 
                  width="18" 
                  height="18" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2.5" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                <span style={{ fontWeight: '700' }}>Add Item</span>
              </button>
            </div>
          </div>
          
          <style>{`
            @keyframes spin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `}</style>

          {/* Search Bar */}
          <div style={{ padding: '1.5rem', borderBottom: '1px solid #f0f0f0' }}>
            <input
              type="text"
              placeholder="Search by item name..."
              value={searchItem}
              onChange={(e) => setSearchItem(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '0.9rem',
                fontFamily: 'inherit',
                outline: 'none',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#a855f7'
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(168, 85, 247, 0.1)'
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = '#e5e7eb'
                e.currentTarget.style.boxShadow = 'none'
              }}
            />
          </div>

          {/* Items Table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Item Name</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Category</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Stock</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Price</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Value</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '600', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Sold</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#9ca3af' }}>
                      No items found
                    </td>
                  </tr>
                ) : (
                  <>
                    {filteredItems.map((item) => {
                      const itemTotalValue = (item.stock || 0) * (item.price || 0)
                      return (
                        <tr key={item.id} onClick={() => setSelectedItem(item)} style={{ borderBottom: '1px solid #e5e7eb', cursor: 'pointer', transition: 'background 0.15s' }}
                          onMouseEnter={e => (e.currentTarget.style.background = '#f9fafb')}
                          onMouseLeave={e => (e.currentTarget.style.background = 'white')}
                        >
                          <td style={{ padding: '1rem', fontSize: '0.9rem', color: '#111827', fontWeight: '500' }}>{item.name}</td>
                          <td style={{ padding: '1rem', fontSize: '0.9rem', color: '#6b7280' }}>
                            <span style={{ display: 'inline-block', padding: '0.25rem 0.75rem', background: '#f3f4f6', color: '#6b7280', borderRadius: '6px', fontSize: '0.8rem', fontWeight: '600' }}>{item.category}</span>
                          </td>
                          <td style={{ padding: '1rem', fontSize: '0.9rem', fontWeight: '600', color: '#1f2937', textAlign: 'right' }}>{item.stock}</td>
                          <td style={{ padding: '1rem', fontSize: '0.9rem', fontWeight: '600', color: '#a855f7', textAlign: 'right' }}>{item.price.toLocaleString('en-US', { minimumFractionDigits: 2 })} ብር</td>
                          <td style={{ padding: '1rem', fontSize: '0.9rem', fontWeight: '700', color: '#f59e0b', textAlign: 'right' }}>{itemTotalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })} ብር</td>
                          <td style={{ padding: '0.5rem 1rem', textAlign: 'center' }}>
                            {(() => {
                              const sold = soldMap.get(item.name.toLowerCase())
                              return sold && sold.totalQty > 0 ? (
                                <button onClick={(e) => { e.stopPropagation(); setSelectedSoldItem({ ...item, soldData: sold }) }}
                                  style={{ padding: '0.3rem 0.8rem', background: 'linear-gradient(135deg,#059669,#047857)', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1px', boxShadow: '0 2px 6px rgba(5,150,105,0.3)' }}>
                                  <span>{sold.totalQty} units</span>
                                  <span style={{ fontSize: '0.65rem', opacity: 0.9 }}>{sold.totalRevenue.toLocaleString()} ብር</span>
                                </button>
                              ) : <span style={{ fontSize: '0.78rem', color: '#d1d5db' }}>—</span>
                            })()}
                          </td>
                          <td style={{ padding: '1rem', textAlign: 'center' }}>
                            <button 
                              onClick={() => handleEditItem(item.id)}
                              style={{ padding: '0.4rem 0.8rem', background: '#a855f7', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: '600', marginRight: '0.5rem', transition: 'all 0.2s ease' }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#9333ea'
                                e.currentTarget.style.boxShadow = '0 2px 8px rgba(168, 85, 247, 0.3)'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = '#a855f7'
                                e.currentTarget.style.boxShadow = 'none'
                              }}
                            >
                              Edit
                            </button>
                            <button 
                              onClick={() => handleDeleteItem(item.id)}
                              style={{ padding: '0.4rem 0.8rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: '600', transition: 'all 0.2s ease' }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#dc2626'
                                e.currentTarget.style.boxShadow = '0 2px 8px rgba(239, 68, 68, 0.3)'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = '#ef4444'
                                e.currentTarget.style.boxShadow = 'none'
                              }}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                    {/* Grand Total Row */}
                    <tr style={{ background: '#fef3c7', borderTop: '2px solid #f59e0b' }}>
                      <td colSpan={4} style={{ padding: '1rem', fontSize: '1rem', fontWeight: '700', color: '#92400e', textAlign: 'right' }}>
                        TOTAL INVENTORY VALUE:
                      </td>
                      <td style={{ padding: '1rem', fontSize: '1.1rem', fontWeight: '700', color: '#f59e0b', textAlign: 'right' }}>
                        {filteredItems.reduce((sum, item) => sum + ((item.stock || 0) * (item.price || 0)), 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ብር
                      </td>
                      <td></td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      )}
        {/* ===== SOLD ITEMS SECTION ===== */}
        <div style={{ padding: '0 1.5rem 2rem 1.5rem', maxWidth: '1400px', margin: '1.5rem auto 0 auto' }}>
          <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#111827', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ background: 'linear-gradient(135deg,#059669,#047857)', borderRadius: '8px', width: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '14px' }}>✓</span>
                  Sold Items
                </h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#6b7280' }}>All items sold from approved transactions</p>
              </div>
              <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '6px 14px', fontSize: '0.82rem', fontWeight: 700, color: '#059669' }}>
                {Array.from(soldMap.values()).reduce((s, v) => s + v.totalQty, 0)} units total
              </div>
            </div>
            {soldMap.size === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#9ca3af' }}>
                <div style={{ fontSize: '40px', marginBottom: '12px' }}>📦</div>
                <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>No sold items yet</div>
                <div style={{ fontSize: '0.82rem', marginTop: '6px' }}>Sold items appear here after approved sales</div>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                      {['Item Name', 'Total Sold', 'Total Revenue', 'Avg Price', 'Transactions', 'Details'].map(h => (
                        <th key={h} style={{ padding: '0.75rem 1rem', textAlign: h === 'Details' ? 'center' : 'left', fontSize: '0.72rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from(soldMap.entries()).map(([name, data]) => (
                      <tr key={name} style={{ borderBottom: '1px solid #f1f5f9' }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#f9fafb')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'white')}>
                        <td style={{ padding: '0.9rem 1rem', fontSize: '0.9rem', fontWeight: 700, color: '#111827' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#059669', flexShrink: 0 }}></div>
                            {name.charAt(0).toUpperCase() + name.slice(1)}
                          </div>
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <span style={{ background: '#dcfce7', color: '#15803d', padding: '3px 10px', borderRadius: '20px', fontSize: '0.82rem', fontWeight: 700 }}>
                            {data.totalQty} units
                          </span>
                        </td>
                        <td style={{ padding: '0.9rem 1rem', fontSize: '0.9rem', fontWeight: 700, color: '#059669' }}>
                          {data.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })} ብር
                        </td>
                        <td style={{ padding: '0.9rem 1rem', fontSize: '0.85rem', color: '#6b7280', fontWeight: 600 }}>
                          {data.totalQty > 0 ? (data.totalRevenue / data.totalQty).toLocaleString('en-US', { minimumFractionDigits: 2 }) : '0'} ብር
                        </td>
                        <td style={{ padding: '0.9rem 1rem', fontSize: '0.85rem', color: '#6b7280' }}>
                          {data.sales.length} sale{data.sales.length !== 1 ? 's' : ''}
                        </td>
                        <td style={{ padding: '0.9rem 1rem', textAlign: 'center' }}>
                          <button onClick={() => {
                              const inv = items.find((i: any) => i.name.toLowerCase() === name) || { name: name.charAt(0).toUpperCase() + name.slice(1), stock: 0, price: 0 }
                              setSelectedSoldItem({ ...inv, soldData: data })
                            }}
                            style={{ padding: '0.4rem 1rem', background: 'linear-gradient(135deg,#059669,#047857)', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: '#f0fdf4', borderTop: '2px solid #86efac' }}>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.85rem', fontWeight: 800, color: '#059669' }}>TOTAL</td>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.85rem', fontWeight: 800, color: '#059669' }}>{Array.from(soldMap.values()).reduce((s, v) => s + v.totalQty, 0)} units</td>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.85rem', fontWeight: 800, color: '#059669' }}>{Array.from(soldMap.values()).reduce((s, v) => s + v.totalRevenue, 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ብར</td>
                      <td colSpan={3}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
        </div>
      </div>

      {/* Add/Edit Item Modal */}
      {showAddItemModal && (
        <div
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
            zIndex: 1000,
            padding: '1rem',
          }}
          onClick={() => setShowAddItemModal(false)}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '12px',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              maxWidth: '500px',
              width: '100%',
              padding: '2rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ margin: 0, marginBottom: '1.5rem', fontSize: '1.25rem', fontWeight: '700', color: '#1f2937' }}>
              {editingItemId ? 'Edit Item' : 'Add New Item'}
            </h2>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#6b7280', marginBottom: '0.5rem' }}>Item Name *</label>
              <input
                type="text"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                placeholder="Enter item name"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  fontFamily: 'inherit',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                onFocus={(e) => e.currentTarget.style.borderColor = '#a855f7'}
                onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#6b7280', marginBottom: '0.5rem' }}>Category *</label>
              <select
                value={newItem.category}
                onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  fontFamily: 'inherit',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
                onFocus={(e) => e.currentTarget.style.borderColor = '#a855f7'}
                onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
              >
                <option value="General">General</option>
                <option value="Electronics">Electronics</option>
                <option value="Screen">Screen</option>
                <option value="Clothing">Clothing</option>
                <option value="Food">Food</option>
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#6b7280', marginBottom: '0.5rem' }}>Stock *</label>
                <input
                  type="number"
                  value={newItem.stock}
                  onChange={(e) => setNewItem({ ...newItem, stock: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    fontSize: '0.9rem',
                    fontFamily: 'inherit',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = '#a855f7'}
                  onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#6b7280', marginBottom: '0.5rem' }}>Price (ብር) *</label>
                <input
                  type="number"
                  value={newItem.price}
                  onChange={(e) => setNewItem({ ...newItem, price: parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                  step="0.01"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    fontSize: '0.9rem',
                    fontFamily: 'inherit',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = '#a855f7'}
                  onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowAddItemModal(false)
                  setEditingItemId(null)
                  setNewItem({ name: '', category: 'General', stock: 0, price: 0 })
                }}
                style={{
                  padding: '0.65rem 1.5rem',
                  background: '#e5e7eb',
                  color: '#1f2937',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#d1d5db'}
                onMouseLeave={(e) => e.currentTarget.style.background = '#e5e7eb'}
              >
                Cancel
              </button>
              <button
                onClick={editingItemId ? handleSaveEditItem : handleAddItem}
                style={{
                  padding: '0.65rem 1.5rem',
                  background: 'linear-gradient(135deg, #a855f7 0%, #d946ef 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(168, 85, 247, 0.4)'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                {editingItemId ? 'Update Item' : 'Add Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Item Detail Modal */}
      {selectedItem && (
        <div onClick={() => setSelectedItem(null)} style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15,23,42,0.5)', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, backdropFilter: 'blur(6px)', padding: '1rem'
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: 'white', borderRadius: '20px', width: '100%',
            maxWidth: '460px', maxHeight: '85vh', display: 'flex',
            flexDirection: 'column', overflow: 'hidden',
            boxShadow: '0 24px 64px rgba(0,0,0,0.18)'
          }}>
            {/* Header */}
            <div style={{
              background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
              padding: '1.5rem',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '44px', height: '44px', borderRadius: '12px',
                  background: 'rgba(255,255,255,0.2)', display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                  fontSize: '20px'
                }}>📦</div>
                <div>
                  <div style={{ color: 'white', fontWeight: 800, fontSize: '1.1rem' }}>{selectedItem.name}</div>
                  <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.8rem', marginTop: '2px' }}>{selectedItem.category}</div>
                </div>
              </div>
              <button onClick={() => setSelectedItem(null)} style={{
                background: 'rgba(255,255,255,0.2)', border: 'none',
                width: '36px', height: '36px', borderRadius: '10px',
                cursor: 'pointer', color: 'white', fontSize: '18px',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>✕</button>
            </div>

            {/* Summary */}
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
              gap: '1px', background: '#e5e7eb', borderBottom: '1px solid #e5e7eb'
            }}>
              {[
                { label: 'Total Stock', value: selectedItem.stock, color: '#7c3aed' },
                { label: 'Latest Price', value: `${selectedItem.price?.toLocaleString()} ብር`, color: '#059669' },
                { label: 'Total Value', value: `${((selectedItem.stock || 0) * (selectedItem.price || 0)).toLocaleString()} ብር`, color: '#d97706' },
              ].map((s, i) => (
                <div key={i} style={{ background: 'white', padding: '1rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.7rem', color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>{s.label}</div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>

            {/* Price History */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
                Price History ({(selectedItem.priceHistory || [{ price: selectedItem.price, stock: selectedItem.stock }]).length} entries)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(selectedItem.priceHistory || [{ price: selectedItem.price, stock: selectedItem.stock }]).map((entry: any, idx: number) => (
                  <div key={idx} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '14px 16px', borderRadius: '12px',
                    background: idx === 0 ? 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)' : '#f9fafb',
                    border: `1px solid ${idx === 0 ? '#c4b5fd' : '#e5e7eb'}`
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '50%',
                        background: idx === 0 ? '#7c3aed' : '#9ca3af',
                        color: 'white', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', fontSize: '12px', fontWeight: 800, flexShrink: 0
                      }}>{idx + 1}</div>
                      <div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600 }}>Quantity Added</div>
                        <div style={{ fontSize: '1rem', fontWeight: 800, color: '#111827' }}>{entry.stock} units</div>
                        {entry.date && (
                          <div style={{ fontSize: '0.68rem', color: '#7c3aed', fontWeight: 600, marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="4" width="18" height="18" rx="2"></rect>
                              <line x1="16" y1="2" x2="16" y2="6"></line>
                              <line x1="8" y1="2" x2="8" y2="6"></line>
                              <line x1="3" y1="10" x2="21" y2="10"></line>
                            </svg>
                            {new Date(entry.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                            {' · '}
                            {new Date(entry.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 600 }}>Unit Price</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#059669' }}>{Number(entry.price).toLocaleString()} ብር</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sold Items Modal */}
      {selectedSoldItem && (
        <div onClick={() => setSelectedSoldItem(null)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(6px)', padding: '1rem' }}>
          <div onClick={e => e.stopPropagation()} style={{ background: 'white', borderRadius: '20px', width: '100%', maxWidth: '520px', maxHeight: '85vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 24px 64px rgba(0,0,0,0.18)' }}>
            <div style={{ background: 'linear-gradient(135deg,#059669,#047857)', padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>📦</div>
                <div>
                  <div style={{ color: 'white', fontWeight: 800, fontSize: '1.1rem' }}>{selectedSoldItem.name}</div>
                  <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.8rem', marginTop: '2px' }}>Sales History</div>
                </div>
              </div>
              <button onClick={() => setSelectedSoldItem(null)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', width: '36px', height: '36px', borderRadius: '10px', cursor: 'pointer', color: 'white', fontSize: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1px', background: '#e5e7eb', borderBottom: '1px solid #e5e7eb' }}>
              {[
                { label: 'Total Sold', value: `${selectedSoldItem.soldData.totalQty} units`, color: '#059669' },
                { label: 'Revenue', value: `${selectedSoldItem.soldData.totalRevenue.toLocaleString()} ብር`, color: '#2563eb' },
                { label: 'Remaining', value: `${selectedSoldItem.stock} units`, color: '#7c3aed' },
              ].map((s, i) => (
                <div key={i} style={{ background: 'white', padding: '1rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.68rem', color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>{s.label}</div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>Sale Transactions ({selectedSoldItem.soldData.sales.length})</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {selectedSoldItem.soldData.sales.map((sale: any, idx: number) => (
                  <div key={idx} style={{ padding: '14px 16px', borderRadius: '12px', background: idx % 2 === 0 ? 'linear-gradient(135deg,#f0fdf4,#dcfce7)' : '#f9fafb', border: `1px solid ${idx % 2 === 0 ? '#86efac' : '#e5e7eb'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: idx % 2 === 0 ? '#059669' : '#9ca3af', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 800, flexShrink: 0 }}>{idx + 1}</div>
                      <div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#111827' }}>{sale.customer}</div>
                        <div style={{ fontSize: '0.72rem', color: '#6b7280', marginTop: '2px' }}>
                          {sale.bank && <span>{sale.bank} · </span>}
                          {sale.date && <span>{new Date(sale.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.7rem', color: '#6b7280', fontWeight: 600 }}>Qty × Price</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#059669' }}>{sale.qty} × {Number(sale.price).toLocaleString()} ብር</div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#374151' }}>{(sale.qty * sale.price).toLocaleString()} ብར</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      <CustomerDetailModal customer={selectedCustomer} onClose={() => setSelectedCustomer(null)} items={items} />

      {/* Bottom Navigation */}
      <AdminBottomNav />
    </>
  )
}
