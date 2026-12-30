import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  MapPin,
  ShieldCheck,
  Sprout,
  Store,
} from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { BrandLogo } from '../components/BrandLogo';
import { FAQ_ITEMS } from '../data/demoData';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';

export function ForFarmersPage() {
  const { navigate } = useRouter();
  return (
    <div className="bg-[#F8F5EA] py-12 min-h-[75vh]">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#123B2A] text-white rounded-3xl overflow-hidden mb-12">
          <div className="lg:col-span-7 p-8 sm:p-10">
            <p className="text-xs font-semibold text-[#F4B400] mb-2">For Farmers & Suppliers</p>
            <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight mb-4">
              Reach organised bulk buyers directly from your farm
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed mb-7">
              Submit your business details, verification documents, and available harvest quantities through our dedicated Supplier Portal. All new suppliers start as <strong>Pending</strong> until reviewed by an administrator.
            </p>
            <button
              type="button"
              onClick={() => navigate('/supplier')}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#F4B400] text-[#123B2A] text-sm font-bold hover:bg-[#DDA300] cursor-pointer"
            >
              Open Supplier Portal
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="lg:col-span-5 h-64 lg:h-full">
            <img
              src="/assets/images/hero_farmer.jpg"
              alt="Nigerian farmer holding basket of harvested produce"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Sprout,
              title: 'Submit Produce Listings',
              desc: 'Share category, unit weight, expected farm-gate price, and harvest volume for review before group buying opens.',
            },
            {
              icon: ShieldCheck,
              title: 'Transparent Verification',
              desc: 'No automatic verified badges. Operations manually reviews business registration and farm location details.',
            },
            {
              icon: Store,
              title: 'Structured Fulfilment',
              desc: 'Track procurement requests, dispatch schedules to neighbourhood hubs, and supply order statuses in one workspace.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
                <div className="w-11 h-11 rounded-full bg-[#E8F5EC] text-[#2F8F4E] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold text-[#123B2A] mb-2">{card.title}</h2>
                <p className="text-sm text-[#52635A] leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function BecomeHubPage() {
  const { user, profile, signInWithGoogle, signingIn } = useAuth();
  const { navigate } = useRouter();
  const [form, setForm] = useState({
    businessName: '',
    contactName: profile?.displayName || '',
    email: profile?.email || '',
    phone: '',
    state: 'Lagos',
    city: '',
    address: '',
    storageCapacity: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!user.emailVerified) {
      setError('Please verify your email address before applying.');
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'hub_applications'), {
        applicantId: user.uid,
        businessName: form.businessName.trim().slice(0, 140),
        contactName: (form.contactName || profile?.displayName || user.displayName || '').trim().slice(0, 120),
        email: (form.email || user.email || '').trim().slice(0, 200),
        phone: form.phone.trim().slice(0, 32),
        state: form.state.trim().slice(0, 64),
        city: form.city.trim().slice(0, 80),
        address: form.address.trim().slice(0, 240),
        storageCapacity: form.storageCapacity.trim().slice(0, 140),
        notes: form.notes.trim().slice(0, 1000),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubmitted(true);
    } catch (err) {
      setError('Could not submit application. Please check all required fields.');
      handleFirestoreError(err, OperationType.CREATE, 'hub_applications');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F5EA] py-12 min-h-[75vh]">
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-[#2F8F4E] mb-2">Collection Partner Network</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#123B2A] mb-3">
            Become a Neighbourhood Collection Hub
          </h1>
          <p className="text-sm sm:text-base text-[#52635A] leading-relaxed">
            Partner spaces receive graded bulk deliveries and coordinate safe customer handovers. Applications are saved with status <strong>Pending</strong> until explicitly approved by an administrator.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white border border-[#E6E1D3] rounded-2xl p-6 sm:p-8">
            {submitted ? (
              <div className="text-center py-6">
                <div className="w-12 h-12 rounded-full bg-[#E8F5EC] text-[#2F8F4E] flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold text-[#123B2A] mb-2">Application Submitted</h2>
                <p className="text-sm text-[#52635A] mb-6">
                  Your hub partner application is recorded with status <strong>Pending</strong>. Track its review inside the Collection Hub Portal.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/hub')}
                  className="px-6 py-2.5 rounded-full bg-[#123B2A] text-white text-sm font-semibold hover:bg-[#2F8F4E] cursor-pointer"
                >
                  Open Hub Portal
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-lg font-bold text-[#123B2A] mb-1">Hub Partner Application</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="hub-biz" className="block text-xs font-semibold text-[#18231D] mb-1">
                      Business / Space Name *
                    </label>
                    <input
                      id="hub-biz"
                      required
                      value={form.businessName}
                      onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="hub-contact" className="block text-xs font-semibold text-[#18231D] mb-1">
                      Contact Name *
                    </label>
                    <input
                      id="hub-contact"
                      required
                      value={form.contactName}
                      onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="hub-email" className="block text-xs font-semibold text-[#18231D] mb-1">
                      Email Address *
                    </label>
                    <input
                      id="hub-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="hub-phone" className="block text-xs font-semibold text-[#18231D] mb-1">
                      Phone Number *
                    </label>
                    <input
                      id="hub-phone"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="080..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="hub-state" className="block text-xs font-semibold text-[#18231D] mb-1">
                      State *
                    </label>
                    <input
                      id="hub-state"
                      required
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="hub-city" className="block text-xs font-semibold text-[#18231D] mb-1">
                      City / Area *
                    </label>
                    <input
                      id="hub-city"
                      required
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="hub-addr" className="block text-xs font-semibold text-[#18231D] mb-1">
                    Full Street Address *
                  </label>
                  <input
                    id="hub-addr"
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="hub-cap" className="block text-xs font-semibold text-[#18231D] mb-1">
                    Approximate Storage Capacity
                  </label>
                  <input
                    id="hub-cap"
                    value={form.storageCapacity}
                    onChange={(e) => setForm({ ...form, storageCapacity: e.target.value })}
                    placeholder="e.g. Dry room for 80 bags, covered loading area"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="hub-notes" className="block text-xs font-semibold text-[#18231D] mb-1">
                    Additional Notes
                  </label>
                  <textarea
                    id="hub-notes"
                    rows={3}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm"
                  />
                </div>
                {error && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting || signingIn}
                  className="w-full py-3 px-6 rounded-full bg-[#123B2A] text-white text-sm font-bold hover:bg-[#2F8F4E] disabled:opacity-60 cursor-pointer"
                >
                  {!user
                    ? signingIn
                      ? 'Signing in…'
                      : 'Sign in with Google to Apply'
                    : submitting
                      ? 'Submitting…'
                      : 'Submit Hub Application'}
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
              <MapPin className="w-5 h-5 text-[#2F8F4E] mb-3" />
              <h3 className="text-base font-bold text-[#123B2A] mb-2">What a Hub Operator Does</h3>
              <ul className="space-y-2 text-sm text-[#52635A] leading-relaxed">
                <li>Confirms incoming bulk deliveries against expected counts</li>
                <li>Logs damaged or missing units immediately</li>
                <li>Verifies customer collection codes at pickup</li>
                <li>Maintains clean, dry temporary holding space</li>
              </ul>
            </div>
            <div className="bg-[#EEF0CE] border border-[#DCE0B2] rounded-2xl p-6">
              <p className="text-xs font-semibold text-[#123B2A] mb-1">Already applied?</p>
              <p className="text-sm text-[#3D4E44] mb-4">
                Check your review status and assigned deliveries inside the Hub Portal.
              </p>
              <button
                type="button"
                onClick={() => navigate('/hub')}
                className="text-sm font-bold text-[#123B2A] hover:text-[#2F8F4E] inline-flex items-center gap-1.5 cursor-pointer"
              >
                Open Collection Hub Portal
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="bg-[#F8F5EA] py-12 min-h-[75vh]">
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <p className="text-xs font-semibold text-[#2F8F4E] mb-2">About BUY N BULK</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#123B2A] mb-4">
            Buy together. Pay less. Waste nothing.
          </h1>
          <p className="text-base text-[#52635A] leading-relaxed">
            BUY N BULK is an agritech and group-buying platform initiative built for Nigeria. Our goal is to connect farmers and agricultural suppliers with organised consumer demand—helping households lower food costs while reducing post-harvest losses through structured neighbourhood hub distribution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-7">
            <h2 className="text-xl font-bold text-[#123B2A] mb-2">Honest Operational Status</h2>
            <p className="text-sm text-[#52635A] leading-relaxed">
              This platform is currently in its demonstration and testing stage. We do not claim active customer counts, revenue totals, verified supplier rosters, or live operational hubs until each partner and agreement has been formally verified.
            </p>
          </div>
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-7">
            <h2 className="text-xl font-bold text-[#123B2A] mb-2">Design Principles</h2>
            <ul className="space-y-2 text-sm text-[#52635A]">
              <li>Transparent bulk pricing and visible refund policies</li>
              <li>Human-reviewed supplier and hub approvals</li>
              <li>Security-first role separation and auditability</li>
              <li>Mobile-ready performance for everyday Android phones</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { user, profile, signInWithGoogle, signingIn } = useAuth();
  const [form, setForm] = useState({
    name: profile?.displayName || '',
    email: profile?.email || '',
    category: 'general',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'support_tickets'), {
        userId: user.uid,
        name: (form.name || profile?.displayName || user.displayName || 'User').trim().slice(0, 120),
        email: (form.email || user.email || '').trim().slice(0, 200),
        category: form.category,
        subject: form.subject.trim().slice(0, 160),
        message: form.message.trim().slice(0, 2000),
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setDone(true);
    } catch (err) {
      setError('Unable to submit inquiry. Ensure all fields meet minimum length.');
      handleFirestoreError(err, OperationType.CREATE, 'support_tickets');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F5EA] py-12 min-h-[75vh]">
      <div className="max-w-[780px] mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-[#123B2A] mb-2">Contact Us</h1>
        <p className="text-sm sm:text-base text-[#52635A] mb-8">
          Questions about pilot partnerships, farm supply, collection hubs, or complaints? Submit a tracked support ticket below.
        </p>

        <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6 sm:p-8">
          {done ? (
            <div className="text-center py-6">
              <CheckCircle2 className="w-10 h-10 text-[#2F8F4E] mx-auto mb-3" />
              <h2 className="text-xl font-bold text-[#123B2A] mb-2">Message Recorded</h2>
              <p className="text-sm text-[#52635A]">
                Your support ticket has been saved with status <strong>Open</strong> for administrator review.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-semibold mb-1">Full Name *</label>
                  <input id="c-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="c-email" className="block text-xs font-semibold mb-1">Email *</label>
                  <input id="c-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-cat" className="block text-xs font-semibold mb-1">Category</label>
                  <select id="c-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                    <option value="general">General Inquiry</option>
                    <option value="supplier">Supplier Partnership</option>
                    <option value="hub">Collection Hub</option>
                    <option value="complaint">Complaint</option>
                    <option value="refund">Refund Question</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="c-subj" className="block text-xs font-semibold mb-1">Subject *</label>
                  <input id="c-subj" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
              </div>
              <div>
                <label htmlFor="c-msg" className="block text-xs font-semibold mb-1">Message *</label>
                <textarea id="c-msg" required minLength={5} rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
              </div>
              {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
              <button type="submit" disabled={submitting || signingIn} className="px-7 py-3 rounded-full bg-[#123B2A] text-white text-sm font-bold hover:bg-[#2F8F4E] disabled:opacity-60 cursor-pointer">
                {!user ? (signingIn ? 'Signing in…' : 'Sign in with Google to Send') : submitting ? 'Sending…' : 'Submit Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function FaqPage() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="bg-[#F8F5EA] py-12 min-h-[75vh]">
      <div className="max-w-[820px] mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold text-[#123B2A] mb-2">Frequently Asked Questions</h1>
        <p className="text-sm sm:text-base text-[#52635A] mb-8">
          Clear answers about group buying, demo status, payments, suppliers, and collection hubs.
        </p>
        <div className="bg-white border border-[#E6E1D3] rounded-2xl divide-y divide-[#E6E1D3] px-6">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = open === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left text-base font-semibold text-[#18231D] hover:text-[#2F8F4E] cursor-pointer"
                >
                  <span>{item.question}</span>
                  <ChevronDown className={`w-5 h-5 shrink-0 text-[#52635A] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && <p className="pb-5 text-sm text-[#52635A] leading-relaxed">{item.answer}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="bg-[#F8F5EA] py-12 min-h-[75vh]">
      <div className="max-w-[820px] mx-auto px-4 sm:px-6 lg:px-8 bg-white border border-[#E6E1D3] rounded-2xl p-8 space-y-5 text-sm text-[#52635A] leading-relaxed">
        <h1 className="text-3xl font-extrabold text-[#123B2A]">Privacy Policy</h1>
        <p className="text-xs text-amber-800 font-semibold">Draft policy for demonstration and pilot review</p>
        <p>BUY N BULK respects your personal data. Profile information such as name, email, phone number, and delivery address is stored in isolated private records accessible only to the account owner and authorised platform administrators.</p>
        <h2 className="text-lg font-bold text-[#123B2A]">Information We Collect</h2>
        <p>Authentication identity from Google Sign-In, optional contact details you enter in your profile, order reservations, supplier applications, collection hub applications, and support tickets.</p>
        <h2 className="text-lg font-bold text-[#123B2A]">Payment Security</h2>
        <p>BUY N BULK does not collect, process, or store raw payment card numbers. Live payment processing will occur only through a licensed Nigerian payment gateway once configured and reviewed.</p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="bg-[#F8F5EA] py-12 min-h-[75vh]">
      <div className="max-w-[820px] mx-auto px-4 sm:px-6 lg:px-8 bg-white border border-[#E6E1D3] rounded-2xl p-8 space-y-5 text-sm text-[#52635A] leading-relaxed">
        <h1 className="text-3xl font-extrabold text-[#123B2A]">Terms and Conditions</h1>
        <p className="text-xs text-amber-800 font-semibold">Draft terms for demonstration and pilot review</p>
        <p>This version of BUY N BULK is provided for demonstration and controlled workflow testing. Sample products, pricing, suppliers, orders, and hub locations marked DEMO DATA do not represent live commercial offers or binding purchase contracts.</p>
        <h2 className="text-lg font-bold text-[#123B2A]">Verification & Approvals</h2>
        <p>Supplier accounts, produce listings, and collection hub applications begin in Pending status and do not carry verified or operational status until approved by platform administrators.</p>
        <h2 className="text-lg font-bold text-[#123B2A]">Refund & Escrow Notice</h2>
        <p>BUY N BULK does not operate or advertise escrow services unless a legally reviewed and compliant escrow arrangement is established. Applicable refund terms are presented prior to confirming any group buy participation.</p>
      </div>
    </div>
  );
}

export function BrandKitPage() {
  const palette = [
    { name: 'Forest Green', hex: '#123B2A', text: 'text-white' },
    { name: 'Leaf Green', hex: '#2F8F4E', text: 'text-white' },
    { name: 'Harvest Gold', hex: '#F4B400', text: 'text-[#123B2A]' },
    { name: 'Warm Cream', hex: '#F8F5EA', text: 'text-[#18231D]' },
    { name: 'Ink', hex: '#18231D', text: 'text-white' },
    { name: 'White', hex: '#FFFFFF', text: 'text-[#18231D]' },
  ];

  return (
    <div className="bg-[#F8F5EA] py-12 min-h-[75vh]">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <p className="text-xs font-semibold text-[#2F8F4E] mb-2">Brand Identity System</p>
          <h1 className="text-3xl font-extrabold text-[#123B2A] mb-2">BUY N BULK Visual Identity</h1>
          <p className="text-sm text-[#52635A]">Scalable vector logos, colour tokens, and typography guidelines.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-10 flex flex-col items-center justify-center gap-3">
            <BrandLogo variant="light-bg" showTagline size="lg" />
            <span className="text-xs text-[#6B7A72] mt-4">Primary horizontal · Light background</span>
          </div>
          <div className="bg-[#123B2A] rounded-2xl p-10 flex flex-col items-center justify-center gap-3">
            <BrandLogo variant="dark-bg" showTagline size="lg" />
            <span className="text-xs text-white/70 mt-4">Primary horizontal · Dark background</span>
          </div>
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-10 flex flex-col items-center justify-center gap-3">
            <BrandLogo variant="monochrome-dark" size="md" />
            <span className="text-xs text-[#6B7A72] mt-4">Monochrome dark</span>
          </div>
          <div className="bg-[#18231D] rounded-2xl p-10 flex flex-col items-center justify-center gap-3">
            <BrandLogo variant="monochrome-light" size="md" />
            <span className="text-xs text-white/70 mt-4">Monochrome light</span>
          </div>
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-10 flex flex-col items-center justify-center gap-3">
            <BrandLogo variant="icon-only" size="lg" />
            <span className="text-xs text-[#6B7A72] mt-2">Compact brand icon</span>
          </div>
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-10 flex flex-col items-center justify-center gap-3">
            <img src="/favicon.svg" alt="BUY N BULK favicon" className="w-16 h-16" />
            <span className="text-xs text-[#6B7A72] mt-2">Vector Favicon (/favicon.svg)</span>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-[#123B2A] mb-4">Brand Colour Palette</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {palette.map((c) => (
              <div key={c.hex} className="rounded-xl overflow-hidden border border-[#E6E1D3]">
                <div className={`h-24 p-3 flex items-end ${c.text}`} style={{ backgroundColor: c.hex }}>
                  <span className="text-xs font-mono font-semibold">{c.hex}</span>
                </div>
                <div className="bg-white p-2.5 text-xs font-semibold text-[#18231D]">{c.name}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
