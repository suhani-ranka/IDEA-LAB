import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../utils/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [customerToken, setCustomerToken] = useState(() => localStorage.getItem('dinezy_customer_token') || '');
  const [customer, setCustomer] = useState(null);
  const [ownerToken, setOwnerToken] = useState(() => localStorage.getItem('dinezy_owner_token') || '');
  const [owner, setOwner] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        if (customerToken) {
          try {
            const res = await apiRequest('/api/auth/me', { token: customerToken });
            if (active) setCustomer(res.user);
          } catch {
            if (active) {
              localStorage.removeItem('dinezy_customer_token');
              setCustomerToken('');
              setCustomer(null);
            }
          }
        }
        if (ownerToken) {
          try {
            const res = await apiRequest('/api/owner/me', { token: ownerToken });
            if (active) setOwner(res.admin);
          } catch {
            if (active) {
              localStorage.removeItem('dinezy_owner_token');
              setOwnerToken('');
              setOwner(null);
            }
          }
        }
      } finally {
        if (active) setLoadingAuth(false);
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [customerToken, ownerToken]);

  const loginCustomer = async (email, password) => {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    localStorage.setItem('dinezy_customer_token', res.token);
    setCustomerToken(res.token);
    setCustomer(res.user);
    return res.user;
  };

  const signupCustomer = async (payload) => {
    const res = await apiRequest('/api/auth/signup', {
      method: 'POST',
      body: payload,
    });
    localStorage.setItem('dinezy_customer_token', res.token);
    setCustomerToken(res.token);
    setCustomer(res.user);
    return res.user;
  };

  const logoutCustomer = () => {
    localStorage.removeItem('dinezy_customer_token');
    setCustomerToken('');
    setCustomer(null);
  };

  const refreshCustomer = async () => {
    if (!customerToken) return null;
    const res = await apiRequest('/api/auth/me', { token: customerToken });
    setCustomer(res.user);
    return res.user;
  };

  const toggleFavorite = async (dishId) => {
    if (!customerToken) return { requiresLogin: true };
    const res = await apiRequest(`/api/auth/favorites/${dishId}`, {
      method: 'POST',
      token: customerToken,
    });
    setCustomer(res.user);
    return res;
  };

  const loginOwner = async (email, password) => {
    const res = await apiRequest('/api/owner/login', {
      method: 'POST',
      body: { email, password },
    });
    localStorage.setItem('dinezy_owner_token', res.token);
    setOwnerToken(res.token);
    setOwner(res.admin);
    return res.admin;
  };

  const logoutOwner = () => {
    localStorage.removeItem('dinezy_owner_token');
    setOwnerToken('');
    setOwner(null);
  };

  return (
    <AuthContext.Provider
      value={{
        customer,
        customerToken,
        owner,
        ownerToken,
        loadingAuth,
        loginCustomer,
        signupCustomer,
        logoutCustomer,
        refreshCustomer,
        setCustomer,
        toggleFavorite,
        loginOwner,
        logoutOwner,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
