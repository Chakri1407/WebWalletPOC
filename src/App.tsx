import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from './hooks/use-auth';
import { Router, Route } from 'wouter';
import AuthPage from './pages/auth-page';
import EnhancedWallet from './components/EnhancedWallet';

const queryClient = new QueryClient();

// Simple ProtectedRoute component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Loading...</div>;
  }
  
  if (!user) {
    return <AuthPage />;
  }
  
  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <Route path="/auth" component={AuthPage} />
          <Route path="/">
            <ProtectedRoute>
              <EnhancedWallet />
            </ProtectedRoute>
          </Route>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  )
}
