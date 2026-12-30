import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  LogOut,
  Package,
  RefreshCw,
  Settings,
  ShoppingBag,
  Store,
  MapPin,
  ShieldCheck,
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
import { useData } from '../context/DataContext';
import { useRouter } from '../context/RouterContext';
import { SignInGate } from '../components/SignInGate';
import { formatNgn } from '../data/demoData';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { NotificationRecord, OrderRecord } from '../types';

type Tab = 'overview' | 'orders' | 'notifications' | 'settings';

export function CustomerDashboard() {
  const { user, profile, isAdmin, authReady, signOut, saveProfile } = useAuth();
  const { hubs, groupBuys } = useData();
  const { navigate } = useRouter();

  const [tab, setTab] = useState<Tab>('overview');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  const [profileForm, setProfileForm] = useState({
    displayName: '',
    phone: '',
    state: '',
    city: '',
    address: '',
    preferredHubId: '',
  });

  useEffect(() => {
    if (profile) {
      setProfileForm({
        displayName: profile.displayName || '',
        phone: profile.phone || '',
        state: profile.state || '',
        city: profile.city || '',
        address: profile.address || '',
        preferredHubId: profile.preferredHubId || '',
      });
    }
  }, [profile]);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [ordSnap, notifSnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), where('customerId', '==', user.uid), limit(50))),
        getDocs(
          query(collection(db, 'notifications'), where('recipientId', '==', user.uid), limit(50))
        ),
      ]);
      setOrders(
        ordSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))
      );
      setNotifications(
        notifSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<NotificationRecord, 'id'>),
        }))
      );
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) {
      void loadData();
    }
  }, [authReady, user, loadData]);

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
        title="Sign in to Your Account"
        description="Sign in with Google to view your group purchase reservations, collection codes, notifications, and profile settings."
      />
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeOrders = orders.filter(
    (o) => o.orderStatus !== 'collected' && o.orderStatus !== 'cancelled'
  );
  const estimatedDemoSavings = orders.reduce((sum, o) => {
    const gb = groupBuys.find((g) => g.id === o.groupBuyId);
    if (!gb || gb.marketPriceNgn <= o.unitPriceNgn) return sum;
    return sum + (gb.marketPriceNgn - o.unitPriceNgn) * o.quantity;
  }, 0);
  const filteredOrders = orders.filter((o) => {
    const matchesStatus = orderStatusFilter === 'all' || o.orderStatus === orderStatusFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      o.groupBuyTitle.toLowerCase().includes(q) ||
      o.collectionCode.toLowerCase().includes(q) ||
      o.hubName.toLowerCase().includes(q);
    return matchesStatus && matchesQ;
  });

  const handleMarkCollected = async (order: OrderRecord) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        orderStatus: 'collected',
        updatedAt: serverTimestamp(),
      });
      setFeedback(`Collection confirmed for ${order.collectionCode}.`);
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleCancelReservation = async (order: OrderRecord) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        orderStatus: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      setFeedback(`Reservation ${order.collectionCode} cancelled.`);
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleRequestRefund = async (order: OrderRecord) => {
    try {
      await addDoc(collection(db, 'refunds'), {
        orderId: order.id,
        customerId: user.uid,
        amountNgn: order.totalNgn,
        reason: `Customer refund review request for order ${order.collectionCode}.`,
        status: 'requested',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFeedback(`Refund review request logged for ${order.collectionCode}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'refunds');
    }
  };

  const handleMarkRead = async (notif: NotificationRecord) => {
    try {
      await updateDoc(doc(db, 'notifications', notif.id), { read: true });
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${notif.id}`);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    await saveProfile(profileForm);
    setFeedback('Profile settings saved.');
  };

  return (
    <div className="bg-[#F8F5EA] min-h-[82vh]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-[#123B2A] text-white rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="pb-4 mb-4 border-b border-white/10">
              <p className="text-xs text-white/65">Customer Account</p>
              <p className="font-bold text-base truncate mt-0.5">
                {profile?.displayName || user.displayName || 'Customer'}
              </p>
              <p className="text-xs text-white/65 truncate">{user.email}</p>
            </div>

            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {[
                { id: 'overview', label: 'Overview', icon: ShoppingBag },
                { id: 'orders', label: 'My Orders', icon: Package },
                { id: 'notifications', label: `Notifications (${unreadCount})`, icon: Bell },
                { id: 'settings', label: 'Settings', icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id as Tab)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2F8F4E] text-white'
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-6 pt-5 border-t border-white/10 space-y-1">
              <p className="px-3 text-[11px] font-semibold text-white/50 mb-2">Other Portals</p>
              <button
                type="button"
                onClick={() => navigate('/supplier')}
                className="w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-xs text-white/80 hover:bg-white/10 cursor-pointer"
              >
                <Store className="w-4 h-4" />
                Supplier Portal
              </button>
              <button
                type="button"
                onClick={() => navigate('/hub')}
                className="w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-xs text-white/80 hover:bg-white/10 cursor-pointer"
              >
                <MapPin className="w-4 h-4" />
                Collection Hub Portal
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-xs text-[#F4B400] hover:bg-white/10 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Admin Dashboard
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void signOut()}
            className="mt-6 flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold text-white/80 hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123B2A]">
                Welcome back, {profile?.displayName || user.displayName || 'Customer'}
              </h1>
              <p className="text-xs text-[#52635A] mt-1">
                Demonstration reservations only · Real payment collection is currently disabled.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadData()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#E2DDD0] text-xs font-semibold text-[#123B2A] hover:bg-[#ECE8DA] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="px-4 py-2 rounded-full bg-[#123B2A] text-white text-xs font-bold hover:bg-[#2F8F4E] cursor-pointer"
              >
                Explore Group Buys
              </button>
            </div>
          </div>

          {feedback && (
            <div className="bg-[#E8F5EC] border border-[#2F8F4E]/30 text-[#123B2A] text-sm rounded-xl px-4 py-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2F8F4E]" />
              <span>{feedback}</span>
            </div>
          )}

          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
                <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
                  <p className="text-xs text-[#6B7A72] mb-1">Active Reservations</p>
                  <p className="text-2xl font-extrabold text-[#123B2A]">{activeOrders.length}</p>
                </div>
                <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
                  <p className="text-xs text-[#6B7A72] mb-1">Total Orders Recorded</p>
                  <p className="text-2xl font-extrabold text-[#123B2A]">{orders.length}</p>
                </div>
                <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
                  <p className="text-xs text-[#6B7A72] mb-1">Est. Savings (Demo)</p>
                  <p className="text-2xl font-extrabold text-[#2F8F4E]">{formatNgn(estimatedDemoSavings)}</p>
                </div>
                <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
                  <p className="text-xs text-[#6B7A72] mb-1">Unread Alerts</p>
                  <p className="text-2xl font-extrabold text-[#123B2A]">{unreadCount}</p>
                </div>
              </div>

              {activeOrders.length > 0 && (
                <div className="bg-[#EEF0CE] border border-[#DCE0B2] rounded-2xl p-5 text-sm text-[#123B2A]">
                  <p className="font-bold mb-1">Collection Instructions</p>
                  <p className="text-xs text-[#3D4E44] leading-relaxed">
                    Once live operations open and your order status changes to <strong>ready_for_collection</strong>, visit your assigned neighbourhood hub with your unique <strong>BNB-XXXXXX</strong> collection code to inspect and confirm receipt.
                  </p>
                </div>
              )}

              <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-[#123B2A]">Current Group Purchases</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-semibold text-[#2F8F4E] hover:underline cursor-pointer"
                  >
                    View all
                  </button>
                </div>
                {orders.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-sm text-[#52635A] mb-4">
                      You have not joined any sample group buys yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/explore')}
                      className="px-5 py-2.5 rounded-full bg-[#123B2A] text-white text-xs font-semibold hover:bg-[#2F8F4E] cursor-pointer"
                    >
                      Browse Group Buys
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#ECE8DA]">
                    {orders.slice(0, 4).map((o) => (
                      <div key={o.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                        <div>
                          <p className="font-bold text-[#18231D]">{o.groupBuyTitle}</p>
                          <p className="text-xs text-[#52635A]">
                            {o.quantity} unit{o.quantity > 1 ? 's' : ''} · {o.hubName} · Code:{' '}
                            <span className="font-mono font-semibold">{o.collectionCode}</span>
                          </p>
                        </div>
                        <div className="text-left sm:text-right tabular-nums">
                          <p className="font-bold text-[#123B2A]">{formatNgn(o.totalNgn)}</p>
                          <p className="text-xs text-amber-800">{o.orderStatus.replace(/_/g, ' ')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
                <h2 className="text-lg font-bold text-[#123B2A] mb-3">Open Sample Pools</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {groupBuys.slice(0, 4).map((gb) => (
                    <button
                      key={gb.id}
                      type="button"
                      onClick={() => navigate(`/group-buy/${gb.id}`)}
                      className="text-left p-3.5 rounded-xl border border-[#ECE8DA] hover:border-[#2F8F4E] flex items-center gap-3 transition-colors cursor-pointer"
                    >
                      <img src={gb.imageUrl} alt={gb.title} className="w-14 h-14 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#18231D] truncate">{gb.title}</p>
                        <p className="text-xs text-[#2F8F4E] font-semibold tabular-nums">
                          {formatNgn(gb.unitPriceNgn)} · DEMO
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'orders' && (
            <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-[#ECE8DA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#123B2A]">Order Reservations</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search code or item…"
                    className="px-3 py-1.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-xs"
                  />
                  <select
                    aria-label="Filter orders by status"
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-xs"
                  >
                    <option value="all">All Statuses</option>
                    <option value="awaiting_payment_config">Awaiting Payment Config</option>
                    <option value="sourcing">Sourcing</option>
                    <option value="at_hub">At Hub</option>
                    <option value="ready_for_collection">Ready for Collection</option>
                    <option value="collected">Collected</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
              {filteredOrders.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#52635A]">No matching orders found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                      <tr>
                        <th className="text-left px-4 py-3 font-semibold">Produce & Code</th>
                        <th className="text-left px-4 py-3 font-semibold">Hub</th>
                        <th className="text-right px-4 py-3 font-semibold">Qty</th>
                        <th className="text-right px-4 py-3 font-semibold">Total</th>
                        <th className="text-left px-4 py-3 font-semibold">Order / Payment</th>
                        <th className="text-right px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE8DA] tabular-nums">
                      {filteredOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-[#FAF8F2]">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#18231D]">{o.groupBuyTitle}</p>
                            <p className="text-xs font-mono text-[#6B7A72]">{o.collectionCode}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#52635A]">{o.hubName}</td>
                          <td className="px-4 py-3 text-right">{o.quantity}</td>
                          <td className="px-4 py-3 text-right font-semibold text-[#123B2A]">{formatNgn(o.totalNgn)}</td>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-medium text-[#18231D]">{o.orderStatus.replace(/_/g, ' ')}</p>
                            <p className="text-amber-800">Payment: {o.paymentStatus}</p>
                          </td>
                          <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                            {o.orderStatus === 'ready_for_collection' && (
                              <button
                                type="button"
                                onClick={() => void handleMarkCollected(o)}
                                className="text-xs font-semibold text-[#2F8F4E] hover:underline cursor-pointer"
                              >
                                Confirm Collected
                              </button>
                            )}
                            {o.orderStatus === 'awaiting_payment_config' && (
                              <button
                                type="button"
                                onClick={() => void handleCancelReservation(o)}
                                className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleRequestRefund(o)}
                              className="text-xs font-semibold text-[#52635A] hover:underline cursor-pointer"
                            >
                              Refund Help
                            </button>
                          </td>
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
              <h2 className="text-lg font-bold text-[#123B2A] mb-4">Notifications</h2>
              {notifications.length === 0 ? (
                <p className="text-sm text-[#52635A]">No notifications yet.</p>
              ) : (
                <div className="divide-y divide-[#ECE8DA]">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-3.5 flex items-start justify-between gap-4">
                      <div>
                        <p className={`text-sm font-semibold ${n.read ? 'text-[#52635A]' : 'text-[#123B2A]'}`}>
                          {n.title}
                        </p>
                        <p className="text-xs text-[#52635A] mt-0.5">{n.message}</p>
                      </div>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => void handleMarkRead(n)}
                          className="text-xs font-semibold text-[#2F8F4E] whitespace-nowrap cursor-pointer"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'settings' && (
            <form onSubmit={handleSaveProfile} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#123B2A]">Account Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="p-name" className="block text-xs font-semibold mb-1">Display Name</label>
                  <input id="p-name" required value={profileForm.displayName} onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="p-phone" className="block text-xs font-semibold mb-1">Phone Number</label>
                  <input id="p-phone" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="p-state" className="block text-xs font-semibold mb-1">State</label>
                  <input id="p-state" value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="p-city" className="block text-xs font-semibold mb-1">City</label>
                  <input id="p-city" value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
              </div>
              <div>
                <label htmlFor="p-addr" className="block text-xs font-semibold mb-1">Address</label>
                <input id="p-addr" value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
              </div>
              <div>
                <label htmlFor="p-hub" className="block text-xs font-semibold mb-1">Preferred Collection Hub</label>
                <select id="p-hub" value={profileForm.preferredHubId} onChange={(e) => setProfileForm({ ...profileForm, preferredHubId: e.target.value })} className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                  <option value="">Select a hub</option>
                  {hubs.map((h) => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="px-6 py-2.5 rounded-full bg-[#123B2A] text-white text-sm font-semibold hover:bg-[#2F8F4E] cursor-pointer">
                Save Profile
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
