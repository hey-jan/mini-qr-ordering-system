import React, { useState, useEffect } from 'react';
import type { Product } from '../types';
import { ProductCard } from './ProductCard';
import { useCart } from '../context/CartContext';
import { Search } from 'lucide-react';
import { API_BASE_URL } from '../config';

export const Menu: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  const { cart, addToCart } = useCart();

  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch products from the backend API
      const response = await fetch(`${API_BASE_URL}/api/products`);
      if (!response.ok) {
        throw new Error('Could not fetch products from the server.');
      }
      const data = await response.json();
      setProducts(data);
    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Categories list - Ordered to place 'Mains' beside 'All'
  const rawCategories = Array.from(new Set(products.map((p) => p.category)));
  const orderedCategories = ['All', 'Mains', 'Burgers', 'Sides', 'Drinks', 'Desserts'];
  const categories = [
    'All',
    ...orderedCategories.filter(cat => cat !== 'All' && rawCategories.includes(cat)),
    ...rawCategories.filter(cat => !orderedCategories.includes(cat))
  ];

  // Filter products
  const filteredProducts = products.filter((product) => {
    const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          product.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const isProductInCart = (productId: number) => {
    return cart.some((item) => item.product.id === productId);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', padding: '1rem 0' }}>
      
      {/* Search Bar */}
      <div style={{ position: 'relative', width: '100%' }}>
        <input
          type="text"
          placeholder="Search for dishes, drinks..."
          className="form-control"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ paddingLeft: '2.5rem' }}
        />
        <Search 
          size={18} 
          style={{ 
            position: 'absolute', 
            left: '0.85rem', 
            top: '50%', 
            transform: 'translateY(-50%)', 
            color: 'var(--text-muted)' 
          }} 
        />
      </div>

      {/* Categories Horizontal Scroll */}
      <div 
        style={{ 
          display: 'flex', 
          gap: '0.5rem', 
          overflowX: 'auto', 
          whiteSpace: 'nowrap',
          paddingBottom: '0.5rem',
          scrollbarWidth: 'none', // Firefox
          msOverflowStyle: 'none' // IE/Edge
        }}
      >
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`btn ${selectedCategory === category ? 'btn-primary' : 'btn-secondary'}`}
            style={{
              padding: '0.4rem 1rem',
              fontSize: '0.85rem',
              borderRadius: 'var(--radius-xl)',
              flexShrink: 0
            }}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Skeletons or Content Grid */}
      {loading ? (
        <div className="product-grid">
          {[1, 2, 4, 6].map((i) => (
            <div 
              key={i} 
              className="glass" 
              style={{ 
                borderRadius: 'var(--radius-md)', 
                padding: '1.25rem', 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '0.75rem',
                minHeight: '260px'
              }}
            >
              <div 
                className="animate-pulse" 
                style={{ 
                  width: '100%', 
                  aspectRatio: '16/10', 
                  backgroundColor: 'rgba(255,255,255,0.05)', 
                  borderRadius: 'var(--radius-sm)' 
                }} 
              />
              <div className="animate-pulse" style={{ height: '1.2rem', width: '80%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '4px' }} />
              <div className="animate-pulse" style={{ height: '0.8rem', width: '95%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '4px' }} />
              <div className="animate-pulse" style={{ height: '0.8rem', width: '60%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '4px' }} />
              <div className="animate-pulse" style={{ height: '2rem', width: '100%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 'var(--radius-sm)', marginTop: 'auto' }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div 
          className="glass-card" 
          style={{ 
            textAlign: 'center', 
            padding: '2rem', 
            color: 'var(--danger)', 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            gap: '1rem' 
          }}
        >
          <p>{error}</p>
          <button className="btn btn-secondary" onClick={fetchProducts} style={{ fontSize: '0.85rem' }}>
            Try Again
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--text-secondary)' }}>
          <p style={{ fontSize: '0.95rem' }}>No dishes found matching your criteria.</p>
        </div>
      ) : (
        <div className="product-grid">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={addToCart}
              isAdded={isProductInCart(product.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
