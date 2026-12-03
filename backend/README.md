# Multi-Tenant Logistics SaaS Backend API

Production-ready backend API built for the **Multi-Tenant Logistics SaaS (ProofTrack)** platform using **Node.js, Express, TypeScript, MongoDB (Mongoose), JWT, Zod, Multer, and Bcrypt**.

---

## 🏗️ Architecture Overview

```
📦 backend/
 ├── 📄 package.json, tsconfig.json, .env.example
 ├── 📄 server.ts                  # Server entry point + DB connection + cron initialization
 ├── 📄 app.ts                     # Express app setup, security (Helmet/CORS/Rate-limit), routes
 │
 ├── 📁 config/                    # Database (Mongoose) and Environment configuration
 │    ├── db.ts
 │    └── env.ts
 │
 ├── 📁 models/                    # Mongoose Data Schemas (Strict Types matching src/types.ts)
 │    ├── User.ts                  # Auth credentials (passwordHash select:false, mustChangePassword)
 │    ├── Company.ts               # Enterprise Tenants + Payment verification status
 │    ├── Transporter.ts           # Transporters with bill credits & subscription expiry
 │    ├── Vehicle.ts               # Fleet vehicles (fitness expiry & On Trip guards)
 │    ├── Driver.ts                # Commercial driver rosters (DL expiry)
 │    ├── Shipment.ts              # Unique LR numbers, status history, hashed OTP
 │    ├── Ticket.ts                # Discrepancy tickets, remarks history, timeline
 │    ├── BillingPackage.ts        # SaaS credit packs & pricing
 │    ├── CreditLedger.ts          # Deductions (1 credit/LR) & refund logs
 │    ├── Notification.ts          # Multi-tenant alerts
 │    └── ActivityLog.ts           # Immutable system audit trail
 │
 ├── 📁 middleware/
 │    ├── auth.ts                  # JWT verification & suspension blocker
 │    ├── rbac.ts                  # Role-Based Access Control (SUPER_ADMIN, COMPANY_ADMIN, TRANSPORTER)
 │    ├── tenant.ts                # Automatic tenant scoping from JWT token
 │    ├── upload.ts                # Multer upload guard (jpg, png, pdf, max 5 MB)
 │    ├── validate.ts              # Zod schema validation middleware
 │    └── errorHandler.ts          # Centralized error formatter
 │
 ├── 📁 routes/                    # Modular REST API routes
 │    ├── auth.routes.ts           # /api/auth/*
 │    ├── superAdmin.routes.ts     # /api/saas/*
 │    ├── company.routes.ts        # /api/company/*
 │    ├── transporter.routes.ts    # /api/transporter/*
 │    └── payment.routes.ts        # /api/payments/* (PhonePe V2 Orders, Status Verification, Webhooks)
 │
 ├── 📁 controllers/               # Business logic controllers
 │    ├── auth.controller.ts
 │    ├── superAdmin.controller.ts
 │    ├── company.controller.ts
 │    ├── transporter.controller.ts
 │    └── payment.controller.ts
 │
 ├── 📁 services/                  # Transactional and critical domain services
 │    ├── credit.service.ts        # Atomic 1-credit deduction on LR create & refund on cancel
 │    ├── otp.service.ts           # 4-digit bcrypt-hashed delivery OTP with 3-retry locking guard
 │    ├── shipment.service.ts      # Strict status transition engine & fleet status synchronization
 │    ├── ticket.service.ts        # Full discrepancy ticket lifecycle, remarks, evidence & open-badge sync
 │    ├── report.service.ts        # 8 analytics reports + CSV/Excel export
 │    ├── payment.service.ts       # Registration fee webhook & package purchase
 │    └── notification.service.ts  # Notifications and activity logs
 │
 ├── 📁 validators/                # Zod validation schemas (GSTIN, PAN, DL, Vehicle reg, Mobile)
 ├── 📁 utils/                     # LR & Ticket auto-counters, bcrypt hashing, date utilities
 ├── 📁 constants/                 # Statuses, categories, truck types, upload limits
 ├── 📁 jobs/                      # Cron jobs (7/3/1 days package expiry & 30-day fitness/DL alerts)
 └── 📁 scripts/                   # seed.ts (populates initial mock data with hashed passwords)
```

