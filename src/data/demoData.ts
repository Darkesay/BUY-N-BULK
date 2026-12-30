import { CollectionHub, GroupBuy, ProductCategory } from '../types';

export const DEMO_CATEGORIES: ProductCategory[] = [
  { id: 'cat-all', name: 'All', slug: 'all', description: 'All sample agricultural produce' },
  { id: 'cat-rice', name: 'Rice', slug: 'rice', description: 'Parboiled and local Nigerian rice' },
  { id: 'cat-beans', name: 'Beans', slug: 'beans', description: 'Brown honey beans and white cowpeas' },
  { id: 'cat-garri', name: 'Garri', slug: 'garri', description: 'Crisp white and yellow cassava flakes' },
  { id: 'cat-yam', name: 'Yam', slug: 'yam', description: 'Benue and Plateau yam tubers' },
  { id: 'cat-produce', name: 'Fresh Produce', slug: 'produce', description: 'Seasonal tomatoes, peppers, and leafy greens' },
];

export const DEMO_HUBS: CollectionHub[] = [
  {
    id: 'hub-lagos-ikeja',
    name: 'Lagos Hub (Proposed Demo)',
    state: 'Lagos',
    city: 'Ikeja',
    address: 'Example Collection Point, Ikeja, Lagos State (Demonstration only)',
    contactPhone: 'Pending partner confirmation',
    operatingHours: 'Mon–Sat · 8:00 AM – 6:00 PM (Proposed)',
    status: 'approved',
    isDemoData: true,
  },
  {
    id: 'hub-abuja-wuse',
    name: 'Abuja Hub (Proposed Demo)',
    state: 'FCT',
    city: 'Abuja',
    address: 'Example Collection Point, Wuse, Abuja (Demonstration only)',
    contactPhone: 'Pending partner confirmation',
    operatingHours: 'Mon–Sat · 8:00 AM – 6:00 PM (Proposed)',
    status: 'approved',
    isDemoData: true,
  },
  {
    id: 'hub-jos-central',
    name: 'Jos Hub (Proposed Demo)',
    state: 'Plateau',
    city: 'Jos',
    address: 'Example Collection Point, Jos North, Plateau State (Demonstration only)',
    contactPhone: 'Pending partner confirmation',
    operatingHours: 'Mon–Sat · 8:00 AM – 5:30 PM (Proposed)',
    status: 'approved',
    isDemoData: true,
  },
  {
    id: 'hub-ibadan-bodija',
    name: 'Ibadan Hub (Proposed Demo)',
    state: 'Oyo',
    city: 'Ibadan',
    address: 'Example Collection Point, Bodija, Ibadan (Demonstration only)',
    contactPhone: 'Pending partner confirmation',
    operatingHours: 'Mon–Sat · 8:00 AM – 6:00 PM (Proposed)',
    status: 'approved',
    isDemoData: true,
  },
];

