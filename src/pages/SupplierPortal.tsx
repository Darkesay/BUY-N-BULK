import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  LayoutDashboard,
  PackagePlus,
  Pencil,
  ReceiptText,
  RefreshCw,
  ShieldAlert,
  Store,
  Truck,
} from 'lucide-react';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { SignInGate } from '../components/SignInGate';
import { formatNgn } from '../data/demoData';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  NotificationRecord,
  ProcurementRequestRecord,
  ProcurementStatus,
  ProductRecord,
  SupplierRecord,
  SupplierVerificationRecord,
} from '../types';

type Tab = 'overview' | 'register' | 'verification' | 'products' | 'procurement' | 'transactions' | 'notifications';

export function SupplierPortal() {
  const { user, profile, authReady } = useAuth();
  const [tab, setTab] = useState<Tab>('overview');
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [verifications, setVerifications] = useState<SupplierVerificationRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [procurements, setProcurements] = useState<ProcurementRequestRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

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
    setLoading(true);
    try {
      const [supSnap, verSnap, prodSnap, procSnap, notifSnap] = await Promise.all([
        getDocs(query(collection(db, 'suppliers'), where('ownerId', '==', user.uid), limit(20))),
        getDocs(query(collection(db, 'supplier_verifications'), where('ownerId', '==', user.uid), limit(20))),
        getDocs(query(collection(db, 'products'), where('ownerId', '==', user.uid), limit(50))),
        getDocs(query(collection(db, 'procurement_requests'), where('supplierOwnerId', '==', user.uid), limit(50))),
        getDocs(query(collection(db, 'notifications'), where('recipientId', '==', user.uid), limit(40))),
      ]);
      const sups = supSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupplierRecord, 'id'>) }));
      setSuppliers(sups);
      setVerifications(verSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupplierVerificationRecord, 'id'>) })));
      setProducts(prodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) })));
      setProcurements(procSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProcurementRequestRecord, 'id'>) })));
      setNotifications(notifSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationRecord, 'id'>) })));
      if (sups.length > 0 && !verForm.supplierId) {
        setVerForm((p) => ({ ...p, supplierId: sups[0].id }));
        setProdForm((p) => ({ ...p, supplierId: sups[0].id }));
      }
    } catch (error) {
      console.error('Supplier portal load error:', error);
    } finally {
      setLoading(false);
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
        description="Sign in with Google to register your farm or agricultural business, submit verification documents, list produce, and track procurement requests."
        icon="shield"
      />
    );
  }

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    try {
      if (editingSupplierId) {
        await updateDoc(doc(db, 'suppliers', editingSupplierId), {
          businessName: supForm.businessName.trim().slice(0, 140),
          contactName: supForm.contactName.trim().slice(0, 120),
          businessType: supForm.businessType,
          state: supForm.state.trim().slice(0, 64),
          city: supForm.city.trim().slice(0, 80),
          description: supForm.description.trim().slice(0, 1000),
          updatedAt: serverTimestamp(),
        });
        setFeedback('Supplier profile updated.');
        setEditingSupplierId(null);
      } else {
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
      }
      setSupForm({ ...supForm, businessName: '', city: '', description: '' });
      await loadSupplierData();
      setTab('overview');
    } catch (error) {
      setErrorMsg('Unable to save supplier profile. Check all required fields.');
      handleFirestoreError(error, editingSupplierId ? OperationType.UPDATE : OperationType.CREATE, 'suppliers');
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

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    const chosen = suppliers.find((s) => s.id === prodForm.supplierId) || suppliers[0];
    if (!chosen) {
      setErrorMsg('Please register a supplier profile before adding products.');
      return;
    }
    const price = Number(prodForm.expectedPriceNgn);
    const market = prodForm.marketPriceNgn ? Number(prodForm.marketPriceNgn) : 0;
    const qty = Number(prodForm.availableQty);
    if (!(price > 0) || qty < 0) {
      setErrorMsg('Enter valid numeric price and quantity values.');
      return;
    }
    try {
      if (editingProductId) {
        await updateDoc(doc(db, 'products', editingProductId), {
          title: prodForm.title.trim().slice(0, 140),
          category: prodForm.category,
          unitLabel: prodForm.unitLabel.trim().slice(0, 64),
          description: prodForm.description.trim().slice(0, 1200),
          expectedPriceNgn: price,
          marketPriceNgn: market,
          availableQty: qty,
          originState: prodForm.originState.trim().slice(0, 64),
          updatedAt: serverTimestamp(),
        });
        setFeedback('Produce listing updated.');
        setEditingProductId(null);
      } else {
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
          imageUrl:
            prodForm.category === 'Beans'
              ? '/assets/images/produce_beans.jpg'
              : prodForm.category === 'Garri'
                ? '/assets/images/produce_garri.jpg'
                : prodForm.category === 'Yam'
                  ? '/assets/images/produce_yam.jpg'
                  : prodForm.category === 'Fresh Produce'
                    ? '/assets/images/fresh_veggies.jpg'
                    : '/assets/images/produce_rice.jpg',
          approvalStatus: 'pending',
          isDemoData: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setFeedback('Produce listing submitted with approvalStatus: pending.');
      }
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
      setErrorMsg('Unable to save produce listing.');
      handleFirestoreError(error, editingProductId ? OperationType.UPDATE : OperationType.CREATE, 'products');
    }
  };

  const handleProcurementStatus = async (reqItem: ProcurementRequestRecord, nextStatus: ProcurementStatus) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      await updateDoc(doc(db, 'procurement_requests', reqItem.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setFeedback(`Procurement request for ${reqItem.productTitle} marked ${nextStatus}.`);
      await loadSupplierData();
    } catch (error) {
      setErrorMsg('Unable to update fulfilment status.');
      handleFirestoreError(error, OperationType.UPDATE, `procurement_requests/${reqItem.id}`);
    }
  };

  const handleMarkNotifRead = async (notif: NotificationRecord) => {
    try {
      await updateDoc(doc(db, 'notifications', notif.id), { read: true });
      setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${notif.id}`);
    }
  };

  const startEditSupplier = (s: SupplierRecord) => {
    setEditingSupplierId(s.id);
    setSupForm({
      businessName: s.businessName,
      contactName: s.contactName,
      businessType: s.businessType,
      state: s.state,
      city: s.city,
      description: s.description || '',
    });
    setTab('register');
  };

  const startEditProduct = (p: ProductRecord) => {
    setEditingProductId(p.id);
    setProdForm({
      supplierId: p.supplierId,
      title: p.title,
      category: p.category,
      unitLabel: p.unitLabel,
      expectedPriceNgn: String(p.expectedPriceNgn),
      marketPriceNgn: String(p.marketPriceNgn || ''),
      availableQty: String(p.availableQty),
      originState: p.originState || '',
      description: p.description || '',
    });
    setTab('products');
  };

  const activeSupplier = suppliers[0];
  const confirmedOrders = procurements.filter((p) =>
    ['accepted', 'dispatched', 'delivered'].includes(p.status)
  );
  const recordedValue = confirmedOrders.reduce(
    (sum, p) => sum + p.offeredUnitPriceNgn * p.quantityRequested,
    0
  );
  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'register', label: 'Profile', icon: Store },
    { id: 'verification', label: 'Verification', icon: FileCheck2 },
    { id: 'products', label: `Products (${products.length})`, icon: PackagePlus },
    { id: 'procurement', label: `Procurement (${procurements.length})`, icon: ClipboardList },
    { id: 'transactions', label: 'Transactions', icon: ReceiptText },
    { id: 'notifications', label: `Alerts (${unreadCount})`, icon: Bell },
  ];

  return (
    <div className="bg-[#F8F5EA] min-h-[82vh]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3 bg-[#123B2A] text-white rounded-2xl p-5">
          <div className="pb-4 mb-4 border-b border-white/10">
            <p className="text-xs text-[#F4B400] font-semibold">Supplier Portal</p>
            <p className="font-bold text-base truncate mt-0.5">
              {activeSupplier?.businessName || 'New Supplier'}
            </p>
            <p className="text-xs text-white/70 mt-1 capitalize">
              Status: {activeSupplier ? activeSupplier.verificationStatus.replace(/_/g, ' ') : 'Not registered'}
            </p>
          </div>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === item.id ? 'bg-[#2F8F4E] text-white' : 'text-white/80 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123B2A]">Supplier Workspace</h1>
            <button
              type="button"
              onClick={() => void loadSupplierData()}
              className="inline-flex items-center gap-1.5 self-start px-3.5 py-2 rounded-lg bg-white border border-[#E2DDD0] text-xs font-semibold text-[#123B2A] hover:bg-[#ECE8DA] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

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
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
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
                <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
                  <p className="text-xs text-[#6B7A72] mb-1">Confirmed Supply</p>
                  <p className="text-2xl font-extrabold text-[#2F8F4E]">{confirmedOrders.length}</p>
                </div>
              </div>

              {activeSupplier && (
                <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#6B7A72] mb-0.5">Active Supplier Profile</p>
                    <h2 className="text-lg font-bold text-[#123B2A]">{activeSupplier.businessName}</h2>
                    <p className="text-xs text-[#52635A] capitalize">
                      {activeSupplier.businessType} · {activeSupplier.city}, {activeSupplier.state}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startEditSupplier(activeSupplier)}
                    className="inline-flex items-center gap-1.5 self-start px-4 py-2 rounded-lg border border-[#D4CEBE] text-xs font-semibold text-[#123B2A] hover:bg-[#F8F5EA] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit Profile
                  </button>
                </div>
              )}

              <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-[#123B2A]">My Produce Listings</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProductId(null);
                      setTab('products');
                    }}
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
                      <div key={p.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm tabular-nums">
                        <div className="flex items-center gap-3">
                          {p.imageUrl && (
                            <img src={p.imageUrl} alt={p.title} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                          )}
                          <div>
                            <p className="font-semibold text-[#18231D]">{p.title}</p>
                            <p className="text-xs text-[#52635A]">
                              {p.category} · {p.unitLabel} · {p.availableQty} available
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="font-bold text-[#123B2A]">{formatNgn(p.expectedPriceNgn)}</p>
                            <p className="text-xs text-amber-800 capitalize">{p.approvalStatus}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => startEditProduct(p)}
                            className="text-xs font-semibold text-[#123B2A] hover:text-[#2F8F4E] cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'register' && (
            <form onSubmit={handleSaveSupplier} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#123B2A]">
                  {editingSupplierId ? 'Edit Supplier Profile' : 'Register Supplier Profile'}
                </h2>
                {editingSupplierId && (
                  <button
                    type="button"
                    onClick={() => setEditingSupplierId(null)}
                    className="text-xs font-semibold text-[#52635A] hover:underline cursor-pointer"
                  >
                    Cancel edit
                  </button>
                )}
              </div>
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
                {editingSupplierId ? 'Save Changes' : 'Submit Supplier Profile'}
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
                      <div key={v.id} className="py-3 flex justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-[#18231D]">{v.farmLocation}</p>
                          {v.reviewNotes && <p className="text-xs text-[#52635A] mt-0.5">Note: {v.reviewNotes}</p>}
                        </div>
                        <span className="text-xs font-semibold text-amber-800 capitalize shrink-0">{v.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'products' && (
            <form onSubmit={handleSaveProduct} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#123B2A]">
                  {editingProductId ? 'Edit Produce Listing' : 'Submit Produce Listing'}
                </h2>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={() => setEditingProductId(null)}
                    className="text-xs font-semibold text-[#52635A] hover:underline cursor-pointer"
                  >
                    Cancel edit
                  </button>
                )}
              </div>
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
                {editingProductId ? 'Save Listing Changes' : 'Submit Listing for Review'}
              </button>
            </form>
          )}

          {tab === 'procurement' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#2F8F4E]" />
                <h2 className="text-lg font-bold text-[#123B2A]">Procurement Requests & Fulfilment</h2>
              </div>
              {procurements.length === 0 ? (
                <p className="text-sm text-[#52635A] py-6 text-center">
                  No procurement requests have been assigned to your supplier account yet. Once an administrator issues a sourcing request, it will appear here.
                </p>
              ) : (
                <div className="divide-y divide-[#ECE8DA]">
                  {procurements.map((pr) => (
                    <div key={pr.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm tabular-nums">
                      <div>
                        <p className="font-bold text-[#123B2A]">
                          {pr.productTitle} {pr.isDemoData && <span className="text-[11px] text-amber-800 ml-1">DEMO DATA</span>}
                        </p>
                        <p className="text-xs text-[#52635A]">
                          {pr.quantityRequested} × {pr.unitLabel} @ {formatNgn(pr.offeredUnitPriceNgn)} · Hub: {pr.targetHubName} · Due: {pr.deliveryDueDate}
                        </p>
                        {pr.notes && <p className="text-xs text-[#6B7A72] mt-1">{pr.notes}</p>}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span className="text-xs font-semibold capitalize text-amber-800 mr-2">{pr.status}</span>
                        {pr.status === 'pending' && (
                          <>
                            <button type="button" onClick={() => void handleProcurementStatus(pr, 'accepted')} className="px-3 py-1.5 rounded-full bg-[#2F8F4E] text-white text-xs font-semibold cursor-pointer">
                              Accept
                            </button>
                            <button type="button" onClick={() => void handleProcurementStatus(pr, 'declined')} className="px-3 py-1.5 rounded-full border border-red-200 text-red-700 text-xs font-semibold cursor-pointer">
                              Decline
                            </button>
                          </>
                        )}
                        {pr.status === 'accepted' && (
                          <button type="button" onClick={() => void handleProcurementStatus(pr, 'dispatched')} className="px-3 py-1.5 rounded-full bg-[#123B2A] text-white text-xs font-semibold cursor-pointer">
                            Mark Dispatched
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'transactions' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[#123B2A]">Recorded Supply Transactions</h2>
                <p className="text-xs text-[#52635A] mt-0.5">
                  Computed strictly from your accepted, dispatched, and delivered procurement records. Live payouts remain disabled until payment provider setup.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#F8F5EA] border border-[#E6E1D3] tabular-nums">
                <p className="text-xs text-[#6B7A72]">Total Committed Supply Value</p>
                <p className="text-2xl font-extrabold text-[#123B2A]">{formatNgn(recordedValue)}</p>
              </div>
              {confirmedOrders.length === 0 ? (
                <p className="text-sm text-[#52635A]">No confirmed supply orders recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                      <tr>
                        <th className="text-left px-3 py-2">Produce</th>
                        <th className="text-right px-3 py-2">Qty</th>
                        <th className="text-right px-3 py-2">Total Value</th>
                        <th className="text-left px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE8DA] tabular-nums">
                      {confirmedOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="px-3 py-2.5 font-semibold">{o.productTitle}</td>
                          <td className="px-3 py-2.5 text-right">{o.quantityRequested}</td>
                          <td className="px-3 py-2.5 text-right font-semibold">{formatNgn(o.offeredUnitPriceNgn * o.quantityRequested)}</td>
                          <td className="px-3 py-2.5 text-xs capitalize">{o.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'notifications' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
              <h2 className="text-lg font-bold text-[#123B2A] mb-4">Supplier Notifications</h2>
              {notifications.length === 0 ? (
                <p className="text-sm text-[#52635A]">No supplier alerts yet.</p>
              ) : (
                <div className="divide-y divide-[#ECE8DA]">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-3.5 flex items-start justify-between gap-4">
                      <div>
                        <p className={`text-sm font-semibold ${n.read ? 'text-[#52635A]' : 'text-[#123B2A]'}`}>{n.title}</p>
                        <p className="text-xs text-[#52635A] mt-0.5">{n.message}</p>
                      </div>
                      {!n.read && (
                        <button type="button" onClick={() => void handleMarkNotifRead(n)} className="text-xs font-semibold text-[#2F8F4E] whitespace-nowrap cursor-pointer">
                          Mark read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
