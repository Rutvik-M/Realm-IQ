import React, { createContext, useState, useContext, useEffect } from "react";
import axios from "axios";
import { api } from "../api/axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      api.get("/users/me")
        .then((response) => setUser(response.data))
        .catch(() => {
          localStorage.removeItem("token");
          setToken(null);
          setUser(null);
          delete api.defaults.headers.common["Authorization"];
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  // NOTE: The WebSocket useEffect has been REMOVED from this file.

  const updateUser = (newUserData) => {
    setUser(prevUser => ({ ...prevUser, ...newUserData }));
  };
  
  const login = async (email, password) => {
    const response = await api.post("/auth/login", new URLSearchParams({ username: email, password: password }));
    const { access_token } = response.data;
    localStorage.setItem("token", access_token);
    setToken(access_token);
    return response;
  };

  const signup = (email, password, fullName) => {
    return api.post("/auth/signup", { email, password, full_name: fullName, role: "staff" });
  };
  
  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    delete api.defaults.headers.common["Authorization"];
  };

  return (
    <AuthContext.Provider value={{ user, token, login, signup, logout, loading, updateUser }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};