# MediCare ERP — Production Pharmacy Management ERP SaaS

MediCare ERP is a production-ready, scalable, secure, multi-tenant Pharmacy Management SaaS platform tailored for the Indian pharmaceutical retail and wholesale market.

---

## 🏗️ Architecture & Technology Stack

| Layer | Technologies |
|---|---|
| **Backend** | NestJS 10, TypeScript, Prisma ORM, MySQL 8.0, Socket.IO (`/realtime`), Passport JWT, Swagger (`/api/docs`), Decimal.js, bcryptjs, class-validator |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons, Recharts |
| **Tenancy** | Complete row-level isolation via `tenantId`, Multi-Store (`storeId`), Role-Based Access Control (RBAC) |
| **Compliance** | Indian Drugs & Cosmetics Rules 1945 (Schedule H/H1/X registers), Form 20B/21B tracking, Dual GST (CGST/SGST/IGST), FEFO batch inventory |

---

## 📁 Repository Structure

```text
madical shop/
├── backend/                        # Independent NestJS Backend
│   ├── prisma/
│   │   ├── schema.prisma           # 22 Normalized MySQL Models
│   │   └── seed.ts                 # Standard Indian Pharma Seed Data
│   ├── src/
│   │   ├── common/                 # Guards (JWT, RBAC, Tenant), Filters, Decorators
│   │   ├── modules/                # 17 Feature Modules:
│   │   │   ├── auth/               # Multi-tenant registration, login, refresh
│   │   │   ├── users/              # Staff management & role assignment
│   │   │   ├── tenants/            # Tenant organization configuration
│   │   │   ├── stores/             # Multi-store / branch management
│   │   │   ├── medicines/          # Medicine master (HSN, GST, Schedule category)
│   │   │   ├── inventory/          # FEFO batches, stock adjustment, alerts
│   │   │   ├── suppliers/          # Vendor profiles & outstanding balances
│   │   │   ├── purchases/          # GRN entry with dynamic batch lines
│   │   │   ├── sales/              # POS transactions, invoices, sales ledger
│   │   │   ├── customers/          # CRM, credit limits, repayment ledger
│   │   │   ├── returns/            # Sales returns (stock restore) & supplier returns
│   │   │   ├── reports/            # GSTR-1 returns, revenue KPIs, Schedule H1 register
│   │   │   ├── notifications/      # Real-time alerts (low stock, near expiry)
│   │   │   ├── realtime/           # Socket.IO gateway (`/realtime` namespace)
│   │   │   ├── health/             # System health & database ping
│   │   │   ├── settings/           # Operational thresholds & invoice settings
│   │   │   └── audit-logs/         # Regulatory compliance audit trails
│   │   ├── app.module.ts           # Root module registering all 17 services
│   │   └── main.ts                 # Swagger docs bootstrap & global pipes
│   ├── .env.example
│   └── package.json
│
├── frontend/                       # Independent Next.js 15 Frontend
│   ├── src/
│   │   ├── app/                    # 14 Full Application Routes:
│   │   │   ├── dashboard/          # Real-time KPIs, 7-day sales chart, low stock
│   │   │   ├── pos/                # POS billing, barcode lookup (F2), thermal receipt
│   │   │   ├── sales/              # Invoices history, invoice viewer modal
│   │   │   ├── medicines/          # Medicine catalog with category/schedule filters
│   │   │   ├── inventory/          # Batch-wise stock, FEFO expiry view, adjustments
│   │   │   ├── purchases/          # GRN purchase invoice entry modal & ledger
│   │   │   ├── suppliers/          # Vendor directory, credit days, outstanding
│   │   │   ├── customers/          # Credit accounts, repayments, visit history
│   │   │   ├── returns/            # Return processing with restock toggle
│   │   │   ├── reports/            # GSTR-1 monthly breakdown & Schedule H1 register
│   │   │   ├── staff/              # Staff directory, role permissions matrix
│   │   │   ├── notifications/      # Filterable notification center
│   │   │   ├── settings/           # Store details, tax rules, invoice footer
│   │   │   └── login/              # Secure login with demo quick-fill
│   │   ├── components/layout/      # Sidebar, Header, Breadcrumbs
│   │   ├── context/                # Auth, Realtime (Socket.IO), Notifications
│   │   ├── lib/                    # REST API client (`/api/v1`) & offline fallback
│   │   └── types/                  # Full TypeScript definitions
│   ├── .env.example
│   └── package.json
│
├── MEDICARE_ERP_IMPLEMENTATION_BLUEPRINT.md
└── package.json                    # Workspace root orchestrator
```

---

## 🚀 Quick Start Guide

### 1. Database Provisioning (MySQL)

Create a MySQL database:
```sql
CREATE DATABASE medicare_erp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Configure Backend Environment

Copy `.env.example` in `backend/` to `.env`:
```bash
cd backend
copy .env.example .env
```
Update `DATABASE_URL` with your MySQL user and password:
```env
DATABASE_URL="mysql://root:YourPassword@localhost:3306/medicare_erp"
JWT_SECRET="medicare_super_secret_production_key_2024"
PORT=4000
```

### 3. Run Prisma Migrations and Seed

```bash
cd backend
npx prisma migrate dev --name init_medicare_erp
npx prisma db seed
```

### 4. Start the Application

You can start both applications independently or from the root workspace:

**Start Backend (Port 4000):**
```bash
cd backend
npm run start:dev
```
- API Base URL: `http://localhost:4000/api/v1`
- Swagger OpenAPI: `http://localhost:4000/api/docs`
- Real-time Gateway: `ws://localhost:4000/realtime`

**Start Frontend (Port 3000):**
```bash
cd frontend
npm run dev
```
- Web Application: `http://localhost:3000`

---

## 🔑 Demo Credentials

| Role | Email | Password |
|---|---|---|
| **Administrator** | `admin@medicare.in` | `Admin@123456` |
| **Pharmacist** | `pharmacist@medicare.in` | `Admin@123456` |
| **Cashier** | `cashier@medicare.in` | `Admin@123456` |

---

## 🧪 Build & Typecheck Verification

- **Backend:**
  ```bash
  cd backend
  npx tsc --noEmit     # 0 errors
  npm run build        # nest build succeeded
  ```
- **Frontend:**
  ```bash
  cd frontend
  npx tsc --noEmit     # 0 errors
  npm run build        # 18 static pages generated cleanly
  ```
