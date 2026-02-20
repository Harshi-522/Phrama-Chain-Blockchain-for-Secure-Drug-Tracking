import type { UserRole } from "./auth";

export type OrderStatus =
  | "CREATED"
  | "VERIFIED"
  | "DISPATCHED"
  | "DELIVERED"
  | "COMPLETED";

export type OrderType = "RAW_MATERIAL" | "TABLET";

export interface Tablet {
  _id: string;
  name: string;
  category: string;
  batchNumber: string;
  manufacturerId: string;
  expiryDate: string;
  manufacturingCost?: number;
  isHarmful?: boolean;
}

export type Medicine = Tablet;

export interface RawMaterial {
  _id: string;
  name: string;
  unit: string;
  supplierId: string;
}

export interface OrderItem {
  _id: string;
  orderId: string;
  itemType: "RAW_MATERIAL" | "TABLET";
  rawMaterialId?: RawMaterial;
  tabletId?: Tablet;
  quantity: number;
}

export interface Order {
  _id: string;
  orderType: OrderType;
  createdByRole: UserRole;
  stagePath: UserRole[];
  stageIndex: number;
  stage: UserRole;
  fromRole: UserRole;
  toRole?: UserRole | null;
  status: OrderStatus;
  distributionCost?: number;
  items?: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface SupplyChainEvent {
  _id: string;
  orderId: string;
  action: string;
  timestamp: string;
  dataHash: string;
  blockchainTransactionHash: string;
  smartContractAddress: string;
  isTampered?: boolean;
}

export interface VerificationResult {
  order: Order;
  events: SupplyChainEvent[];
  hasTamperedEvents: boolean;
  verificationStatus: "VERIFIED" | "TAMPERED";
}
