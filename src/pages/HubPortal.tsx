import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  MapPin,
  PackageCheck,
  RefreshCw,
  ShieldAlert,
  Truck,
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
import { useData } from '../context/DataContext';
import { useRouter } from '../context/RouterContext';
import { SignInGate } from '../components/SignInGate';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { CollectionLogRecord, HubApplicationRecord } from '../types';

type HubTab = 'applications' | 'deliveries' | 'log' | 'history';

export function HubPortal() {
  const { user, authReady } = useAuth();
  const { hubs, groupBuys } = useData();
  const { navigate } = useRouter();

  const [tab, setTab] = useState<HubTab>('applications');
  const [applications, setApplications] = useState<HubApplicationRecord[]>([]);
  const [logs, setLogs] = useState<CollectionLogRecord[]>([]);
  const [filterType, setFilterType] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [logForm, setLogForm] = useState({
    orderId: '',
    hubId: hubs[0]?.id || 'hub-lagos-ikeja',
    recordType: 'delivery_received' as CollectionLogRecord['recordType'],
    expectedQty: '1',
    receivedQty: '1',
    notes: '',
  });

  const loadHubData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [appSnap, logSnap] = await Promise.all([
        getDocs(query(collection(db, 'hub_applications'), where('applicantId', '==', user.uid), limit(20))),
        getDocs(query(collection(db, 'collections'), where('operatorId', '==', user.uid), limit(50))),
      ]);
      setApplications(appSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HubApplicationRecord, 'id'>) })));
      setLogs(logSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CollectionLogRecord, 'id'>) })));
    } catch (error) {
      console.error('Hub portal load error:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) {
      void loadHubData();
    }
  }, [authReady, user, loadHubData]);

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
        title="Collection Hub Portal Sign-In"
        description="Sign in with Google to track your collection hub partner application, view expected pool deliveries, and log incoming goods or customer collections."
        icon="shield"
      />
    );
  }

  const handleLogRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const sanitizedOrderId = logForm.orderId.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (!sanitizedOrderId) return;
    try {
      await addDoc(collection(db, 'collections'), {
        orderId: sanitizedOrderId.slice(0, 128),
        hubId: logForm.hubId,
        operatorId: user.uid,
        recordType: logForm.recordType,
        expectedQty: Number(logForm.expectedQty) || 0,
        receivedQty: Number(logForm.receivedQty) || 0,
        notes: logForm.notes.trim().slice(0, 1000),
        createdAt: serverTimestamp(),
      });
      setFeedback(`Record logged (${logForm.recordType.replace(/_/g, ' ')}).`);
      setLogForm({ ...logForm, orderId: '', notes: '' });
      await loadHubData();
      setTab('history');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'collections');
    }
  };

  const approvedApps = applications.filter((a) => a.status === 'approved');
  const filteredLogs = logs.filter((l) => filterType === 'all' || l.recordType === filterType);

  return (
    <div className="bg-[#F8F5EA] min-h-[82vh] py-8">
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#2F8F4E]">Collection Partner Portal</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123B2A]">
              Neighbourhood Hub Workspace
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadHubData()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#E2DDD0] text-xs font-semibold text-[#123B2A] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => navigate('/become-hub')}
              className="px-5 py-2 rounded-full bg-[#123B2A] text-white text-xs font-bold hover:bg-[#2F8F4E] cursor-pointer"
            >
              New Hub Application
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 tabular-nums">
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
            <p className="text-xs text-[#6B7A72] mb-1">Applications</p>
            <p className="text-2xl font-extrabold text-[#123B2A]">{applications.length}</p>
          </div>
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
            <p className="text-xs text-[#6B7A72] mb-1">Approved Hubs</p>
            <p className="text-2xl font-extrabold text-[#2F8F4E]">{approvedApps.length}</p>
          </div>
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
            <p className="text-xs text-[#6B7A72] mb-1">Collection Records</p>
            <p className="text-2xl font-extrabold text-[#123B2A]">{logs.length}</p>
          </div>
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-5">
            <p className="text-xs text-[#6B7A72] mb-1">Damage Reports</p>
            <p className="text-2xl font-extrabold text-amber-700">
              {logs.filter((l) => l.recordType === 'damage_report').length}
            </p>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p>
            Hub partner applications remain <strong>Pending</strong> until explicitly approved by an administrator. Individual customer PII is restricted to administrators.
          </p>
        </div>

        {feedback && (
          <div className="bg-[#E8F5EC] border border-[#2F8F4E]/30 rounded-xl px-4 py-3 text-sm text-[#123B2A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#2F8F4E]" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Responsive tab bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'applications', label: 'Applications & Profile', icon: MapPin },
            { id: 'deliveries', label: 'Expected Pool Deliveries', icon: Truck },
            { id: 'log', label: 'Record Handover / Issue', icon: PackageCheck },
            { id: 'history', label: `History (${logs.length})`, icon: ClipboardList },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as HubTab)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#123B2A] text-white'
                    : 'bg-white border border-[#E2DDD0] text-[#52635A] hover:text-[#123B2A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'applications' && (
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[#123B2A] mb-4">My Hub Applications</h2>
            {applications.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-[#52635A] mb-4">You have not submitted a hub application yet.</p>
                <button
                  type="button"
                  onClick={() => navigate('/become-hub')}
                  className="px-5 py-2.5 rounded-full bg-[#123B2A] text-white text-xs font-semibold cursor-pointer"
                >
                  Apply to Host a Hub
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#ECE8DA]">
                {applications.map((a) => (
                  <div key={a.id} className="py-4 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#18231D]">{a.businessName}</p>
                      <p className="text-xs text-[#52635A]">
                        {a.city}, {a.state} · {a.address}
                      </p>
                      <p className="text-xs text-[#6B7A72] mt-0.5">
                        Contact: {a.contactName} · {a.phone} {a.storageCapacity ? `· ${a.storageCapacity}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-amber-800 capitalize shrink-0">
                      {a.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'deliveries' && (
          <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#ECE8DA]">
              <h2 className="text-lg font-bold text-[#123B2A]">Expected Group Buy Deliveries</h2>
              <p className="text-xs text-[#52635A] mt-0.5">
                Aggregate pool targets by hub. Sample entries are labelled DEMO DATA.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                  <tr>
                    <th className="text-left px-4 py-3">Group Buy</th>
                    <th className="text-left px-4 py-3">Hub</th>
                    <th className="text-right px-4 py-3">Committed / Target</th>
                    <th className="text-left px-4 py-3">Closing Date</th>
                    <th className="text-left px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DA] tabular-nums">
                  {groupBuys.map((gb) => (
                    <tr key={gb.id}>
                      <td className="px-4 py-3 font-semibold">
                        {gb.title} {gb.isDemoData && <span className="text-[11px] text-amber-800 ml-1">DEMO</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#52635A]">{gb.hubName}</td>
                      <td className="px-4 py-3 text-right">{gb.committedQty} / {gb.targetQty}</td>
                      <td className="px-4 py-3 text-xs">{gb.closingDate}</td>
                      <td className="px-4 py-3 text-xs capitalize">{gb.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'log' && (
          <form onSubmit={handleLogRecord} className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4 max-w-2xl">
            <h2 className="text-lg font-bold text-[#123B2A]">Log Delivery, Handover or Damage Report</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="hl-type" className="block text-xs font-semibold mb-1">Record Type</label>
                <select id="hl-type" value={logForm.recordType} onChange={(e) => setLogForm({ ...logForm, recordType: e.target.value as CollectionLogRecord['recordType'] })} className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                  <option value="delivery_received">Delivery Received</option>
                  <option value="customer_collected">Customer Collected</option>
                  <option value="damage_report">Damaged / Missing Goods</option>
                </select>
              </div>
              <div>
                <label htmlFor="hl-hub" className="block text-xs font-semibold mb-1">Hub Location</label>
                <select id="hl-hub" value={logForm.hubId} onChange={(e) => setLogForm({ ...logForm, hubId: e.target.value })} className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                  {hubs.map((h) => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hl-order" className="block text-xs font-semibold mb-1">Order / Collection Code *</label>
                <input id="hl-order" required value={logForm.orderId} onChange={(e) => setLogForm({ ...logForm, orderId: e.target.value })} placeholder="e.g. BNB-DEMO01" className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="hl-exp" className="block text-xs font-semibold mb-1">Expected</label>
                  <input id="hl-exp" type="number" min="0" value={logForm.expectedQty} onChange={(e) => setLogForm({ ...logForm, expectedQty: e.target.value })} className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
                <div>
                  <label htmlFor="hl-rec" className="block text-xs font-semibold mb-1">Actual</label>
                  <input id="hl-rec" type="number" min="0" value={logForm.receivedQty} onChange={(e) => setLogForm({ ...logForm, receivedQty: e.target.value })} className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
                </div>
              </div>
            </div>
            <div>
              <label htmlFor="hl-notes" className="block text-xs font-semibold mb-1">Inspection / Handover Notes</label>
              <textarea id="hl-notes" rows={3} value={logForm.notes} onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })} className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
            </div>
            <button type="submit" className="px-6 py-2.5 rounded-full bg-[#123B2A] text-white text-sm font-bold hover:bg-[#2F8F4E] cursor-pointer">
              Save Collection Record
            </button>
          </form>
        )}

        {tab === 'history' && (
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#123B2A]">Collection History</h2>
              <select
                aria-label="Filter collection history"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="text-xs px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE]"
              >
                <option value="all">All Record Types</option>
                <option value="delivery_received">Deliveries Received</option>
                <option value="customer_collected">Customer Collections</option>
                <option value="damage_report">Damage Reports</option>
              </select>
            </div>
            {filteredLogs.length === 0 ? (
              <p className="text-sm text-[#52635A]">No matching collection records found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8F5EA] text-xs text-[#52635A]">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold">Order ID</th>
                      <th className="text-left px-3 py-2 font-semibold">Type</th>
                      <th className="text-right px-3 py-2 font-semibold">Expected</th>
                      <th className="text-right px-3 py-2 font-semibold">Actual</th>
                      <th className="text-left px-3 py-2 font-semibold">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE8DA] tabular-nums">
                    {filteredLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="px-3 py-2.5 font-mono text-xs">{l.orderId}</td>
                        <td className="px-3 py-2.5 capitalize">{l.recordType.replace(/_/g, ' ')}</td>
                        <td className="px-3 py-2.5 text-right">{l.expectedQty}</td>
                        <td className="px-3 py-2.5 text-right">{l.receivedQty}</td>
                        <td className="px-3 py-2.5 text-xs text-[#52635A]">{l.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
