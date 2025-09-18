import React, { ReactNode, createContext, useContext } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
  useQueryClient,
} from "@tanstack/react-query";

type User = {
  id: number;
  email: string;
  username: string;
};

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: UseMutationResult<User, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<User, Error, RegisterData>;
};

type LoginData = {
  email: string;
  password: string;
};

type RegisterData = {
  email: string;
  password: string;
  username: string;
};

// Mock API functions using localStorage for persistence
const apiRequest = async (method: string, url: string, data?: any) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  if (url === '/api/login' && method === 'POST') {
    const { email, password } = data;
    const storedUser = localStorage.getItem('webwallet_user');
    
    if (storedUser) {
      const user = JSON.parse(storedUser);
      if (user.email === email && user.password === password) {
        localStorage.setItem('webwallet_session', JSON.stringify(user));
        return { json: async () => ({ id: user.id, email: user.email, username: user.username }) };
      }
    }
    throw new Error('Invalid email or password');
  }
  
  if (url === '/api/register' && method === 'POST') {
    const { email, password, username } = data;
    const newUser = { id: Date.now(), email, username, password };
    
    localStorage.setItem('webwallet_user', JSON.stringify(newUser));
    localStorage.setItem('webwallet_session', JSON.stringify(newUser));
    
    return { json: async () => ({ id: newUser.id, email: newUser.email, username: newUser.username }) };
  }
  
  if (url === '/api/user' && method === 'GET') {
    const session = localStorage.getItem('webwallet_session');
    if (session) {
      const user = JSON.parse(session);
      return { json: async () => ({ id: user.id, email: user.email, username: user.username }) };
    }
    return { json: async () => null };
  }
  
  if (url === '/api/logout' && method === 'POST') {
    localStorage.removeItem('webwallet_session');
    return { json: async () => ({}) };
  }
  
  throw new Error('API endpoint not found');
};

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  
  const {
    data: user,
    error,
    isLoading,
  } = useQuery<User | null, Error>({
    queryKey: ["/api/user"],
    queryFn: async () => {
      try {
        const res = await apiRequest("GET", "/api/user");
        return await res.json();
      } catch {
        return null;
      }
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginData) => {
      const res = await apiRequest("POST", "/api/login", credentials);
      return await res.json();
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(["/api/user"], user);
    },
    onError: (error: Error) => {
      console.error("Login failed:", error.message);
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (newUser: RegisterData) => {
      const res = await apiRequest("POST", "/api/register", newUser);
      return await res.json();
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(["/api/user"], user);
    },
    onError: (error: Error) => {
      console.error("Registration failed:", error.message);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/logout");
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/user"], null);
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isLoading,
        error,
        loginMutation,
        logoutMutation,
        registerMutation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}