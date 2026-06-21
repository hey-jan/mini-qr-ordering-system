import React, { useState, useEffect, useRef } from 'react';
import type { Order } from '../types';
import { RefreshCw, Check, AlertCircle, Ban, QrCode, Download, Printer, X, Loader2 } from 'lucide-react';
import QRCode from 'qrcode';
import { API_BASE_URL } from '../config';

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

  // Batch Printing States
  const [isPrintingAll, setIsPrintingAll] = useState(false);
  const [printStart, setPrintStart] = useState('1');
  const [printEnd, setPrintEnd] = useState('10');
  const [printQrUrls, setPrintQrUrls] = useState<{ table: number; dataUrl: string }[]>([]);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/orders`, {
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
          light: '#FFFFFF'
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

  const handleDownloadQR = async () => {
    if (!canvasRef.current) return;
    
    // Create a high-resolution canvas for card composition (800x1200)
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Draw solid white background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 2. Draw border lines
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

    // 3. Load and draw logo
    const logoImg = new Image();
    logoImg.src = '/images/logo.png';
    await new Promise<void>((resolve) => {
      logoImg.onload = () => resolve();
      logoImg.onerror = () => resolve();
    });

    ctx.font = '800 36px Outfit, Inter, sans-serif';
    const brandName = 'Nero';
    const textWidth = ctx.measureText(brandName).width;
    const logoWidth = 44;
    const gap = 12;
    const totalHeaderWidth = logoWidth + gap + textWidth;
    const startX = (canvas.width - totalHeaderWidth) / 2;
    const headerY = 80;

    try {
      ctx.drawImage(logoImg, startX, headerY, logoWidth, logoWidth);
    } catch (e) {
      console.error('Failed to draw logo on download card:', e);
    }

    // 4. Draw brand text
    ctx.fillStyle = '#0B0C10';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(brandName, startX + logoWidth + gap, headerY + logoWidth / 2);

    // 5. Draw table number header
    ctx.strokeStyle = '#0B0C10';
    ctx.lineWidth = 4;
    ctx.font = '800 68px Outfit, Inter, sans-serif';
    const tableText = `TABLE ${qrTable.toString().padStart(2, '0')}`;
    const textWidthTable = ctx.measureText(tableText).width;
    const tableY = 250;

    ctx.beginPath();
    ctx.moveTo((canvas.width - textWidthTable) / 2 - 25, tableY - 60);
    ctx.lineTo((canvas.width + textWidthTable) / 2 + 25, tableY - 60);
    ctx.stroke();

    ctx.fillStyle = '#D4AF37'; // Nero Gold
    ctx.textAlign = 'center';
    ctx.fillText(tableText, canvas.width / 2, tableY);

    ctx.beginPath();
    ctx.moveTo((canvas.width - textWidthTable) / 2 - 25, tableY + 50);
    ctx.lineTo((canvas.width + textWidthTable) / 2 + 25, tableY + 50);
    ctx.stroke();

    // 6. Draw QR code
    const qrSize = 480;
    const qrX = (canvas.width - qrSize) / 2;
    const qrY = 380;
    
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.strokeRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20);
    
    ctx.drawImage(canvasRef.current, qrX, qrY, qrSize, qrSize);

    // 7. Draw instructions
    ctx.fillStyle = '#0B0C10';
    ctx.font = '800 38px Outfit, Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('SCAN TO ORDER & PAY', canvas.width / 2, 940);

    ctx.fillStyle = '#475569';
    ctx.font = '500 24px Inter, sans-serif';
    const descText = 'Browse our menu, customize items, and checkout directly from your phone.';
    
    const words = descText.split(' ');
    let line = '';
    let currentY = 1000;
    const maxWidth = 620;
    const lineHeight = 36;
    
    for (let n = 0; n < words.length; n++) {
      let testLine = line + words[n] + ' ';
      let metrics = ctx.measureText(testLine);
      let testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line, canvas.width / 2, currentY);
        line = words[n] + ' ';
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, canvas.width / 2, currentY);

    // 8. Draw footer branding
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 20px Outfit, Inter, sans-serif';
    ctx.fillText('POWERED BY NERO QR SYSTEM', canvas.width / 2, 1130);

    // 9. Download the composite standee PNG
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `table_${qrTable}_standee.png`;
    link.href = url;
    link.click();
  };

  const handleBatchPrint = async (e: React.FormEvent) => {
    e.preventDefault();
    const start = parseInt(printStart, 10);
    const end = parseInt(printEnd, 10);
    if (isNaN(start) || isNaN(end) || start < 1 || end < start) {
      alert('Please enter a valid table range.');
      return;
    }
    
    const urls = [];
    const origin = window.location.origin;
    
    for (let t = start; t <= end; t++) {
      const url = `${origin}/?table=${t}`;
      try {
        const dataUrl = await QRCode.toDataURL(url, {
          width: 250,
          margin: 2,
          color: {
            dark: '#0B0C10',
            light: '#FFFFFF'
          }
        });
        urls.push({ table: t, dataUrl });
      } catch (err) {
        console.error(err);
      }
    }
    
    setPrintQrUrls(urls);
    setIsPrintingAll(true);
  };

  const handleDownloadAllPDF = async () => {
    const start = parseInt(printStart, 10);
    const end = parseInt(printEnd, 10);
    if (isNaN(start) || isNaN(end) || start < 1 || end < start) {
      alert('Please enter a valid table range.');
      return;
    }

    setIsGeneratingPDF(true);
    try {
      // Import jsPDF dynamically to ensure clean bundle loading
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Pre-load the logo image
      const logoImg = new Image();
      logoImg.src = '/images/logo.png';
      await new Promise<void>((resolve) => {
        logoImg.onload = () => resolve();
        logoImg.onerror = () => resolve();
      });

      // Helper off-screen canvas to draw the card
      const canvas = document.createElement('canvas');
      canvas.width = 800;
      canvas.height = 1200;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not initialize 2D canvas context');

      // We'll iterate through each table in the range
      for (let t = start; t <= end; t++) {
        // 1. Clear and Draw background
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 2. Draw border
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.lineWidth = 6;
        ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

        // 3. Draw logo and brand text
        ctx.font = '800 36px Outfit, Inter, sans-serif';
        const brandName = 'Nero';
        const textWidth = ctx.measureText(brandName).width;
        const logoWidth = 44;
        const gap = 12;
        const totalHeaderWidth = logoWidth + gap + textWidth;
        const startX = (canvas.width - totalHeaderWidth) / 2;
        const headerY = 80;

        try {
          ctx.drawImage(logoImg, startX, headerY, logoWidth, logoWidth);
        } catch (e) {
          console.error('Failed to draw logo on batch card:', e);
        }

        ctx.fillStyle = '#0B0C10';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(brandName, startX + logoWidth + gap, headerY + logoWidth / 2);

        // 4. Draw Table Header
        ctx.strokeStyle = '#0B0C10';
        ctx.lineWidth = 4;
        ctx.font = '800 68px Outfit, Inter, sans-serif';
        const tableText = `TABLE ${t.toString().padStart(2, '0')}`;
        const textWidthTable = ctx.measureText(tableText).width;
        const tableY = 250;

        ctx.beginPath();
        ctx.moveTo((canvas.width - textWidthTable) / 2 - 25, tableY - 60);
        ctx.lineTo((canvas.width + textWidthTable) / 2 + 25, tableY - 60);
        ctx.stroke();

        ctx.fillStyle = '#D4AF37'; // gold
        ctx.textAlign = 'center';
        ctx.fillText(tableText, canvas.width / 2, tableY);

        ctx.beginPath();
        ctx.moveTo((canvas.width - textWidthTable) / 2 - 25, tableY + 50);
        ctx.lineTo((canvas.width + textWidthTable) / 2 + 25, tableY + 50);
        ctx.stroke();

        // 5. Generate and Draw the QR code inside canvas
        const origin = window.location.origin;
        const targetUrl = `${origin}/?table=${t}`;
        
        const qrCanvas = document.createElement('canvas');
        await QRCode.toCanvas(qrCanvas, targetUrl, {
          width: 480,
          margin: 2,
          color: {
            dark: '#0B0C10',
            light: '#FFFFFF'
          }
        });

        const qrSize = 480;
        const qrX = (canvas.width - qrSize) / 2;
        const qrY = 380;
        
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20);
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.strokeRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20);
        
        ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

        // 6. Draw Instructions
        ctx.fillStyle = '#0B0C10';
        ctx.font = '800 38px Outfit, Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('SCAN TO ORDER & PAY', canvas.width / 2, 940);

        ctx.fillStyle = '#475569';
        ctx.font = '500 24px Inter, sans-serif';
        const descText = 'Browse our menu, customize items, and checkout directly from your phone.';
        
        const words = descText.split(' ');
        let line = '';
        let currentY = 1000;
        const maxWidth = 620;
        const lineHeight = 36;
        
        for (let n = 0; n < words.length; n++) {
          let testLine = line + words[n] + ' ';
          let metrics = ctx.measureText(testLine);
          let testWidth = metrics.width;
          if (testWidth > maxWidth && n > 0) {
            ctx.fillText(line, canvas.width / 2, currentY);
            line = words[n] + ' ';
            currentY += lineHeight;
          } else {
            line = testLine;
          }
        }
        ctx.fillText(line, canvas.width / 2, currentY);

        // 7. Draw Footer Branding
        ctx.fillStyle = '#94A3B8';
        ctx.font = '700 20px Outfit, Inter, sans-serif';
        ctx.fillText('POWERED BY NERO QR SYSTEM', canvas.width / 2, 1130);

        // 8. Convert to PNG data URL and add to PDF
        const imgData = canvas.toDataURL('image/png');
        
        if (t > start) {
          doc.addPage();
        }

        // Draw the image centered on A4 page
        const pdfWidth = 210;
        const pdfHeight = 297;
        const imgWidth = 180;
        const imgHeight = 270; // 180 * 1.5
        const xOffset = (pdfWidth - imgWidth) / 2;
        const yOffset = (pdfHeight - imgHeight) / 2;

        doc.addImage(imgData, 'PNG', xOffset, yOffset, imgWidth, imgHeight);
      }

      // Download the PDF file
      doc.save(`table_cards_${start}_to_${end}.pdf`);
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('An error occurred during PDF generation.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleUpdateStatus = async (
    orderId: string,
    updates: { order_status?: Order['order_status']; payment_status?: Order['payment_status'] }
  ) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}/status`, {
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

      <div className="admin-responsive-grid">
        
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
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', marginTop: '1.5rem' }}>
                {/* The beautiful printable-card design preview */}
                <div className="printable-card" style={{ margin: '0 auto' }}>
                  <div className="card-header-brand" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
                    <img 
                      src="/images/logo.png" 
                      alt="Logo" 
                      style={{ 
                        width: '24px', 
                        height: '24px', 
                        objectFit: 'cover', 
                        borderRadius: '4px' 
                      }} 
                    />
                    <span className="brand-name">Nero</span>
                  </div>
                  <div className="card-table-number">TABLE {qrTable.toString().padStart(2, '0')}</div>
                  <div className="card-qr-container" style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', padding: '0.5rem', borderRadius: 'var(--radius-sm)' }}>
                    <canvas ref={canvasRef} style={{ width: '180px', height: '180px', display: 'block' }} />
                  </div>
                  <div className="card-instructions">
                    <h3>SCAN TO ORDER &amp; PAY</h3>
                    <p>Browse our menu, customize items, and checkout directly from your phone.</p>
                  </div>
                </div>
                
                {/* Control Actions (placed cleanly below the card) */}
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: '320px' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', padding: '0.4rem', borderRadius: '4px', wordBreak: 'break-all', textAlign: 'center' }}>
                    {generatedUrl}
                  </div>
                  
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button 
                      className="btn btn-secondary" 
                      onClick={handleDownloadQR}
                      style={{ flexGrow: 1, padding: '0.5rem', fontSize: '0.8rem' }}
                    >
                      <Download size={14} /> Download PNG
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Batch Print Cards */}
          <div className="glass" style={{ padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
            <h3 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', color: 'var(--primary)' }}>
              <Printer size={16} /> Batch Print Table Cards
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem', lineHeight: '1.4' }}>
              Generate a range of table cards formatted for print. Perfect for placing on restaurant tables.
            </p>
            
            <form onSubmit={handleBatchPrint} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.65rem' }}>Start Table</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="100"
                    className="form-control"
                    placeholder="1"
                    value={printStart}
                    onChange={(e) => setPrintStart(e.target.value)}
                    required
                    style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.65rem' }}>End Table</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="100"
                    className="form-control"
                    placeholder="10"
                    value={printEnd}
                    onChange={(e) => setPrintEnd(e.target.value)}
                    required
                    style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ padding: '0.65rem 1rem', fontSize: '0.85rem', color: 'var(--bg-main)', width: '100%', gap: '0.5rem' }}>
                <Printer size={16} /> Batch Print Setup
              </button>
            </form>
          </div>
        </div>

      </div>

      {/* Fullscreen Print Preview Overlay */}
      {isPrintingAll && (
        <div className="print-preview-overlay">
          <div className="print-preview-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Printer size={20} style={{ color: 'var(--primary)' }} />
              <div>
                <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Print Table QR Cards</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: 0 }}>
                  Generating Table {printStart} to {printEnd}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button 
                className="btn btn-primary" 
                onClick={handleDownloadAllPDF}
                disabled={isGeneratingPDF}
                style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', color: 'var(--bg-main)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
              >
                {isGeneratingPDF ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Generating...
                  </>
                ) : (
                  <>
                    <Download size={14} /> Download PDF
                  </>
                )}
              </button>
              <button 
                className="btn btn-secondary" 
                onClick={() => setIsPrintingAll(false)}
                disabled={isGeneratingPDF}
                style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
              >
                <X size={14} /> Close
              </button>
            </div>
          </div>
          <div className="print-preview-body">
            {printQrUrls.map((item) => (
              <div className="printable-card" key={item.table}>
                <div className="card-header-brand" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
                  <img 
                    src="/images/logo.png" 
                    alt="Logo" 
                    style={{ 
                      width: '24px', 
                      height: '24px', 
                      objectFit: 'cover', 
                      borderRadius: '4px' 
                    }} 
                  />
                  <span className="brand-name">Nero</span>
                </div>
                <div className="card-table-number">TABLE {item.table.toString().padStart(2, '0')}</div>
                <div className="card-qr-container">
                  <img src={item.dataUrl} alt={`Table ${item.table} QR Code`} />
                </div>
                <div className="card-instructions">
                  <h3>SCAN TO ORDER &amp; PAY</h3>
                  <p>Browse our menu, customize items, and checkout directly from your phone.</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
