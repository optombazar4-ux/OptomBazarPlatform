import { useState, useEffect } from "react";
import { useLocation } from "wouter";

export function useAdmin() {
  const [, setLocation] = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    setIsAuthenticated(!!token);
    setIsLoading(false);
  }, []);

  const logout = () => {
    localStorage.removeItem('admin_token');
    setIsAuthenticated(false);
    setLocation('/admin');
  };

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      return { Authorization: `Bearer ${token}` };
    }
    return {};
  };

  return {
    isAuthenticated,
    isLoading,
    logout,
    getAuthHeaders
  };
}