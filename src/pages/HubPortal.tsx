import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  MapPin,
  PackageCheck,
  ShieldAlert,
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

export function HubPortal() {
  const { user, authReady } = useAuth();
  const { hubs } = useData();
  const { navigate } = useRouter();

  const [applications, setApplications] = useState<HubApplicationRecord[]>([]);
  const [logs, setLogs] = useState<CollectionLogRecord[]>([]);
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
    try {
      const [appSnap, logSnap] = await Promise.all([
        getDocs(
          query(collection(db, 'hub_applications'), where('applicantId', '==', user.uid), limit(20))
        ),
        getDocs(
          query(collection(db, 'collections'), where('operatorId', '==', user.uid), limit(50))
        ),
      ]);
      setApplications(
        appSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<HubApplicationRecord, 'id'>),
        }))
      );
      setLogs(
        logSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CollectionLogRecord, 'id'>),
        }))
      );
    } catch (error) {
      console.error('Hub portal load error:', error);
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
        description="Sign in with Google to track your collection hub partner application, record incoming deliveries, and log damaged or collected items."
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
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'collections');
    }
  };

  return (
    <div className="bg-[#F8F5EA] min-h-[82vh] py-8">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#2F8F4E]">Collection Partner Portal</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123B2A]">
              Neighbourhood Hub Workspace
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('/become-hub')}
            className="px-5 py-2.5 rounded-full bg-[#123B2A] text-white text-xs font-bold hover:bg-[#2F8F4E] cursor-pointer"
          >
            New Hub Application
          </button>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p>
            Hub partner applications remain <strong>Pending</strong> until explicitly approved by an administrator.
          </p>
        </div>

        {feedback && (
          <div className="bg-[#E8F5EC] border border-[#2F8F4E]/30 rounded-xl px-4 py-3 text-sm text-[#123B2A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#2F8F4E]" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Applications */}
          <div className="lg:col-span-6 bg-white border border-[#E6E1D3] rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="w-5 h-5 text-[#2F8F4E]" />
              <h2 className="text-lg font-bold text-[#123B2A]">My Hub Applications</h2>
            </div>
            {applications.length === 0 ? (
              <p className="text-sm text-[#52635A]">
                You have not submitted a hub application yet.
              </p>
            ) : (
              <div className="divide-y divide-[#ECE8DA]">
                {applications.map((a) => (
                  <div key={a.id} className="py-3.5 text-sm flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#18231D]">{a.businessName}</p>
                      <p className="text-xs text-[#52635A]">
                        {a.city}, {a.state} · {a.address}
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

          {/* Log delivery / collection / damage */}
          <form onSubmit={handleLogRecord} className="lg:col-span-6 bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-[#2F8F4E]" />
              <h2 className="text-lg font-bold text-[#123B2A]">Log Handover or Issue</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="hl-type" className="block text-xs font-semibold mb-1">Record Type</label>
                <select id="hl-type" value={logForm.recordType} onChange={(e) => setLogForm({ ...logForm, recordType: e.target.value as CollectionLogRecord['recordType'] })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm">
                  <option value="delivery_received">Delivery Received</option>
                  <option value="customer_collected">Customer Collected</option>
                  <option value="damage_report">Damaged / Missing Goods</option>
                </select>
              </div>
              <div>
                <label htmlFor="hl-order" className="block text-xs font-semibold mb-1">Order / Ref ID *</label>
                <input id="hl-order" required value={logForm.orderId} onChange={(e) => setLogForm({ ...logForm, orderId: e.target.value })} placeholder="e.g. BNB-DEMO01" className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
              </div>
              <div>
                <label htmlFor="hl-exp" className="block text-xs font-semibold mb-1">Expected Qty</label>
                <input id="hl-exp" type="number" min="0" value={logForm.expectedQty} onChange={(e) => setLogForm({ ...logForm, expectedQty: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
              </div>
              <div>
                <label htmlFor="hl-rec" className="block text-xs font-semibold mb-1">Received / Handed Qty</label>
                <input id="hl-rec" type="number" min="0" value={logForm.receivedQty} onChange={(e) => setLogForm({ ...logForm, receivedQty: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
              </div>
            </div>
            <div>
              <label htmlFor="hl-notes" className="block text-xs font-semibold mb-1">Notes</label>
              <textarea id="hl-notes" rows={2} value={logForm.notes} onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm" />
            </div>
            <button type="submit" className="px-6 py-2.5 rounded-full bg-[#123B2A] text-white text-xs font-bold hover:bg-[#2F8F4E] cursor-pointer">
              Save Collection Record
            </button>
          </form>
        </div>

        {/* History */}
        <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <ClipboardList className="w-5 h-5 text-[#2F8F4E]" />
            <h2 className="text-lg font-bold text-[#123B2A]">Collection History</h2>
          </div>
          {logs.length === 0 ? (
            <p className="text-sm text-[#52635A]">No collection or delivery records logged yet.</p>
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
                  {logs.map((l) => (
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
      </div>
    </div>
  );
}
