import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  Sprout,
  Store,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import { FAQ_ITEMS } from '../data/demoData';
import { useData } from '../context/DataContext';
import { Link, useRouter } from '../context/RouterContext';
import { GroupBuyCard } from '../components/GroupBuyCard';

export function HomePage() {
  const { groupBuys } = useData();
  const { navigate } = useRouter();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterNote, setNewsletterNote] = useState<string | null>(null);

  const featured = groupBuys.slice(0, 4);

  const handleUpdatesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) {
      setNewsletterNote('Please enter a valid email address.');
      return;
    }
    setNewsletterNote(
      'Thank you. Demo preview does not send marketing emails yet—reach us via the Contact page for pilot updates.'
    );
    setNewsletterEmail('');
  };

  return (
    <div className="bg-[#F8F5EA]">
      {/* Hero section — faithful to template */}
      <section className="relative bg-[#123B2A] text-white overflow-hidden">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[460px] lg:min-h-[520px]">
            {/* Left copy column */}
            <div className="lg:col-span-7 py-12 sm:py-16 lg:py-20 pr-0 lg:pr-10 flex flex-col justify-center relative z-10">
              <p className="text-xs font-semibold tracking-wide text-[#F4B400] mb-3">
                Nigerian agritech · Group procurement preview
              </p>
              <h1
                className="text-3xl sm:text-5xl font-extrabold leading-[1.1] tracking-tight text-white mb-5 max-w-xl"
                style={{ textWrap: 'balance' }}
              >
                Buy Farm Produce <span className="text-[#F4B400]">Together.</span> Get More Value for Your Money.
              </h1>
              <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-lg mb-8">
                Join organised group purchases, access competitive bulk prices and collect your share from a convenient neighbourhood hub.
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('/explore')}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#F4B400] text-[#123B2A] text-sm font-bold hover:bg-[#DDA300] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explore Group Buys
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/farmers')}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full border border-white/60 text-white text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Store className="w-4 h-4" />
                  Become a Supplier
                </button>
              </div>
            </div>

            {/* Right farmer photography blended into Forest Green */}
            <div className="lg:col-span-5 relative min-h-[280px] lg:min-h-full -mx-4 sm:-mx-6 lg:mx-0 lg:-mr-8 overflow-hidden">
              <img
                src="/assets/images/hero_farmer.jpg"
                alt="Smiling farmer holding a woven basket of fresh produce"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div
                className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#123B2A] via-[#123B2A]/45 to-transparent"
                aria-hidden="true"
              />
              <div
                className="lg:hidden absolute inset-0 bg-gradient-to-b from-[#123B2A]/85 via-transparent to-[#123B2A]/20"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Soft curved transition to Warm Cream */}
        <svg
          viewBox="0 0 1440 52"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-8 sm:h-12 block -mb-px"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 44C360 0 1080 0 1440 44V52H0V44Z" fill="#F8F5EA" />
        </svg>
      </section>

      {/* How BUY N BULK Works — 4 steps matching template */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#123B2A] mb-2">
            How BUY N BULK Works
          </h2>
          <p className="text-sm sm:text-base text-[#52635A]">
            Organised community purchasing designed to reduce food costs and post-harvest waste.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4 items-start">
          {[
            {
              step: '1. Discover a group purchase',
              desc: 'Browse open staple produce pools, quantities, closing dates, and proposed hub locations.',
              icon: Search,
            },
            {
              step: '2. Join and reserve',
              desc: 'Choose your share and review order and refund terms clearly before confirming.',
              icon: Users,
            },
            {
              step: '3. We source and distribute',
              desc: 'Once a group reaches target in live operations, bulk supply is delivered to hubs.',
              icon: Truck,
            },
            {
              step: '4. Collect your share',
              desc: 'Pick up your produce at your assigned neighbourhood hub with your collection code.',
              icon: PackageCheck,
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="relative flex flex-col items-center text-center px-3">
                <div className="w-16 h-16 rounded-full bg-[#2F8F4E] text-white flex items-center justify-center shadow-sm mb-4">
                  <Icon className="w-7 h-7" />
                </div>
                {idx < 3 && (
                  <ArrowRight
                    className="hidden lg:block w-5 h-5 text-[#123B2A]/40 absolute top-5 -right-2.5"
                    aria-hidden="true"
                  />
                )}
                <h3 className="text-sm sm:text-base font-bold text-[#123B2A] mb-1.5">
                  {item.step}
                </h3>
                <p className="text-xs sm:text-sm text-[#52635A] leading-relaxed max-w-[230px]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Group Buys — 4 cards on clean white surface */}
      <section className="bg-white border-y border-[#E6E1D3] py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold text-amber-800 mb-1">
                DEMO DATA · Illustrative sample listings only
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#123B2A]">
                Featured Group Buys
              </h2>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#123B2A] hover:text-[#2F8F4E] whitespace-nowrap shrink-0"
            >
              View All
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.map((item) => (
              <GroupBuyCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* Value Pillars + Customer/Farmer Benefits */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-[#123B2A] text-white rounded-3xl px-6 py-8 sm:px-10 sm:py-10 mb-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            {[
              { icon: ShieldCheck, label: 'Transparent Rules', note: 'Clear terms before commitment' },
              { icon: Sprout, label: 'Supports Local Farmers', note: 'Direct bulk demand planning' },
              { icon: Users, label: 'Builds Community', note: 'Shared neighbourhood pickup' },
              { icon: TrendingUp, label: 'Reduces Food Waste', note: 'Demand-led sourcing model' },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.label} className="flex flex-col items-center">
                  <div className="w-11 h-11 rounded-full bg-white/10 text-[#F4B400] flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-bold text-white">{pillar.label}</p>
                  <p className="text-xs text-white/70 mt-1">{pillar.note}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#2F8F4E] mb-2">For Households & Communities</p>
              <h3 className="text-xl sm:text-2xl font-bold text-[#123B2A] mb-3">
                Stronger buying power without large storage space
              </h3>
              <p className="text-sm text-[#52635A] leading-relaxed mb-5">
                Instead of paying full retail prices or purchasing entire wholesale sacks alone, households reserve practical quantities and collect from a neighbourhood hub once a pool is fulfilled.
              </p>
              <ul className="space-y-2.5 text-sm text-[#18231D]">
                <li>Clear unit prices, min/max quantities, and closing dates</li>
                <li>Visible refund terms before every order confirmation</li>
                <li>Dedicated customer dashboard with collection code tracking</li>
              </ul>
            </div>
            <div className="mt-6">
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#123B2A] hover:text-[#2F8F4E]"
              >
                Explore sample group buys
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-hidden flex flex-col">
            <div className="h-44 sm:h-48 overflow-hidden bg-[#ECE8DA]">
              <img
                src="/assets/images/banner_woman.jpg"
                alt="Woman checking group purchase updates on her smartphone"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-[#2F8F4E] mb-2">For Farmers & Collection Hubs</p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#123B2A] mb-3">
                  Predictable bulk demand and organised last-mile pickup
                </h3>
                <p className="text-sm text-[#52635A] leading-relaxed">
                  Agricultural suppliers submit produce listings for review through the Supplier Portal. Local partners apply to host neighbourhood hubs—both require explicit administrator approval before going live.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-5">
                <Link
                  to="/farmers"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#123B2A] hover:text-[#2F8F4E]"
                >
                  Supplier onboarding
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/become-hub"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2F8F4E] hover:text-[#123B2A]"
                >
                  <MapPin className="w-4 h-4" />
                  Apply as a Hub
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* "Good Food. A Healthier Nigeria." Banner matching template */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="bg-[#EEF0CE] border border-[#DCE0B2] rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-center">
          <div className="md:col-span-7 p-8 sm:p-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#123B2A] leading-tight mb-2">
              Good Food. A Healthier Nigeria.
            </h2>
            <p className="text-sm sm:text-base text-[#3D4E44] max-w-md mb-6">
              Learn how BUY N BULK plans to partner with verified farmers, community groups, and neighbourhood collection hubs nationwide.
            </p>
            <button
              type="button"
              onClick={() => navigate('/about')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F4B400] text-[#123B2A] text-sm font-bold hover:bg-[#DDA300] transition-colors cursor-pointer"
            >
              Learn More
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="md:col-span-5 h-52 md:h-full overflow-hidden">
            <img
              src="/assets/images/basket_produce.jpg"
              alt="Basket filled with fresh tomatoes and leafy vegetables"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* FAQ + Pilot updates */}
      <section className="bg-white border-t border-[#E6E1D3] py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="text-2xl font-extrabold text-[#123B2A] mb-6">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-[#E6E1D3] border-y border-[#E6E1D3]">
              {FAQ_ITEMS.slice(0, 4).map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.question}>
                    <button
                      type="button"
                      className="w-full py-4 flex items-center justify-between gap-4 text-left font-semibold text-sm sm:text-base text-[#18231D] hover:text-[#2F8F4E] cursor-pointer"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-5 h-5 shrink-0 text-[#52635A] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-4 text-sm text-[#52635A] leading-relaxed">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            <Link
              to="/faq"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#123B2A] hover:text-[#2F8F4E]"
            >
              Read all FAQs
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#F8F5EA] border border-[#E6E1D3] rounded-2xl p-7">
              <h2 className="text-xl font-extrabold text-[#123B2A] mb-2">
                Stay Informed on Launch
              </h2>
              <p className="text-sm text-[#52635A] leading-relaxed mb-5">
                BUY N BULK is preparing for pilot testing. No live orders or real payments are accepted yet. Reach out directly if you represent a farm cooperative or community hub.
              </p>
              <form onSubmit={handleUpdatesSubmit} className="space-y-3">
                <label htmlFor="updates-email" className="block text-xs font-semibold text-[#18231D]">
                  Email address
                </label>
                <input
                  id="updates-email"
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-lg bg-white border border-[#D4CEBE] text-sm text-[#18231D]"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 px-5 rounded-full bg-[#123B2A] text-white text-sm font-semibold hover:bg-[#2F8F4E] transition-colors cursor-pointer"
                >
                  Request Launch Updates
                </button>
              </form>
              {newsletterNote && (
                <p className="mt-3 text-xs text-[#2F8F4E] leading-relaxed">{newsletterNote}</p>
              )}
              <div className="mt-5 pt-4 border-t border-[#E6E1D3]">
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#123B2A] hover:text-[#2F8F4E]"
                >
                  Go to Contact Form
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
