import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

const BASE_URL = '';

export type AdminRole = 'admin' | 'manager' | 'legal' | 'researcher';

export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: AdminRole;
  token: string;
  refreshToken: string;
}

interface AuthContextType {
  adminUser: AdminUser | null;
  isLoading: boolean;
  adminLogin: (email: string, password: string) => Promise<{ success: boolean; role?: AdminRole; error?: string }>;
  adminLogout: () => Promise<void>;
  hasAdminRole: (...roles: AdminRole[]) => boolean;
  getAdminFullName: () => string;
}

const AuthContext = createContext<AuthContextType | null>(null);

const mapRole = (role: string): AdminRole | null => {
  const map: Record<string, AdminRole> = {
    ADMIN: 'admin',
    MANAGER: 'manager',
    LEGAL: 'legal',
    LEGAL_TEAM_MEMBER: 'legal',
    LEGAL_TEAM: 'legal',
    FIELD_RESEARCHER: 'researcher',
    RESEARCHER: 'researcher',
  };
  return map[role?.toUpperCase()] || null;
};

const safeJson = async (res: Response): Promise<Record<string, unknown> | null> => {
  try {
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text);
  } catch { return null; }
};

const extractError = (json: Record<string, unknown> | null, fallback: string): string => {
  if (!json) return fallback;
  return (
    (json?.error as Record<string, unknown>)?.message as string ||
    json?.message as string ||
    (Array.isArray(json?.errors) ? (json.errors as string[]).join(', ') : '') ||
    fallback
  );
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const adminSession = localStorage.getItem('admin_session');
    if (adminSession) {
      try { setAdminUser(JSON.parse(adminSession)); } catch { /* ignore */ }
    }
    setIsLoading(false);
  }, []);

  const adminLogin = async (email: string, password: string): Promise<{ success: boolean; role?: AdminRole; error?: string }> => {
    try {
      const res = await fetch(`${BASE_URL}/api/Auth/Login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Email: email, Password: password }),
      });

      const json = await safeJson(res);

      if (!res.ok || !json?.success) {
        return { success: false, error: extractError(json, 'Login failed') };
      }

      const d = json.data as Record<string, unknown>;
      const role = mapRole((d.role || d.Role) as string);
      if (!role) return { success: false, error: 'Invalid email or password' };

      const user: AdminUser = {
        id: (d.id as string) || '',
        email: (d.email as string) || email,
        firstName: (d.firstName as string) || '',
        lastName: (d.lastName as string) || '',
        role,
        token: (d.accessToken as string) || '',
        refreshToken: (d.refreshToken as string) || '',
      };
      localStorage.setItem('admin_session', JSON.stringify(user));
      setAdminUser(user);
      return { success: true, role };
    } catch {
      return { success: false, error: 'Connection error' };
    }
  };

  const adminLogout = async () => {
    const refreshToken = adminUser?.refreshToken;
    localStorage.removeItem('admin_session');
    setAdminUser(null);
    try {
      if (refreshToken) {
        await fetch(`${BASE_URL}/api/Auth/Logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ RefreshToken: refreshToken }),
        });
      }
    } catch { /* ignore */ }
  };

  const hasAdminRole = (...roles: AdminRole[]): boolean => {
    if (!adminUser) return false;
    if (roles.length === 0) return true;
    return roles.includes(adminUser.role);
  };

  const getAdminFullName = () =>
    adminUser ? `${adminUser.firstName} ${adminUser.lastName}`.trim() : '';

  return (
    <AuthContext.Provider value={{
      adminUser, isLoading,
      adminLogin, adminLogout,
      hasAdminRole, getAdminFullName,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};