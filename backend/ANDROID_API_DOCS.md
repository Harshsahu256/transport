# ProofTrack Transporter Mobile App — Android REST API Documentation

> **Live Machine-Readable Spec:** `GET {BASE_URL}/api/docs/android`  
> **Health Check:** `GET {BASE_URL}/api/health`

## 1. Base Configuration
- **Content-Type:** `application/json` (except POD upload which uses `multipart/form-data`)
- **Authentication Header (for all protected routes):**
  ```http
  Authorization: Bearer <JWT_TOKEN>
  ```
- **Standard Response Format:**
  ```json
  {
    "success": true,
    "message": "Operation successful",
    "data": { ... }
  }
  ```

### Default Test Account (MongoDB Atlas)
- **Mobile / Login ID:** `9826012345`
- **Password:** `Password123`
- **Unique Transporter ID:** `TRN-2026-1001` (`Shree Mahakal Roadlines`)

---

## 2. Authentication Endpoints (Public)

### 2.1 Transporter Sign Up (Generates Unique ID `TRN-2026-XXXX`)
- **POST** `/api/transporter/auth/signup`
- **Body:**
  ```json
  {
    "transportName": "Shree Ganesh Roadlines",
    "ownerName": "Vikram Patel",
    "phone": "9826055443",
    "gstin": "23AABCG1234K1Z5",
    "address": "Transport Nagar, Indore",
    "pincode": "452001",
    "password": "Password123"
  }
  ```
- **Response (`201`):** Returns `{ token, uniqueId, user, transporter }`.

### 2.2 Transporter Login
- **POST** `/api/transporter/auth/login`
- **Body:**
  ```json
  {
    "loginId": "9826012345",
    "password": "Password123"
  }
  ```
- **Response (`200`):** Returns `{ token, user, transporter }`.

---

## 3. Home & Consignments (Protected — Bearer Token)

| Method | Endpoint | Description | Request Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/transporter/dashboard` | Home screen summary KPIs + consignments list | — |
| `GET` | `/api/transporter/shipments?status=All` | Filter consignments (`All`, `Allocated to Transporter`, `Allocated`, `In Transit`, `Delivered`) | — |
| `GET` | `/api/transporter/shipments/:id` | Single consignment (LR) full details | — |
| `POST` | `/api/transporter/shipments/:id/assign-fleet` | Assign Truck & Driver to consignment | `{ "vehicleId": "veh-1", "driverId": "drv-1" }` |
| `PATCH` | `/api/transporter/shipments/:id/status` | Update trip status (`Picked Up`, `In Transit`, `Out for Delivery`) | `{ "status": "In Transit" }` |
| `POST` | `/api/transporter/shipments/:id/complete-delivery` | Verify 4-digit OTP & mark `Delivered` | `{ "otp": "4829" }` |
| `POST` | `/api/transporter/shipments/:id/upload-pod` | Upload POD photo/PDF (`multipart/form-data`, field `pod`) | FormData `pod` or `{ "podUrl": "..." }` |

---

## 4. Transport Tax Invoice (Delivered Consignments Bill)

- **GET** `/api/transporter/invoices` (optional query `?companyId=comp-1`)
- Returns Transporter header info, Buyer Company info, all `Delivered` consignments with `Paid` / `To Pay` / `To Be Billed` billing status, freight amounts, and calculated `grandTotal`.

---

## 5. Connected Companies & Connection Requests

| Method | Endpoint | Description | Request Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/transporter/companies` | Get `uniqueId`, `pending` requests & `connected` companies | — |
| `POST` | `/api/transporter/companies/:id/respond` | Accept or reject company request | `{ "action": "accept" }` or `{ "action": "reject" }` |

---

## 6. Fleet Management (Vehicles & Drivers)

### Vehicles
| Method | Endpoint | Description | Request Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/transporter/vehicles` | List all trucks | — |
| `POST` | `/api/transporter/vehicles` | Add new truck | `{ "regNumber": "MP-09-XY-1234", "truckType": "32ft Multi-Axle", "capacityMt": 18, "fitnessExpiry": "2028-12-31" }` |
| `PUT` | `/api/transporter/vehicles/:id` | Update truck details | Partial fields |
| `PATCH` | `/api/transporter/vehicles/:id/deactivate` | Deactivate truck | — |
| `PATCH` | `/api/transporter/vehicles/:id/reactivate` | Reactivate truck | — |

### Drivers
| Method | Endpoint | Description | Request Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/transporter/drivers` | List all drivers | — |
| `POST` | `/api/transporter/drivers` | Add new driver | `{ "name": "Suresh Verma", "phone": "9826112233", "dlNumber": "DL-MP09-2019-55412", "dlExpiry": "2029-12-31", "experienceYears": 6 }` |
| `PUT` | `/api/transporter/drivers/:id` | Update driver details | Partial fields |
| `POST` | `/api/transporter/drivers/:id/assign-vehicle` | Assign default truck to driver | `{ "vehicleReg": "MP-09-HH-4521" }` |
| `DELETE` | `/api/transporter/drivers/:id/assign-vehicle` | Unassign truck | — |
| `PATCH` | `/api/transporter/drivers/:id/deactivate` | Deactivate driver | — |
| `PATCH` | `/api/transporter/drivers/:id/reactivate` | Reactivate driver | — |

---

## 7. LR Credits Wallet & PhonePe V2 Android SDK Flow

| Method | Endpoint | Description | Request Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/transporter/packages` | List active LR Credit recharge packages | — |
| `GET` | `/api/transporter/wallet` | Credit balance, package purchases & ledger history | — |
| `POST` | `/api/transporter/payments/create-order` | **Step 1:** Create PhonePe V2 SDK Order (returns `merchantOrderId`, `phonepeOrderId`, `token`) | `{ "packageId": "pkg-1" }` |
| `POST` | `/api/transporter/payments/verify` | **Step 2:** Verify live PhonePe Order Status & atomically credit LR Wallet | `{ "merchantOrderId": "PT_SDK_xxx" }` |

### Android PhonePe V2 SDK Steps
1. Call `POST /api/transporter/payments/create-order` with `{ "packageId": "pkg-1" }` to receive `data.order.phonepeOrderId`, `data.order.token`, and `data.order.merchantOrderId`.
2. Launch PhonePe Android Standard Checkout SDK using `token` and `phonepeOrderId` (`SANDBOX` or `PRODUCTION` matching `data.order.env`).
3. On SDK callback completion, send `{ "merchantOrderId": data.order.merchantOrderId }` to `POST /api/transporter/payments/verify` — the backend verifies `COMPLETED` status directly with PhonePe's Order Status API and credits the LR Wallet atomically.

---

## 8. Notifications & Profile

| Method | Endpoint | Description | Request Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/transporter/notifications` | Latest notifications | — |
| `PATCH` | `/api/transporter/notifications/:id/read` | Mark single notification read | — |
| `PATCH` | `/api/transporter/notifications/read-all` | Mark all notifications read | — |
| `GET` | `/api/transporter/profile` | Get transporter profile | — |
| `PUT` | `/api/transporter/profile` | Update owner/phone/address/GSTIN | `{ "contactPerson": "...", "phone": "...", "address": "..." }` |
| `POST` | `/api/transporter/profile/change-password` | Update password | `{ "currentPassword": "...", "newPassword": "..." }` |
