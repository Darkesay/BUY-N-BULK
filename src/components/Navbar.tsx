import React, { useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Link, useRouter } from '../context/RouterContext';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { path, navigate } = useRouter();
  const { user, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'How It Works', to: '/how-it-works' },
    { label: 'Group Buys', to: '/explore' },
    { label: 'For Farmers', to: '/farmers' },
    { label: 'Collection Hubs', to: '/become-hub' },
    { label: 'About', to: '/about' },
  ];

  const isActive = (to: string) => path === to || (to === '/explore' && path.startsWith('/group-buy/'));

  const handlePrimaryAction = () => {
    setMobileOpen(false);
    if (user) {
      navigate(isAdmin ? '/admin' : '/dashboard');
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#123B2A] text-white border-b border-white/10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand mark */}
        <Link to="/" ariaLabel="BUY N BULK Home" className="shrink-0">
          <BrandLogo variant="dark-bg" size="sm" />
        </Link>

        {/* Zone 2: 5 concise single-line links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-white/85" aria-label="Primary Navigation">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive(item.to)
                  ? 'text-[#F4B400] border-[#F4B400]'
                  : 'border-transparent hover:text-white hover:border-white/40'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden lg:flex items-center shrink-0">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F4B400] text-[#123B2A] text-sm font-bold hover:bg-[#DDA300] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? (isAdmin ? 'Admin Console' : 'My Dashboard') : 'Get Started'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#0D2B1F] border-t border-white/10 px-4 pb-5 pt-3">
          <nav className="flex flex-col space-y-1" aria-label="Mobile Navigation">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-3 rounded-lg text-sm font-medium ${
                  isActive(item.to)
                    ? 'bg-white/10 text-[#F4B400]'
                    : 'text-white/90 hover:bg-white/5'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2">
              <Link
                to="/supplier"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-xs font-medium text-white/85 bg-white/5 hover:bg-white/10 text-center"
              >
                Supplier Portal
              </Link>
              <Link
                to="/hub"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-xs font-medium text-white/85 bg-white/5 hover:bg-white/10 text-center"
              >
                Hub Portal
              </Link>
            </div>
            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-lg text-sm font-medium text-white/85 hover:bg-white/5"
            >
              Contact
            </Link>
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#F4B400] text-[#123B2A] text-sm font-bold hover:bg-[#DDA300] cursor-pointer"
            >
              {user ? (isAdmin ? 'Admin Console' : 'My Dashboard') : 'Get Started'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