export const DEMO_GROUP_BUYS: GroupBuy[] = [
  {
    id: 'gb-premium-rice-50kg',
    title: 'Premium Rice (50kg)',
    category: 'Rice',
    unitLabel: '50kg bag',
    description:
      'Sample group purchase entry illustrating how locally milled, stone-free parboiled rice can be sourced in bulk directly from agricultural cooperatives. Demonstration pricing only—no live inventory is offered.',
    unitPriceNgn: 28000,
    marketPriceNgn: 32000,
    minQtyPerUser: 1,
    maxQtyPerUser: 10,
    targetQty: 40,
    committedQty: 30,
    closingDate: 'Dec 30, 2026',
    hubId: 'hub-lagos-ikeja',
    hubName: 'Lagos Hub (Proposed Demo)',
    supplierName: 'Sample Supplier Record (Not Verified)',
    supplierApprovedForDisplay: false,
    imageUrl: '/assets/images/produce_rice.jpg',
    orderTerms:
      'Demonstration reservation only. No funds are collected until a licensed Nigerian payment provider, verified supplier contract, and approved collection hub are active.',
    refundTerms:
      'In production, if a group purchase fails to reach its minimum target by the closing date or fails quality inspection, participants are eligible for a full refund or re-allocation within the published review window.',
    status: 'open',
    isDemoData: true,
  },
  {
    id: 'gb-beans-50kg',
    title: 'Beans (50kg)',
    category: 'Beans',
    unitLabel: '50kg bag',
    description:
      'Sample group buy listing for clean, dried Nigerian brown beans packaged for household sharing or community bulk distribution. Shown strictly for testing marketplace browsing and order calculation.',
    unitPriceNgn: 25000,
    marketPriceNgn: 32000,
    minQtyPerUser: 1,
    maxQtyPerUser: 8,
    targetQty: 30,
    committedQty: 18,
    closingDate: 'Dec 28, 2026',
    hubId: 'hub-abuja-wuse',
    hubName: 'Abuja Hub (Proposed Demo)',
    supplierName: 'Sample Supplier Record (Not Verified)',
    supplierApprovedForDisplay: false,
    imageUrl: '/assets/images/produce_beans.jpg',
    orderTerms:
      'Demonstration reservation only. Real pricing, bag weights, moisture checks, and pickup dates will be confirmed prior to launching live group buys.',
    refundTerms:
      'Full refunds apply if an organised bulk purchase is cancelled before supplier dispatch or if verified short-delivery occurs at the collection hub.',
    status: 'open',
    isDemoData: true,
  },
  {
    id: 'gb-garri-50kg',
    title: 'Garri (50kg)',
    category: 'Garri',
    unitLabel: '50kg bag',
    description:
      'Sample group buy listing representing properly dried, crisp garri processed by local cassava farmers. Quantities and prices are illustrative demonstration figures.',
    unitPriceNgn: 18000,
    marketPriceNgn: 20000,
    minQtyPerUser: 1,
    maxQtyPerUser: 12,
    targetQty: 50,
    committedQty: 26,
    closingDate: 'Dec 29, 2026',
    hubId: 'hub-jos-central',
    hubName: 'Jos Hub (Proposed Demo)',
    supplierName: 'Sample Supplier Record (Not Verified)',
    supplierApprovedForDisplay: false,
    imageUrl: '/assets/images/produce_garri.jpg',
    orderTerms:
      'Demonstration reservation only. Collect at the assigned neighbourhood hub once operational status moves past pilot testing.',
    refundTerms:
      'Refund requests for damaged or missing goods logged with the hub operator at collection time are reviewed before resolution.',
    status: 'open',
    isDemoData: true,
  },
  {
    id: 'gb-yam-20-tubers',
    title: 'Yam (20 Tubers)',
    category: 'Yam',
    unitLabel: 'Bundle of 20 tubers',
    description:
      'Sample bulk bundle of fresh farm yam tubers showing how bulky staples can be pooled across neighbourhood households to lower transport cost per family.',
    unitPriceNgn: 22000,
    marketPriceNgn: 29000,
    minQtyPerUser: 1,
    maxQtyPerUser: 5,
    targetQty: 25,
    committedQty: 14,
    closingDate: 'Dec 31, 2026',
    hubId: 'hub-lagos-ikeja',
    hubName: 'Lagos Hub (Proposed Demo)',
    supplierName: 'Sample Supplier Record (Not Verified)',
    supplierApprovedForDisplay: false,
    imageUrl: '/assets/images/produce_yam.jpg',
    orderTerms:
      'Demonstration reservation only. Live tuber weight grading and spoilage inspection standards apply before production rollout.',
    refundTerms:
      'Participants may inspect produce upon handover at the hub. Verified spoilt or missing tubers reported at pickup qualify for credit or refund review.',
    status: 'open',
    isDemoData: true,
  },
  {
    id: 'gb-fresh-veg-basket',
    title: 'Fresh Farm Basket',
    category: 'Fresh Produce',
    unitLabel: 'Family crate (~15kg)',
    description:
      'Illustrative mixed fresh produce basket including tomatoes, peppers, and leafy greens designed for rapid farm-to-hub turnaround with minimal post-harvest waste.',
    unitPriceNgn: 14500,
    marketPriceNgn: 19000,
    minQtyPerUser: 1,
    maxQtyPerUser: 6,
    targetQty: 35,
    committedQty: 21,
    closingDate: 'Jan 03, 2027',
    hubId: 'hub-ibadan-bodija',
    hubName: 'Ibadan Hub (Proposed Demo)',
    supplierName: 'Sample Supplier Record (Not Verified)',
    supplierApprovedForDisplay: false,
    imageUrl: '/assets/images/fresh_veggies.jpg',
    orderTerms:
      'Demonstration listing only. Perishable bundles require same-day collection once live hub distribution launches.',
    refundTerms:
      'Uncollected perishable items after the stated collection window follow published spoilage policy. Quality issues documented at pickup qualify for review.',
    status: 'open',
    isDemoData: true,
  },
  {
    id: 'gb-tomato-pepper-pack',
    title: 'Tomatoes & Greens Pack',
    category: 'Fresh Produce',
    unitLabel: 'Shared basket (~20kg)',
    description:
      'Sample community harvest crate tailored for two to three households splitting weekly fresh produce needs directly from farm clusters.',
    unitPriceNgn: 16500,
    marketPriceNgn: 21500,
    minQtyPerUser: 1,
    maxQtyPerUser: 4,
    targetQty: 20,
    committedQty: 11,
    closingDate: 'Jan 05, 2027',
    hubId: 'hub-abuja-wuse',
    hubName: 'Abuja Hub (Proposed Demo)',
    supplierName: 'Sample Supplier Record (Not Verified)',
    supplierApprovedForDisplay: false,
    imageUrl: '/assets/images/basket_produce.jpg',
    orderTerms:
      'Demonstration listing only. No payment is taken during this preview phase.',
    refundTerms:
      'Clear refund rules are displayed before committing. Shortfalls discovered at hub intake are logged and adjusted before customer pickup.',
    status: 'open',
    isDemoData: true,
  },
];

