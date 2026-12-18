import { createContext, useContext, useEffect, useState } from "react";
import { getCurrentUser } from "../services/authServices.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  // True while we check the saved token when the app starts
  const [loading, setLoading] = useState(true);

  // When the app opens, ask the server who the saved token belongs to
  useEffect(() => {
    const checkLogin = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const data = await getCurrentUser();
        setUser(data.user);
      } catch (error) {
        // Token is invalid or expired: forget it
        localStorage.removeItem("token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkLogin();
  }, []);

  // Called after a successful login
  const login = (token, userData) => {
    localStorage.setItem("token", token);
    setUser(userData);
  };

  // Called when the user clicks Log out
  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// A shortcut so pages can write: const { user } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}