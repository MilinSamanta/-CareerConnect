import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserRole } from '../types';
import { loginApi, registerApi, getMeApi } from '../services/api';

interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    full_name: string;
    email: string;
    password: string;
    confirm_password: string;
    college_name: string;
    department: string;
    graduation_year: number;
  }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('careerconnect_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const initAuth = async () => {
    const savedToken = localStorage.getItem('careerconnect_token');
    const savedUser = localStorage.getItem('careerconnect_user');

    if (savedToken && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        setToken(savedToken);
        // Verify with /auth/me
        const me = await getMeApi();
        setUser({
          id: me.id,
          email: me.email,
          fullName: me.fullName || (me as any).full_name,
          role: me.role,
        });
      } catch (err) {
        console.error('Session expired or invalid', err);
        logout();
      }
    }
    setIsLoading(false);
  };

  useEffect(() => {
    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await loginApi(email, password);
    const authUser: AuthUser = {
      id: data.user_id,
      email: data.email,
      fullName: data.full_name,
      role: data.role,
    };
    localStorage.setItem('careerconnect_token', data.access_token);
    localStorage.setItem('careerconnect_user', JSON.stringify(authUser));
    setToken(data.access_token);
    setUser(authUser);
  };

  const register = async (regData: {
    full_name: string;
    email: string;
    password: string;
    confirm_password: string;
    college_name: string;
    department: string;
    graduation_year: number;
  }) => {
    const data = await registerApi(regData);
    const authUser: AuthUser = {
      id: data.user_id,
      email: data.email,
      fullName: data.full_name,
      role: data.role,
    };
    localStorage.setItem('careerconnect_token', data.access_token);
    localStorage.setItem('careerconnect_user', JSON.stringify(authUser));
    setToken(data.access_token);
    setUser(authUser);
  };

  const logout = () => {
    localStorage.removeItem('careerconnect_token');
    localStorage.removeItem('careerconnect_user');
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const me = await getMeApi();
      const updatedUser: AuthUser = {
        id: me.id,
        email: me.email,
        fullName: me.fullName || (me as any).full_name,
        role: me.role,
      };
      setUser(updatedUser);
      localStorage.setItem('careerconnect_user', JSON.stringify(updatedUser));
    } catch {
      logout();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
