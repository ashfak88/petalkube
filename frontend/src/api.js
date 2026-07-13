const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const setToken = (token) => {
  if (token) {
    localStorage.setItem('token', token);
  } else {
    localStorage.removeItem('token');
  }
};

const getToken = () => localStorage.getItem('token');

const setUser = (user) => {
  if (user) {
    localStorage.setItem('user', JSON.stringify(user));
  } else {
    localStorage.removeItem('user');
  }
};

const getUser = () => {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};

const getHeaders = () => {
  const token = getToken();
  return {
    headers: {
      Authorization: token ? `Bearer ${token}` : '',
    },
  };
};

// Simple fetcher helpers using standard headers
export const api = {
  login: async (username, password) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    setToken(data.token);
    setUser({ username: data.username, role: data.role });
    return data;
  },

  register: async (username, password, role) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, role }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    setToken(data.token);
    setUser({ username: data.username, role: data.role });
    return data;
  },

  logout: () => {
    setToken(null);
    setUser(null);
  },

  getCurrentUser: () => getUser(),

  getProducts: async () => {
    const res = await fetch(`${API_URL}/products`, getHeaders());
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch products');
    return data;
  },

  createProduct: async (name, sku) => {
    const res = await fetch(`${API_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders().headers,
      },
      body: JSON.stringify({ name, sku }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create product');
    return data;
  },

  getStores: async () => {
    const res = await fetch(`${API_URL}/stores`, getHeaders());
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch stores');
    return data;
  },

  createStore: async (name) => {
    const res = await fetch(`${API_URL}/stores`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders().headers,
      },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create store');
    return data;
  },

  getStocks: async (threshold) => {
    const url = threshold !== undefined && threshold !== ''
      ? `${API_URL}/stocks?threshold=${threshold}`
      : `${API_URL}/stocks`;
    const res = await fetch(url, getHeaders());
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to fetch stocks');
    return data;
  },

  adjustStock: async (product, store, quantity) => {
    const res = await fetch(`${API_URL}/stocks/adjust`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders().headers,
      },
      body: JSON.stringify({ product, store, quantity }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to adjust stock');
    return data;
  },

  transferStock: async (product, sourceStore, destinationStore, quantity) => {
    const res = await fetch(`${API_URL}/stocks/transfer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders().headers,
      },
      body: JSON.stringify({ product, sourceStore, destinationStore, quantity }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to transfer stock');
    return data;
  },
};
