import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileCheck2,
  LayoutDashboard,
  PackagePlus,
  ShieldAlert,
  Store,
} from 'lucide-react';
import {
  addDoc,
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { SignInGate } from '../components/SignInGate';
import { formatNgn } from '../data/demoData';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { ProductRecord, SupplierRecord, SupplierVerificationRecord } from '../types';

type Tab = 'overview' | 'register' | 'verification' | 'products';

export function SupplierPortal() {
  const { user, profile, authReady } = useAuth();
  const [tab, setTab] = useState<Tab>('overview');
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [verifications, setVerifications] = useState<SupplierVerificationRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [supForm, setSupForm] = useState({
    businessName: '',
    contactName: profile?.displayName || '',
    businessType: 'farm' as SupplierRecord['businessType'],
    state: 'Benue',
    city: '',
    description: '',
  });

  const [verForm, setVerForm] = useState({
    supplierId: '',
    registrationNumber: '',
    idType: 'NIN / CAC Registration',
    farmLocation: '',
    notes: '',
  });

  const [prodForm, setProdForm] = useState({
    supplierId: '',
    title: '',
    category: 'Rice',
    unitLabel: '50kg bag',
    expectedPriceNgn: '',
    marketPriceNgn: '',
    availableQty: '',
    originState: 'Benue',
    description: '',
  });

  const loadSupplierData = useCallback(async () => {
    if (!user) return;
    try {
      const [supSnap, verSnap, prodSnap] = await Promise.all([
        getDocs(query(collection(db, 'suppliers'), where('ownerId', '==', user.uid), limit(20))),
        getDocs(
          query(
            collection(db, 'supplier_verifications'),
            where('ownerId', '==', user.uid),
            limit(20)
          )
        ),
        getDocs(query(collection(db, 'products'), where('ownerId', '==', user.uid), limit(50))),
      ]);
      const sups = supSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SupplierRecord, 'id'>),
      }));
      setSuppliers(sups);
      setVerifications(
        verSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SupplierVerificationRecord, 'id'>),
        }))
      );
      setProducts(
        prodSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ProductRecord, 'id'>),
        }))
      );
      if (sups.length > 0 && !verForm.supplierId) {
        setVerForm((p) => ({ ...p, supplierId: sups[0].id }));
        setProdForm((p) => ({ ...p, supplierId: sups[0].id }));
      }
    } catch (error) {
      console.error('Supplier portal load error:', error);
    }
  }, [user, verForm.supplierId]);

  useEffect(() => {
    if (authReady && user) {
      void loadSupplierData();
    }
  }, [authReady, user, loadSupplierData]);

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto p-10">
        <div className="h-64 bg-white border border-[#E6E1D3] rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <SignInGate
        title="Supplier Portal Sign-In"
        description="Sign in with Google to register your farm or agricultural business, submit verification documents, and list produce for review."
        icon="shield"
      />
    );
  }

  const handleRegisterSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    try {
      await addDoc(collection(db, 'suppliers'), {
        ownerId: user.uid,
        businessName: supForm.businessName.trim().slice(0, 140),
        contactName: (supForm.contactName || user.displayName || 'Supplier').trim().slice(0, 120),
        businessType: supForm.businessType,
        state: supForm.state.trim().slice(0, 64),
        city: supForm.city.trim().slice(0, 80),
        description: supForm.description.trim().slice(0, 1000),
        verificationStatus: 'pending',
        isDemoData: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFeedback('Supplier profile created with status Pending. Administrator review is required.');
      setSupForm({ ...supForm, businessName: '', city: '', description: '' });
      await loadSupplierData();
      setTab('overview');
    } catch (error) {
      setErrorMsg('Unable to register supplier profile. Check all required fields.');
      handleFirestoreError(error, OperationType.CREATE, 'suppliers');
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (!verForm.supplierId) {
      setErrorMsg('Please register a supplier profile first.');
      return;
    }
    try {
      await addDoc(collection(db, 'supplier_verifications'), {
        supplierId: verForm.supplierId,
        ownerId: user.uid,
        registrationNumber: verForm.registrationNumber.trim().slice(0, 100),
        idType: verForm.idType.trim().slice(0, 80),
        farmLocation: verForm.farmLocation.trim().slice(0, 240),
        notes: verForm.notes.trim().slice(0, 1000),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFeedback('Verification submission recorded as Pending review.');
      setVerForm({ ...verForm, registrationNumber: '', farmLocation: '', notes: '' });
      await loadSupplierData();
    } catch (error) {
      setErrorMsg('Unable to submit verification details.');
      handleFirestoreError(error, OperationType.CREATE, 'supplier_verifications');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    const chosen = suppliers.find((s) => s.id === prodForm.supplierId) || suppliers[0];
    if (!chosen) {
      setErrorMsg('Please register a supplier profile before adding products.');
      return;
    }
    try {
      const price = Number(prodForm.expectedPriceNgn);
      const market = prodForm.marketPriceNgn ? Number(prodForm.marketPriceNgn) : 0;
      const qty = Number(prodForm.availableQty);
      if (!(price > 0) || qty < 0) {
        setErrorMsg('Enter valid numeric price and quantity values.');
        return;
      }
      await addDoc(collection(db, 'products'), {
        supplierId: chosen.id,
        ownerId: user.uid,
        supplierName: chosen.businessName,
        title: prodForm.title.trim().slice(0, 140),
        category: prodForm.category,
        unitLabel: prodForm.unitLabel.trim().slice(0, 64),
        description: prodForm.description.trim().slice(0, 1200),
        expectedPriceNgn: price,
        marketPriceNgn: market,
        availableQty: qty,
        originState: prodForm.originState.trim().slice(0, 64),
        imageUrl: '/assets/images/produce_rice.jpg',
        approvalStatus: 'pending',
        isDemoData: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFeedback('Produce listing submitted with approvalStatus: pending.');
      setProdForm({
        ...prodForm,
        title: '',
        expectedPriceNgn: '',
        marketPriceNgn: '',
        availableQty: '',
        description: '',
      });
      await loadSupplierData();
    } catch (error) {
      setErrorMsg('Unable to submit produce listing.');
      handleFirestoreError(error, OperationType.CREATE, 'products');
    }
  };

  const activeSupplier = suppliers[0];

  return (
    <div className="bg-[#F8F5EA] min-h-[82vh]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3 bg-[#123B2A] text-white rounded-2xl p-5 space-y-1">
          <div className="pb-4 mb-4 border-b border-white/10">
            <p className="text-xs text-[#F4B400] font-semibold">Supplier Portal</p>
            <p className="font-bold text-base truncate mt-0.5">
              {activeSupplier?.businessName || 'New Supplier'}
            </p>
            <p className="text-xs text-white/70 mt-1">
              Status: {activeSupplier ? activeSupplier.verificationStatus : 'Not registered'}
            </p>
          </div>
          {[
            { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'register', label: 'Supplier Profile', icon: Store },
            { id: 'verification', label: 'Verification', icon: FileCheck2 },
            { id: 'products', label: 'My Products', icon: PackagePlus },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as Tab)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  tab === item.id ? 'bg-[#2F8F4E] text-white' : 'text-white/80 hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="lg:col-span-9 space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              Suppliers are never automatically marked as verified. Every business profile and produce listing starts as <strong>Pending</strong> until reviewed by an administrator.
            </p>
          </div>

          {feedback && (
            <div className="bg-[#E8F5EC] border border-[#2F8F4E]/30 rounded-xl px-4 py-3 text-sm text-[#123B2A] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2F8F4E]" />
              <span>{feedback}</span>
            </div>
          )}
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-800">
              {errorMsg}
            </div>
          )}

          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
                <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
                  <p className="text-xs text-[#6B7A72] mb-1">Profile Status</p>
                  <p className="text-lg font-extrabold text-[#123B2A] capitalize">
                    {activeSupplier ? activeSupplier.verificationStatus.replace(/_/g, ' ') : 'Unregistered'}
                  </p>
                </div>
                <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
                  <p className="text-xs text-[#6B7A72] mb-1">Submitted Products</p>
                  <p className="text-2xl font-extrabold text-[#123B2A]">{products.length}</p>
                </div>
                <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
                  <p className="text-xs text-[#6B7A72] mb-1">Pending Reviews</p>
                  <p className="text-2xl font-extrabold text-amber-700">
                    {products.filter((p) => p.approvalStatus === 'pending').length +
                      verifications.filter((v) => v.status === 'pending').length}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-[#123B2A]">My Produce Listings</h2>
                  <button
                    type="button"
                    onClick={() => setTab('products')}
                    className="px-4 py-2 rounded-full bg-[#123B2A] text-white text-xs font-semibold hover:bg-[#2F8F4E] cursor-pointer"
                  >
                    Add Product
                  </button>
                </div>
                {products.length === 0 ? (
                  <p className="text-sm text-[#52635A]">
                    No produce listings submitted yet. Register your supplier profile first, then add your harvest items.
                  </p>
                ) : (
                  <div className="divide-y divide-[#ECE8DA]">
                    {products.map((p) => (
                      <div key={p.id} className="py-3 flex items-center justify-between gap-4 text-sm tabular-nums">
                        <div>
                          <p className="font-semibold text-[#18231D]">{p.title}</p>
                          <p className="text-xs text-[#52635A]">
                            {p.category} · {p.unitLabel} · {p.availableQty} available
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-[#123B2A]">{formatNgn(p.expectedPriceNgn)}</p>
                          <p className="text-xs text-amber-800 capitalize">{p.approvalStatus}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegisterSupplier} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-bold text-[#123B2A]">Register Supplier Profile</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="s-biz" className="block text-xs font-semibold mb-1">Business / Farm Name *</label>
                  <input id="s-biz" required value={supForm.businessName} onChange={(e) => setSupForm({ ...supForm, businessName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="s-contact" className="block text-xs font-semibold mb-1">Contact Name *</label>
                  <input id="s-contact" required value={supForm.contactName} onChange={(e) => setSupForm({ ...supForm, contactName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="s-type" className="block text-xs font-semibold mb-1">Business Type</label>
                  <select id="s-type" value={supForm.businessType} onChange={(e) => setSupForm({ ...supForm, businessType: e.target.value as SupplierRecord['businessType'] })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                    <option value="farm">Farm</option>
                    <option value="cooperative">Cooperative</option>
                    <option value="aggregator">Aggregator</option>
                    <option value="processor">Processor</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="s-state" className="block text-xs font-semibold mb-1">State *</label>
                  <input id="s-state" required value={supForm.state} onChange={(e) => setSupForm({ ...supForm, state: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
              </div>
              <div>
                <label htmlFor="s-city" className="block text-xs font-semibold mb-1">City / LGA *</label>
                <input id="s-city" required value={supForm.city} onChange={(e) => setSupForm({ ...supForm, city: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
              </div>
              <div>
                <label htmlFor="s-desc" className="block text-xs font-semibold mb-1">Produce Focus & Description</label>
                <textarea id="s-desc" rows={3} value={supForm.description} onChange={(e) => setSupForm({ ...supForm, description: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
              </div>
              <button type="submit" className="px-6 py-2.5 rounded-full bg-[#123B2A] text-white text-sm font-bold hover:bg-[#2F8F4E] cursor-pointer">
                Submit Supplier Profile
              </button>
            </form>
          )}

          {tab === 'verification' && (
            <div className="space-y-6">
              <form onSubmit={handleSubmitVerification} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
                <h2 className="text-xl font-bold text-[#123B2A]">Submit Verification Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="v-sup" className="block text-xs font-semibold mb-1">Supplier Profile *</label>
                    <select id="v-sup" required value={verForm.supplierId} onChange={(e) => setVerForm({ ...verForm, supplierId: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                      <option value="">Select profile…</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>{s.businessName}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="v-reg" className="block text-xs font-semibold mb-1">CAC / Cooperative Ref (Optional)</label>
                    <input id="v-reg" value={verForm.registrationNumber} onChange={(e) => setVerForm({ ...verForm, registrationNumber: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                  </div>
                </div>
                <div>
                  <label htmlFor="v-loc" className="block text-xs font-semibold mb-1">Farm / Warehouse Location *</label>
                  <input id="v-loc" required value={verForm.farmLocation} onChange={(e) => setVerForm({ ...verForm, farmLocation: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="v-notes" className="block text-xs font-semibold mb-1">Verification Notes</label>
                  <textarea id="v-notes" rows={3} value={verForm.notes} onChange={(e) => setVerForm({ ...verForm, notes: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <button type="submit" className="px-6 py-2.5 rounded-full bg-[#123B2A] text-white text-sm font-bold hover:bg-[#2F8F4E] cursor-pointer">
                  Submit for Review
                </button>
              </form>
              {verifications.length > 0 && (
                <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
                  <h3 className="text-base font-bold text-[#123B2A] mb-3">Submission History</h3>
                  <div className="divide-y divide-[#ECE8DA]">
                    {verifications.map((v) => (
                      <div key={v.id} className="py-3 flex justify-between text-sm">
                        <span>{v.farmLocation}</span>
                        <span className="text-xs font-semibold text-amber-800 capitalize">{v.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'products' && (
            <form onSubmit={handleCreateProduct} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-bold text-[#123B2A]">Submit Produce Listing</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pr-title" className="block text-xs font-semibold mb-1">Product Title *</label>
                  <input id="pr-title" required value={prodForm.title} onChange={(e) => setProdForm({ ...prodForm, title: e.target.value })} placeholder="e.g. Local Parboiled Rice (50kg)" className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="pr-cat" className="block text-xs font-semibold mb-1">Category</label>
                  <select id="pr-cat" value={prodForm.category} onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                    <option>Rice</option>
                    <option>Beans</option>
                    <option>Garri</option>
                    <option>Yam</option>
                    <option>Fresh Produce</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pr-price" className="block text-xs font-semibold mb-1">Expected Unit Price (₦) *</label>
                  <input id="pr-price" type="number" min="1" required value={prodForm.expectedPriceNgn} onChange={(e) => setProdForm({ ...prodForm, expectedPriceNgn: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="pr-qty" className="block text-xs font-semibold mb-1">Available Quantity *</label>
                  <input id="pr-qty" type="number" min="0" required value={prodForm.availableQty} onChange={(e) => setProdForm({ ...prodForm, availableQty: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="pr-unit" className="block text-xs font-semibold mb-1">Unit Label *</label>
                  <input id="pr-unit" required value={prodForm.unitLabel} onChange={(e) => setProdForm({ ...prodForm, unitLabel: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="pr-origin" className="block text-xs font-semibold mb-1">Origin State</label>
                  <input id="pr-origin" value={prodForm.originState} onChange={(e) => setProdForm({ ...prodForm, originState: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
              </div>
              <div>
                <label htmlFor="pr-desc" className="block text-xs font-semibold mb-1">Description</label>
                <textarea id="pr-desc" rows={3} value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
              </div>
              <button type="submit" className="px-6 py-2.5 rounded-full bg-[#123B2A] text-white text-sm font-bold hover:bg-[#2F8F4E] cursor-pointer">
                Submit Listing for Review
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
