import React from 'react';
import { ArrowRight, CheckCircle2, PackageCheck, Search, ShieldCheck, Truck, Users } from 'lucide-react';
import { useRouter } from '../context/RouterContext';

export function HowItWorksPage() {
  const { navigate } = useRouter();

  const steps = [
    {
      num: '01',
      title: 'Discover a group purchase',
      icon: Search,
      body: 'Households and community groups browse staple produce pools with transparent unit prices, minimum and maximum quantities, closing dates, and proposed neighbourhood collection hubs.',
    },
    {
      num: '02',
      title: 'Reserve your share clearly',
      icon: Users,
      body: 'Before confirming, participants see exact order terms, refund rules, and current operational status. In live production, payments will run exclusively through a licensed Nigerian payment provider—never storing raw card details.',
    },
    {
      num: '03',
      title: 'Bulk sourcing and dispatch',
      icon: Truck,
      body: 'When a group purchase reaches its target volume, approved suppliers deliver graded bulk produce to designated collection hubs. Hub operators record received quantities and log any shortfalls or damage.',
    },
    {
      num: '04',
      title: 'Collect from your hub',
      icon: PackageCheck,
      body: 'Participants receive collection instructions and a unique pickup code in their dashboard, inspect their share at the hub, and confirm collection.',
    },
  ];

  return (
    <div className="bg-[#F8F5EA] py-12 min-h-[75vh]">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-[#2F8F4E] mb-2">How Group Buying Works</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#123B2A] mb-3">
            From farm clusters to your neighbourhood hub
          </h1>
          <p className="text-base text-[#52635A] leading-relaxed">
            BUY N BULK replaces fragmented retail markups with demand-led bulk procurement designed for Nigerian households, farmers, and community partners.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="bg-white border border-[#E6E1D3] rounded-2xl p-7">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-full bg-[#2F8F4E] text-white flex items-center justify-center">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-2xl font-extrabold text-[#E2DDD0] tabular-nums">{s.num}</span>
                </div>
                <h2 className="text-xl font-bold text-[#123B2A] mb-2">{s.title}</h2>
                <p className="text-sm text-[#52635A] leading-relaxed">{s.body}</p>
              </div>
            );
          })}
        </div>

        <div className="bg-[#123B2A] text-white rounded-3xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 text-[#F4B400] text-xs font-semibold mb-2">
              <ShieldCheck className="w-4 h-4" />
              Payment & Operational Safeguards
            </div>
            <h2 className="text-2xl font-bold mb-3">No shortcuts on trust or verification</h2>
            <ul className="space-y-2 text-sm text-white/85">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#F4B400] mt-0.5 shrink-0" />
                <span>Payment confirmation stays decoupled from order creation and supplier fulfilment.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#F4B400] mt-0.5 shrink-0" />
                <span>No supplier or collection hub is shown as verified without administrator approval.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#F4B400] mt-0.5 shrink-0" />
                <span>Real payments remain disabled until operational and legal reviews are complete.</span>
              </li>
            </ul>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#F4B400] text-[#123B2A] text-sm font-bold hover:bg-[#DDA300] cursor-pointer"
            >
              Explore Group Buys
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
