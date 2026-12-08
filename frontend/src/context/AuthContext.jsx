import { createContext, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const saved = localStorage.getItem('medislot-auth');
    return saved ? JSON.parse(saved) : { user: null, token: null, role: null };
  });

  const login = (payload) => {
    const next = {
      user: payload.user,
      token: payload.token,
      role: payload.user.role
    };
    localStorage.setItem('medislot-auth', JSON.stringify(next));
    setAuth(next);
  };

  const logout = () => {
    localStorage.removeItem('medislot-auth');
    setAuth({ user: null, token: null, role: null });
  };

  const value = useMemo(() => ({ ...auth, login, logout }), [auth]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
