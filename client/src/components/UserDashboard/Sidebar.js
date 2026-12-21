import React from 'react';
import { Link } from 'react-router-dom';
import { FaSignOutAlt } from 'react-icons/fa';

const sections = [
  ['dashboard', 'Overview', 'dashboard.png'],
  ['buy', 'Buy', 'buy.png'],
  ['sell', 'Sell', 'sell.png'],
  ['trades', 'Trades', 'trade.png'],
  ['messages', 'Messages', 'messages.png'],
  ['settings', 'Settings', 'settings.png'],
  ['help', 'Help Center', 'help.png']
];

const Sidebar = ({ activeTab, navigate }) => {
  const handleLogout = () => {
    localStorage.removeItem('campusTradeToken');
    navigate('/');
  };

  return (
    <aside className="w-full shrink-0 bg-[#0B2A4A] text-white md:w-52 lg:w-60">
      <div className="flex items-center justify-between gap-2 p-3 sm:p-4 md:flex-wrap md:p-5">
        <Link to="/" className="flex min-w-0 items-center gap-2 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
          <img src="/images/trans.png" alt="" className="h-7 w-7 shrink-0 object-contain" />
          <span className="truncate font-bold">CampusTrade</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg px-2 text-sm text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          <FaSignOutAlt aria-hidden="true" />
          Log out
        </button>
      </div>

      <nav aria-label="Dashboard sections" className="grid grid-cols-3 gap-1 border-t border-white/20 p-2 sm:grid-cols-4 md:grid-cols-1 md:gap-2 md:p-4">
        {sections.map(([id, label, icon]) => (
          <Link
            key={id}
            to={id === 'dashboard' ? '/dashboard' : `/dashboard?tab=${id}`}
            aria-current={activeTab === id ? 'page' : undefined}
            className={`flex min-h-[44px] min-w-0 items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-white md:justify-start md:gap-3 md:px-3 md:text-left md:text-sm ${
              activeTab === id ? 'bg-white text-[#0B2A4A]' : 'text-white hover:bg-white/10'
            }`}
          >
            <img src={`/icons/${icon}`} alt="" className="hidden h-6 w-6 shrink-0 object-contain sm:block" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
