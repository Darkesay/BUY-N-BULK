import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Database,
  FileText,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Package,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Users,
} from 'lucide-react';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { SignInGate } from '../components/SignInGate';
import { DEMO_CATEGORIES, DEMO_GROUP_BUYS, DEMO_HUBS, formatNgn } from '../data/demoData';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  AuditLogRecord,
  GroupBuy,
  HubApplicationRecord,
  OrderRecord,
  ProductRecord,
  RefundRecord,
  SupplierRecord,
  SupportTicketRecord,
  UserProfile,
} from '../types';

type AdminTab =
  | 'overview'
  | 'suppliers'
  | 'products'
  | 'group_buys'
  | 'orders'
  | 'hubs'
  | 'tickets'
  | 'refunds'
  | 'users'
  | 'audit'
  | 'settings';

export function AdminDashboard() {
  const { user, isAdmin, authReady } = useAuth();
  const { refreshCatalog } = useData();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [groupBuys, setGroupBuys] = useState<GroupBuy[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [hubApps, setHubApps] = useState<HubApplicationRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [settings, setSettings] = useState({
    demoModeEnabled: true,
    paymentsEnabled: false,
    productionOrderingEnabled: false,
  });

  const loadAll = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    try {
      const [pS, supS, prodS, gbS, ordS, haS, tS, rS, aS] = await Promise.all([
        getDocs(query(collection(db, 'profiles'), limit(50))),
        getDocs(query(collection(db, 'suppliers'), limit(50))),
        getDocs(query(collection(db, 'products'), limit(50))),
        getDocs(query(collection(db, 'group_buys'), limit(50))),
        getDocs(query(collection(db, 'orders'), limit(50))),
        getDocs(query(collection(db, 'hub_applications'), limit(50))),
        getDocs(query(collection(db, 'support_tickets'), limit(50))),
        getDocs(query(collection(db, 'refunds'), limit(50))),
        getDocs(query(collection(db, 'audit_logs'), limit(50))),
      ]);
      setProfiles(pS.docs.map((d) => d.data() as UserProfile));
      setSuppliers(supS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupplierRecord, 'id'>) })));
      setProducts(prodS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) })));
      setGroupBuys(gbS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GroupBuy, 'id'>) })));
      setOrders(ordS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })));
      setHubApps(haS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HubApplicationRecord, 'id'>) })));
      setTickets(tS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicketRecord, 'id'>) })));
      setRefunds(rS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RefundRecord, 'id'>) })));
      setAuditLogs(aS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) })));
    } catch (error) {
      console.error('Admin load error:', error);
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void loadAll();
    }
  }, [authReady, user, isAdmin, loadAll]);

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
        title="Administrator Sign-In"
        description="Sign in with an authorised administrator Google account to access verification queues, group purchases, orders, and audit logs."
        icon="shield"
      />
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto my-16 px-4 text-center">
        <div className="bg-white border border-[#E6E1D3] rounded-2xl p-8">
          <ShieldCheck className="w-10 h-10 text-red-700 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-[#123B2A] mb-2">Administrator Access Required</h1>
          <p className="text-sm text-[#52635A] leading-relaxed">
            Your signed-in account ({user.email}) does not currently hold administrator permissions. Access is enforced strictly by Firestore security rules.
          </p>
        </div>
      </div>
    );
  }

  const writeAudit = async (action: string, entityType: string, entityId: string, summary: string) => {
    await addDoc(collection(db, 'audit_logs'), {
      actorId: user.uid,
      actorEmail: user.email || 'admin',
      action,
      entityType,
      entityId,
      summary: summary.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  };

  const handleSeedDemoCatalog = async () => {
    setFeedback(null);
    try {
      const batch = writeBatch(db);
      for (const cat of DEMO_CATEGORIES.filter((c) => c.slug !== 'all')) {
        batch.set(doc(db, 'product_categories', cat.id), {
          name: cat.name,
          slug: cat.slug,
          description: cat.description || '',
        });
      }
      for (const hub of DEMO_HUBS) {
        batch.set(doc(db, 'collection_hubs', hub.id), {
          name: hub.name,
          state: hub.state,
          city: hub.city,
          address: hub.address,
          contactPhone: hub.contactPhone || '',
          operatingHours: hub.operatingHours || '',
          status: hub.status,
          isDemoData: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const gb of DEMO_GROUP_BUYS) {
        batch.set(doc(db, 'group_buys', gb.id), {
          title: gb.title,
          category: gb.category,
          unitLabel: gb.unitLabel,
          description: gb.description,
          unitPriceNgn: gb.unitPriceNgn,
          marketPriceNgn: gb.marketPriceNgn,
          minQtyPerUser: gb.minQtyPerUser,
          maxQtyPerUser: gb.maxQtyPerUser,
          targetQty: gb.targetQty,
          committedQty: gb.committedQty,
          closingDate: gb.closingDate,
          hubId: gb.hubId,
          hubName: gb.hubName,
          supplierName: gb.supplierName,
          supplierApprovedForDisplay: gb.supplierApprovedForDisplay,
          imageUrl: gb.imageUrl,
          orderTerms: gb.orderTerms,
          refundTerms: gb.refundTerms,
          status: gb.status,
          isDemoData: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await writeAudit('SEED_DEMO_CATALOG', 'group_buys', 'batch', 'Seeded labelled DEMO DATA categories, hubs, and group buys.');
      setFeedback('Labelled DEMO DATA catalog seeded to Firestore.');
      await Promise.all([loadAll(), refreshCatalog()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'group_buys');
    }
  };

  const updateSupplierStatus = async (s: SupplierRecord, status: SupplierRecord['verificationStatus']) => {
    await updateDoc(doc(db, 'suppliers', s.id), {
      verificationStatus: status,
      updatedAt: serverTimestamp(),
    });
    await writeAudit('UPDATE_SUPPLIER_STATUS', 'suppliers', s.id, `${s.businessName} set to ${status}`);
    setFeedback(`${s.businessName} marked ${status}.`);
    await loadAll();
  };

  const updateProductStatus = async (p: ProductRecord, status: ProductRecord['approvalStatus']) => {
    await updateDoc(doc(db, 'products', p.id), {
      approvalStatus: status,
      updatedAt: serverTimestamp(),
    });
    await writeAudit('UPDATE_PRODUCT_STATUS', 'products', p.id, `${p.title} set to ${status}`);
    setFeedback(`${p.title} marked ${status}.`);
    await loadAll();
  };

  const updateHubAppStatus = async (a: HubApplicationRecord, status: HubApplicationRecord['status']) => {
    await updateDoc(doc(db, 'hub_applications', a.id), {
      status,
      updatedAt: serverTimestamp(),
    });
    if (status === 'approved') {
      await setDoc(doc(db, 'collection_hubs', `hub-${a.id.slice(0, 20)}`), {
        operatorId: a.applicantId,
        name: a.businessName,
        state: a.state,
        city: a.city,
        address: a.address,
        contactPhone: a.phone,
        operatingHours: 'Mon–Sat · 8:00 AM – 6:00 PM',
        status: 'approved',
        isDemoData: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAudit('UPDATE_HUB_APP_STATUS', 'hub_applications', a.id, `${a.businessName} set to ${status}`);
    setFeedback(`Hub application for ${a.businessName} marked ${status}.`);
    await loadAll();
  };

  const updateOrderStatus = async (o: OrderRecord, status: OrderRecord['orderStatus']) => {
    await updateDoc(doc(db, 'orders', o.id), {
      orderStatus: status,
      updatedAt: serverTimestamp(),
    });
    await writeAudit('UPDATE_ORDER_STATUS', 'orders', o.id, `Order ${o.collectionCode} set to ${status}`);
    setFeedback(`Order ${o.collectionCode} updated to ${status}.`);
    await loadAll();
  };

  const updateTicketStatus = async (t: SupportTicketRecord, status: SupportTicketRecord['status']) => {
    await updateDoc(doc(db, 'support_tickets', t.id), {
      status,
      updatedAt: serverTimestamp(),
    });
    await writeAudit('UPDATE_TICKET_STATUS', 'support_tickets', t.id, `${t.subject} set to ${status}`);
    setFeedback(`Ticket updated to ${status}.`);
    await loadAll();
  };

  const saveSettings = async () => {
    await setDoc(doc(db, 'platform_settings', 'global'), {
      ...settings,
      updatedBy: user.email || 'admin',
      updatedAt: serverTimestamp(),
    });
    await writeAudit('UPDATE_PLATFORM_SETTINGS', 'platform_settings', 'global', 'Updated operational settings.');
    setFeedback('Platform settings saved.');
  };

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'suppliers', label: `Suppliers (${suppliers.length})`, icon: Store },
    { id: 'products', label: `Products (${products.length})`, icon: Package },
    { id: 'group_buys', label: `Group Buys (${groupBuys.length})`, icon: ShoppingBag },
    { id: 'orders', label: `Orders (${orders.length})`, icon: CreditCard },
    { id: 'hubs', label: `Hub Apps (${hubApps.length})`, icon: MapPin },
    { id: 'refunds', label: `Refunds (${refunds.length})`, icon: FileText },
    { id: 'tickets', label: `Tickets (${tickets.length})`, icon: MessageSquare },
    { id: 'users', label: `Users (${profiles.length})`, icon: Users },
    { id: 'audit', label: `Audit Logs`, icon: ShieldCheck },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const q = search.trim().toLowerCase();

  return (
    <div className="bg-[#F8F5EA] min-h-[85vh]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3 bg-[#123B2A] text-white rounded-2xl p-5">
          <div className="pb-4 mb-4 border-b border-white/10">
            <p className="text-xs text-[#F4B400] font-semibold">Administration</p>
            <p className="font-bold text-base truncate mt-0.5">{user.email}</p>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                    tab === item.id ? 'bg-[#2F8F4E] text-white' : 'text-white/80 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123B2A]">Admin Dashboard</h1>
              <p className="text-xs text-[#52635A] mt-0.5">
                Live Firestore counts only — no fabricated revenue, customer, or transaction statistics.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleSeedDemoCatalog()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4B400] text-[#123B2A] text-xs font-bold hover:bg-[#DDA300] cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                Seed Demo Catalog
              </button>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#E2DDD0] text-xs font-semibold text-[#123B2A] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {feedback && (
            <div className="bg-[#E8F5EC] border border-[#2F8F4E]/30 rounded-xl px-4 py-3 text-sm text-[#123B2A] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2F8F4E]" />
              <span>{feedback}</span>
            </div>
          )}

          {tab !== 'overview' && tab !== 'settings' && (
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter current table…"
              className="w-full max-w-sm px-3.5 py-2 rounded-lg bg-white border border-[#D4CEBE] text-sm"
            />
          )}

          {tab === 'overview' && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 tabular-nums">
              {[
                { label: 'Profiles', value: profiles.length },
                { label: 'Suppliers', value: suppliers.length },
                { label: 'Orders', value: orders.length },
                { label: 'Group Buys', value: groupBuys.length },
                { label: 'Products', value: products.length },
                { label: 'Hub Apps', value: hubApps.length },
                { label: 'Support Tickets', value: tickets.length },
                { label: 'Refund Requests', value: refunds.length },
              ].map((stat) => (
                <div key={stat.label} className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
                  <p className="text-xs text-[#6B7A72] mb-1">{stat.label}</p>
                  <p className="text-2xl font-extrabold text-[#123B2A]">{stat.value}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'suppliers' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                  <tr>
                    <th className="text-left px-4 py-3">Business</th>
                    <th className="text-left px-4 py-3">Location</th>
                    <th className="text-left px-4 py-3">Status</th>
                    <th className="text-right px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DA]">
                  {suppliers
                    .filter((s) => !q || s.businessName.toLowerCase().includes(q))
                    .map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3 font-semibold">{s.businessName}</td>
                        <td className="px-4 py-3 text-xs text-[#52635A]">{s.city}, {s.state}</td>
                        <td className="px-4 py-3 text-xs capitalize text-amber-800">{s.verificationStatus}</td>
                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                          <button type="button" onClick={() => void updateSupplierStatus(s, 'approved')} className="text-xs font-semibold text-[#2F8F4E] hover:underline cursor-pointer">Approve</button>
                          <button type="button" onClick={() => void updateSupplierStatus(s, 'rejected')} className="text-xs font-semibold text-red-700 hover:underline cursor-pointer">Reject</button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'products' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                  <tr>
                    <th className="text-left px-4 py-3">Title</th>
                    <th className="text-left px-4 py-3">Supplier</th>
                    <th className="text-right px-4 py-3">Expected</th>
                    <th className="text-left px-4 py-3">Status</th>
                    <th className="text-right px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DA] tabular-nums">
                  {products
                    .filter((p) => !q || p.title.toLowerCase().includes(q))
                    .map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-semibold">{p.title}</td>
                        <td className="px-4 py-3 text-xs text-[#52635A]">{p.supplierName}</td>
                        <td className="px-4 py-3 text-right">{formatNgn(p.expectedPriceNgn)}</td>
                        <td className="px-4 py-3 text-xs capitalize">{p.approvalStatus}</td>
                        <td className="px-4 py-3 text-right space-x-2">
                          <button type="button" onClick={() => void updateProductStatus(p, 'approved')} className="text-xs font-semibold text-[#2F8F4E] hover:underline cursor-pointer">Approve</button>
                          <button type="button" onClick={() => void updateProductStatus(p, 'rejected')} className="text-xs font-semibold text-red-700 hover:underline cursor-pointer">Reject</button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'group_buys' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                  <tr>
                    <th className="text-left px-4 py-3">Group Buy</th>
                    <th className="text-right px-4 py-3">Price</th>
                    <th className="text-right px-4 py-3">Progress</th>
                    <th className="text-left px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DA] tabular-nums">
                  {groupBuys.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-[#52635A]">Click “Seed Demo Catalog” above to populate Firestore group buys.</td></tr>
                  ) : (
                    groupBuys
                      .filter((g) => !q || g.title.toLowerCase().includes(q))
                      .map((g) => (
                        <tr key={g.id}>
                          <td className="px-4 py-3 font-semibold">{g.title} {g.isDemoData && <span className="text-[11px] text-amber-800 ml-1">DEMO</span>}</td>
                          <td className="px-4 py-3 text-right">{formatNgn(g.unitPriceNgn)}</td>
                          <td className="px-4 py-3 text-right">{g.committedQty}/{g.targetQty}</td>
                          <td className="px-4 py-3 text-xs capitalize">{g.status}</td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'orders' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                  <tr>
                    <th className="text-left px-4 py-3">Code / Item</th>
                    <th className="text-left px-4 py-3">Customer</th>
                    <th className="text-right px-4 py-3">Total</th>
                    <th className="text-left px-4 py-3">Status</th>
                    <th className="text-right px-4 py-3">Move Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DA] tabular-nums">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{o.groupBuyTitle}</p>
                        <p className="text-xs font-mono text-[#6B7A72]">{o.collectionCode}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">{o.customerName}</td>
                      <td className="px-4 py-3 text-right font-semibold">{formatNgn(o.totalNgn)}</td>
                      <td className="px-4 py-3 text-xs">{o.orderStatus}</td>
                      <td className="px-4 py-3 text-right">
                        <select
                          aria-label={`Order status for ${o.collectionCode}`}
                          value={o.orderStatus}
                          onChange={(e) => void updateOrderStatus(o, e.target.value as OrderRecord['orderStatus'])}
                          className="text-xs px-2 py-1 rounded border border-[#D4CEBE]"
                        >
                          <option value="awaiting_payment_config">awaiting_payment_config</option>
                          <option value="sourcing">sourcing</option>
                          <option value="at_hub">at_hub</option>
                          <option value="ready_for_collection">ready_for_collection</option>
                          <option value="collected">collected</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'hubs' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                  <tr>
                    <th className="text-left px-4 py-3">Business</th>
                    <th className="text-left px-4 py-3">Location</th>
                    <th className="text-left px-4 py-3">Status</th>
                    <th className="text-right px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DA]">
                  {hubApps.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-semibold">{a.businessName}</td>
                      <td className="px-4 py-3 text-xs">{a.city}, {a.state}</td>
                      <td className="px-4 py-3 text-xs capitalize">{a.status}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button type="button" onClick={() => void updateHubAppStatus(a, 'approved')} className="text-xs font-semibold text-[#2F8F4E] hover:underline cursor-pointer">Approve</button>
                        <button type="button" onClick={() => void updateHubAppStatus(a, 'rejected')} className="text-xs font-semibold text-red-700 hover:underline cursor-pointer">Reject</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'tickets' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-3">
              {tickets.length === 0 ? (
                <p className="text-sm text-[#52635A]">No support tickets yet.</p>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="p-4 border border-[#ECE8DA] rounded-xl flex justify-between gap-4">
                    <div>
                      <p className="font-bold text-sm text-[#123B2A]">{t.subject}</p>
                      <p className="text-xs text-[#6B7A72]">{t.name} · {t.email} · {t.category}</p>
                      <p className="text-sm text-[#52635A] mt-2">{t.message}</p>
                    </div>
                    <select
                      aria-label={`Ticket status for ${t.subject}`}
                      value={t.status}
                      onChange={(e) => void updateTicketStatus(t, e.target.value as SupportTicketRecord['status'])}
                      className="text-xs h-8 px-2 rounded border border-[#D4CEBE] shrink-0"
                    >
                      <option value="open">open</option>
                      <option value="in_progress">in_progress</option>
                      <option value="resolved">resolved</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'refunds' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
              {refunds.length === 0 ? (
                <p className="text-sm text-[#52635A]">No refund requests logged.</p>
              ) : (
                <div className="divide-y divide-[#ECE8DA]">
                  {refunds.map((r) => (
                    <div key={r.id} className="py-3 flex justify-between text-sm tabular-nums">
                      <div>
                        <p className="font-semibold">{r.reason}</p>
                        <p className="text-xs text-[#6B7A72]">Order: {r.orderId}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{formatNgn(r.amountNgn)}</p>
                        <p className="text-xs text-amber-800">{r.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                  <tr>
                    <th className="text-left px-4 py-3">Name</th>
                    <th className="text-left px-4 py-3">Email</th>
                    <th className="text-left px-4 py-3">Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DA]">
                  {profiles.map((p) => (
                    <tr key={p.uid}>
                      <td className="px-4 py-3 font-semibold">{p.displayName}</td>
                      <td className="px-4 py-3 text-xs">{p.email}</td>
                      <td className="px-4 py-3 text-xs text-[#52635A]">{[p.city, p.state].filter(Boolean).join(', ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'audit' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-2">
              {auditLogs.length === 0 ? (
                <p className="text-sm text-[#52635A]">No administrative audit logs recorded yet.</p>
              ) : (
                auditLogs.map((l) => (
                  <div key={l.id} className="py-2.5 border-b border-[#ECE8DA] text-xs flex justify-between gap-4">
                    <div>
                      <span className="font-mono font-bold text-[#123B2A]">{l.action}</span>
                      <span className="text-[#52635A] ml-2">{l.summary}</span>
                    </div>
                    <span className="text-[#6B7A72] shrink-0">{l.actorEmail}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'settings' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#123B2A]">Operational Readiness Flags</h2>
              {[
                { key: 'demoModeEnabled', label: 'Demonstration Mode (labels sample listings as DEMO DATA)' },
                { key: 'paymentsEnabled', label: 'Live Payment Provider Enabled (keep off until licensed Nigerian gateway is integrated)' },
                { key: 'productionOrderingEnabled', label: 'Production Ordering Enabled (keep off until hubs, suppliers & refund workflow verified)' },
              ].map((s) => (
                <label key={s.key} className="flex items-start gap-3 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings[s.key as keyof typeof settings]}
                    onChange={(e) => setSettings({ ...settings, [s.key]: e.target.checked })}
                    className="mt-1 accent-[#123B2A]"
                  />
                  <span>{s.label}</span>
                </label>
              ))}
              <button
                type="button"
                onClick={() => void saveSettings()}
                className="px-6 py-2.5 rounded-full bg-[#123B2A] text-white text-sm font-bold hover:bg-[#2F8F4E] cursor-pointer"
              >
                Save Operational Settings
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
