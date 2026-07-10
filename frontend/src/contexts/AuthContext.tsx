import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { 
  auth as firebaseAuth, 
  googleProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  signOut,
  isFirebaseConfigured
} from '../services/firebase';

interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'user' | 'admin';
  createdAt: string;
  targetDailyBudget: number;
  xp: number;
  level: number;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (data: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Initialize auth state from local storage on bootstrap
  useEffect(() => {
    const initializeAuth = async () => {
      const savedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');
      
      if (savedToken && savedUser) {
        try {
          setToken(savedToken);
          setUser(JSON.parse(savedUser));
          
          // Verify/Refresh profile details from backend
          const res = await api.get('/users/profile');
          const freshUser = res.data.profile;
          setUser(freshUser);
          localStorage.setItem('user', JSON.stringify(freshUser));
        } catch (error) {
          console.error("Auth token initialization validation failed: ", error);
          logoutLocally();
        }
      }
      setLoading(false);
    };
    
    initializeAuth();
  }, []);

  const logoutLocally = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      if (isFirebaseConfigured && firebaseAuth) {
        // 1. Firebase client authentication
        const userCredential = await signInWithEmailAndPassword(firebaseAuth, email, password);
        const fbUser = userCredential.user;
        const idToken = await fbUser.getIdToken();
        
        // 2. Token exchange with custom Flask backend
        const res = await api.post('/users/login', { firebaseToken: idToken });
        const { token: jwtToken, user: profile } = res.data;
        
        setToken(jwtToken);
        setUser(profile);
        localStorage.setItem('token', jwtToken);
        localStorage.setItem('user', JSON.stringify(profile));
      } else {
        // Local SQLite sandbox email/password login
        const res = await api.post('/users/login', { email, password });
        const { token: jwtToken, user: profile } = res.data;
        
        setToken(jwtToken);
        setUser(profile);
        localStorage.setItem('token', jwtToken);
        localStorage.setItem('user', JSON.stringify(profile));
      }
    } catch (error: any) {
      logoutLocally();
      throw error.response?.data?.message || error.message || "Authentication failed.";
    } finally {
      setLoading(false);
    }
  };

  const register = async (email: string, password: string, displayName: string) => {
    setLoading(true);
    try {
      // In both Firebase and SQLite mode, we can register directly via the backend API.
      // The backend will create the user in Firebase Auth (production) or in local SQLite (sandbox).
      const res = await api.post('/users/register', { email, password, displayName });
      const { token: jwtToken, user: profile } = res.data;
      
      setToken(jwtToken);
      setUser(profile);
      localStorage.setItem('token', jwtToken);
      localStorage.setItem('user', JSON.stringify(profile));
    } catch (error: any) {
      logoutLocally();
      throw error.response?.data?.message || error.message || "Registration failed.";
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      if (isFirebaseConfigured && firebaseAuth && googleProvider) {
        const userCredential = await signInWithPopup(firebaseAuth, googleProvider);
        const fbUser = userCredential.user;
        const idToken = await fbUser.getIdToken();
        
        const res = await api.post('/users/google', { firebaseToken: idToken });
        const { token: jwtToken, user: profile } = res.data;
        
        setToken(jwtToken);
        setUser(profile);
        localStorage.setItem('token', jwtToken);
        localStorage.setItem('user', JSON.stringify(profile));
      } else {
        // Local sandbox mock google login
        const res = await api.post('/users/google', {
          email: "mock.google.user@gmail.com",
          displayName: "Google Pioneer",
          photoURL: ""
        });
        const { token: jwtToken, user: profile } = res.data;
        
        setToken(jwtToken);
        setUser(profile);
        localStorage.setItem('token', jwtToken);
        localStorage.setItem('user', JSON.stringify(profile));
      }
    } catch (error: any) {
      logoutLocally();
      throw error.response?.data?.message || error.message || "Google Authentication failed.";
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      if (isFirebaseConfigured && firebaseAuth) {
        await signOut(firebaseAuth);
      }
      await api.post('/users/logout');
    } catch (error) {
      console.warn("Server logout notification failed: ", error);
    } finally {
      logoutLocally();
      setLoading(false);
    }
  };

  const updateUserProfile = (data: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...data };
      localStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, loginWithGoogle, logout, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
