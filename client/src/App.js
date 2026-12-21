import { GoogleOAuthProvider } from '@react-oauth/google';
import { BrowserRouter as Router, Link, Navigate, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import HomePage from './HomePage';
import UserDashboard from './userDashboard';
import ProtectedRoute from './components/ProtectedRoute';

function LoginPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const destination = state?.tab === 'messages' ? '/dashboard?tab=messages' : '/dashboard';

  return <HomePage initialAuthType="login" authDestination={destination} onAuthClose={() => navigate('/', { replace: true })} />;
}

function NotFound() {
  return (
    <main className="max-w-lg mx-auto p-8 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="my-4">This CampusTrade page is not available.</p>
      <Link to="/marketplace" className="text-blue-700 underline">Go to Marketplace</Link>
      {' · '}
      <Link to="/" className="text-blue-700 underline">Back to home</Link>
    </main>
  );
}

function App() {
  return (
    <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<HomePage />} />
            
            <Route path="/marketplace" element={<HomePage marketplaceOnly />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/messages" element={<Navigate to="/dashboard?tab=messages" replace />} />
            
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <UserDashboard />
              </ProtectedRoute>
            } />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </Router>
    </GoogleOAuthProvider>
  );
}

export default App;