---

## 🚀 Getting Started

### 1. Requirements
- **Node.js**: v18+ or v20+
- **MongoDB**: Local MongoDB instance (`mongodb://127.0.0.1:27017`) or MongoDB Atlas URI

### 2. Installation
Navigate into the `backend` folder and install dependencies:
```bash
cd backend
npm install
```

### 3. Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Configuration parameters:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/logistics_saas
JWT_SECRET=koi_lamba_random_secret_yahan_super_secure_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
UPLOAD_DIR=uploads
MAX_FILE_SIZE_MB=5

# PhonePe Payment Gateway V2
PHONEPE_ENV=SANDBOX
PHONEPE_CLIENT_ID=your_phonepe_client_id
PHONEPE_CLIENT_SECRET=your_phonepe_client_secret
PHONEPE_CLIENT_VERSION=1
PHONEPE_WEBHOOK_USERNAME=
PHONEPE_WEBHOOK_PASSWORD=
```

### 4. Seed Database
Seed the database with pre-configured mock data (with securely hashed passwords):
```bash
npm run seed
```

**Default Test Logins:**
- **Super Admin:** `admin@prooftrack.in` / `Password123` (or login: `superadmin`)
- **Company Manager:** `operations@apexcargo.in` / `Password123` (or login: `operations`)
- **Transporter Partner:** `booking@malwaroadlines.in` / `Password123` (or login: `malwa_express`)

### 5. Run the Server
- **Development mode (with auto-reload):**
  ```bash
  npm run dev
  ```
- **Build and run production:**
  ```bash
  npm run build
  npm start
  ```

---

## 📡 API Endpoints Catalog

### 1. Authentication (`/api/auth`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/auth/login` | Login with `loginId`/`email` and `password` | Public (Rate-limited) |
| `POST` | `/api/auth/register-company` | Company self-registration | Public |
| `POST` | `/api/auth/change-password` | Update password (clears `mustChangePassword`) | Authenticated |
| `GET` | `/api/auth/me` | Fetch active user session profile | Authenticated |

### 2. SaaS Super Admin (`/api/saas`)
*Requires `role: super_admin`*
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/saas/dashboard` | Platform KPI summary & recent system activity logs |
| `GET` | `/api/saas/companies` | List all registered logistics companies |
| `POST` | `/api/saas/companies/:id/suspend` | Suspend company & block tenant user logins |
| `POST` | `/api/saas/companies/:id/activate` | Restore company status to Active |
| `GET` | `/api/saas/transporters` | All registered transporters across platform |
| `POST` | `/api/saas/transporters/:id/suspend` | Suspend transporter partner |
| `POST` | `/api/saas/transporters/:id/activate` | Activate transporter partner |
| `GET` | `/api/saas/packages` | List available billing packages |
| `POST` | `/api/saas/packages` | Create new billing package |
| `GET` | `/api/saas/ledger` | System-wide credit purchase & consumption ledger |
| `GET` | `/api/saas/logs` | Immutable system activity audit log |
| `GET` | `/api/saas/reports/:reportType` | Platform analytics reports |
| `POST` | `/api/saas/payments/verify-registration` | Webhook to confirm onboarding registration fee |

### 3. Logistics Company Manager (`/api/company`)
*Requires `role: company_manager` (scoped to `companyId`)*
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/company/dashboard` | Operations KPI dashboard |
| `GET` | `/api/company/shipments` | List company shipments & LRs |
| `POST` | `/api/company/shipments` | Create LR (Atomic 1 credit deduction, hashed OTP) |
| `POST` | `/api/company/shipments/:id/cancel` | Cancel shipment (Refunds 1 credit to transporter) |
| `GET` | `/api/company/transporters` | List linked transporter network |
| `POST` | `/api/company/transporters` | Onboard new transporter (Quota checked, temp password) |
| `POST` | `/api/company/transporters/:id/reset-password` | Generate temporary login password |
| `GET` | `/api/company/tickets` | Discrepancy tickets escalated to this company |
| `POST` | `/api/company/tickets/:id/remarks` | Add company investigation remark |
| `POST` | `/api/company/tickets/:id/resolve` | Settle and close dispute ticket |
| `POST` | `/api/company/erp/sync` | Trigger ERP / SAP S/4HANA / Tally sync |

