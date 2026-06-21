import { useState, useEffect } from 'react';
import { CartProvider, useCart } from './context/CartContext';
import { Menu } from './components/Menu';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { AdminDashboard } from './components/AdminDashboard';
import { Login } from './components/Login';
import { 
  ShoppingBag, 
  Check, 
  ArrowLeft, 
  Minus, 
  Plus, 
  Trash2
} from 'lucide-react';
import './App.css';

function MainAppContent() {
  const { 
    cart, 
    tableNumber, 
    cartCount, 
    cartTotal, 
    updateQuantity, 
    removeFromCart 
  } = useCart();
  
  // Navigation State: 'customer' or 'admin'
  const [viewMode, setViewMode] = useState<'customer' | 'admin'>(() => {
    return window.location.pathname === '/admin' ? 'admin' : 'customer';
  });

  // Sync browser history (back/forward navigation)
  useEffect(() => {
    const handlePopstate = () => {
      setViewMode(window.location.pathname === '/admin' ? 'admin' : 'customer');
    };
    window.addEventListener('popstate', handlePopstate);
    return () => window.removeEventListener('popstate', handlePopstate);
  }, []);
  
  // Auth State
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    return localStorage.getItem('admin_token');
  });

  const handleLoginSuccess = (token: string) => {
    setAdminToken(token);
    localStorage.setItem('admin_token', token);
  };

  const handleLogout = () => {
    setAdminToken(null);
    localStorage.removeItem('admin_token');
    setViewMode('customer');
    window.history.pushState({}, '', '/');
  };
  
  // Modals
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Desktop Sidebar Checkout Form States
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'gcash' | 'card' | 'cash'>('gcash');
  const [manualTableNumber, setManualTableNumber] = useState(tableNumber ? tableNumber.toString() : '');
  const [desktopCheckoutData, setDesktopCheckoutData] = useState<any>(null);

  // Sync tableNumber from context when it loads (e.g. from URL scan)
  useEffect(() => {
    if (tableNumber) {
      setManualTableNumber(tableNumber.toString());
    }
  }, [tableNumber]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  const handleOrderSuccess = (orderId: string) => {
    showToast(`Order #${orderId.substring(0, 6)} placed successfully!`, 'success');
    // Clear desktop form states
    setCustomerName('');
    setNotes('');
    setDesktopCheckoutData(null);
  };

  const handleDesktopSubmit = (e: React.FormEvent) => {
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

    // Set the payload for CheckoutModal simulation
    setDesktopCheckoutData({
      customerName,
      notes,
      paymentMethod,
      manualTableNumber: table.toString()
    });
    
    // Open modal directly to simulation view
    setIsCheckoutOpen(true);
  };

  const formatPrice = (price: number) => {
    return price.toLocaleString('en-PH', { style: 'currency', currency: 'PHP' });
  };

  // Billing calculations
  const tax = cartTotal * 0.12;
  const serviceCharge = cartTotal * 0.05;
  const finalTotal = cartTotal + tax + serviceCharge;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', width: '100%', backgroundColor: 'var(--bg-main)' }}>
      
      {/* Dynamic Header */}
      <header className="glass app-header">
        {/* Logo / Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <img 
            src="/images/logo.png" 
            alt="Nero Logo" 
            style={{ 
              width: '38px', 
              height: '38px', 
              objectFit: 'cover', 
              borderRadius: 'var(--radius-sm)', 
              border: '1px solid rgba(212, 175, 55, 0.2)' 
            }} 
          />
          <div>
            <h1 className="serif-title" style={{ fontSize: '1.4rem', lineHeight: '1' }}>Nero</h1>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.15em', fontWeight: 600 }}>
              {viewMode === 'customer' ? 'Premium Dining' : 'Management Portal'}
            </span>
          </div>
        </div>

        {/* Dynamic Controls based on view mode */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          
          {viewMode === 'customer' ? (
            <>
              {/* Table Number Indicator (Desktop Header Badge) */}
              {tableNumber && (
                <div className="badge badge-primary" style={{ animation: 'pulse 2s infinite' }}>
                  Dining Table {tableNumber}
                </div>
              )}

              {/* Cart Button (Header) */}
              <button 
                className="btn btn-primary header-cart-btn"
                onClick={() => setIsCartOpen(true)}
                style={{ 
                  position: 'relative', 
                  padding: '0', 
                  width: '38px', 
                  height: '38px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--primary)',
                  border: 'none'
                }}
              >
                <ShoppingBag size={18} style={{ color: '#000000' }} />
                {cartCount > 0 && (
                  <span style={{ 
                    position: 'absolute', 
                    top: '-6px', 
                    right: '-6px', 
                    background: 'var(--danger)', 
                    color: 'white', 
                    borderRadius: '50%', 
                    width: '18px', 
                    height: '18px', 
                    fontSize: '0.65rem', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    fontWeight: 'bold',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.3)'
                  }}>
                    {cartCount}
                  </span>
                )}
              </button>
            </>
          ) : (
            <button 
              className="btn btn-secondary"
              onClick={() => {
                setViewMode('customer');
                window.history.pushState({}, '', '/');
              }}
              style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', gap: '0.5rem' }}
            >
              <ArrowLeft size={14} />
              Return to Menu
            </button>
          )}
        </div>
      </header>

      {/* Main Body */}
      {viewMode === 'customer' ? (
        <div className="app-container" style={{ flexGrow: 1 }}>
          <div className="ordering-layout">
            
            {/* Left Column: Menu Catalog */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ marginBottom: '0.5rem' }}>
                <h2 style={{ fontSize: '1.75rem', fontFamily: 'var(--font-display)', marginBottom: '0.25rem' }}>Experience Fine Dining</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Select from our chef-curated selection of dishes and refreshments.
                </p>
              </div>
              <Menu />
            </div>

            {/* Right Column: Desktop Sticky Cart Panel */}
            <aside className="desktop-cart-sidebar glass">
              <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
                <ShoppingBag size={18} style={{ color: 'var(--primary)' }} /> Order Summary
              </h3>

              {cart.length === 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexGrow: 1, gap: '0.75rem', color: 'var(--text-secondary)', padding: '2rem 1rem', textAlign: 'center' }}>
                  <ShoppingBag size={40} style={{ strokeWidth: '1.5px', color: 'var(--text-muted)' }} />
                  <span style={{ fontWeight: '600', fontSize: '0.95rem' }}>Your Cart is Empty</span>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Select delicious items from the catalog to begin.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  
                  {/* Cart Items List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <h4 style={{ fontSize: '0.75rem', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, borderBottom: '1px dashed var(--border)', paddingBottom: '0.25rem' }}>
                      Items Selected
                    </h4>
                    {cart.map((item) => (
                      <div 
                        key={item.product.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          background: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '0.5rem'
                        }}
                      >
                        <img 
                          src={item.product.image_url} 
                          alt={item.product.name} 
                          style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                        />
                        <div style={{ flexGrow: 1, overflow: 'hidden' }}>
                          <h4 style={{ fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.product.name}</h4>
                          <span style={{ color: 'var(--primary)', fontSize: '0.8rem', fontWeight: '600' }}>
                            {formatPrice(item.product.price)}
                          </span>
                        </div>
                        
                        {/* Quantity controls */}
                        <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '0.1rem' }}>
                          <button 
                            onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '0.1rem 0.3rem' }}
                          >
                            <Minus size={12} />
                          </button>
                          <span style={{ fontSize: '0.8rem', fontWeight: '600', minWidth: '14px', textAlign: 'center' }}>
                            {item.quantity}
                          </span>
                          <button 
                            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '0.1rem 0.3rem' }}
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        <button 
                          onClick={() => removeFromCart(item.product.id)}
                          style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'white', opacity: 0.7 }}
                          onMouseOver={(e) => e.currentTarget.style.opacity = '1'}
                          onMouseOut={(e) => e.currentTarget.style.opacity = '0.7'}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Checkout Form */}
                  <form onSubmit={handleDesktopSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                    
                    {/* Table Number */}
                    <div className="form-group" style={{ marginBottom: '0.5rem' }}>
                      <label className="form-label">Table Number</label>
                      {tableNumber ? (
                        <input 
                          type="text" 
                          className="form-control" 
                          value={`Table ${tableNumber} (Locked)`} 
                          disabled
                          style={{ background: 'rgba(255,255,255,0.03)', color: 'var(--primary)', borderColor: 'rgba(212, 175, 55, 0.3)', fontWeight: '600', fontSize: '0.85rem', padding: '0.5rem 0.75rem' }}
                        />
                      ) : (
                        <input 
                          type="number" 
                          className="form-control" 
                          placeholder="Table number (e.g. 5)"
                          value={manualTableNumber} 
                          onChange={(e) => setManualTableNumber(e.target.value)}
                          required
                          style={{ fontSize: '0.85rem', padding: '0.5rem 0.75rem' }}
                        />
                      )}
                    </div>

                    {/* Customer Name */}
                    <div className="form-group" style={{ marginBottom: '0.5rem' }}>
                      <label className="form-label">Customer Name</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Enter your name"
                        value={customerName} 
                        onChange={(e) => setCustomerName(e.target.value)}
                        required
                        style={{ fontSize: '0.85rem', padding: '0.5rem 0.75rem' }}
                      />
                    </div>

                    {/* Notes */}
                    <div className="form-group" style={{ marginBottom: '0.5rem' }}>
                      <label className="form-label">Instructions / Notes</label>
                      <textarea 
                        className="form-control" 
                        placeholder="e.g. Less ice, no onions..."
                        rows={1}
                        value={notes} 
                        onChange={(e) => setNotes(e.target.value)}
                        style={{ fontSize: '0.85rem', padding: '0.5rem 0.75rem', resize: 'none' }}
                      />
                    </div>

                    {/* Payment Method Selector */}
                    <div className="form-group" style={{ marginBottom: '0.5rem' }}>
                      <label className="form-label">Payment Method</label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.35rem' }}>
                        <button 
                          type="button" 
                          onClick={() => setPaymentMethod('gcash')}
                          className={`btn ${paymentMethod === 'gcash' ? 'btn-primary' : 'btn-secondary'}`}
                          style={{ padding: '0.4rem', fontSize: '0.75rem', borderRadius: '4px', border: paymentMethod === 'gcash' ? 'none' : '1px solid var(--border)' }}
                        >
                          GCash
                        </button>
                        <button 
                          type="button" 
                          onClick={() => setPaymentMethod('card')}
                          className={`btn ${paymentMethod === 'card' ? 'btn-primary' : 'btn-secondary'}`}
                          style={{ padding: '0.4rem', fontSize: '0.75rem', borderRadius: '4px', border: paymentMethod === 'card' ? 'none' : '1px solid var(--border)' }}
                        >
                          Card
                        </button>
                        <button 
                          type="button" 
                          onClick={() => setPaymentMethod('cash')}
                          className={`btn ${paymentMethod === 'cash' ? 'btn-primary' : 'btn-secondary'}`}
                          style={{ padding: '0.4rem', fontSize: '0.75rem', borderRadius: '4px', border: paymentMethod === 'cash' ? 'none' : '1px solid var(--border)' }}
                        >
                          Cash
                        </button>
                      </div>
                    </div>


                    {/* Bill breakdown */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', borderTop: '1px dashed var(--border)', paddingTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Subtotal:</span>
                        <span>{formatPrice(cartTotal)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>VAT (12%):</span>
                        <span>{formatPrice(tax)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Service Charge (5%):</span>
                        <span>{formatPrice(serviceCharge)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary)', marginTop: '0.15rem', borderTop: '1px solid var(--border)', paddingTop: '0.25rem' }}>
                        <span>Total:</span>
                        <span>{formatPrice(finalTotal)}</span>
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      className="btn btn-primary" 
                      style={{ width: '100%', padding: '0.65rem', fontSize: '0.8rem', marginTop: '0.25rem' }}
                    >
                      Place Order
                    </button>
                  </form>
                </div>
              )}
            </aside>

          </div>

          {/* Sticky Bottom Cart Bar (Mobile Only) */}
          {cartCount > 0 && !isCartOpen && (
            <div 
              className="mobile-only-cart-btn"
              style={{ 
                position: 'fixed', 
                bottom: 0, 
                left: 0,
                right: 0,
                zIndex: 90,
                background: 'rgba(18, 19, 26, 0.85)',
                backdropFilter: 'blur(16px)',
                borderTop: '1px solid var(--border)',
                padding: '0.85rem 1.5rem',
                display: 'flex',
                justifyContent: 'center',
                boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.4)'
              }}
            >
              <button 
                className="btn btn-primary" 
                onClick={() => setIsCartOpen(true)}
                style={{ 
                  width: '100%',
                  maxWidth: '480px',
                  borderRadius: 'var(--radius-xl)', 
                  padding: '0.85rem 1.5rem', 
                  gap: '0.75rem',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  color: '#000000',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                <ShoppingBag size={18} />
                <span>View Order ({cartCount} items)</span>
              </button>
            </div>
          )}

          {/* Cart Drawer (Mobile Only) */}
          <CartDrawer 
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            onCheckout={() => {
              setIsCartOpen(false);
              setDesktopCheckoutData(null); // Reset desktop flag to trigger mobile form
              setIsCheckoutOpen(true);
            }}
          />

          {/* Checkout & Payment Simulator Modal (Mobile & Desktop Simulation) */}
          <CheckoutModal 
            isOpen={isCheckoutOpen}
            onClose={() => setIsCheckoutOpen(false)}
            onOrderSuccess={handleOrderSuccess}
            desktopCheckoutData={desktopCheckoutData}
          />

          {/* Footer with Staff Portal Link */}
          <footer style={{
            marginTop: '4rem',
            padding: '2rem 1.5rem',
            borderTop: '1px solid var(--border)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.5rem',
            color: 'var(--text-secondary)',
            fontSize: '0.8rem'
          }}>
            <span>© {new Date().getFullYear()} Nero. All rights reserved.</span>
            <button 
              onClick={() => {
                setViewMode('admin');
                window.history.pushState({}, '', '/admin');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                cursor: 'pointer',
                fontSize: '0.75rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                fontWeight: '600',
                transition: 'color 0.2s ease',
                marginTop: '0.25rem'
              }}
              onMouseOver={(e) => e.currentTarget.style.color = 'var(--primary-hover)'}
              onMouseOut={(e) => e.currentTarget.style.color = 'var(--primary)'}
            >
              Admin Login
            </button>
          </footer>
        </div>
      ) : (
        <main style={{ flexGrow: 1, padding: '0 1.5rem' }}>
          {!adminToken ? (
            <Login onLoginSuccess={handleLoginSuccess} />
          ) : (
            <AdminDashboard adminToken={adminToken} onLogout={handleLogout} />
          )}
        </main>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="toast-container" style={{ bottom: '2rem' }}>
          <div className={`toast ${toast.type === 'success' ? 'toast-success' : 'toast-error'}`}>
            <Check size={18} style={{ color: toast.type === 'success' ? 'var(--success)' : 'var(--danger)' }} />
            <span style={{ fontSize: '0.85rem', fontWeight: '500' }}>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  return (
    <CartProvider>
      <MainAppContent />
    </CartProvider>
  );
}

export default App;
