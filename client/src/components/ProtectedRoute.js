import { Navigate, useLocation } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  const { search } = useLocation();
  const tab = new URLSearchParams(search).get('tab');
  const token = localStorage.getItem('campusTradeToken');
  return token ? children : <Navigate to="/login" state={{ tab }} replace />;
};

export default ProtectedRoute;