### 4. Transporter Partner (`/api/transporter`)
*Requires `role: transporter_partner` (scoped to `transporterId`)*
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/transporter/dashboard` | Fleet operations, active trips & credit alerts |
| `GET` | `/api/transporter/shipments` | Assigned shipments & dispatches |
| `PATCH` | `/api/transporter/shipments/:id/status` | Advance status (`Picked Up`, `In Transit`, `Out for Delivery`) |
| `POST` | `/api/transporter/shipments/:id/complete-delivery` | Verify 4-digit OTP & mark Delivered |
| `POST` | `/api/transporter/shipments/:id/upload-pod` | Upload signed/stamped Proof of Delivery (POD) |
| `GET` | `/api/transporter/vehicles` | List fleet trucks & fitness certificates |
| `POST` | `/api/transporter/vehicles` | Register vehicle (Unique reg number) |
| `PUT` | `/api/transporter/vehicles/:id` | Update vehicle |
| `PATCH` | `/api/transporter/vehicles/:id/reactivate` | Reactivate vehicle |
| `GET` | `/api/transporter/drivers` | Commercial driver roster |
| `POST` | `/api/transporter/drivers` | Register driver (Unique commercial DL) |
| `POST` | `/api/transporter/drivers/:id/assign-vehicle` | Assign truck to driver |
| `DELETE` | `/api/transporter/drivers/:id/assign-vehicle` | Unassign truck |
| `GET` | `/api/transporter/tickets` | Discrepancy tickets for this transporter |
| `POST` | `/api/transporter/tickets` | Raise new ticket (LR required, min 20 chars desc) |
| `POST` | `/api/transporter/tickets/:id/investigate` | Transition status `Open` -> `In Investigation` |
| `POST` | `/api/transporter/tickets/:id/remarks` | Add investigation remark (max 500 chars) |
| `POST` | `/api/transporter/tickets/:id/evidence` | Upload evidence files (jpg/png/pdf, max 5 MB) |
| `POST` | `/api/transporter/tickets/:id/escalate` | Escalate ticket to Company (min 10 chars reason) |
| `POST` | `/api/transporter/tickets/:id/resolve` | Resolve dispute (min 10 chars notes) |
| `GET` | `/api/transporter/packages` | Available top-up packages |
| `POST` | `/api/transporter/packages/purchase` | Purchase credits package |
| `GET` | `/api/transporter/ledger` | Bill credit consumption & top-up history |
| `GET` | `/api/transporter/notifications` | Notifications list |
| `PATCH` | `/api/transporter/notifications/:id/read` | Mark notification as read |
| `GET` | `/api/transporter/profile` | Transporter company profile & GSTIN |
| `PUT` | `/api/transporter/profile` | Update contact person, address, phone |

### 5. Reports & Exports (`/api/reports`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/reports/:reportType` | Dynamic filter report (`shipment-allocation`, `driver-utilization`, `vehicle-utilization`, `otp-verified`, `missing-complaint`, `ticket-resolution`, `credit-consumption`, `date-status`) |
| `POST` | `/api/reports/:reportType/export` | Download Excel / CSV data export |

---

## 🔒 Security & Data Integrity Highlights

1. **OTP Security:**
   - 4-digit OTP is hashed using bcrypt before saving.
   - `deliveryOtpHash` has `select: false` in the Mongoose schema so the hash or raw value is **NEVER** returned in any API response.
   - 3-retry locking guard prevents brute-force attempts.
2. **Atomic Bill Credit Management:**
   - Deductions happen in a MongoDB transaction. If LR creation fails, the credit deduction rolls back.
   - Cancellations before dispatch automatically refund 1 credit.
3. **Multi-Tenant Isolation:**
   - Middleware `tenant.ts` extracts `tenantId` / `companyId` / `transporterId` directly from the authenticated JWT token, preventing cross-tenant data tampering.
4. **Suspension Guards:**
   - Suspended accounts are immediately blocked at the authentication middleware level.
