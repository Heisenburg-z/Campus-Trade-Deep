import React from 'react';
import { Link } from 'react-router-dom';

const DashboardTab = () => (
  <div className="grid gap-4 lg:grid-cols-2">
    <section aria-labelledby="marketplace-overview" className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 id="marketplace-overview" className="text-lg font-semibold text-[#0B2A4A]">Marketplace overview</h2>
      <p className="mt-2 text-sm text-slate-600">Listing and trade totals aren’t available in this overview yet.</p>
    </section>
    <section aria-labelledby="recent-activity" className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 id="recent-activity" className="text-lg font-semibold text-[#0B2A4A]">Recent activity</h2>
      <p className="mt-2 text-sm text-slate-600">There’s no activity feed to show here yet. Open Messages to see your conversations.</p>
      <Link
        to="/dashboard?tab=messages"
        className="mt-3 inline-flex min-h-[44px] items-center rounded-lg bg-[#0B2A4A] px-4 py-2 text-sm font-medium text-white hover:bg-[#15446d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A4A]"
      >
        Open Messages
      </Link>
    </section>
  </div>
);

export default DashboardTab;
