import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Sidebar from './components/UserDashboard/Sidebar';
import DashboardTab from './components/UserDashboard/DashboardTab';
import SellTab from './components/UserDashboard/SellTab';
import BuyTab from './components/UserDashboard/BuyTab';
import TradesTab from './components/UserDashboard/TradesTab';
import EnhancedMessagesTab from './components/EnhancedMessagesTab';

const UserDashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab');
  const activeTab = ['buy', 'sell', 'trades', 'messages', 'settings', 'help'].includes(tab) ? tab : 'dashboard';
  const setActiveTab = nextTab => setSearchParams(nextTab === 'dashboard' ? {} : { tab: nextTab });
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const handleMessageClick = async (sellerId, listingId) => {
    if (!sellerId || !listingId) {
      console.error('Missing sellerId or listingId');
      return;
    }
    
    setActiveTab('messages');
    // ... rest of your handleMessageClick logic
  };

  useEffect(() => {
    const fetchUserData = async () => {
      const token = localStorage.getItem('campusTradeToken');
      if (!token) {
        navigate('/login');
        return;
      }
      
      try {
        const response = await fetch(`https://campus-trade-deep-production-7247.up.railway.app/api/users/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const userData = await response.json();
        setUser(userData);
      } catch (error) {
        console.error('Error fetching user:', error);
        navigate('/login');
      }
    };

    fetchUserData();
  }, [navigate]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#EAF4FB] to-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#1B8ED1] mx-auto mb-4"></div>
          <p className="text-[#0B2A4A]">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 md:flex-row">
      <a href="#dashboard-content" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-white focus:p-3">
        Skip to dashboard content
      </a>
      {/* Sidebar */}
      <Sidebar activeTab={activeTab} navigate={navigate} />
      
      <main id="dashboard-content" tabIndex={-1} className="min-w-0 flex-1 overflow-x-auto">
        <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
          <header className="rounded-xl bg-[#0B2A4A] px-4 py-4 text-white sm:px-6 sm:py-6">
            <p className="text-sm font-medium text-[#BCE4FA]">Your CampusTrade workspace</p>
            <h1 className="mt-1 break-words text-xl font-bold sm:text-3xl">
              {activeTab === 'dashboard' && user.username ? `Welcome, ${user.username}` : 'CampusTrade dashboard'}
            </h1>
          </header>

          {/* Tab Content */}
          {activeTab === 'dashboard' && <DashboardTab />}
          {activeTab === 'sell' && <SellTab user={user} />}
          {activeTab === 'buy' && (
            <BuyTab 
              listings={listings}
              isLoading={isLoading}
              error={error}
              page={page}
              hasMore={hasMore}
              setPage={setPage}
              setIsLoading={setIsLoading}
              setError={setError}
              setListings={setListings}
              setHasMore={setHasMore}
              activeTab={activeTab}
              handleMessageClick={handleMessageClick}
            />
          )}
          {activeTab === 'trades' && <TradesTab />}
          {activeTab === 'messages' && <EnhancedMessagesTab user={user} />}
          
          {/* Settings and Help Tabs (if needed) */}
          {activeTab === 'settings' && (
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-3xl font-bold text-[#0B2A4A] mb-6">Settings</h2>
              <p className="text-gray-600">Settings content coming soon...</p>
            </div>
          )}
          
          {activeTab === 'help' && (
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-3xl font-bold text-[#0B2A4A] mb-6">Help Center</h2>
              <p className="text-gray-600">Help content coming soon...</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default UserDashboard;
