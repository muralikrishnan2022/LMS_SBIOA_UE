import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {

    const token = localStorage.getItem('lib_token');
    const stored = localStorage.getItem('lib_user');

    if (token && stored) {
      setUser(JSON.parse(stored));
    }

    setLoading(false);

  }, []);

  // LOGIN using USER ID
  const login = async (userId, password) => {

    const data = await api.login(userId, password);

    localStorage.setItem('lib_token', data.token);
    localStorage.setItem('lib_user', JSON.stringify(data.user));

    setUser(data.user);

    return data.user;
  };

  const logout = () => {

    localStorage.removeItem('lib_token');
    localStorage.removeItem('lib_user');

    setUser(null);

  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        loading,
        isAdmin: user?.role === 'admin'
      }}
    >
      {children}
    </AuthContext.Provider>
  );

}

export const useAuth = () => useContext(AuthContext);