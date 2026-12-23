export interface ApiResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface PrimaryVehicle {
  year?: string;
  make?: string;
  model?: string;
  engine?: string;
  vin?: string;
}

export type AccountType = 'enthusiast' | 'mechanic_shop' | 'fleet';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  accountType: AccountType;
  role: 'customer' | 'admin';
  primaryVehicle?: PrimaryVehicle | null;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface SignupPayload {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  accountType?: AccountType;
  primaryVehicle?: PrimaryVehicle;
}

export interface SigninPayload {
  email: string;
  password: string;
}

export type AdminOrderStatus = 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface AdminRecentOrder {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  status: AdminOrderStatus;
  orderValue: number;
  createdAt: string;
}

export interface AdminOverview {
  metrics: {
    totalOrders: number;
    confirmedOrders: number;
    processingOrders: number;
    shippedOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    ordersNeedingProcessing: number;
    orderValueExcludingCancelled: number;
  };
  recentOrders: AdminRecentOrder[];
}

export interface AdminOrdersResponse {
  orders: AdminRecentOrder[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
  };
}

export interface AdminOrderFilters {
  search?: string;
  status?: AdminOrderStatus | '';
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface AutomationTask {
  _id: string;
  name: string;
  description?: string;
  cronSchedule: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  isActive: boolean;
  lastRunAt?: string;
  nextRunAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type PartCondition = 'new' | 'refurbished' | 'used';
export type PartType = 'engine' | 'transmission';
export type PartAvailability = 'in stock' | 'out of stock' | 'backorder';
export type PartSortOption =
  | 'newest'
  | 'price-asc'
  | 'price-desc'
  | 'year-desc'
  | 'year-asc'
  | 'name-asc';

export interface DatabasePart {
  id: string;
  catalogId?: string;
  title: string;
  part: string;
  partType?: PartType;
  make: string;
  model: string;
  trim?: string;
  year: number;
  currency: string;
  availability: PartAvailability;
  productType: string;
  product_type?: string;
  condition: PartCondition;
  description: string;
  images: string[];
  price: number;
  createdAt?: string;
  updatedAt?: string;
}

export type AdminPartPayload = Pick<
  DatabasePart,
  'catalogId' | 'title' | 'part' | 'partType' | 'make' | 'model' | 'trim' | 'year' | 'currency' | 'availability' | 'productType' | 'condition' | 'description' | 'images' | 'price'
>;

export interface PartSearchOptions {
  makes: string[];
  models: string[];
  years: number[];
}

export interface PartSearchParams {
  partType?: PartType;
  make?: string;
  model?: string;
  year?: string | number;
  condition?: string;
  q?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  sort?: PartSortOption;
  page?: number;
  limit?: number;
}

export interface PartSearchResponse {
  existsInCollection: boolean;
  count: number;
  countIsEstimate: boolean;
  totalInCollection: number;
  filters: {
    partType?: PartType;
    make?: string;
    model?: string;
    year?: number;
    condition?: string;
    q?: string;
    minPrice?: number;
    maxPrice?: number;
    sort?: PartSortOption;
  };
  pagination: {
    page: number;
    pageSize: number;
    hasNextPage: boolean;
  };
  parts: DatabasePart[];
  suggestions: DatabasePart[];
}

export type WarrantyPlanType = 'standard' | 'extended_3yr' | 'lifetime_pro';

export interface CartItem {
  partId: string;
  catalogId?: string;
  title?: string;
  part: string;
  partType?: PartType | string;
  sku: string;
  make?: string;
  model?: string;
  trim?: string;
  year?: number;
  currency?: string;
  availability?: PartAvailability;
  productType?: string;
  condition: PartCondition;
  category?: string;
  description?: string;
  image?: string;
  price: number;
  quantity: number;
  vin?: string;
  warrantyPlan: WarrantyPlanType;
  warrantyPrice: number;
  lineSubtotal: number;
}

export interface CartSummary {
  totalQuantity: number;
  partsSubtotal: number;
  warrantyTotal: number;
  premiumLaborWarrantyCost: number;
  liftgateCost: number;
  coreChargeTotal: number;
  shippingCost: number;
  grandTotal: number;
}

export interface CustomerInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  companyName?: string;
  accountType: AccountType;
  orderNotes?: string;
}

export interface AddressDetails {
  firstName: string;
  lastName: string;
  companyName?: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  deliveryInstructions?: string;
}

export type OrderStatus =
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethodType = 'paypal' | 'card' | 'invoice' | 'financing';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type CardBrand =
  | 'Visa'
  | 'Mastercard'
  | 'American Express'
  | 'Discover'
  | 'Card';

export interface PaymentDetails {
  cardholderName?: string;
  cardBrand?: CardBrand;
  cardLast4?: string;
  expiryMonth?: string;
  expiryYear?: string;
  poNumber?: string;
  paypalOrderId?: string;
  paypalCaptureId?: string;
  paypalPayerId?: string;
  paypalPayerEmail?: string;
  paypalStatus?: string;
  paidAt?: string;
}

export interface PayPalConfig {
  configured: boolean;
  clientId: string;
  mode: 'sandbox' | 'live';
  currency: string;
}

export interface PayPalCreateOrderResponse {
  paypalOrderId: string;
  status: string;
  approvalUrl: string;
  amount: number;
  currency: string;
  mode: 'sandbox' | 'live';
}

export interface PayPalCaptureOrderResponse {
  order: OrderData;
  cart: CartData;
  alreadyCaptured?: boolean;
  capture?: {
    paypalOrderId: string;
    captureId: string;
    status: string;
    amount: number;
    currency: string;
    payerEmail?: string;
  };
}

export interface CartData {
  id: string;
  sessionId: string;
  userId?: string | null;
  shippingType: 'commercial' | 'residential';
  premiumLaborWarranty?: boolean;
  liftgateRequired?: boolean;
  customerVin?: string;
  customerInfo?: CustomerInfo | null;
  items: CartItem[];
  summary: CartSummary;
  updatedAt?: string;
}

export interface OrderData {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  shippingType: 'commercial' | 'residential';
  premiumLaborWarranty: boolean;
  liftgateRequired: boolean;
  paymentMethod: PaymentMethodType;
  paymentStatus: PaymentStatus;
  paymentDetails?: PaymentDetails | null;
  customer: CustomerInfo;
  shippingAddress: AddressDetails;
  billingSameAsShipping: boolean;
  billingAddress: AddressDetails;
  items: CartItem[];
  summary: CartSummary;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderPayload {
  customer: CustomerInfo;
  shippingAddress: AddressDetails;
  billingSameAsShipping: boolean;
  billingAddress?: AddressDetails;
  shippingType: 'commercial' | 'residential';
  premiumLaborWarranty: boolean;
  liftgateRequired: boolean;
  paymentMethod: PaymentMethodType;
  paymentDetails?: PaymentDetails;
}

export interface AddCartItemPayload {
  partId: string;
  catalogId?: string;
  title?: string;
  part: string;
  partType?: PartType | string;
  sku?: string;
  make?: string;
  model?: string;
  trim?: string;
  year?: number;
  currency?: string;
  availability?: PartAvailability;
  productType?: string;
  condition?: PartCondition;
  category?: string;
  description?: string;
  image?: string;
  price: number;
  quantity?: number;
  vin?: string;
  warrantyPlan?: WarrantyPlanType;
}

export interface CartSettingsPayload {
  shippingType?: 'commercial' | 'residential';
  customerVin?: string;
  customerInfo?: Partial<CustomerInfo>;
  premiumLaborWarranty?: boolean;
  liftgateRequired?: boolean;
}
