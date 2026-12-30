import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Info,
  MapPin,
  Minus,
  Plus,
  Share2,
  ShieldAlert,
  Store,
} from 'lucide-react';
import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { formatNgn, generateCollectionCode } from '../data/demoData';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';

export function GroupBuyDetailPage({ groupBuyId }: { groupBuyId: string }) {
  const { groupBuys, hubs, refreshCatalog } = useData();
  const { user, profile, signInWithGoogle, signingIn } = useAuth();
  const { navigate } = useRouter();

  const item = useMemo(
    () => groupBuys.find((gb) => gb.id === groupBuyId) || null,
    [groupBuys, groupBuyId]
  );

  const [quantity, setQuantity] = useState(1);
  const [selectedHubId, setSelectedHubId] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    orderId: string;
    collectionCode: string;
    totalNgn: number;
    quantity: number;
    hubName: string;
  } | null>(null);

  if (!item) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#123B2A] mb-2">Group Buy Not Found</h1>
        <p className="text-sm text-[#52635A] mb-6">
          This listing may have been removed or the link is incorrect.
        </p>
        <button
          type="button"
          onClick={() => navigate('/explore')}
          className="px-6 py-2.5 rounded-full bg-[#123B2A] text-white text-sm font-semibold hover:bg-[#2F8F4E] cursor-pointer"
        >
          Back to Marketplace
        </button>
      </div>
    );
  }

  const effectiveHubId = selectedHubId || item.hubId;
  const chosenHub = hubs.find((h) => h.id === effectiveHubId) || {
    id: item.hubId,
    name: item.hubName,
  };

  const remaining = Math.max(0, item.targetQty - item.committedQty);
  const maxAllowed = Math.min(item.maxQtyPerUser, Math.max(1, remaining));
  const pct = Math.min(100, Math.round((item.committedQty / Math.max(1, item.targetQty)) * 100));
  const totalNgn = item.unitPriceNgn * quantity;

  const handleConfirmReservation = async () => {
    setErrorMsg(null);
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!user.emailVerified) {
      setErrorMsg('Please verify your email address before reserving an order.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Please review and accept the order and refund terms before confirming.');
      return;
    }
    if (quantity < item.minQtyPerUser || quantity > item.maxQtyPerUser) {
      setErrorMsg(`Quantity must be between ${item.minQtyPerUser} and ${item.maxQtyPerUser}.`);
      return;
    }

    setSubmitting(true);
    const orderRef = doc(collection(db, 'orders'));
    const notifRef = doc(collection(db, 'notifications'));
    const collectionCode = generateCollectionCode();

    try {
      const batch = writeBatch(db);
      batch.set(orderRef, {
        customerId: user.uid,
        customerName: (profile?.displayName || user.displayName || 'Customer').slice(0, 120),
        groupBuyId: item.id,
        groupBuyTitle: item.title,
        hubId: chosenHub.id,
        hubName: chosenHub.name,
        quantity,
        unitPriceNgn: item.unitPriceNgn,
        totalNgn,
        paymentStatus: 'pending',
        orderStatus: 'awaiting_payment_config',
        collectionCode,
        refundTermsAccepted: true,
        isDemoData: item.isDemoData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(notifRef, {
        recipientId: user.uid,
        title: `Reservation created: ${item.title}`,
        message: `Demo reservation ${collectionCode} (${quantity} unit${quantity > 1 ? 's' : ''}) recorded for ${chosenHub.name}. Real payment is disabled pending provider configuration.`,
        type: 'order',
        read: false,
        createdAt: serverTimestamp(),
      });

      // Only increment committedQty when this groupBuy actually exists in Firestore
      const gbDoc = await getDoc(doc(db, 'group_buys', item.id));
      if (gbDoc.exists()) {
        const gbData = gbDoc.data() as { committedQty?: number; targetQty?: number; status?: string };
        const nextQty = (gbData.committedQty || 0) + quantity;
        if (gbData.status === 'open' && nextQty <= (gbData.targetQty || item.targetQty)) {
          batch.update(doc(db, 'group_buys', item.id), {
            committedQty: nextQty,
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
      setConfirmation({
        orderId: orderRef.id,
        collectionCode,
        totalNgn,
        quantity,
        hubName: chosenHub.name,
      });
      await refreshCatalog();
    } catch (error) {
      setErrorMsg('Unable to save reservation right now. Please try again.');
      handleFirestoreError(error, OperationType.CREATE, `orders/${orderRef.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F5EA] py-8 sm:py-10 min-h-[80vh]">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#123B2A] hover:text-[#2F8F4E] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Explore Group Buys
          </button>
          <button
            type="button"
            onClick={() => {
              const url = window.location.href;
              if (navigator.clipboard?.writeText) {
                void navigator.clipboard.writeText(url).then(() => {
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2500);
                });
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#D4CEBE] text-xs font-semibold text-[#123B2A] hover:bg-[#ECE8DA] cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            {copiedLink ? 'Link Copied' : 'Share Pool'}
          </button>
        </div>

        {confirmation ? (
          <div className="bg-white border border-[#E6E1D3] rounded-2xl p-8 max-w-2xl mx-auto">
            <div className="w-12 h-12 rounded-full bg-[#E8F5EC] text-[#2F8F4E] flex items-center justify-center mb-4">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-xs font-semibold text-amber-800 mb-1">
              DEMO RESERVATION · No payment has been charged
            </p>
            <h1 className="text-2xl font-extrabold text-[#123B2A] mb-3">
              Participation Recorded
            </h1>
            <p className="text-sm text-[#52635A] mb-6 leading-relaxed">
              Your demonstration reservation for <strong>{item.title}</strong> is saved in your account with status <strong>awaiting_payment_config</strong>. Real payment collection remains disabled until a licensed Nigerian payment provider is configured.
            </p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-[#E6E1D3] text-sm mb-6 tabular-nums">
              <div>
                <dt className="text-xs text-[#6B7A72]">Collection Code</dt>
                <dd className="font-bold text-[#123B2A] font-mono">{confirmation.collectionCode}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7A72]">Estimated Total</dt>
                <dd className="font-bold text-[#123B2A]">{formatNgn(confirmation.totalNgn)}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7A72]">Quantity</dt>
                <dd className="font-semibold text-[#18231D]">
                  {confirmation.quantity} × {item.unitLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7A72]">Selected Hub</dt>
                <dd className="font-semibold text-[#18231D]">{confirmation.hubName}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="px-6 py-2.5 rounded-full bg-[#123B2A] text-white text-sm font-semibold hover:bg-[#2F8F4E] cursor-pointer"
              >
                View My Dashboard
              </button>
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="px-6 py-2.5 rounded-full border border-[#123B2A] text-[#123B2A] text-sm font-semibold hover:bg-[#ECE8DA] cursor-pointer"
              >
                Browse More Produce
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left image & info */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white border border-[#E6E1D3] rounded-2xl overflow-hidden">
                <div className="aspect-[16/10] bg-[#ECE8DA] overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#52635A] mb-2">
                    <span>
                      {item.category} · {item.unitLabel}
                    </span>
                    {item.isDemoData && (
                      <span className="text-amber-800 font-semibold">DEMO DATA</span>
                    )}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123B2A] mb-3">
                    {item.title}
                  </h1>
                  <p className="text-sm text-[#52635A] leading-relaxed mb-5">
                    {item.description}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-[#E6E1D3] text-sm">
                    <div className="flex items-start gap-2.5">
                      <Calendar className="w-4 h-4 text-[#2F8F4E] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-[#6B7A72]">Closing Date</p>
                        <p className="font-semibold text-[#18231D]">{item.closingDate}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#2F8F4E] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-[#6B7A72]">Default Hub</p>
                        <p className="font-semibold text-[#18231D]">{item.hubName}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Store className="w-4 h-4 text-[#2F8F4E] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-[#6B7A72]">Supplier Display</p>
                        <p className="font-semibold text-[#18231D]">
                          {item.supplierApprovedForDisplay
                            ? item.supplierName
                            : 'Pending verification'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Terms & Refund Policy */}
              <div className="bg-white border border-[#E6E1D3] rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#123B2A]">
                  <Info className="w-5 h-5 text-[#2F8F4E]" />
                  <h2 className="text-lg font-bold">Order & Refund Terms</h2>
                </div>
                <div className="space-y-3 text-sm text-[#52635A] leading-relaxed">
                  <p>
                    <strong className="text-[#18231D]">Order Terms:</strong> {item.orderTerms}
                  </p>
                  <p>
                    <strong className="text-[#18231D]">Refund Terms:</strong> {item.refundTerms}
                  </p>
                </div>
              </div>
            </div>

            {/* Right contiguous purchase module */}
            <aside className="lg:col-span-5 bg-white border border-[#E6E1D3] rounded-2xl p-6 lg:sticky lg:top-24">
              <div className="flex items-baseline gap-2.5 mb-4 tabular-nums">
                <span className="text-3xl font-extrabold text-[#123B2A]">
                  {formatNgn(item.unitPriceNgn)}
                </span>
                <span className="text-xs text-[#6B7A72]">per {item.unitLabel}</span>
                {item.marketPriceNgn > item.unitPriceNgn && (
                  <span className="text-sm text-[#6B7A72] line-through ml-auto">
                    {formatNgn(item.marketPriceNgn)}
                  </span>
                )}
              </div>

              {/* Progress */}
              <div className="mb-5">
                <div className="flex justify-between text-xs mb-1.5 tabular-nums">
                  <span className="font-semibold text-[#2F8F4E]">{pct}% of target committed</span>
                  <span className="text-[#52635A]">
                    {item.committedQty}/{item.targetQty} units
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#ECE8DA] overflow-hidden">
                  <div className="h-full bg-[#2F8F4E] rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-[#6B7A72] mt-1.5 tabular-nums">
                  Min: {item.minQtyPerUser} · Max per user: {item.maxQtyPerUser}
                </p>
              </div>

              {/* Quantity stepper */}
              <div className="mb-4">
                <span className="block text-xs font-semibold text-[#18231D] mb-2">
                  Select Quantity
                </span>
                <div className="inline-flex items-center border border-[#D4CEBE] rounded-lg overflow-hidden">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= item.minQtyPerUser}
                    onClick={() => setQuantity((q) => Math.max(item.minQtyPerUser, q - 1))}
                    className="w-11 h-10 flex items-center justify-center text-[#123B2A] hover:bg-[#F8F5EA] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center text-sm font-bold tabular-nums text-[#18231D]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= maxAllowed}
                    onClick={() => setQuantity((q) => Math.min(maxAllowed, q + 1))}
                    className="w-11 h-10 flex items-center justify-center text-[#123B2A] hover:bg-[#F8F5EA] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Hub selection */}
              <div className="mb-5">
                <label htmlFor="detail-hub-select" className="block text-xs font-semibold text-[#18231D] mb-2">
                  Collection Hub
                </label>
                <select
                  id="detail-hub-select"
                  value={effectiveHubId}
                  onChange={(e) => setSelectedHubId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#F8F5EA] border border-[#D4CEBE] text-sm text-[#18231D]"
                >
                  {hubs.map((hub) => (
                    <option key={hub.id} value={hub.id}>
                      {hub.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Summary */}
              <div className="border-t border-b border-[#E6E1D3] py-4 mb-5 space-y-2 text-sm tabular-nums">
                <div className="flex justify-between text-[#52635A]">
                  <span>
                    {quantity} × {formatNgn(item.unitPriceNgn)}
                  </span>
                  <span>{formatNgn(totalNgn)}</span>
                </div>
                <div className="flex justify-between text-[#52635A]">
                  <span>Payment collection</span>
                  <span className="text-amber-800 font-medium">Disabled (Demo)</span>
                </div>
                <div className="flex justify-between font-bold text-[#123B2A] pt-2 border-t border-[#ECE8DA]">
                  <span>Estimated Total</span>
                  <span>{formatNgn(totalNgn)}</span>
                </div>
              </div>

              {/* Payment safety disclosure */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 mb-4 flex gap-2.5 text-xs text-amber-950 leading-relaxed">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p>
                  No real payment or card collection occurs in this version. Submitting records a test reservation marked <strong>awaiting_payment_config</strong>.
                </p>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#52635A] mb-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-[#D4CEBE] accent-[#123B2A]"
                />
                <span>
                  I understand this is a demonstration reservation and have reviewed the order and refund terms.
                </span>
              </label>

              {errorMsg && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4">
                  {errorMsg}
                </p>
              )}

              <button
                type="button"
                disabled={submitting || signingIn}
                onClick={() => void handleConfirmReservation()}
                className="w-full py-3.5 px-6 rounded-full bg-[#123B2A] text-white text-sm font-bold hover:bg-[#2F8F4E] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {!user
                  ? signingIn
                    ? 'Signing in…'
                    : 'Sign in with Google to Reserve'
                  : submitting
                    ? 'Saving reservation…'
                    : 'Confirm Demo Reservation'}
              </button>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
