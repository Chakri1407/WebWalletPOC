import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
        <h1>🔗 Web3 Wallet Application</h1>
        <p>Welcome to your secure Web3 wallet!</p>
        <div style={{ marginTop: '20px', padding: '15px', border: '1px solid #ddd', borderRadius: '8px' }}>
          <h2>Authentication</h2>
          <p>Please login or register to access your wallet:</p>
          <button style={{ marginRight: '10px', padding: '8px 16px' }}>Login</button>
          <button style={{ padding: '8px 16px' }}>Register</button>
        </div>
      </div>
    </QueryClientProvider>
  )
}
