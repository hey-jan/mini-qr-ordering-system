import React, { useState, useEffect, useRef } from 'react';
import type { Order } from '../types';
import { RefreshCw, Check, AlertCircle, Ban, QrCode, Download } from 'lucide-react';
import QRCode from 'qrcode';

interface AdminDashboardProps {
  adminToken: string;
  onLogout: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ adminToken, onLogout }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // QR Generator States
  const [qrTable, setQrTable] = useState('1');
  const [generatedUrl, setGeneratedUrl] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://localhost:5000/api/orders', {
        headers: {
          'Authorization': `Bearer ${adminToken}`
        }
      });
      if (response.status === 401) {
        onLogout();
        return;
      }
      if (!response.ok) {
        throw new Error('Failed to retrieve orders.');
      }
      const data = await response.json();
      setOrders(data);
    } catch (err: any) {
      setError(err.message || 'Connection failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    // Auto refresh every 10 seconds for real-time order dashboard feel
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  // Generate QR code for Table
  useEffect(() => {
    if (generatedUrl && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, generatedUrl, {
        width: 180,
        margin: 2,
        color: {
          dark: '#0B0C10',
          light: '#F3F4F6'
        }
      }, (err) => {
        if (err) console.error(err);
      });
    }
  }, [generatedUrl]);

  const handleGenerateQR = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrTable || isNaN(Number(qrTable))) return;
    
    // Construct the ordering URL with table parameter
    const origin = window.location.origin;
    const url = `${origin}/?table=${qrTable}`;
    setGeneratedUrl(url);
  };

  const handleDownloadQR = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `table_${qrTable}_qr.png`;
    link.href = url;
    link.click();
  };

  const handleUpdateStatus = async (
    orderId: string,
    updates: { order_status?: Order['order_status']; payment_status?: Order['payment_status'] }
  ) => {
    try {
      const response = await fetch(`http://localhost:5000/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify(updates)
      });
      
      if (response.status === 401) {
        onLogout();
        return;
      }
      if (!response.ok) {
        throw new Error('Failed to update status.');
      }
      
      // Update locally
      setOrders(prevOrders => 
        prevOrders.map(order => 
          order.id === orderId ? { ...order, ...updates } : order
        )
      );
    } catch (err: any) {
      alert(err.message || 'Failed to update order.');
    }
  };

  const formatPrice = (price: number) => {
    return price.toLocaleString('en-PH', { style: 'currency', currency: 'PHP' });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' (' + date.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ')';
  };

  return (
    <div className="admin-container" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
      
      {/* Top Controls Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '1.25rem' }}>
        <div>
          <h1 className="serif-title" style={{ fontSize: '2rem' }}>Admin Order Console</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Manage active dining orders and update payment statuses.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={fetchOrders} disabled={loading} style={{ gap: '0.5rem' }}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh Queue
          </button>
          <button className="btn btn-danger" onClick={onLogout} style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
            Log Out
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem', alignItems: 'start' }} className="admin-responsive-grid">
        
        {/* Left Column: Live Orders List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Active Order Feed ({orders.filter(o => o.order_status !== 'completed' && o.order_status !== 'cancelled').length})
          </h2>

          {loading && orders.length === 0 ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
              <RefreshCw size={36} className="animate-spin" style={{ color: 'var(--primary)' }} />
            </div>
          ) : error ? (
            <div className="glass-card" style={{ color: 'var(--danger)', padding: '2rem', textAlign: 'center' }}>
              <AlertCircle size={24} style={{ marginBottom: '0.5rem' }} />
              <p>{error}</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <p>No customer orders placed yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {orders.map((order) => {
                const isActive = order.order_status !== 'completed' && order.order_status !== 'cancelled';
                return (
                  <div 
                    key={order.id} 
                    className="glass"
                    style={{
                      borderRadius: 'var(--radius-md)',
                      padding: '1.25rem',
                      borderLeft: `4px solid ${
                        order.order_status === 'pending' ? 'var(--warning)' : 
                        order.order_status === 'preparing' ? 'var(--primary)' : 
                        order.order_status === 'completed' ? 'var(--success)' : 'var(--danger)'
                      }`,
                      opacity: isActive ? 1 : 0.65
                    }}
                  >
                    {/* Header of Order Card */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                          <span className="badge badge-primary" style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem' }}>
                            Table {order.table_number}
                          </span>
                          <span style={{ fontWeight: '600', fontSize: '1.05rem' }}>{order.customer_name}</span>
                        </div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          ID: {order.id.substring(0, 8)}... | {formatDate(order.created_at)}
                        </span>
                      </div>
                      
                      {/* Badges status */}
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span className={`badge ${
                          order.order_status === 'pending' ? 'badge-warning' : 
                          order.order_status === 'preparing' ? 'badge-primary' : 
                          order.order_status === 'completed' ? 'badge-success' : 'badge-danger'
                        }`}>
                          {order.order_status}
                        </span>
                        <span className={`badge ${order.payment_status === 'paid' ? 'badge-success' : 'badge-danger'}`}>
                          Payment: {order.payment_status}
                        </span>
                      </div>
                    </div>

                    {/* Order Items */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                      {order.items.map((item, idx) => (
                        <div key={item.id || idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                          <span>
                            <strong style={{ color: 'var(--primary)' }}>{item.quantity}x</strong> {item.product_name}
                          </span>
                          <span style={{ color: 'var(--text-secondary)' }}>
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                      
                      {order.notes && (
                        <div style={{ padding: '0.5rem 0.75rem', background: 'rgba(245, 158, 11, 0.03)', borderLeft: '2px solid var(--warning)', borderRadius: '4px', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                          <strong>Notes:</strong> {order.notes}
                        </div>
                      )}
                    </div>

                    {/* Total & Action Row */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                      <div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Fulfillment Total</span>
                        <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--primary)' }}>
                          {formatPrice(order.total_amount)}
                        </div>
                      </div>

                      {/* Management Buttons */}
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {order.payment_status !== 'paid' && (
                          <button 
                            className="btn btn-secondary" 
                            onClick={() => handleUpdateStatus(order.id, { payment_status: 'paid' })}
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                          >
                            Mark Paid
                          </button>
                        )}
                        
                        {order.order_status === 'pending' && (
                          <button 
                            className="btn btn-primary" 
                            onClick={() => handleUpdateStatus(order.id, { order_status: 'preparing' })}
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', color: 'var(--bg-main)' }}
                          >
                            Prepare
                          </button>
                        )}

                        {order.order_status === 'preparing' && (
                          <button 
                            className="btn btn-primary" 
                            onClick={() => handleUpdateStatus(order.id, { order_status: 'completed' })}
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', background: 'var(--success)', color: 'var(--text-primary)' }}
                          >
                            <Check size={14} /> Complete
                          </button>
                        )}

                        {isActive && (
                          <button 
                            className="btn btn-danger" 
                            onClick={() => handleUpdateStatus(order.id, { order_status: 'cancelled' })}
                            style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                          >
                            <Ban size={12} /> Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: QR Generator Utilities */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h2 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <QrCode size={20} style={{ color: 'var(--primary)' }} /> Table QR Setup
          </h2>
          
          <div className="glass" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem', lineHeight: '1.4' }}>
              Select a dining table number to generate a QR Code. Scanners are automatically linked to that table.
            </p>
            
            <form onSubmit={handleGenerateQR} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <div style={{ flexGrow: 1 }}>
                <input 
                  type="number" 
                  min="1" 
                  max="100"
                  className="form-control"
                  placeholder="Table #"
                  value={qrTable}
                  onChange={(e) => setQrTable(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', color: 'var(--bg-main)' }}>
                Generate
              </button>
            </form>

            {generatedUrl && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', marginTop: '1.5rem', padding: '1rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: '#F3F4F6' }}>
                <canvas ref={canvasRef} />
                
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ fontSize: '0.7rem', color: '#1F2937', background: 'rgba(0,0,0,0.05)', padding: '0.4rem', borderRadius: '4px', wordBreak: 'break-all', textAlign: 'center' }}>
                    {generatedUrl}
                  </div>
                  
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button 
                      className="btn btn-secondary" 
                      onClick={handleDownloadQR}
                      style={{ flexGrow: 1, padding: '0.5rem', fontSize: '0.8rem', border: '1px solid #1F2937', color: '#1F2937', background: 'transparent' }}
                      onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0.05)'}
                      onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <Download size={14} /> Download
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
