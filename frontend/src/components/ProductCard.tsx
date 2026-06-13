import React from 'react';
import type { Product } from '../types';
import { Plus, Check } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  isAdded: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart, isAdded }) => {
  const formatPrice = (price: number | string) => {
    const num = typeof price === 'string' ? parseFloat(price) : price;
    return num.toLocaleString('en-PH', { style: 'currency', currency: 'PHP' });
  };

  return (
    <div className={`glass-card ${!product.is_available ? 'opacity-50' : ''}`} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 'var(--radius-sm)', aspectRatio: '16/10', marginBottom: '1rem' }}>
        <img 
          src={product.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600'} 
          alt={product.name}
          style={{ 
            width: '100%', 
            height: '100%', 
            objectFit: 'cover',
            transition: 'transform 0.3s ease'
          }}
          onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
        />
        
        {/* Availability Badge */}
        {!product.is_available && (
          <div style={{
            position: 'absolute',
            top: '0.5rem',
            right: '0.5rem',
            background: 'var(--danger)',
            color: 'var(--text-primary)',
            fontSize: '0.7rem',
            fontWeight: 'bold',
            padding: '0.25rem 0.5rem',
            borderRadius: 'var(--radius-sm)',
            textTransform: 'uppercase'
          }}>
            Sold Out
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, gap: '0.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: '600', color: 'var(--text-primary)' }}>{product.name}</h3>
          <span style={{ 
            color: 'var(--primary)', 
            fontWeight: '700', 
            fontSize: '1.05rem',
            whiteSpace: 'nowrap'
          }}>
            {formatPrice(product.price)}
          </span>
        </div>
        
        <p style={{ 
          color: 'var(--text-secondary)', 
          fontSize: '0.85rem',
          lineHeight: '1.4',
          marginBottom: '1rem',
          marginTop: '0.25rem',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          flexGrow: 1
        }}>
          {product.description}
        </p>

        <button
          className={`btn ${isAdded ? 'btn-secondary' : 'btn-primary'}`}
          onClick={() => product.is_available && onAddToCart(product)}
          disabled={!product.is_available}
          style={{ 
            width: '100%', 
            padding: '0.6rem',
            fontSize: '0.85rem',
            marginTop: 'auto',
            border: isAdded ? '1px solid var(--primary)' : 'none',
            color: isAdded ? 'var(--primary)' : 'var(--bg-main)'
          }}
        >
          {isAdded ? (
            <>
              <Check size={16} /> Added
            </>
          ) : (
            <>
              <Plus size={16} /> Add to Cart
            </>
          )}
        </button>
      </div>
    </div>
  );
};