export const FAQ_ITEMS = [
  {
    question: 'What is BUY N BULK?',
    answer:
      'BUY N BULK is a Nigerian agritech and group-buying platform concept designed to connect households, community organisations, and farmers. By pooling demand into organised bulk purchases, participants aim to access fairer bulk pricing while collecting shares at convenient neighbourhood hubs.',
  },
  {
    question: 'Are the products and prices currently live?',
    answer:
      'No. This version operates in controlled demonstration mode for testing workflows across the storefront, supplier portal, collection hub portal, and admin console. Every sample listing, price, hub, and progress bar is clearly labelled as DEMO DATA.',
  },
  {
    question: 'Can I make real payments right now?',
    answer:
      'Real payments are intentionally disabled until a licensed Nigerian payment provider integration, verified supplier agreements, operational collection hubs, and finalised refund procedures are confirmed. BUY N BULK never collects or stores raw card details.',
  },
  {
    question: 'How does supplier verification work?',
    answer:
      'Farmers, cooperatives, and aggregators register through the Supplier Portal and submit business and location details for review. No supplier is automatically marked as verified; an administrator must explicitly review and approve submissions before verification status changes.',
  },
  {
    question: 'How can I apply to become a neighbourhood collection hub?',
    answer:
      'Visit the Become a Collection Hub page and submit your proposed location, storage capacity, and contact information. Applications start with a Pending status until reviewed and approved by the operations team.',
  },
  {
    question: 'What happens if a group buy does not meet its target?',
    answer:
      'In live operations, refund and re-allocation terms are displayed clearly before any participant commits to an order. If a bulk pool cannot proceed, customers will receive a notification and refund eligibility review according to those published terms.',
  },
];

export function formatNgn(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function generateCollectionCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'BNB-';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}
