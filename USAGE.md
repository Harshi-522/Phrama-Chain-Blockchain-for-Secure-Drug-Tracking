# Application Usage Guide

This document explains how to use the Pharmaceutical Supply Chain Management System end-to-end.

## 1. What this system does

- **Purpose**: Track pharmaceutical goods (tablets) and raw materials through a strict, role-based supply chain flow.
- **Traceability**: Every important order action is recorded as a hash-based event (hybrid Web3 style).
- **Database**: MongoDB (Mongoose).

## 2. Roles in the system

- **ADMIN**: Approves users, monitors all orders, verifies integrity (tamper detection). Does **not** participate in forwarding goods.
- **SUPPLIER**: Receives and processes **RAW_MATERIAL** orders from Manufacturer; updates status; forwards to Manufacturer.
- **MANUFACTURER**: Creates tablet batches; creates raw material orders to Supplier; sends tablet shipments into the waterfall.
- **DISTRIBUTOR**: Receives tablet shipments from Manufacturer; can set distribution margin while at distributor stage; updates status; forwards to Wholesaler.
- **WHOLESALER**: Receives tablet shipments from Distributor; updates status; forwards to Customer.
- **CUSTOMER**: Searches safe tablets, places tablet orders, tracks the order stage/status, and verifies order authenticity.

## 3. Order concepts you will see in dashboards

### 3.1 Order types

- **RAW_MATERIAL**: Used for Manufacturer ordering from Supplier.
- **TABLET**: Used for moving tablets through the waterfall (Manufacturer → Distributor → Wholesaler → Customer) and for customer-initiated orders (Customer → Wholesaler → Customer).

### 3.2 Order status lifecycle (must follow this exact sequence)

Each stage role processes an order with these statuses:

1. `CREATED`
2. `VERIFIED`
3. `DISPATCHED`
4. `DELIVERED`
5. `COMPLETED`

Notes:

- You can only move **forward** in the above order.
- Only the **current stage role** can update status.

### 3.3 Order stage (waterfall forwarding)

- An order has a **stage** (current role responsible).
- When the current stage role finishes processing and reaches `COMPLETED`, it must explicitly **forward** the order using stage advance.

Forwarding rules:

- Stage can advance **only** after the order status becomes `COMPLETED`.
- Only the role matching `order.stage` can forward.

### 3.4 Order items

Orders contain `items[]` (not a single medicineId/quantity).

- Each item is either:
  - `itemType: TABLET` with `tabletId` and `quantity`, or
  - `itemType: RAW_MATERIAL` with `rawMaterialId` and `quantity`.

Dashboards display the **primary item name** and the **total quantity** from `items[]`.

## 4. Safety rules (harmful tablets)

Tablets have an `isHarmful` flag.

- **ADMIN / MANUFACTURER**: can view harmful tablets.
- **CUSTOMER / DISTRIBUTOR / WHOLESALER / SUPPLIER**: should not see harmful tablets in normal browsing.
- **Distributor/Wholesaler forwarding restriction**:
  - If an order contains a harmful tablet, **Distributor and Wholesaler cannot forward it**.

## 5. Getting started (run the app)

### 5.1 Backend setup

1. Create env file:

```bash
cp backend/.env.example backend/.env
```

2. Ensure MongoDB is running and matches `MONGODB_URI` in `backend/.env`.

3. Install and run backend:

```bash
cd backend
npm install
npm run dev
```

Backend default: `http://localhost:4000`

### 5.2 Frontend setup

1. Install and run frontend:

```bash
npm install
npm run dev
```

Frontend default: `http://localhost:3000`

### 5.3 Login

- Register users from the UI.
- Admin can approve accounts from Admin dashboard.
- Default admin credentials (from `backend/.env`):
  - `ADMIN_EMAIL`
  - `ADMIN_PASSWORD`

## 6. How to use each dashboard (role-by-role)

## 6.1 Admin Dashboard (ADMIN)

What you do here:

- **Approve users**:
  - Open Admin dashboard.
  - Review pending users.
  - Approve legitimate accounts.

- **Monitor orders**:
  - View all orders (raw material + tablet orders).
  - See current `stage` and `status`.

- **Verify order integrity (tamper detection)**:
  - Click **Verify** for an order.
  - You will see the ordered event history and the verification result.
  - If any event hash mismatches server-side recomputation, it is flagged.

