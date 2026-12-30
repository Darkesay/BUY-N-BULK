import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Database,
  Download,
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
  getDoc,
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
  GroupBuyStatus,
  HubApplicationRecord,
  OrderRecord,
  PaymentRecord,
  PaymentStatus,
  ProcurementRequestRecord,
  ProcurementStatus,
  ProductRecord,
  RefundRecord,
  SupplierRecord,
  SupportTicketRecord,
  UserProfile,
  UserRoleType,
} from '../types';

type AdminTab =
  | 'overview'
  | 'suppliers'
  | 'products'
  | 'procurement'
  | 'group_buys'
  | 'orders'
  | 'payments'
  | 'refunds'
  | 'hubs'
  | 'tickets'
  | 'notifications'
  | 'users'
  | 'reports'
  | 'audit'
  | 'settings';

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function AdminDashboard() {
  const { user, isAdmin, authReady } = useAuth();
  const { refreshCatalog, hubs } = useData();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [rolesMap, setRolesMap] = useState<Record<string, UserRoleType>>({});
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [procurements, setProcurements] = useState<ProcurementRequestRecord[]>([]);
  const [groupBuys, setGroupBuys] = useState<GroupBuy[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [hubApps, setHubApps] = useState<HubApplicationRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [settings, setSettings] = useState({
    demoModeEnabled: true,
    paymentsEnabled: false,
    productionOrderingEnabled: false,
  });

  // Forms
  const [newGb, setNewGb] = useState({
    title: '',
    category: 'Rice',
    unitLabel: '50kg bag',
    unitPriceNgn: '',
    marketPriceNgn: '',
    targetQty: '30',
    minQtyPerUser: '1',
    maxQtyPerUser: '10',
    closingDate: 'Jan 30, 2027',
    hubId: hubs[0]?.id || 'hub-lagos-ikeja',
    description: '',
    isDemoData: true,
  });

  const [newProc, setNewProc] = useState({
    supplierId: '',
    productTitle: '',
    quantityRequested: '20',
    unitLabel: '50kg bag',
    offeredUnitPriceNgn: '',
    targetHubName: hubs[0]?.name || 'Lagos Hub (Proposed Demo)',
    deliveryDueDate: 'Jan 20, 2027',
    notes: '',
  });

  const [newPayment, setNewPayment] = useState({
    orderId: '',
    reference: '',
    status: 'pending' as PaymentStatus,
  });

  const [notifForm, setNotifForm] = useState({
    recipientId: '',
    title: '',
    message: '',
    type: 'system' as 'order' | 'supplier' | 'hub' | 'system' | 'refund',
  });

  const loadAll = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [pS, rRoleS, supS, prodS, procS, gbS, ordS, payS, haS, tS, rS, aS, setSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'profiles'), limit(100))),
          getDocs(query(collection(db, 'user_roles'), limit(100))),
          getDocs(query(collection(db, 'suppliers'), limit(100))),
          getDocs(query(collection(db, 'products'), limit(100))),
          getDocs(query(collection(db, 'procurement_requests'), limit(100))),
          getDocs(query(collection(db, 'group_buys'), limit(100))),
          getDocs(query(collection(db, 'orders'), limit(100))),
          getDocs(query(collection(db, 'payments'), limit(100))),
          getDocs(query(collection(db, 'hub_applications'), limit(100))),
          getDocs(query(collection(db, 'support_tickets'), limit(100))),
          getDocs(query(collection(db, 'refunds'), limit(100))),
          getDocs(query(collection(db, 'audit_logs'), limit(100))),
          getDoc(doc(db, 'platform_settings', 'global')),
        ]);

      setProfiles(pS.docs.map((d) => d.data() as UserProfile));
      const rMap: Record<string, UserRoleType> = {};
      rRoleS.docs.forEach((d) => {
        const data = d.data() as { uid?: string; role?: UserRoleType };
        if (data.uid && data.role) rMap[data.uid] = data.role;
      });
      setRolesMap(rMap);
      setSuppliers(supS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupplierRecord, 'id'>) })));
      setProducts(prodS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) })));
      setProcurements(procS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProcurementRequestRecord, 'id'>) })));
      setGroupBuys(gbS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GroupBuy, 'id'>) })));
      setOrders(ordS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })));
      setPayments(payS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) })));
      setHubApps(haS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HubApplicationRecord, 'id'>) })));
      setTickets(tS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicketRecord, 'id'>) })));
      setRefunds(rS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RefundRecord, 'id'>) })));
      setAuditLogs(aS.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) })));
      if (setSnap.exists()) {
        const sData = setSnap.data() as Partial<typeof settings>;
        setSettings({
          demoModeEnabled: sData.demoModeEnabled ?? true,
          paymentsEnabled: sData.paymentsEnabled ?? false,
          productionOrderingEnabled: sData.productionOrderingEnabled ?? false,
        });
      }
    } catch (error) {
      setErrorMsg('Some admin records could not be loaded. Check console for details.');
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

  useEffect(() => {
    setPage(1);
  }, [tab, search]);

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
        description="Sign in with an authorised administrator Google account to access verification queues, group purchases, payments, roles, and audit logs."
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

  const handleCreateGroupBuy = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    const chosenHub = hubs.find((h) => h.id === newGb.hubId) || { id: newGb.hubId, name: 'Lagos Hub (Proposed Demo)' };
    const unitPrice = Number(newGb.unitPriceNgn);
    const marketPrice = Number(newGb.marketPriceNgn) || unitPrice;
    const targetQty = Number(newGb.targetQty);
    if (!(unitPrice > 0) || !(targetQty >= 1)) {
      setErrorMsg('Please enter valid price and target quantity values.');
      return;
    }
    try {
      const ref = await addDoc(collection(db, 'group_buys'), {
        title: newGb.title.trim().slice(0, 140),
        category: newGb.category,
        unitLabel: newGb.unitLabel.trim().slice(0, 64),
        description: (newGb.description || 'Admin-created group purchase listing.').trim().slice(0, 1500),
        unitPriceNgn: unitPrice,
        marketPriceNgn: marketPrice,
        minQtyPerUser: Number(newGb.minQtyPerUser) || 1,
        maxQtyPerUser: Number(newGb.maxQtyPerUser) || 10,
        targetQty,
        committedQty: 0,
        closingDate: newGb.closingDate.trim().slice(0, 40),
        hubId: chosenHub.id,
        hubName: chosenHub.name,
        supplierName: 'Pending Verification',
        supplierApprovedForDisplay: false,
        imageUrl:
          newGb.category === 'Beans'
            ? '/assets/images/produce_beans.jpg'
            : newGb.category === 'Garri'
              ? '/assets/images/produce_garri.jpg'
              : newGb.category === 'Yam'
                ? '/assets/images/produce_yam.jpg'
                : newGb.category === 'Fresh Produce'
                  ? '/assets/images/fresh_veggies.jpg'
                  : '/assets/images/produce_rice.jpg',
        orderTerms: 'Reservation only. Real payment remains disabled until a licensed Nigerian provider is active.',
        refundTerms: 'Eligible for full refund review if cancelled before dispatch or short-delivered at hub intake.',
        status: 'open',
        isDemoData: newGb.isDemoData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAudit('CREATE_GROUP_BUY', 'group_buys', ref.id, `Created group buy: ${newGb.title}`);
      setNewGb({ ...newGb, title: '', unitPriceNgn: '', marketPriceNgn: '', description: '' });
      setFeedback('New group purchase created.');
      await Promise.all([loadAll(), refreshCatalog()]);
    } catch (error) {
      setErrorMsg('Failed to create group buy.');
      handleFirestoreError(error, OperationType.CREATE, 'group_buys');
    }
  };

  const handleGroupBuyStatus = async (gb: GroupBuy, status: GroupBuyStatus) => {
    await updateDoc(doc(db, 'group_buys', gb.id), { status, updatedAt: serverTimestamp() });
    await writeAudit('UPDATE_GROUP_BUY_STATUS', 'group_buys', gb.id, `${gb.title} -> ${status}`);
    setFeedback(`${gb.title} updated to ${status}.`);
    await Promise.all([loadAll(), refreshCatalog()]);
  };

  const handleCreateProcurement = async (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === newProc.supplierId);
    if (!sup) {
      setErrorMsg('Select a registered supplier first.');
      return;
    }
    try {
      const ref = await addDoc(collection(db, 'procurement_requests'), {
        supplierId: sup.id,
        supplierOwnerId: sup.ownerId,
        supplierName: sup.businessName,
        productTitle: newProc.productTitle.trim().slice(0, 140),
        quantityRequested: Number(newProc.quantityRequested) || 1,
        unitLabel: newProc.unitLabel.trim().slice(0, 64),
        offeredUnitPriceNgn: Number(newProc.offeredUnitPriceNgn) || 1,
        targetHubName: newProc.targetHubName.trim().slice(0, 140),
        deliveryDueDate: newProc.deliveryDueDate.trim().slice(0, 40),
        notes: newProc.notes.trim().slice(0, 1000),
        status: 'pending',
        isDemoData: sup.isDemoData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'notifications'), {
        recipientId: sup.ownerId,
        title: `New procurement request: ${newProc.productTitle}`,
        message: `${newProc.quantityRequested} × ${newProc.unitLabel} requested for ${newProc.targetHubName}.`,
        type: 'supplier',
        read: false,
        createdAt: serverTimestamp(),
      });
      await writeAudit('CREATE_PROCUREMENT', 'procurement_requests', ref.id, `Issued request to ${sup.businessName}`);
      setNewProc({ ...newProc, productTitle: '', offeredUnitPriceNgn: '', notes: '' });
      setFeedback('Procurement request sent to supplier.');
      await loadAll();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'procurement_requests');
    }
  };

  const handleProcurementStatus = async (pr: ProcurementRequestRecord, status: ProcurementStatus) => {
    await updateDoc(doc(db, 'procurement_requests', pr.id), { status, updatedAt: serverTimestamp() });
    await writeAudit('UPDATE_PROCUREMENT_STATUS', 'procurement_requests', pr.id, `${pr.productTitle} -> ${status}`);
    setFeedback(`Procurement request marked ${status}.`);
    await loadAll();
  };

  const handleCreatePaymentRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const ord = orders.find((o) => o.id === newPayment.orderId);
    if (!ord) {
      setErrorMsg('Select a valid order first.');
      return;
    }
    try {
      const ref = await addDoc(collection(db, 'payments'), {
        orderId: ord.id,
        customerId: ord.customerId,
        amountNgn: ord.totalNgn,
        provider: 'not_configured_demo',
        reference: (newPayment.reference || `DEMO-${ord.collectionCode}`).trim().slice(0, 120),
        status: newPayment.status,
        isDemoData: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAudit('CREATE_PAYMENT_RECORD', 'payments', ref.id, `Payment state ${newPayment.status} logged for ${ord.collectionCode}`);
      setNewPayment({ orderId: '', reference: '', status: 'pending' });
      setFeedback('Payment ledger record created (separate from order creation).');
      await loadAll();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'payments');
    }
  };

  const updatePaymentStatus = async (pay: PaymentRecord, status: PaymentStatus) => {
    await updateDoc(doc(db, 'payments', pay.id), { status, updatedAt: serverTimestamp() });
    await writeAudit('UPDATE_PAYMENT_STATUS', 'payments', pay.id, `Payment ${pay.reference} -> ${status}`);
    setFeedback(`Payment status updated to ${status}.`);
    await loadAll();
  };

  const updateRefundStatus = async (refItem: RefundRecord, status: RefundRecord['status']) => {
    await updateDoc(doc(db, 'refunds', refItem.id), { status, updatedAt: serverTimestamp() });
    await addDoc(collection(db, 'notifications'), {
      recipientId: refItem.customerId,
      title: 'Refund Request Update',
      message: `Your refund request for order ${refItem.orderId.slice(0, 10)} is now marked ${status.replace(/_/g, ' ')}.`,
      type: 'refund',
      read: false,
      createdAt: serverTimestamp(),
    });
    await writeAudit('UPDATE_REFUND_STATUS', 'refunds', refItem.id, `Refund -> ${status}`);
    setFeedback(`Refund marked ${status}.`);
    await loadAll();
  };

  const handleAssignRole = async (uid: string, role: UserRoleType) => {
    await setDoc(doc(db, 'user_roles', uid), {
      uid,
      role,
      assignedBy: user.email || 'admin',
      updatedAt: serverTimestamp(),
    });
    await writeAudit('ASSIGN_USER_ROLE', 'user_roles', uid, `Assigned role ${role}`);
    setRolesMap((prev) => ({ ...prev, [uid]: role }));
    setFeedback(`User role updated to ${role}.`);
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifForm.recipientId) {
      setErrorMsg('Select a recipient user.');
      return;
    }
    try {
      const ref = await addDoc(collection(db, 'notifications'), {
        recipientId: notifForm.recipientId,
        title: notifForm.title.trim().slice(0, 140),
        message: notifForm.message.trim().slice(0, 500),
        type: notifForm.type,
        read: false,
        createdAt: serverTimestamp(),
      });
      await writeAudit('SEND_NOTIFICATION', 'notifications', ref.id, `Sent notification: ${notifForm.title}`);
      setNotifForm({ ...notifForm, title: '', message: '' });
      setFeedback('In-app notification sent.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'notifications');
    }
  };

  const updateSupplierStatus = async (s: SupplierRecord, status: SupplierRecord['verificationStatus']) => {
    await updateDoc(doc(db, 'suppliers', s.id), { verificationStatus: status, updatedAt: serverTimestamp() });
    await writeAudit('UPDATE_SUPPLIER_STATUS', 'suppliers', s.id, `${s.businessName} -> ${status}`);
    setFeedback(`${s.businessName} marked ${status}.`);
    await loadAll();
  };

  const updateProductStatus = async (p: ProductRecord, status: ProductRecord['approvalStatus']) => {
    await updateDoc(doc(db, 'products', p.id), { approvalStatus: status, updatedAt: serverTimestamp() });
    await writeAudit('UPDATE_PRODUCT_STATUS', 'products', p.id, `${p.title} -> ${status}`);
    setFeedback(`${p.title} marked ${status}.`);
    await loadAll();
  };

  const updateHubAppStatus = async (a: HubApplicationRecord, status: HubApplicationRecord['status']) => {
    await updateDoc(doc(db, 'hub_applications', a.id), { status, updatedAt: serverTimestamp() });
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
    await writeAudit('UPDATE_HUB_APP_STATUS', 'hub_applications', a.id, `${a.businessName} -> ${status}`);
    setFeedback(`Hub application for ${a.businessName} marked ${status}.`);
    await Promise.all([loadAll(), refreshCatalog()]);
  };

  const updateOrderStatus = async (o: OrderRecord, status: OrderRecord['orderStatus']) => {
    await updateDoc(doc(db, 'orders', o.id), { orderStatus: status, updatedAt: serverTimestamp() });
    await writeAudit('UPDATE_ORDER_STATUS', 'orders', o.id, `Order ${o.collectionCode} -> ${status}`);
    setFeedback(`Order ${o.collectionCode} updated to ${status}.`);
    await loadAll();
  };

  const updateTicketStatus = async (t: SupportTicketRecord, status: SupportTicketRecord['status']) => {
    await updateDoc(doc(db, 'support_tickets', t.id), { status, updatedAt: serverTimestamp() });
    await writeAudit('UPDATE_TICKET_STATUS', 'support_tickets', t.id, `${t.subject} -> ${status}`);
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
    { id: 'procurement', label: `Procurement (${procurements.length})`, icon: ClipboardList },
    { id: 'group_buys', label: `Group Buys (${groupBuys.length})`, icon: ShoppingBag },
    { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
    { id: 'payments', label: `Payments (${payments.length})`, icon: CreditCard },
    { id: 'refunds', label: `Refunds (${refunds.length})`, icon: FileText },
    { id: 'hubs', label: `Hub Apps (${hubApps.length})`, icon: MapPin },
    { id: 'tickets', label: `Tickets (${tickets.length})`, icon: MessageSquare },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'users', label: `Users & Roles (${profiles.length})`, icon: Users },
    { id: 'reports', label: 'Reports & Export', icon: Download },
    { id: 'audit', label: `Audit Logs (${auditLogs.length})`, icon: ShieldCheck },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const q = search.trim().toLowerCase();
  const paginate = <T,>(arr: T[]) => arr.slice((page - 1) * pageSize, page * pageSize);

  const renderPager = (total: number) => {
    const pages = Math.ceil(total / pageSize);
    if (pages <= 1) return null;
    return (
      <div className="flex items-center justify-between px-4 py-3 border-t border-[#ECE8DA] text-xs text-[#52635A] tabular-nums">
        <span>Page {page} of {pages} ({total} total)</span>
        <div className="space-x-2">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1 rounded border border-[#D4CEBE] disabled:opacity-40 cursor-pointer">Prev</button>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1 rounded border border-[#D4CEBE] disabled:opacity-40 cursor-pointer">Next</button>
        </div>
      </div>
    );
  };

  const filteredSuppliers = suppliers.filter((s) => !q || s.businessName.toLowerCase().includes(q) || s.state.toLowerCase().includes(q));
  const filteredOrders = orders.filter((o) => !q || o.collectionCode.toLowerCase().includes(q) || o.groupBuyTitle.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q));
  const filteredProducts = products.filter((p) => !q || p.title.toLowerCase().includes(q) || p.supplierName.toLowerCase().includes(q));
  const filteredGroupBuys = groupBuys.filter((g) => !q || g.title.toLowerCase().includes(q) || g.hubName.toLowerCase().includes(q));
  const filteredUsers = profiles.filter((p) => !q || p.displayName.toLowerCase().includes(q) || p.email.toLowerCase().includes(q));

  return (
    <div className="bg-[#F8F5EA] min-h-[85vh]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3 bg-[#123B2A] text-white rounded-2xl p-5">
          <div className="pb-4 mb-4 border-b border-white/10">
            <p className="text-xs text-[#F4B400] font-semibold">Administration</p>
            <p className="font-bold text-sm truncate mt-0.5">{user.email}</p>
          </div>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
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
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123B2A]">Admin Dashboard</h1>
              <p className="text-xs text-[#52635A] mt-0.5">
                Live Firestore counts only — no fabricated revenue, customer, or transaction statistics.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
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
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-800">{errorMsg}</div>
          )}

          {['suppliers', 'products', 'group_buys', 'orders', 'users'].includes(tab) && (
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search current module…"
              className="w-full max-w-sm px-3.5 py-2 rounded-lg bg-white border border-[#D4CEBE] text-sm"
            />
          )}

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 tabular-nums">
                {[
                  { label: 'Profiles', value: profiles.length },
                  { label: 'Suppliers', value: suppliers.length },
                  { label: 'Orders', value: orders.length },
                  { label: 'Group Buys', value: groupBuys.length },
                  { label: 'Products', value: products.length },
                  { label: 'Procurement', value: procurements.length },
                  { label: 'Hub Apps', value: hubApps.length },
                  { label: 'Open Tickets', value: tickets.filter((t) => t.status === 'open').length },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
                    <p className="text-xs text-[#6B7A72] mb-1">{stat.label}</p>
                    <p className="text-2xl font-extrabold text-[#123B2A]">{stat.value}</p>
                  </div>
                ))}
              </div>
              <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
                <h2 className="text-base font-bold text-[#123B2A] mb-3">Recent Administrative Activity</h2>
                {auditLogs.length === 0 ? (
                  <p className="text-sm text-[#52635A]">No actions logged yet. Approve a record or seed the demo catalog to begin.</p>
                ) : (
                  <div className="divide-y divide-[#ECE8DA] text-xs">
                    {auditLogs.slice(0, 6).map((l) => (
                      <div key={l.id} className="py-2.5 flex justify-between gap-4">
                        <span><strong className="font-mono text-[#123B2A]">{l.action}</strong> — {l.summary}</span>
                        <span className="text-[#6B7A72] shrink-0">{l.actorEmail}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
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
                  {filteredSuppliers.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-[#52635A]">No suppliers found.</td></tr>
                  ) : paginate(filteredSuppliers).map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-semibold">{s.businessName}</td>
                      <td className="px-4 py-3 text-xs text-[#52635A]">{s.city}, {s.state}</td>
                      <td className="px-4 py-3 text-xs capitalize text-amber-800">{s.verificationStatus}</td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <button type="button" onClick={() => void updateSupplierStatus(s, 'under_review')} className="text-xs font-semibold text-[#52635A] hover:underline cursor-pointer">Review</button>
                        <button type="button" onClick={() => void updateSupplierStatus(s, 'approved')} className="text-xs font-semibold text-[#2F8F4E] hover:underline cursor-pointer">Approve</button>
                        <button type="button" onClick={() => void updateSupplierStatus(s, 'rejected')} className="text-xs font-semibold text-red-700 hover:underline cursor-pointer">Reject</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {renderPager(filteredSuppliers.length)}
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
                  {filteredProducts.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-[#52635A]">No supplier products submitted yet.</td></tr>
                  ) : paginate(filteredProducts).map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-semibold">{p.title}</td>
                      <td className="px-4 py-3 text-xs text-[#52635A]">{p.supplierName}</td>
                      <td className="px-4 py-3 text-right">{formatNgn(p.expectedPriceNgn)}</td>
                      <td className="px-4 py-3 text-xs capitalize">{p.approvalStatus}</td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <button type="button" onClick={() => void updateProductStatus(p, 'approved')} className="text-xs font-semibold text-[#2F8F4E] hover:underline cursor-pointer">Approve</button>
                        <button type="button" onClick={() => void updateProductStatus(p, 'rejected')} className="text-xs font-semibold text-red-700 hover:underline cursor-pointer">Reject</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {renderPager(filteredProducts.length)}
            </div>
          )}

          {tab === 'procurement' && (
            <div className="space-y-6">
              <form onSubmit={handleCreateProcurement} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#123B2A]">Issue Procurement Request</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="prq-sup" className="block text-xs font-semibold mb-1">Supplier *</label>
                    <select id="prq-sup" required value={newProc.supplierId} onChange={(e) => setNewProc({ ...newProc, supplierId: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                      <option value="">Select supplier…</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>{s.businessName}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="prq-title" className="block text-xs font-semibold mb-1">Produce Title *</label>
                    <input id="prq-title" required value={newProc.productTitle} onChange={(e) => setNewProc({ ...newProc, productTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                  </div>
                  <div>
                    <label htmlFor="prq-price" className="block text-xs font-semibold mb-1">Offered Unit Price (₦) *</label>
                    <input id="prq-price" type="number" min="1" required value={newProc.offeredUnitPriceNgn} onChange={(e) => setNewProc({ ...newProc, offeredUnitPriceNgn: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                  </div>
                  <div>
                    <label htmlFor="prq-qty" className="block text-xs font-semibold mb-1">Quantity *</label>
                    <input id="prq-qty" type="number" min="1" required value={newProc.quantityRequested} onChange={(e) => setNewProc({ ...newProc, quantityRequested: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                  </div>
                  <div>
                    <label htmlFor="prq-hub" className="block text-xs font-semibold mb-1">Target Hub *</label>
                    <input id="prq-hub" required value={newProc.targetHubName} onChange={(e) => setNewProc({ ...newProc, targetHubName: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                  </div>
                  <div>
                    <label htmlFor="prq-due" className="block text-xs font-semibold mb-1">Due Date *</label>
                    <input id="prq-due" required value={newProc.deliveryDueDate} onChange={(e) => setNewProc({ ...newProc, deliveryDueDate: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                  </div>
                </div>
                <button type="submit" className="px-5 py-2.5 rounded-full bg-[#123B2A] text-white text-xs font-bold hover:bg-[#2F8F4E] cursor-pointer">
                  Send Procurement Request
                </button>
              </form>

              <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                    <tr>
                      <th className="text-left px-4 py-3">Produce / Supplier</th>
                      <th className="text-right px-4 py-3">Qty</th>
                      <th className="text-right px-4 py-3">Offered Total</th>
                      <th className="text-left px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE8DA] tabular-nums">
                    {procurements.map((pr) => (
                      <tr key={pr.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold">{pr.productTitle}</p>
                          <p className="text-xs text-[#52635A]">{pr.supplierName} · {pr.targetHubName}</p>
                        </td>
                        <td className="px-4 py-3 text-right">{pr.quantityRequested}</td>
                        <td className="px-4 py-3 text-right font-semibold">{formatNgn(pr.offeredUnitPriceNgn * pr.quantityRequested)}</td>
                        <td className="px-4 py-3">
                          <select aria-label="Procurement status" value={pr.status} onChange={(e) => void handleProcurementStatus(pr, e.target.value as ProcurementStatus)} className="text-xs px-2 py-1 rounded border border-[#D4CEBE]">
                            <option value="pending">pending</option>
                            <option value="accepted">accepted</option>
                            <option value="declined">declined</option>
                            <option value="dispatched">dispatched</option>
                            <option value="delivered">delivered</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'group_buys' && (
            <div className="space-y-6">
              <form onSubmit={handleCreateGroupBuy} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#123B2A]">Create Group Buy</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="gb-title" className="block text-xs font-semibold mb-1">Title *</label>
                    <input id="gb-title" required value={newGb.title} onChange={(e) => setNewGb({ ...newGb, title: e.target.value })} placeholder="e.g. Local Rice (50kg)" className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                  </div>
                  <div>
                    <label htmlFor="gb-cat" className="block text-xs font-semibold mb-1">Category</label>
                    <select id="gb-cat" value={newGb.category} onChange={(e) => setNewGb({ ...newGb, category: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                      <option>Rice</option><option>Beans</option><option>Garri</option><option>Yam</option><option>Fresh Produce</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="gb-hub" className="block text-xs font-semibold mb-1">Hub</label>
                    <select id="gb-hub" value={newGb.hubId} onChange={(e) => setNewGb({ ...newGb, hubId: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                      {hubs.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="gb-price" className="block text-xs font-semibold mb-1">Group Price (₦) *</label>
                    <input id="gb-price" type="number" min="1" required value={newGb.unitPriceNgn} onChange={(e) => setNewGb({ ...newGb, unitPriceNgn: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                  </div>
                  <div>
                    <label htmlFor="gb-mkt" className="block text-xs font-semibold mb-1">Ref Market Price (₦)</label>
                    <input id="gb-mkt" type="number" min="0" value={newGb.marketPriceNgn} onChange={(e) => setNewGb({ ...newGb, marketPriceNgn: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                  </div>
                  <div>
                    <label htmlFor="gb-target" className="block text-xs font-semibold mb-1">Target Units *</label>
                    <input id="gb-target" type="number" min="1" required value={newGb.targetQty} onChange={(e) => setNewGb({ ...newGb, targetQty: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#52635A] cursor-pointer">
                  <input type="checkbox" checked={newGb.isDemoData} onChange={(e) => setNewGb({ ...newGb, isDemoData: e.target.checked })} className="accent-[#123B2A]" />
                  Mark listing as DEMO DATA
                </label>
                <div>
                  <button type="submit" className="px-5 py-2.5 rounded-full bg-[#123B2A] text-white text-xs font-bold hover:bg-[#2F8F4E] cursor-pointer">
                    Publish Group Buy
                  </button>
                </div>
              </form>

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
                    {filteredGroupBuys.length === 0 ? (
                      <tr><td colSpan={4} className="px-4 py-8 text-center text-[#52635A]">Click “Seed Demo Catalog” or create a group buy above.</td></tr>
                    ) : paginate(filteredGroupBuys).map((g) => (
                      <tr key={g.id}>
                        <td className="px-4 py-3 font-semibold">{g.title} {g.isDemoData && <span className="text-[11px] text-amber-800 ml-1">DEMO</span>}</td>
                        <td className="px-4 py-3 text-right">{formatNgn(g.unitPriceNgn)}</td>
                        <td className="px-4 py-3 text-right">{g.committedQty}/{g.targetQty}</td>
                        <td className="px-4 py-3">
                          <select aria-label={`Status for ${g.title}`} value={g.status} onChange={(e) => void handleGroupBuyStatus(g, e.target.value as GroupBuyStatus)} className="text-xs px-2 py-1 rounded border border-[#D4CEBE]">
                            <option value="open">open</option>
                            <option value="target_met">target_met</option>
                            <option value="sourcing">sourcing</option>
                            <option value="distributing">distributing</option>
                            <option value="completed">completed</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {renderPager(filteredGroupBuys.length)}
              </div>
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
                    <th className="text-left px-4 py-3">Payment</th>
                    <th className="text-right px-4 py-3">Order Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DA] tabular-nums">
                  {paginate(filteredOrders).map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{o.groupBuyTitle}</p>
                        <p className="text-xs font-mono text-[#6B7A72]">{o.collectionCode}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">{o.customerName}</td>
                      <td className="px-4 py-3 text-right font-semibold">{formatNgn(o.totalNgn)}</td>
                      <td className="px-4 py-3 text-xs text-amber-800">{o.paymentStatus}</td>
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
              {renderPager(filteredOrders.length)}
            </div>
          )}

          {tab === 'payments' && (
            <div className="space-y-6">
              <form onSubmit={handleCreatePaymentRecord} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-[#123B2A]">Payment State Ledger</h2>
                  <p className="text-xs text-[#52635A]">Payment records remain strictly decoupled from order creation. Real gateway integration is pending.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select required value={newPayment.orderId} onChange={(e) => setNewPayment({ ...newPayment, orderId: e.target.value })} className="px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                    <option value="">Select Order…</option>
                    {orders.map((o) => <option key={o.id} value={o.id}>{o.collectionCode} — {formatNgn(o.totalNgn)}</option>)}
                  </select>
                  <input value={newPayment.reference} onChange={(e) => setNewPayment({ ...newPayment, reference: e.target.value })} placeholder="Reference (optional)" className="px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                  <select value={newPayment.status} onChange={(e) => setNewPayment({ ...newPayment, status: e.target.value as PaymentStatus })} className="px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                    <option value="pending">pending</option>
                    <option value="under_review">under_review</option>
                    <option value="successful">successful</option>
                    <option value="failed">failed</option>
                    <option value="refunded">refunded</option>
                  </select>
                </div>
                <button type="submit" className="px-5 py-2.5 rounded-full bg-[#123B2A] text-white text-xs font-bold cursor-pointer">Log Demo Payment State</button>
              </form>
              <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                    <tr>
                      <th className="text-left px-4 py-3">Reference</th>
                      <th className="text-left px-4 py-3">Provider</th>
                      <th className="text-right px-4 py-3">Amount</th>
                      <th className="text-left px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE8DA] tabular-nums">
                    {payments.map((pay) => (
                      <tr key={pay.id}>
                        <td className="px-4 py-3 font-mono text-xs">{pay.reference}</td>
                        <td className="px-4 py-3 text-xs">{pay.provider}</td>
                        <td className="px-4 py-3 text-right font-semibold">{formatNgn(pay.amountNgn)}</td>
                        <td className="px-4 py-3">
                          <select aria-label={`Payment status ${pay.reference}`} value={pay.status} onChange={(e) => void updatePaymentStatus(pay, e.target.value as PaymentStatus)} className="text-xs px-2 py-1 rounded border border-[#D4CEBE]">
                            <option value="pending">pending</option>
                            <option value="successful">successful</option>
                            <option value="failed">failed</option>
                            <option value="refunded">refunded</option>
                            <option value="under_review">under_review</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'refunds' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
              {refunds.length === 0 ? (
                <p className="text-sm text-[#52635A]">No refund requests logged.</p>
              ) : (
                <div className="divide-y divide-[#ECE8DA]">
                  {refunds.map((r) => (
                    <div key={r.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm tabular-nums">
                      <div>
                        <p className="font-semibold">{r.reason}</p>
                        <p className="text-xs text-[#6B7A72]">Order: {r.orderId} · {formatNgn(r.amountNgn)}</p>
                      </div>
                      <select
                        aria-label={`Refund status for ${r.orderId}`}
                        value={r.status}
                        onChange={(e) => void updateRefundStatus(r, e.target.value as RefundRecord['status'])}
                        className="text-xs px-2 py-1 rounded border border-[#D4CEBE] shrink-0"
                      >
                        <option value="requested">requested</option>
                        <option value="under_review">under_review</option>
                        <option value="approved">approved</option>
                        <option value="rejected">rejected</option>
                        <option value="refunded">refunded</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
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
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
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
                    <select aria-label={`Ticket status ${t.subject}`} value={t.status} onChange={(e) => void updateTicketStatus(t, e.target.value as SupportTicketRecord['status'])} className="text-xs h-8 px-2 rounded border border-[#D4CEBE] shrink-0">
                      <option value="open">open</option>
                      <option value="in_progress">in_progress</option>
                      <option value="resolved">resolved</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'notifications' && (
            <form onSubmit={handleSendNotification} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4 max-w-2xl">
              <h2 className="text-lg font-bold text-[#123B2A]">Send In-App Notification</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select required value={notifForm.recipientId} onChange={(e) => setNotifForm({ ...notifForm, recipientId: e.target.value })} className="px-3 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                  <option value="">Select Recipient…</option>
                  {profiles.map((p) => <option key={p.uid} value={p.uid}>{p.displayName} ({p.email})</option>)}
                </select>
                <select value={notifForm.type} onChange={(e) => setNotifForm({ ...notifForm, type: e.target.value as typeof notifForm.type })} className="px-3 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                  <option value="system">System</option>
                  <option value="order">Order</option>
                  <option value="supplier">Supplier</option>
                  <option value="hub">Collection Hub</option>
                  <option value="refund">Refund</option>
                </select>
              </div>
              <input required value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} placeholder="Notification title" className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
              <textarea required rows={3} value={notifForm.message} onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })} placeholder="Message content" className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
              <button type="submit" className="px-6 py-2.5 rounded-full bg-[#123B2A] text-white text-xs font-bold cursor-pointer">Send Notification</button>
            </form>
          )}

          {tab === 'users' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                  <tr>
                    <th className="text-left px-4 py-3">Name</th>
                    <th className="text-left px-4 py-3">Email</th>
                    <th className="text-left px-4 py-3">Location</th>
                    <th className="text-left px-4 py-3">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DA]">
                  {paginate(filteredUsers).map((p) => (
                    <tr key={p.uid}>
                      <td className="px-4 py-3 font-semibold">{p.displayName}</td>
                      <td className="px-4 py-3 text-xs">{p.email}</td>
                      <td className="px-4 py-3 text-xs text-[#52635A]">{[p.city, p.state].filter(Boolean).join(', ') || '—'}</td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Role for ${p.email}`}
                          value={rolesMap[p.uid] || 'customer'}
                          onChange={(e) => void handleAssignRole(p.uid, e.target.value as UserRoleType)}
                          className="text-xs px-2 py-1 rounded border border-[#D4CEBE]"
                        >
                          <option value="customer">customer</option>
                          <option value="supplier">supplier</option>
                          <option value="hub_operator">hub_operator</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {renderPager(filteredUsers.length)}
            </div>
          )}

          {tab === 'reports' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  title: 'Orders Export (CSV)',
                  desc: `${orders.length} live/demo order reservations recorded in Firestore.`,
                  action: () =>
                    downloadCsv(
                      'buynbulk-orders.csv',
                      ['Code', 'Customer', 'Group Buy', 'Hub', 'Qty', 'Total NGN', 'Order Status', 'Payment Status', 'Demo'],
                      orders.map((o) => [o.collectionCode, o.customerName, o.groupBuyTitle, o.hubName, o.quantity, o.totalNgn, o.orderStatus, o.paymentStatus, String(o.isDemoData)])
                    ),
                },
                {
                  title: 'Suppliers Export (CSV)',
                  desc: `${suppliers.length} supplier profiles across verification states.`,
                  action: () =>
                    downloadCsv(
                      'buynbulk-suppliers.csv',
                      ['Business', 'Contact', 'Type', 'State', 'City', 'Verification Status'],
                      suppliers.map((s) => [s.businessName, s.contactName, s.businessType, s.state, s.city, s.verificationStatus])
                    ),
                },
                {
                  title: 'Group Buys Export (CSV)',
                  desc: `${groupBuys.length} published group purchase pools.`,
                  action: () =>
                    downloadCsv(
                      'buynbulk-group-buys.csv',
                      ['Title', 'Category', 'Unit Price NGN', 'Committed', 'Target', 'Closing Date', 'Hub', 'Status', 'Demo'],
                      groupBuys.map((g) => [g.title, g.category, g.unitPriceNgn, g.committedQty, g.targetQty, g.closingDate, g.hubName, g.status, String(g.isDemoData)])
                    ),
                },
              ].map((rep) => (
                <div key={rep.title} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-[#123B2A] mb-1">{rep.title}</h3>
                    <p className="text-xs text-[#52635A] leading-relaxed">{rep.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={rep.action}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#123B2A] text-white text-xs font-bold hover:bg-[#2F8F4E] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download CSV
                  </button>
                </div>
              ))}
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
