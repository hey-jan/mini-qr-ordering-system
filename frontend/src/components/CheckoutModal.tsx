import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { X, CreditCard, Smartphone, Banknote, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { API_BASE_URL } from '../config';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderSuccess: (orderId: string) => void;
  desktopCheckoutData?: {
    customerName: string;
    notes: string;
    paymentMethod: 'gcash' | 'card' | 'cash';
    manualTableNumber: string;
  } | null;
}

type PaymentStep = 'form' | 'simulating' | 'success' | 'failure';

export const CheckoutModal: React.FC<CheckoutModalProps> = ({ 
  isOpen, 
  onClose, 
  onOrderSuccess,
  desktopCheckoutData = null 
}) => {
  const { cart, tableNumber, cartTotal, clearCart } = useCart();

  // Form states
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'gcash' | 'card' | 'cash'>('gcash');
  const [manualTableNumber, setManualTableNumber] = useState(tableNumber ? tableNumber.toString() : '');

  // Simulation states
  const [step, setStep] = useState<PaymentStep>('form');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState('');

  // Handle desktop pre-fill and auto-open simulation
  useEffect(() => {
    if (isOpen && desktopCheckoutData) {
      setCustomerName(desktopCheckoutData.customerName);
      setNotes(desktopCheckoutData.notes);
      setPaymentMethod(desktopCheckoutData.paymentMethod);
      setManualTableNumber(desktopCheckoutData.manualTableNumber);
      
      const table = tableNumber || parseInt(desktopCheckoutData.manualTableNumber, 10);

      if (desktopCheckoutData.paymentMethod === 'cash') {
        // Immediate submit for cash
        createOrderWithDetails(
          desktopCheckoutData.customerName,
          desktopCheckoutData.notes,
          desktopCheckoutData.paymentMethod,
          table,
          'pending'
        );
      } else {
        // Open the interactive simulator screen directly
        setStep('simulating');
      }
    } else if (isOpen) {
      // Regular mobile modal initialization
      setStep('form');
      setCustomerName('');
      setNotes('');
      setPaymentMethod('gcash');
      setManualTableNumber(tableNumber ? tableNumber.toString() : '');
    }
  }, [isOpen, desktopCheckoutData]);

  if (!isOpen) return null;

  const tax = cartTotal * 0.12;
  const serviceCharge = cartTotal * 0.05;
  const finalTotal = cartTotal + tax + serviceCharge;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const table = tableNumber || parseInt(manualTableNumber, 10);
    if (!table || isNaN(table)) {
      alert('Please specify your table number.');
      return;
    }

    if (!customerName.trim()) {
      alert('Please enter your name.');
      return;
    }

    // Determine path based on payment method
    if (paymentMethod === 'cash') {
      // Cash payment bypasses electronic simulation
      await createOrderWithDetails(customerName, notes, paymentMethod, table, 'pending');
    } else {
      // GCash or Card goes to secure simulator screen
      setStep('simulating');
    }
  };

  const handleAuthorizePayment = async () => {
    const table = tableNumber || parseInt(manualTableNumber, 10);
    await createOrderWithDetails(customerName, notes, paymentMethod, table, 'paid');
  };

  const handleDeclinePayment = () => {
    setStep('failure');
    setErrorMessage('Transaction declined by the payment wallet / card issuer authorization gateway.');
  };

  const createOrderWithDetails = async (
    name: string,
    noteText: string,
    payMethod: 'gcash' | 'card' | 'cash',
    tableNo: number,
    finalPaymentStatus: 'paid' | 'pending'
  ) => {
    setIsSubmitting(true);
    
    const orderPayload = {
      table_number: tableNo,
      customer_name: name,
      payment_method: payMethod,
      notes: noteText,
      items: cart.map(item => ({
        product_id: item.product.id,
        quantity: item.quantity
      }))
    };

    try {
      // 1. Submit order to backend
      const response = await fetch(`${API_BASE_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to place order.');
      }

      const orderData = await response.json();
      const orderId = orderData.order_id;
      setPlacedOrderId(orderId);

      // 2. If payment was successful, update payment status in database
      if (finalPaymentStatus === 'paid') {
        const updateResponse = await fetch(`${API_BASE_URL}/api/orders/${orderId}/status`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ payment_status: 'paid' })
        });
        if (!updateResponse.ok) {
          console.error('Failed to update payment status to paid.');
        }
      }

      // 3. Complete checkout
      clearCart();
      setStep('success');
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Server connection error.');
      setStep('failure');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinish = () => {
    onOrderSuccess(placedOrderId);
    onClose();
  };

  const formatPrice = (price: number) => {
    return price.toLocaleString('en-PH', { style: 'currency', currency: 'PHP' });
  };

  return (
    <div 
      className="animate-fade-in"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.8)',
        backdropFilter: 'blur(6px)',
        zIndex: 600,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '1rem'
      }}
    >
      <div 
        className="glass"
        style={{
          width: '100%',
          maxWidth: '440px',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-lg)',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh'
        }}
      >
        {/* Header (Forms Step only) */}
        {step === 'form' && (
          <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: '600' }}>Order Checkout</h2>
            <button 
              className="btn btn-secondary btn-icon" 
              onClick={onClose}
              style={{ width: '32px', height: '32px' }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div style={{ padding: '1.5rem', overflowY: 'auto', flexGrow: 1 }}>
          
          {/* STEP 1: FORM */}
          {step === 'form' && (
            <form onSubmit={handleSubmitOrder} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              {/* Items Selected Summary */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <h4 style={{ fontSize: '0.75rem', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, borderBottom: '1px dashed var(--border)', paddingBottom: '0.25rem' }}>
                  Items Selected
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '160px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                  {cart.map((item) => (
                    <div 
                      key={item.product.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '0.4rem 0.5rem'
                      }}
                    >
                      <img 
                        src={item.product.image_url} 
                        alt={item.product.name} 
                        style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                      />
                      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: '0.8rem', fontWeight: '600' }}>{item.product.name}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          Qty: {item.quantity} × {formatPrice(item.product.price)}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--primary)' }}>
                        {formatPrice(item.product.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Table Number */}
              <div className="form-group">
                <label className="form-label">Table Number</label>
                {tableNumber ? (
                  <input 
                    type="text" 
                    className="form-control" 
                    value={`Table ${tableNumber} (Locked from QR)`} 
                    disabled
                    style={{ background: 'rgba(255,255,255,0.03)', color: 'var(--primary)', borderColor: 'var(--primary)', fontWeight: '600' }}
                  />
                ) : (
                  <input 
                    type="number" 
                    className="form-control" 
                    placeholder="Enter table number (e.g. 5)"
                    value={manualTableNumber} 
                    onChange={(e) => setManualTableNumber(e.target.value)}
                    required
                  />
                )}
              </div>

              {/* Customer Name */}
              <div className="form-group">
                <label className="form-label">Your Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Enter your name"
                  value={customerName} 
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>

              {/* Special Notes */}
              <div className="form-group">
                <label className="form-label">Special Notes / Requests</label>
                <textarea 
                  className="form-control" 
                  placeholder="e.g. Allergy to peanuts, no ice, extra napkins..."
                  rows={2}
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)}
                  style={{ resize: 'none' }}
                />
              </div>

              {/* Payment Methods */}
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  
                  {/* GCash */}
                  <label 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.75rem', 
                      padding: '0.75rem 1rem', 
                      borderRadius: 'var(--radius-md)', 
                      border: `1px solid ${paymentMethod === 'gcash' ? 'var(--primary)' : 'var(--border)'}`,
                      background: paymentMethod === 'gcash' ? 'rgba(212, 175, 55, 0.05)' : 'var(--bg-input)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <input 
                      type="radio" 
                      name="payment" 
                      checked={paymentMethod === 'gcash'} 
                      onChange={() => setPaymentMethod('gcash')}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <Smartphone size={18} style={{ color: '#0055EE' }} />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>GCash (E-Wallet)</span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Instant simulated checkout</span>
                    </div>
                  </label>

                  {/* Credit/Debit Card */}
                  <label 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.75rem', 
                      padding: '0.75rem 1rem', 
                      borderRadius: 'var(--radius-md)', 
                      border: `1px solid ${paymentMethod === 'card' ? 'var(--primary)' : 'var(--border)'}`,
                      background: paymentMethod === 'card' ? 'rgba(212, 175, 55, 0.05)' : 'var(--bg-input)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <input 
                      type="radio" 
                      name="payment" 
                      checked={paymentMethod === 'card'} 
                      onChange={() => setPaymentMethod('card')}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <CreditCard size={18} style={{ color: 'var(--primary)' }} />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>Credit / Debit Card</span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Visa, Mastercard, JCB</span>
                    </div>
                  </label>

                  {/* Cash */}
                  <label 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.75rem', 
                      padding: '0.75rem 1rem', 
                      borderRadius: 'var(--radius-md)', 
                      border: `1px solid ${paymentMethod === 'cash' ? 'var(--primary)' : 'var(--border)'}`,
                      background: paymentMethod === 'cash' ? 'rgba(212, 175, 55, 0.05)' : 'var(--bg-input)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <input 
                      type="radio" 
                      name="payment" 
                      checked={paymentMethod === 'cash'} 
                      onChange={() => setPaymentMethod('cash')}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <Banknote size={18} style={{ color: 'var(--success)' }} />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>Cash / Pay at Counter</span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Pay at the register or when your order is served</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Submit Buttons */}
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={isSubmitting}
                style={{ width: '100%', padding: '0.9rem', marginTop: '0.5rem', gap: '0.5rem' }}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Placing Order...
                  </>
                ) : (
                  `Place Order (${formatPrice(finalTotal)})`
                )}
              </button>
            </form>
          )}

          {/* STEP 2: SIMULATING (Interactive Payment Gateway Simulator) */}
          {step === 'simulating' && (
            <div style={{ display: 'flex', flexDirection: 'column', fontFamily: 'var(--font-display)', alignItems: 'center', justifyContent: 'center', padding: '1.5rem 0.5rem', textAlign: 'center', gap: '1.25rem' }}>
              <div 
                style={{ 
                  background: paymentMethod === 'gcash' ? 'rgba(0, 85, 238, 0.05)' : 'rgba(212, 175, 55, 0.05)',
                  border: `1px solid ${paymentMethod === 'gcash' ? '#0055EE' : 'var(--primary)'}`,
                  borderRadius: 'var(--radius-md)',
                  padding: '1.25rem',
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}
              >
                {paymentMethod === 'gcash' ? (
                  <Smartphone size={32} style={{ color: '#0055EE' }} />
                ) : (
                  <CreditCard size={32} style={{ color: 'var(--primary)' }} />
                )}
                
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700' }}>
                  {paymentMethod === 'gcash' ? 'GCash Secure Checkout' : 'Secure Card Gateway'}
                </h3>
                
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Merchant: <strong style={{ color: 'var(--text-primary)' }}>Nero</strong>
                </div>
                
                <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)' }}>
                  {formatPrice(finalTotal)}
                </div>
              </div>

              {isSubmitting ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '1rem' }}>
                  <Loader2 size={36} className="animate-spin" style={{ color: 'var(--primary)' }} />
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Authorizing transaction...</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    Select an outcome to simulate the bank/gateway response:
                  </div>
                  
                  <button 
                    className="btn btn-primary" 
                    onClick={handleAuthorizePayment}
                    style={{ background: 'var(--success)', color: 'white', padding: '0.75rem', width: '100%', boxShadow: 'none' }}
                    onMouseOver={(e) => e.currentTarget.style.filter = 'brightness(1.1)'}
                    onMouseOut={(e) => e.currentTarget.style.filter = 'none'}
                  >
                    Authorize / Pay Now
                  </button>
                  
                  <button 
                    className="btn btn-danger" 
                    onClick={handleDeclinePayment}
                    style={{ padding: '0.75rem', width: '100%' }}
                  >
                    Decline / Cancel Payment
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: SUCCESS */}
          {step === 'success' && (
            <div style={{ display: 'flex', flexDirection: 'column', fontFamily: 'var(--font-display)', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem', textAlign: 'center', gap: '1.25rem' }}>
              <CheckCircle2 size={64} style={{ color: 'var(--success)' }} />
              <div>
                <h3 className="serif-title" style={{ fontSize: '1.4rem', color: 'var(--success)', marginBottom: '0.5rem' }}>
                  Order Placed Successfully!
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Your order has been sent to the kitchen.
                </p>
                <div style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  marginTop: '1.25rem',
                  fontSize: '0.8rem',
                  textAlign: 'left'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Order ID:</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: '600' }}>{placedOrderId.substring(0, 8)}...</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Payment Method:</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: '600', textTransform: 'uppercase' }}>{payMethodName(paymentMethod)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Payment Status:</span>
                    <span className="badge badge-success" style={{ padding: '0.1rem 0.4rem', fontSize: '0.65rem' }}>
                      {paymentMethod === 'cash' ? 'Pending' : 'PAID'}
                    </span>
                  </div>
                </div>
              </div>
              <button className="btn btn-primary" onClick={handleFinish} style={{ width: '100%', padding: '0.8rem' }}>
                Done
              </button>
            </div>
          )}

          {/* STEP 4: FAILURE */}
          {step === 'failure' && (
            <div style={{ display: 'flex', flexDirection: 'column', fontFamily: 'var(--font-display)', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem', textAlign: 'center', gap: '1.25rem' }}>
              <XCircle size={64} style={{ color: 'var(--danger)' }} />
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: 'var(--danger)', marginBottom: '0.5rem' }}>
                  Payment Simulation Failed
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  {errorMessage}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => setStep(desktopCheckoutData ? 'simulating' : 'form')}
                  style={{ flexGrow: 1, padding: '0.8rem' }}
                >
                  Try Again
                </button>
                <button 
                  className="btn btn-danger" 
                  onClick={onClose}
                  style={{ flexGrow: 1, padding: '0.8rem' }}
                >
                  Cancel Order
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

function payMethodName(method: 'gcash' | 'card' | 'cash') {
  if (method === 'gcash') return 'GCash';
  if (method === 'card') return 'Card';
  return 'Cash';
}