## 6.2 Supplier Dashboard (SUPPLIER)

You handle **RAW_MATERIAL** orders at `stage = SUPPLIER`.

Steps:

1. Open Supplier dashboard.
2. In the orders table, locate orders where **Stage** is `SUPPLIER`.
3. Move status through the lifecycle:
   - Click to mark `VERIFIED`, then `DISPATCHED`, then `DELIVERED`, then `COMPLETED`.
4. Once status is `COMPLETED`, click **Forward** to send the order to the next stage.

Expected result:

- Order stage advances to `MANUFACTURER`.

## 6.3 Manufacturer Dashboard (MANUFACTURER)

You do two major things:

### A) Create tablet batches

1. Open Manufacturer dashboard.
2. Fill tablet details (name, category, batch number, expiry, cost).
3. If applicable, mark harmful flag.
4. Create the tablet batch.

### B) Create raw material orders to Supplier

1. Create/select raw materials.
2. Create a new **RAW_MATERIAL** order.
3. Supplier will process and forward it back.

### C) Send tablets into the waterfall

1. Choose a tablet batch.
2. Create a **TABLET** order (shipment).
3. Distributor receives it and processes statuses.

## 6.4 Distributor Dashboard (DISTRIBUTOR)

You process tablet shipments at `stage = DISTRIBUTOR`.

Steps:

1. Open Distributor dashboard.
2. In **Incoming Orders**, locate orders with `stage = DISTRIBUTOR`.
3. (Optional) Set **Distribution Cost** while the order is at distributor stage.
4. Update status through:
   - `CREATED → VERIFIED → DISPATCHED → DELIVERED → COMPLETED`
5. When status reaches `COMPLETED`, click **Forward**.

Expected result:

- Order stage advances to `WHOLESALER`.

Important restriction:

- If the order contains harmful tablets, distributor **cannot forward** it.

## 6.5 Wholesaler Dashboard (WHOLESALER)

You process tablet shipments at `stage = WHOLESALER`.

Steps:

1. Open Wholesaler dashboard.
2. In the orders list, process orders where `stage = WHOLESALER`.
3. Update status through:
   - `CREATED → VERIFIED → DISPATCHED → DELIVERED → COMPLETED`
4. When status is `COMPLETED`, click **Forward**.

Expected result:

- Order stage advances to `CUSTOMER`.

Important restriction:

- If the order contains harmful tablets, wholesaler **cannot forward** it.

## 6.6 Customer Dashboard (CUSTOMER)

The customer dashboard supports **search + order placement + tracking + verification**.

### A) Search safe tablets

1. Open Customer dashboard.
2. Use search by:
   - name query, and/or
   - category
3. Only safe tablets should appear.

### B) Place an order

1. Select a safe tablet.
2. Set quantity.
3. Click **Place Order**.

Expected result:

- An order is created with stage path `CUSTOMER → WHOLESALER → CUSTOMER`.
- Wholesaler processes status updates and then forwards it back to Customer.

### C) Track your orders

- Orders will appear if the order’s `stagePath` includes `CUSTOMER`.
- You can track its current `stage` and `status` from the table.

### D) Verify authenticity

- Use the verification UI to confirm tamper-evident history.

## 7. Typical end-to-end walkthrough (recommended demo)

Use this sequence for a full demonstration:

1. **Admin** logs in and approves accounts for other roles.
2. **Manufacturer** creates tablet batches (at least one safe).
3. **Manufacturer** creates a **TABLET** shipment order.
4. **Distributor** processes it through all statuses to `COMPLETED`, sets distribution cost, then forwards.
5. **Wholesaler** processes it through all statuses to `COMPLETED`, then forwards.
6. **Customer** places an order (optional), tracks orders, searches tablets, and verifies the order integrity.
7. **Admin** verifies the order’s full event chain for tampering.

## 8. Troubleshooting

- **Orders not appearing**:
  - The backend filters orders by role (non-admin sees orders where their role exists in `stagePath`).
- **Cannot change status**:
  - You must be the current stage role (`order.stage` must equal your role).
  - Status transitions must be linear.
- **Cannot forward stage**:
  - Status must be `COMPLETED`.
  - You must be the current stage role.
  - Harmful tablet orders cannot be forwarded by Distributor/Wholesaler.
- **Login issues**:
  - Ensure backend is running and `NEXT_PUBLIC_API_URL` points to the API.

