import React, { useState, useEffect } from 'react';
import { api } from './api';
import toast, { Toaster } from 'react-hot-toast';

function App() {
  const [user, setUser] = useState(api.getCurrentUser());
  const [authMode, setAuthMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('shopper');

  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [threshold, setThreshold] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [newProductName, setNewProductName] = useState('');
  const [newProductSku, setNewProductSku] = useState('');
  const [newStoreName, setNewStoreName] = useState('');

  const [adjustProduct, setAdjustProduct] = useState('');
  const [adjustStore, setAdjustStore] = useState('');
  const [adjustQty, setAdjustQty] = useState('');

  const [transferProduct, setTransferProduct] = useState('');
  const [transferSource, setTransferSource] = useState('');
  const [transferDest, setTransferDest] = useState('');
  const [transferQty, setTransferQty] = useState('');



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
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    if (authMode === 'register' && password.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }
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
      toast.success(`Welcome back, ${data.username}!`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleLogout = () => {
    api.logout();
    setUser(null);
    setProducts([]);
    setStores([]);
    setStocks([]);
    toast.success('Logged out successfully.');
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      const newProd = await api.createProduct(newProductName, newProductSku);
      toast.success(`Product "${newProd.name}" created successfully!`);
      setNewProductName('');
      setNewProductSku('');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateStore = async (e) => {
    e.preventDefault();
    try {
      const newStore = await api.createStore(newStoreName);
      toast.success(`Store "${newStore.name}" created successfully!`);
      setNewStoreName('');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    try {
      await api.adjustStock(adjustProduct, adjustStore, adjustQty);
      toast.success('Stock adjusted successfully!');
      setAdjustQty('');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleTransferStock = async (e) => {
    e.preventDefault();
    try {
      await api.transferStock(transferProduct, transferSource, transferDest, transferQty);
      toast.success('Stock transferred successfully!');
      setTransferQty('');
      loadData();
    } catch (err) {
      toast.error(err.message);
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

  const getMatrixStock = (productId, storeId) => {
    const found = stocks.find(
      (s) => 
        (s.product?._id === productId || s.product === productId) && 
        (s.store?._id === storeId || s.store === storeId)
    );
    return found ? found.quantity : 0;
  };

  return (
    <>
      <Toaster position="bottom-right" toastOptions={{ style: { borderRadius: '0px' } }} />

      {!user ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', padding: '20px' }}>
          <div className="glass-panel fade-in" style={{ width: '100%', maxWidth: '420px', padding: '40px' }}>
            <div style={{ textAlign: 'center', marginBottom: '30px' }}>
              <h1 style={{ margin: '0 0 10px 0', fontSize: '2.2rem', fontWeight: '700', color: '#0f172a' }}>
                VeloStock
              </h1>
              <p style={{ margin: 0, color: '#64748b', fontSize: '0.95rem' }}>Multi-Store Inventory Management</p>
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

              <button type="submit" className="btn-primary" style={{ width: '100%', marginBottom: '20px' }}>
                {authMode === 'login' ? 'Sign In' : 'Create Account'}
              </button>

              <div style={{ textAlign: 'center', fontSize: '0.9rem', color: '#64748b' }}>
                {authMode === 'login' ? (
                  <>
                    Don't have an account?{' '}
                    <span style={{ color: '#2563eb', cursor: 'pointer', fontWeight: '500' }} onClick={() => { setAuthMode('register'); }}>
                      Register
                    </span>
                  </>
                ) : (
                  <>
                    Already registered?{' '}
                    <span style={{ color: '#2563eb', cursor: 'pointer', fontWeight: '500' }} onClick={() => { setAuthMode('login'); }}>
                      Login
                    </span>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      ) : (
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '30px' }} className="fade-in">
          <header className="glass-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 30px', marginBottom: '30px' }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.8rem', fontWeight: '700', color: '#0f172a' }}>
                VeloStock
              </h1>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>Enterprise Stock Management & Logistics</p>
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

          <div style={{ display: 'grid', gridTemplateColumns: user.role === 'admin' ? '1fr 2fr' : '1fr', gap: '30px' }}>
            {user.role === 'admin' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                
                <div className="glass-panel" style={{ padding: '24px' }}>
                  <h3 style={{ margin: '0 0 20px 0', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>Entities Management</h3>
                  
                  <form onSubmit={handleCreateProduct} style={{ marginBottom: '24px' }}>
                    <h4 style={{ margin: '0 0 12px 0', color: '#475569' }}>Add New Product</h4>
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

                  <form onSubmit={handleCreateStore}>
                    <h4 style={{ margin: '0 0 12px 0', color: '#475569' }}>Add New Store</h4>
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

                <div className="glass-panel" style={{ padding: '24px', marginTop: '30px' }}>
                  <h3 style={{ margin: '0 0 20px 0', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>Adjust Stock</h3>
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

                <div className="glass-panel" style={{ padding: '24px', marginTop: '30px' }}>
                  <h3 style={{ margin: '0 0 20px 0', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' }}>Transfer Stock</h3>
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
              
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

              <div className="glass-panel" style={{ padding: '24px', overflowX: 'auto' }}>
                <h3 style={{ margin: '0 0 15px 0' }}>Multi-Store Stock Grid</h3>
                {isLoading ? (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>Updating stock values...</div>
                ) : products.length === 0 ? (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>No products found. Add products to display stock grid.</div>
                ) : stores.length === 0 ? (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>No stores found. Add stores to display stock grid.</div>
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
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>SKU: {p.sku}</div>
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

              <div className="glass-panel" style={{ padding: '24px' }}>
                <h3 style={{ margin: '0 0 15px 0' }}>Detailed Stock Entries</h3>
                {isLoading ? (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>Loading stocks...</div>
                ) : stocks.length === 0 ? (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>No stock records match the filters.</div>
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
      )}
    </>
  );
}

export default App;
