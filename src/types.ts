export type UserRoleType = 'customer' | 'supplier' | 'hub_operator' | 'admin';

export type VerificationStatus = 'pending' | 'under_review' | 'approved' | 'rejected';

export type GroupBuyStatus =
  | 'open'
  | 'target_met'
  | 'sourcing'
  | 'distributing'
  | 'completed'
  | 'cancelled';

export type PaymentStatus =
  | 'pending'
  | 'successful'
  | 'failed'
  | 'refunded'
  | 'under_review';

export type OrderStatus =
  | 'reserved'
  | 'awaiting_payment_config'
  | 'sourcing'
  | 'at_hub'
  | 'ready_for_collection'
  | 'collected'
  | 'cancelled';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  state?: string;
  city?: string;
  address?: string;
  preferredHubId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface CollectionHub {
  id: string;
  operatorId?: string;
  name: string;
  state: string;
  city: string;
  address: string;
  contactPhone?: string;
  operatingHours?: string;
  status: 'pending' | 'approved' | 'suspended';
  isDemoData: boolean;
}

export interface GroupBuy {
  id: string;
  title: string;
  category: string;
  unitLabel: string;
  description: string;
  unitPriceNgn: number;
  marketPriceNgn: number;
  minQtyPerUser: number;
  maxQtyPerUser: number;
  targetQty: number;
  committedQty: number;
  closingDate: string;
  hubId: string;
  hubName: string;
  supplierName: string;
  supplierApprovedForDisplay: boolean;
  imageUrl: string;
  orderTerms: string;
  refundTerms: string;
  status: GroupBuyStatus;
  isDemoData: boolean;
}

export interface SupplierRecord {
  id: string;
  ownerId: string;
  businessName: string;
  contactName: string;
  businessType: 'farm' | 'cooperative' | 'aggregator' | 'processor';
  state: string;
  city: string;
  description?: string;
  verificationStatus: VerificationStatus;
  isDemoData: boolean;
}

export interface SupplierVerificationRecord {
  id: string;
  supplierId: string;
  ownerId: string;
  registrationNumber?: string;
  idType?: string;
  farmLocation: string;
  notes?: string;
  status: VerificationStatus;
  reviewNotes?: string;
  reviewedBy?: string;
}

export interface ProductRecord {
  id: string;
  supplierId: string;
  ownerId: string;
  supplierName: string;
  title: string;
  category: string;
  unitLabel: string;
  description?: string;
  expectedPriceNgn: number;
  marketPriceNgn?: number;
  availableQty: number;
  originState?: string;
  imageUrl?: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  isDemoData: boolean;
}

export interface HubApplicationRecord {
  id: string;
  applicantId: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  state: string;
  city: string;
  address: string;
  storageCapacity?: string;
  notes?: string;
  status: VerificationStatus;
  reviewNotes?: string;
}

export interface OrderRecord {
  id: string;
  customerId: string;
  customerName: string;
  groupBuyId: string;
  groupBuyTitle: string;
  hubId: string;
  hubName: string;
  quantity: number;
  unitPriceNgn: number;
  totalNgn: number;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  collectionCode: string;
  refundTermsAccepted: boolean;
  isDemoData: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CollectionLogRecord {
  id: string;
  orderId: string;
  hubId: string;
  operatorId: string;
  recordType: 'delivery_received' | 'customer_collected' | 'damage_report';
  expectedQty: number;
  receivedQty: number;
  notes?: string;
  createdAt?: unknown;
}

export interface NotificationRecord {
  id: string;
  recipientId: string;
  title: string;
  message: string;
  type: 'order' | 'supplier' | 'hub' | 'system' | 'refund';
  read: boolean;
  createdAt?: unknown;
}

export interface SupportTicketRecord {
  id: string;
  userId?: string;
  name: string;
  email: string;
  subject: string;
  category: 'general' | 'supplier' | 'hub' | 'complaint' | 'refund';
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  customerId: string;
  amountNgn: number;
  provider: string;
  reference: string;
  status: PaymentStatus;
  isDemoData: boolean;
}

export interface RefundRecord {
  id: string;
  orderId: string;
  customerId: string;
  amountNgn: number;
  reason: string;
  status: 'requested' | 'under_review' | 'approved' | 'rejected' | 'refunded';
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt?: unknown;
}

export interface PlatformSettingsRecord {
  demoModeEnabled: boolean;
  paymentsEnabled: boolean;
  productionOrderingEnabled: boolean;
  updatedBy?: string;
}

export type ProcurementStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'dispatched'
  | 'delivered'
  | 'cancelled';

export interface ProcurementRequestRecord {
  id: string;
  supplierId: string;
  supplierOwnerId: string;
  supplierName: string;
  groupBuyId?: string;
  productTitle: string;
  quantityRequested: number;
  unitLabel: string;
  offeredUnitPriceNgn: number;
  targetHubName: string;
  deliveryDueDate: string;
  notes?: string;
  status: ProcurementStatus;
  isDemoData: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}
