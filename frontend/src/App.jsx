import React, { useState, useEffect } from 'react';
import { api } from './api';

function App() {
  const [user, setUser] = useState(api.getCurrentUser());
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('shopper');
  const [authError, setAuthError] = useState('');

  // App Data State
  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [threshold, setThreshold] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Form States (Admin Only)
  const [newProductName, setNewProductName] = useState('');
  const [newProductSku, setNewProductSku] = useState('');
  const [newStoreName, setNewStoreName] = useState('');

  // Stock Adjust Form State
  const [adjustProduct, setAdjustProduct] = useState('');
  const [adjustStore, setAdjustStore] = useState('');
  const [adjustQty, setAdjustQty] = useState('');

  // Stock Transfer Form State
  const [transferProduct, setTransferProduct] = useState('');
  const [transferSource, setTransferSource] = useState('');
  const [transferDest, setTransferDest] = useState('');
  const [transferQty, setTransferQty] = useState('');

  // Feedback notifications
  const [notification, setNotification] = useState({ message: '', type: '' });

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification({ message: '', type: '' });
    }, 5000);
  };

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async (currentThreshold = threshold) => {
    setIsLoading(true);
    try {
      const [prods, strs, stks] = await Promise.all([
        api.getProducts(),
        api.getStores(),
        api.getStocks(currentThreshold),
      ]);
      setProducts(prods);
      setStores(strs);
      setStocks(stks);

      // Pre-select dropdowns for forms if data exists
      if (prods.length > 0 && !adjustProduct) {
        setAdjustProduct(prods[0]._id);
        setTransferProduct(prods[0]._id);
      }
      if (strs.length > 0 && !adjustStore) {
        setAdjustStore(strs[0]._id);
        setTransferSource(strs[0]._id);
        if (strs.length > 1) {
          setTransferDest(strs[1]._id);
        } else {
          setTransferDest(strs[0]._id);
        }
      }
    } catch (err) {
      showNotification(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      let data;
      if (authMode === 'login') {
        data = await api.login(username, password);
      } else {
        data = await api.register(username, password, role);
      }
      setUser({ username: data.username, role: data.role });
      setUsername('');
      setPassword('');
      showNotification(`Welcome back, ${data.username}!`);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleLogout = () => {
    api.logout();
    setUser(null);
    setProducts([]);
    setStores([]);
    setStocks([]);
    showNotification('Logged out successfully.');
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      const newProd = await api.createProduct(newProductName, newProductSku);
      showNotification(`Product "${newProd.name}" created successfully!`);
      setNewProductName('');
      setNewProductSku('');
      loadData();
    } catch (err) {
      showNotification(err.message, 'error');
    }
  };

  const handleCreateStore = async (e) => {
    e.preventDefault();
    try {
      const newStore = await api.createStore(newStoreName);
      showNotification(`Store "${newStore.name}" created successfully!`);
      setNewStoreName('');
      loadData();
    } catch (err) {
      showNotification(err.message, 'error');
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    try {
      await api.adjustStock(adjustProduct, adjustStore, adjustQty);
      showNotification('Stock adjusted successfully!');
      setAdjustQty('');
      loadData();
    } catch (err) {
      showNotification(err.message, 'error');
    }
  };

  const handleTransferStock = async (e) => {
    e.preventDefault();
    try {
      await api.transferStock(transferProduct, transferSource, transferDest, transferQty);
      showNotification('Stock transferred successfully!');
      setTransferQty('');
      loadData();
    } catch (err) {
      showNotification(err.message, 'error');
    }
  };

  const applyThresholdFilter = (e) => {
    e.preventDefault();
    loadData(threshold);
  };

  const clearThresholdFilter = () => {
    setThreshold('');
    loadData('');
  };

  // Helper to build matrix (Product SKU -> Store Name -> Stock quantity)
  const getMatrixStock = (productId, storeId) => {
    const found = stocks.find(
      (s) => 
        (s.product?._id === productId || s.product === productId) && 
        (s.store?._id === storeId || s.store === storeId)
    );
    return found ? found.quantity : 0;
  };

  if (!user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', padding: '20px' }}>
        <div className="glass-panel fade-in" style={{ width: '100%', maxWidth: '420px', padding: '40px' }}>
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <h1 style={{ margin: '0 0 10px 0', fontSize: '2.2rem', fontWeight: '700', background: 'linear-gradient(135deg, #6366f1, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              VeloStock
            </h1>
            <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.95rem' }}>Multi-Store Inventory Management</p>
          </div>

          <form onSubmit={handleAuth}>
            <div style={{ marginBottom: '20px' }}>
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {authMode === 'register' && (
              <div style={{ marginBottom: '20px' }}>
                <label htmlFor="role">Role</label>
                <select id="role" value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="shopper">Shopper (Read-Only)</option>
                  <option value="admin">Admin (Manage Stock)</option>
                </select>
              </div>
            )}

            {authError && (
              <div style={{ padding: '12px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '20px' }}>
                {authError}
              </div>
            )}

            <button type="submit" className="btn-primary" style={{ width: '100%', marginBottom: '20px' }}>
              {authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>

            <div style={{ textAlign: 'center', fontSize: '0.9rem', color: '#94a3b8' }}>
              {authMode === 'login' ? (
                <>
                  Don't have an account?{' '}
                  <span style={{ color: '#6366f1', cursor: 'pointer', fontWeight: '500' }} onClick={() => { setAuthMode('register'); setAuthError(''); }}>
                    Register
                  </span>
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <span style={{ color: '#6366f1', cursor: 'pointer', fontWeight: '500' }} onClick={() => { setAuthMode('login'); setAuthError(''); }}>
                    Login
                  </span>
                </>
              )}
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '30px' }} className="fade-in">
      {/* Header */}
      <header className="glass-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 30px', marginBottom: '30px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.8rem', fontWeight: '700', background: 'linear-gradient(135deg, #6366f1, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            VeloStock
          </h1>
          <p style={{ margin: 0, fontSize: '0.8rem', color: '#94a3b8' }}>Enterprise Stock Management & Logistics</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.95rem', fontWeight: '600' }}>{user.username}</div>
            <span className={user.role === 'admin' ? 'badge-admin' : 'badge-shopper'}>
              {user.role}
            </span>
          </div>
          <button onClick={handleLogout} className="btn-secondary">
            Logout
          </button>
        </div>
      </header>

      {/* Notifications */}
      {notification.message && (
        <div style={{
          position: 'fixed',
          bottom: '30px',
          right: '30px',
          padding: '16px 24px',
          borderRadius: '12px',
          background: notification.type === 'error' ? 'rgba(239, 68, 68, 0.95)' : 'rgba(16, 185, 129, 0.95)',
          color: 'white',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
          zIndex: 1000,
          fontWeight: '500',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.1)'
        }} className="fade-in">
          {notification.message}
        </div>
      )}

      {/* Main Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: user.role === 'admin' ? '1fr 2fr' : '1fr', gap: '30px' }}>
        
        {/* Admin Controls Side panel */}
        {user.role === 'admin' && (
          <div style={{ display: 'flex', flexDirection: 'col', gap: '30px', contentVisibility: 'auto' }}>
            
            {/* Create Product & Store Panel */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ margin: '0 0 20px 0', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '10px' }}>Entities Management</h3>
              
              {/* Product Form */}
              <form onSubmit={handleCreateProduct} style={{ marginBottom: '24px' }}>
                <h4 style={{ margin: '0 0 12px 0', color: '#cbd5e1' }}>Add New Product</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label htmlFor="newProductName">Product Name</label>
                    <input
                      id="newProductName"
                      type="text"
                      placeholder="e.g. Wireless Mouse"
                      value={newProductName}
                      onChange={(e) => setNewProductName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="newProductSku">SKU</label>
                    <input
                      id="newProductSku"
                      type="text"
                      placeholder="e.g. MOUSE-WRL-01"
                      value={newProductSku}
                      onChange={(e) => setNewProductSku(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn-primary" style={{ marginTop: '5px' }}>Create Product</button>
                </div>
              </form>

              {/* Store Form */}
              <form onSubmit={handleCreateStore}>
                <h4 style={{ margin: '0 0 12px 0', color: '#cbd5e1' }}>Add New Store</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label htmlFor="newStoreName">Store Name</label>
                    <input
                      id="newStoreName"
                      type="text"
                      placeholder="e.g. Chicago Hub"
                      value={newStoreName}
                      onChange={(e) => setNewStoreName(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn-primary" style={{ marginTop: '5px' }}>Create Store</button>
                </div>
              </form>
            </div>

            {/* Adjust Stock Panel */}
            <div className="glass-panel" style={{ padding: '24px', marginTop: '30px' }}>
              <h3 style={{ margin: '0 0 20px 0', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '10px' }}>Adjust Stock</h3>
              <form onSubmit={handleAdjustStock}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label htmlFor="adjustProduct">Select Product</label>
                    <select id="adjustProduct" value={adjustProduct} onChange={(e) => setAdjustProduct(e.target.value)} required>
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="adjustStore">Select Store</label>
                    <select id="adjustStore" value={adjustStore} onChange={(e) => setAdjustStore(e.target.value)} required>
                      {stores.map((s) => (
                        <option key={s._id} value={s._id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="adjustQty">Quantity Delta (e.g. +50 or -5)</label>
                    <input
                      id="adjustQty"
                      type="number"
                      placeholder="Delta amount"
                      value={adjustQty}
                      onChange={(e) => setAdjustQty(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn-primary" style={{ marginTop: '5px' }}>Apply Adjustment</button>
                </div>
              </form>
            </div>

            {/* Transfer Stock Panel */}
            <div className="glass-panel" style={{ padding: '24px', marginTop: '30px' }}>
              <h3 style={{ margin: '0 0 20px 0', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '10px' }}>Transfer Stock</h3>
              <form onSubmit={handleTransferStock}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label htmlFor="transferProduct">Select Product</label>
                    <select id="transferProduct" value={transferProduct} onChange={(e) => setTransferProduct(e.target.value)} required>
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="transferSource">Source Store</label>
                    <select id="transferSource" value={transferSource} onChange={(e) => setTransferSource(e.target.value)} required>
                      {stores.map((s) => (
                        <option key={s._id} value={s._id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="transferDest">Destination Store</label>
                    <select id="transferDest" value={transferDest} onChange={(e) => setTransferDest(e.target.value)} required>
                      {stores.map((s) => (
                        <option key={s._id} value={s._id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="transferQty">Transfer Quantity</label>
                    <input
                      id="transferQty"
                      type="number"
                      min="1"
                      placeholder="Positive amount"
                      value={transferQty}
                      onChange={(e) => setTransferQty(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn-primary" style={{ marginTop: '5px' }}>Execute Transfer</button>
                </div>
              </form>
            </div>

          </div>
        )}

        {/* Stock Overview Table and Grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Filters card */}
          <div className="glass-panel" style={{ padding: '20px 24px' }}>
            <form onSubmit={applyThresholdFilter} style={{ display: 'flex', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap' }}>
              <div style={{ minWidth: '200px' }}>
                <label htmlFor="threshold">Low-Stock Filter (Threshold)</label>
                <input
                  id="threshold"
                  type="number"
                  placeholder="Show stock <= amount"
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-primary">Apply Filter</button>
                {threshold !== '' && (
                  <button type="button" onClick={clearThresholdFilter} className="btn-secondary">Clear</button>
                )}
              </div>
            </form>
          </div>

          {/* Matrix Overview */}
          <div className="glass-panel" style={{ padding: '24px', overflowX: 'auto' }}>
            <h3 style={{ margin: '0 0 15px 0' }}>Multi-Store Stock Grid</h3>
            {isLoading ? (
              <div style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>Updating stock values...</div>
            ) : products.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>No products found. Add products to display stock grid.</div>
            ) : stores.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>No stores found. Add stores to display stock grid.</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Product Details</th>
                    {stores.map((s) => (
                      <th key={s._id} style={{ textAlign: 'center' }}>{s.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td style={{ fontWeight: '500' }}>
                        <div>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '2px' }}>SKU: {p.sku}</div>
                      </td>
                      {stores.map((s) => {
                        const qty = getMatrixStock(p._id, s._id);
                        return (
                          <td key={s._id} style={{ textAlign: 'center' }}>
                            <span className={qty <= 5 ? 'badge-low-stock' : 'badge-instock'}>
                              {qty}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Flat Stocks List */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ margin: '0 0 15px 0' }}>Detailed Stock Entries</h3>
            {isLoading ? (
              <div style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>Loading stocks...</div>
            ) : stocks.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>No stock records match the filters.</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Store</th>
                    <th style={{ textAlign: 'right' }}>Stock Level</th>
                  </tr>
                </thead>
                <tbody>
                  {stocks.map((s) => (
                    <tr key={s._id}>
                      <td>{s.product?.name || 'Unknown Product'}</td>
                      <td><code>{s.product?.sku || 'N/A'}</code></td>
                      <td>{s.store?.name || 'Unknown Store'}</td>
                      <td style={{ textAlign: 'right', fontWeight: '600' }}>
                        <span className={s.quantity <= 5 ? 'badge-low-stock' : 'badge-instock'}>
                          {s.quantity} units
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

export default App;
