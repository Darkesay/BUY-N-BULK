import React from 'react';
import { BrandLogo } from './BrandLogo';
import { Link } from '../context/RouterContext';

export function Footer() {
  return (
    <footer className="bg-[#0D2B1F] text-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <BrandLogo variant="dark-bg" showTagline size="md" />
            <p className="mt-4 text-sm text-white/75 leading-relaxed max-w-xs">
              Connecting Nigerian households, agricultural suppliers, and neighbourhood collection hubs through organised bulk procurement.
            </p>
            <p className="mt-3 text-xs text-white/60">
              Demonstration environment · Sample listings are labelled DEMO DATA.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li><Link to="/" className="hover:text-[#F4B400] transition-colors">Home</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#F4B400] transition-colors">How It Works</Link></li>
              <li><Link to="/explore" className="hover:text-[#F4B400] transition-colors">Explore Group Buys</Link></li>
              <li><Link to="/about" className="hover:text-[#F4B400] transition-colors">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-[#F4B400] transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white mb-4">Portals & Partners</h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li><Link to="/farmers" className="hover:text-[#F4B400] transition-colors">For Farmers & Suppliers</Link></li>
              <li><Link to="/supplier" className="hover:text-[#F4B400] transition-colors">Supplier Portal</Link></li>
              <li><Link to="/become-hub" className="hover:text-[#F4B400] transition-colors">Become a Collection Hub</Link></li>
              <li><Link to="/hub" className="hover:text-[#F4B400] transition-colors">Collection Hub Portal</Link></li>
              <li><Link to="/admin" className="hover:text-[#F4B400] transition-colors">Administration</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white mb-4">Support & Brand</h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li><Link to="/faq" className="hover:text-[#F4B400] transition-colors">FAQ</Link></li>
              <li><Link to="/brand" className="hover:text-[#F4B400] transition-colors">Brand Identity Kit</Link></li>
              <li><Link to="/privacy" className="hover:text-[#F4B400] transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-[#F4B400] transition-colors">Terms and Conditions</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/65">
          <p>© {new Date().getFullYear()} BUY N BULK. All rights reserved.</p>
          <div className="flex items-center gap-2 text-white/80">
            <span className="inline-flex h-3.5 w-5 overflow-hidden rounded-[2px] border border-white/20" aria-hidden="true">
              <span className="w-1/3 bg-[#2F8F4E]" />
              <span className="w-1/3 bg-white" />
              <span className="w-1/3 bg-[#2F8F4E]" />
            </span>
            <span>Designed for Nigeria</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
