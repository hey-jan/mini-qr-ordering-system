import React from 'react';
import { useCart } from '../context/CartContext';
import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose, onCheckout }) => {
  const { cart, updateQuantity, removeFromCart, cartTotal } = useCart();

  if (!isOpen) return null;

  const formatPrice = (price: number) => {
    return price.toLocaleString('en-PH', { style: 'currency', currency: 'PHP' });
  };

  const tax = cartTotal * 0.12; // 12% VAT
  const serviceCharge = cartTotal * 0.05; // 5% Service Charge
  const finalTotal = cartTotal + tax + serviceCharge;

  return (
    <div 
      className="animate-fade-in"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(4px)',
        zIndex: 500,
        display: 'flex',
        justifyContent: 'center'
      }}
    >
      <div 
        className="glass"
        style={{
          width: '100%',
          maxWidth: '480px', // Align with mobile constraint
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-lg)',
          animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
          borderLeft: '1px solid var(--border)',
          borderRight: '1px solid var(--border)'
        }}
      >
        {/* Drawer Header */}
        <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShoppingBag size={20} style={{ color: 'var(--primary)' }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: '600' }}>Your Order</h2>
          </div>
          <button 
            className="btn btn-secondary btn-icon" 
            onClick={onClose}
            style={{ width: '32px', height: '32px' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Drawer Body (Cart Items) */}
        <div style={{ flexGrow: 1, overflowY: 'auto', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {cart.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '1rem', color: 'var(--text-secondary)' }}>
              <ShoppingBag size={48} style={{ strokeWidth: '1px', color: 'var(--text-muted)' }} />
              <p style={{ fontSize: '0.95rem' }}>Your shopping cart is empty.</p>
              <button className="btn btn-primary" onClick={onClose} style={{ fontSize: '0.85rem' }}>
                Browse Menu
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div 
                key={item.product.id} 
                className="glass-card cart-item-card" 
                style={{ 
                  padding: '1rem', 
                  display: 'flex', 
                  flexDirection: 'row',
                  gap: '0.75rem', 
                  alignItems: 'center',
                  background: 'rgba(255, 255, 255, 0.02)'
                }}
              >
                <img 
                  src={item.product.image_url} 
                  alt={item.product.name} 
                  style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                />
                <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: '600' }}>{item.product.name}</h4>
                  <span style={{ color: 'var(--primary)', fontWeight: '600', fontSize: '0.9rem' }}>
                    {formatPrice(item.product.price)}
                  </span>
                </div>
                
                {/* Quantity Controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-input)', borderRadius: 'var(--radius-xl)', border: '1px solid var(--border)', padding: '0.15rem' }}>
                  <button 
                    onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '0.25rem 0.5rem' }}
                  >
                    <Minus size={14} />
                  </button>
                  <span style={{ fontSize: '0.85rem', fontWeight: '600', minWidth: '16px', textAlign: 'center' }}>
                    {item.quantity}
                  </span>
                  <button 
                    onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '0.25rem 0.5rem' }}
                  >
                    <Plus size={14} />
                  </button>
                </div>

                {/* Remove Button */}
                <button 
                  onClick={() => removeFromCart(item.product.id)}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'white', opacity: 0.7, padding: '0.5rem' }}
                  onMouseOver={(e) => e.currentTarget.style.opacity = '1'}
                  onMouseOut={(e) => e.currentTarget.style.opacity = '0.7'}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer */}
        {cart.length > 0 && (
          <div style={{ padding: '1.25rem', borderTop: '1px solid var(--border)', background: 'rgba(23, 25, 35, 0.95)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <span>Subtotal</span>
              <span>{formatPrice(cartTotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <span>VAT (12%)</span>
              <span>{formatPrice(tax)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <span>Service Charge (5%)</span>
              <span>{formatPrice(serviceCharge)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', fontWeight: '700', color: 'var(--primary)', marginTop: '0.25rem', paddingTop: '0.5rem', borderTop: '1px dashed var(--border)' }}>
              <span>Total Amount</span>
              <span>{formatPrice(finalTotal)}</span>
            </div>
            
            <button 
              className="btn btn-primary" 
              onClick={onCheckout}
              style={{ width: '100%', marginTop: '0.75rem', padding: '0.9rem' }}
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
