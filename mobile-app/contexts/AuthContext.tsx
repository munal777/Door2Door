/**
 * Authentication Context
 * Manages global authentication state
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { User } from "@/types/api";
import { authService } from "@/services/auth.service";
import { storage } from "@/services/storage.service";
import { apiClient } from "@/services/api.client";
import { pushNotificationService } from "@/services/push-notification.service";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (
    email: string,
    password: string,
  ) => Promise<{ success: boolean; error?: string }>;
  register: (data: {
    email: string;
    password: string;
    confirm_password: string;
    first_name: string;
    last_name: string;
    phone_number: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  handleUnauthorized: () => Promise<void>;
  updateUser: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing session on app start
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const accessToken = await storage.getAccessToken();
      const userData = await storage.getUserData();

      if (accessToken && userData) {
        // Set token in API client for validation request
        apiClient.setAccessToken(accessToken);

        // Validate token by making a test API call
        try {
          const response = await authService.validateToken();
          if (response.IsSuccess) {
            // Token is valid - set user and register push notifications
            setUser(userData);
            // Register push token only after auth is confirmed
            void pushNotificationService.registerDeviceToken();
          } else {
            // Token is invalid - clear and redirect to login
            console.warn("Stored token is invalid, clearing auth state");
            apiClient.setAccessToken(null);
            setUser(null);
            await storage.clearAll();
          }
        } catch (error) {
          // Token validation failed - clear and redirect to login
          console.error("Token validation failed:", error);
          apiClient.setAccessToken(null);
          setUser(null);
          await storage.clearAll();
        }
      } else {
        // No token or user data found - ensure clean state
        apiClient.setAccessToken(null);
        setUser(null);
        await storage.clearAll();
      }
    } catch (error) {
      console.error("Error checking auth:", error);
      // On error, clear everything to prevent invalid state
      apiClient.setAccessToken(null);
      setUser(null);
      await storage.clearAll();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (
    email: string,
    password: string,
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await authService.login({ email, password });

      if (response.IsSuccess && response.Result) {
        const { access, refresh, user: userData } = response.Result;

        // Save tokens and user data
        await storage.setAccessToken(access);
        await storage.setRefreshToken(refresh);
        await storage.setUserData(userData);

        // Set access token in API client for authenticated requests
        apiClient.setAccessToken(access);

        setUser(userData);

        void pushNotificationService.registerDeviceToken();

        return { success: true };
      } else {
        const errorMsg = Array.isArray(response.ErrorMessage)
          ? response.ErrorMessage.join(", ")
          : typeof response.ErrorMessage === "object"
            ? Object.values(response.ErrorMessage).flat().join(", ")
            : "Login failed";

        return { success: false, error: errorMsg };
      }
    } catch (error) {
      return { success: false, error: "An unexpected error occurred" };
    }
  };

  const register = async (data: {
    email: string;
    password: string;
    confirm_password: string;
    first_name: string;
    last_name: string;
    phone_number: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await authService.register(data);

      if (response.IsSuccess) {
        return { success: true };
      } else {
        const errorMsg = Array.isArray(response.ErrorMessage)
          ? response.ErrorMessage.join(", ")
          : typeof response.ErrorMessage === "object"
            ? Object.values(response.ErrorMessage).flat().join(", ")
            : "Registration failed";

        return { success: false, error: errorMsg };
      }
    } catch (error) {
      return { success: false, error: "An unexpected error occurred" };
    }
  };

  const logout = async () => {
    try {
      // Unregister push token from backend before clearing local data
      await pushNotificationService.unregisterDeviceToken();

      authService.logout();
      await storage.clearAll();
      setUser(null);
    } catch (error) {
      console.error("Error during logout:", error);
    }
  };

  const handleUnauthorized = async () => {
    console.warn("Handling unauthorized error - clearing auth state");
    apiClient.setAccessToken(null);
    await storage.clearAll();
    setUser(null);
  };

  const updateUser = async (updatedData: Partial<User>) => {
    if (!user) return;
    const nextUser = { ...user, ...updatedData } as User;
    setUser(nextUser);
    await storage.setUserData(nextUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        handleUnauthorized,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
