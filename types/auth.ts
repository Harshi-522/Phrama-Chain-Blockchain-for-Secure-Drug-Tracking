export type UserRole =
  | "ADMIN"
  | "SUPPLIER"
  | "MANUFACTURER"
  | "WHOLESALER"
  | "DISTRIBUTOR"
  | "CUSTOMER";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  approved: boolean;
}
