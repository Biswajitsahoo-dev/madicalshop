# MediCare ERP — Master Implementation Blueprint & Project Management Plan
**Project Name:** MediCare ERP (Multi-Tenant Cloud Pharmacy SaaS)  
**Target Market:** Indian Pharmaceutical Retail, Multi-Store Chains & Wholesale Distribution  
**Document Type:** Architecture Analysis, Technical Specification & Step-by-Step Implementation Roadmap  
**Author:** Senior Backend Architect, Frontend Architect & Lead Technical Project Manager  
**Status:** Approved for Implementation  

---

## 1. Executive Summary & Project Charter

### 1.1 Project Objective
MediCare ERP is an enterprise-grade, multi-tenant Software-as-a-Service (SaaS) platform tailored for the Indian pharmaceutical retail and distribution ecosystem. The platform enables independent chemists, hospital pharmacies, retail chains, and wholesale distributors to manage inventory with strict batch-expiry tracking (FEFO), execute rapid Point of Sale (POS) billing with GST compliance, manage supplier procurement, track credit ledgers, and comply with the **Drugs and Cosmetics Act & Rules** (Schedule H, H1, X compliance).

The backend and frontend are architected as **strictly decoupled independent applications**, interfacing exclusively via versioned RESTful APIs (`/api/v1`) and bi-directional WebSocket events (`/realtime`).

### 1.2 Target Audience & Market Segments
1. **Single Independent Medical Stores (Retail Chemists):** High-speed billing, barcode lookup, Schedule drug registers, local GST invoicing.
2. **Pharmacy Chains (Multi-Store Retailers):** Centralized tenant administration, inter-store stock transfers, consolidated purchasing, branch-level profit/loss.
3. **Wholesale Medicine Distributors:** Bulk purchasing, credit ledger management, distributor discounts, credit limit checks.

### 1.3 Key Technical Value Propositions
- **Rigorous Multi-Tenancy:** Guaranteed data isolation at the database layer using scoped tenant identifiers (`tenantId`), preventing data leakage across accounts.
- **Indian Pharma Compliance:** Built-in HSN code tracking, multi-tier GST (0%, 5%, 12%, 18%), Drug License number tracking (Forms 20B & 21B), and Schedule H/H1 registers.
- **Sub-Second POS Billing:** Keyboard-first billing workflows, barcode scanner compatibility, batch selection based on FEFO (First Expired, First Out).
- **Dual-Mode Data Sync:** Low-latency event streaming via Socket.IO with automatic 15-second REST polling fallback for unreliable network environments.
- **Financial Precision:** Exact Decimal representation for all currency transactions to eliminate floating-point rounding errors.

---

## 2. Existing Workspace Audit & Baseline Assessment

An inspection of the workspace root (`c:\Users\BISWAJIT SAHOO\OneDrive\Desktop\madical shop`) reveals the current baseline:

| Asset / File | Current Status | Assessment |
| :--- | :--- | :--- |
| `package.json` | Next.js 15.1.0, React 19.0.0, Tailwind CSS 3.4.17, Lucide React, Recharts, Socket.IO Client | Frontend dependencies are established. |
| `src/types/index.ts` | Comprehensive TypeScript interfaces | Defines core domain models: `Medicine`, `Batch`, `Store`, `Supplier`, `Customer`, `SaleInvoice`, `UserRole`. |
| `src/lib/api.ts` | Frontend API client with local fallback | Prepared with endpoint signatures and fallback mock database; needs integration with real NestJS backend. |
| `src/lib/mock-db.ts` | In-memory mock data store | Currently simulates backend responses for standalone UI testing. |
| `src/context/` | AuthContext, NotificationContext, RealtimeContext | Frontend state orchestration is pre-wired for JWT and Socket.IO. |
| `src/components/` | Sidebar, UI button/dialog/card primitives | Clean design foundation matching emerald healthcare theme. |
| `backend/` | **Not yet created** | Required: A structured NestJS 10 backend with Prisma ORM and MySQL. |

### Architectural Decision: Monorepo / Decoupled Workspace Structure
To preserve independent deployment lifecycles while keeping project assets organized, the recommended workspace layout is:

```
madical-shop/
├── backend/                       # NestJS 10 + Prisma + MySQL Backend
│   ├── prisma/
│   │   ├── schema.prisma          # Normalized multi-tenant schema
│   │   └── migrations/            # Production migration history
│   ├── src/
│   │   ├── common/                # Guards, interceptors, decorators, filters
│   │   ├── config/                # Environment schema validation
│   │   ├── modules/               # 17 Feature Modules
│   │   └── main.ts                # Application bootstrap & Swagger
│   ├── test/                      # E2E & integration test suites
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/ (or root Next.js)    # Next.js 15 App Router Frontend
│   ├── src/
│   │   ├── app/                   # App Router pages (login, pos, inventory...)
│   │   ├── components/            # Reusable UI & Layout components
│   │   ├── context/               # Auth, Realtime, Notification providers
│   │   ├── lib/                   # API client, Socket client, utility helpers
│   │   └── types/                 # Domain types
│   ├── package.json
│   └── next.config.ts
```

---

## 3. Technology Stack & Technical Justification

### 3.1 Backend Technology Stack
| Layer | Technology | Version | Technical Justification |
| :--- | :--- | :--- | :--- |
| **Runtime** | Node.js (LTS) | v20+ / v22 | Long-term stability, native fetch, V8 performance. |
| **Language** | TypeScript | v5.x | End-to-end type safety, strict null checking. |
| **Framework** | NestJS | v10.x | Enterprise modularity, dependency injection, first-class decorators, robust ecosystem. |
| **Database ORM** | Prisma ORM | v5.x / v6.x | Type-safe query builder, declarative schema migrations, transaction APIs. |
| **Database Engine** | MySQL | 8.0+ | ACID compliance, robust InnoDB row locking, high performance for relational transactional ledgers. |
| **Authentication** | Passport-JWT + Argon2/Bcrypt | Latest | Stateless JWT with cryptographically secure token signing; salting for credential protection. |
| **Validation** | class-validator & class-transformer | Latest | Strict DTO-level ingress sanitization, automatic type coercion, whitelist mode. |
| **Real-Time** | Socket.IO / `@nestjs/websockets` | v4.x | Bi-directional WebSocket communication with room multiplexing and automatic reconnection. |
| **Documentation** | Swagger / OpenAPI | v7.x | Auto-generated interactive API contracts accessible at `/api/docs`. |

### 3.2 Frontend Technology Stack
| Layer | Technology | Version | Technical Justification |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | 15.1.0 | Fast server/client component splitting, optimized asset bundling. |
| **UI Library** | React | 19.0.0 | Concurrent rendering, latest transitions, performant reactive DOM. |
| **Styling** | Tailwind CSS | 3.4.17 | Utility-first, zero runtime overhead, responsive utility tokens. |
| **Icons** | Lucide React | 0.468.0 | Clean healthcare/fintech iconography, minimal bundle footprint. |
| **Charts** | Recharts | 2.15.0 | SVG-based responsive data visualization for analytics and revenue tracking. |
| **Real-Time Client**| Socket.IO Client | 4.8.1 | Handshake authentication, automatic heartbeat, tenant event listeners. |

---

## 4. Deep-Dive Backend Architecture & Engineering Design

### 4.1 Modular NestJS Architecture (17 Core Modules)
The backend is structured into 17 encapsulated modules. Each module maintains strict isolation between controllers (routing/HTTP), services (business logic/transactions), DTOs (validation), and repository interactions.

```
src/modules/
├── auth/             # Authentication: Register, Login, Refresh, Password Reset, JWT verification
├── users/            # User lifecycle, store assignments, role associations
├── tenants/          # Tenant account provisioning, subscription tier, billing status
├── stores/           # Multi-store/branch configuration, Drug License (20B/21B), GSTIN
├── medicines/        # Drug catalog, Brand, Generic, HSN, Schedule type, Dosage forms
├── inventory/        # Batch balances, Stock adjustments, Inter-store transfers, FEFO valuation
├── suppliers/        # Vendor profiles, contact directory, purchase credit ledgers
├── purchases/        # Purchase orders, Goods Received Notes (GRN), invoice entry, input GST
├── sales/            # POS billing engine, invoice generation, discount & tax engine, payments
├── customers/        # Customer CRM, doctor information, customer credit ledgers
├── returns/          # Customer sales returns (credit notes) & Supplier purchase returns (debit notes)
├── reports/          # Financial summaries, GSTR-1/GSTR-3B tax reports, stock aging, fast-moving items
├── notifications/    # Low stock triggers, expiry alerts, system audit notices
├── realtime/         # Socket.IO Gateway, connection handshake, tenant room multiplexer
├── health/           # Liveness & readiness probes (MySQL ping, disk space, memory)
├── settings/         # Store configuration, invoice prefixes, thermal printer margins
└── audit-logs/       # Immutable security and compliance event journal
```

### 4.2 Database Modeling & Normalization (MySQL + Prisma)
The schema guarantees strict normalization, transactional integrity, and compliance with Indian commercial standards:

```mermaid
erDiagram
    TENANT ||--o{ STORE : owns
    TENANT ||--o{ USER : employs
    TENANT ||--o{ MEDICINE : catalog
    TENANT ||--o{ SUPPLIER : vendors
    TENANT ||--o{ CUSTOMER : clients
    STORE ||--o{ INVENTORY : holds
    STORE ||--o{ SALE : executes
    STORE ||--o{ PURCHASE : receives
    MEDICINE ||--o{ MEDICINE_BATCH : tracks
    MEDICINE_BATCH ||--o{ INVENTORY : stocks
    SALE ||--o{ SALE_ITEM : contains
    SALE ||--o{ PAYMENT : records
    PURCHASE ||--o{ PURCHASE_ITEM : contains
    CUSTOMER ||--o{ CUSTOMER_LEDGER : balances
```

#### Key Schema Directives & Data Integrity Rules
1. **Multi-Tenant Row-Level Scoping:** Every domain entity stores `tenantId`. Every database read/write query enforces `where: { tenantId }`.
2. **Multi-Store Association:** Inventory, Sales, and Purchases are scoped to both `tenantId` and `storeId`.
3. **Financial Precision:** Currency fields (`mrp`, `purchasePrice`, `sellingPrice`, `subtotal`, `taxAmount`, `totalAmount`, `discountAmount`) are declared as `Decimal(12, 2)` to avoid IEEE-754 binary floating-point inaccuracy.
4. **Batch Tracking & Expiry (FEFO):**
   - Each batch has `batchNumber`, `manufacturingDate`, `expiryDate`, `purchasePrice`, and `mrp`.
   - POS stock deduction queries automatically order available batches by `expiryDate ASC` (earliest expiry first).
5. **Indian Taxation Schema:**
   - Every medicine links to an `hsnCode` (e.g., `30049099`) and `gstRate` (0, 5, 12, 18).
   - Invoices calculate **CGST** and **SGST** for intra-state sales, or **IGST** for inter-state sales.
6. **Regulatory Categorization:**
   - Classification via `prescriptionType`: `OTC`, `SCHEDULE_H`, `SCHEDULE_H1`, `SCHEDULE_X`.
   - Requires recording Doctor Name and Medical Council Registration Number for Schedule H/H1 drugs.

### 4.3 Multi-Tenant Isolation Strategy
Data security between competing pharmacies is non-negotiable.
- **Tenant Identification:** Extracted directly from the verified JWT payload (`req.user.tenantId`).
- **Prisma Client Extensions / Middleware:** Automatic injection of `tenantId` into all `findMany`, `findFirst`, `create`, `update`, and `delete` query arguments.
- **Guard Enforcement:** `TenantGuard` verifies that the requested `storeId` belongs to the authenticated user's `tenantId`. Cross-tenant URL tampering (e.g. `GET /stores/:otherTenantStoreId`) results in immediate `403 Forbidden` responses.

### 4.4 Real-Time WebSocket Architecture
- **Namespace:** `/realtime`
- **Handshake Protocol:** JWT token passed in `auth.token` or query string during connection setup.
- **Room Strategy:** Clients are automatically joined to isolated rooms: `tenant_{tenantId}` and store sub-rooms: `store_{storeId}`.
- **Transaction-Safe Event Dispatching:**
  - WebSocket events are dispatched **only after** Prisma transactions successfully commit.
  - Event payloads:
    - `sales:created`: Informs dashboard of new revenue and updates live sales tickers.
    - `purchases:created`: Refreshes procurement and supplier ledger views.
    - `inventory:updated`: Notifies POS and stock managers of batch deductions or stock adjustments.
    - `dashboard:refresh`: Signals overview cards to recalculate metrics.

---

## 5. Deep-Dive Frontend Architecture & UI/UX Engineering

### 5.1 Design System: Minimalist Healthcare SaaS
- **Primary Color:** Emerald Green (`#059669` / Tailwind `emerald-600`) representing health, precision, and financial reliability.
- **Neutral Palette:** Crisp slate backgrounds (`#F8FAFC` to `#FFFFFF`) with subtle border dividers (`border-slate-200`).
- **Typography:** High-legibility sans-serif with monospace accents for invoice numbers, batch IDs, and monetary values.
- **Layout:** Collapsible responsive sidebar with a persistent global header containing store-selector dropdown, live WebSocket status beacon, notification tray, and user profile.

### 5.2 High-Speed POS (Point of Sale) Billing Workflow
Pharmacy billing requires maximum efficiency during peak store hours.
1. **Keyboard-First Interface:**
   - `F2`: Focus medicine search / barcode input.
   - `F4`: Select customer / enter patient mobile.
   - `F8`: Switch payment mode (Cash, UPI, Card, Credit).
   - `Enter`: Add item to cart with default FEFO batch.
   - `Ctrl + Enter`: Complete invoice and open print preview.
2. **Barcode Scanner Integration:**
   - Direct hardware barcode scanner emulation into input fields.
   - Automated lookup queries `/medicines?barcode=...` returning medicine and active batches immediately.
3. **Batch Selection & Expiry Warnings:**
   - Highlights expiring batches within 30/60/90 days in yellow/orange.
   - Prevents selection of expired batches with hard validation blocks.
4. **Thermal Printer Compatibility:**
   - 3-inch (80mm) and 2-inch (58mm) receipt format layouts formatted in CSS `@media print`.

### 5.3 Dual-Engine Data Synchronization
1. **Engine A (Primary - Live Push):** Socket.IO client subscribed to tenant room. Re-renders chart nodes and metrics instantly when sales or purchases occur.
2. **Engine B (Secondary - Resilience Polling):** Background interval timer invoking `GET /reports/overview` every 15 seconds. If WebSocket connection drops, polling ensures data never goes stale without user intervention.

---

## 6. Indian Pharmaceutical Regulatory & Compliance Analysis

```mermaid
flowchart TD
    A[Prescription Ingress] --> B{Medicine Category}
    B -->|OTC| C[Direct POS Billing]
    B -->|Schedule H| D[Record Doctor Name & Reg No.]
    B -->|Schedule H1| E[Record Patient, Doctor & Separate H1 Register Log]
    B -->|Schedule X| F[Special Duplicate Prescription Record & 2-Year Retention]
    C --> G[GST Calculation: HSN Scoped]
    D --> G
    E --> G
    F --> G
    G --> H[Invoice Generation with DL 20B/21B]
```

### 6.1 Regulatory Compliance Matrix
| Regulation / Requirement | Legal Reference | System Implementation in MediCare ERP |
| :--- | :--- | :--- |
| **Drug License Numbers** | Form 20B & 21B (Retail/Wholesale) | Mandatory store attributes printed on every sales invoice and purchase credit note. |
| **Schedule H & H1 Drugs** | Drugs & Cosmetics Rules, 1945 | System flags items requiring mandatory Doctor Name, Doctor Reg No, and Patient Address. Maintains auto-generated Schedule H1 register export. |
| **Schedule X Drugs** | Drugs & Cosmetics Rules | Requires preserving prescription copies; strict non-substitutable serial logging. |
| **GST Invoicing** | CGST / SGST Act 2017 | Automatic split into CGST (half) + SGST (half) for intra-state sales, and IGST for inter-state sales based on store and customer PIN codes. HSN 3004 lookup. |
| **Batch Expiry & Destruction** | Good Distribution Practices (GDP) | Automated identification of expired stock; moves items to quarantine location; generates supplier debit note for return/replacement. |

---

## 7. Step-by-Step Implementation Roadmap & Project Work Breakdown Structure (WBS)

The project is structured into **8 sequential phases**. In accordance with enterprise engineering standards, each phase has strict completion gates.

```mermaid
gantt
    title MediCare ERP Project Implementation Timeline
    dateFormat  YYYY-MM-DD
    section Phase 0: Foundations
    Workspace & Architecture Setup       :p0, 2026-11-15, 3d
    section Phase 1: Core Backend
    Prisma Schema & Multi-Tenant Auth   :p1, after p0, 5d
    section Phase 2: Masters
    Medicines, Batches & Stores Catalog :p2, after p1, 4d
    section Phase 3: Procurement
    Inventory Engine, Suppliers & GRN   :p3, after p2, 5d
    section Phase 4: POS & Billing
    POS Engine, GST Billing & Receipts  :p4, after p3, 5d
    section Phase 5: CRM & Returns
    Customer Ledger, Credit & Returns   :p5, after p4, 4d
    section Phase 6: Real-Time & Reports
    Socket.IO Gateway & GST Analytics   :p6, after p5, 4d
    section Phase 7: Frontend Pages
    Next.js Complete Page Build & UI    :p7, after p6, 7d
    section Phase 8: Hardening
    E2E Testing, Audits & Production Go-Live :p8, after p7, 4d
```

### Phase 0: Workspace Setup, Governance & Database Provisioning
- **Step 0.1:** Organize directory structure into decoupled `backend/` and `frontend/` folders.
- **Step 0.2:** Initialize NestJS 10 backend TypeScript project with strict compiler settings.
- **Step 0.3:** Provision local/development MySQL database with InnoDB engine and `utf8mb4` encoding.
- **Step 0.4:** Configure environment variable templates (`.env.example`) defining database URLs, JWT secrets, port configs, and CORS origins.

### Phase 1: Core Backend Framework, Tenant Isolation & Authentication Engine
- **Step 1.1:** Initialize Prisma ORM, establish database connection, configure client generators.
- **Step 1.2:** Model foundational entities: `Tenant`, `Store`, `User`, `Role`, `Permission`, `AuditLog`.
- **Step 1.3:** Build `AuthModule`:
  - Password hashing with salt (Argon2/Bcrypt).
  - Registration with tenant bootstrap (creates default tenant, admin store, and administrator user).
  - Login returning signed JWT tokens with claims (`sub`, `tenantId`, `storeId`, `role`).
  - Refresh token rotation.
- **Step 1.4:** Build Security Infrastructure:
  - `JwtAuthGuard`: Enforces token validity.
  - `RolesGuard` & `@Roles()` decorator: Enforces RBAC permissions.
  - `TenantInterceptor` / `TenantGuard`: Enforces row-level tenant boundary checks.

### Phase 2: Master Catalog Management (Medicines, Categories, Stores)
- **Step 2.1:** Model `MedicineCategory`, `Medicine`, `MedicineBatch` in Prisma schema.
- **Step 2.2:** Build `StoresModule`: Branch creation, branch code assignment, GSTIN, DL 20B/21B management.
- **Step 2.3:** Build `MedicinesModule`:
  - CRUD operations with full-text search across Brand Name, Generic Name, and Manufacturer.
  - HSN code and GST rate management (0%, 5%, 12%, 18%).
  - Barcode uniqueness validation per tenant.
  - Schedule category classification (OTC, H, H1, X).
- **Step 2.4:** Build initial seed script containing standard Indian medicine categories and sample pharmaceutical catalog entries.

### Phase 3: Inventory & Purchase Management Engine
- **Step 3.1:** Model `Supplier`, `Purchase`, `PurchaseItem`, `Inventory`, `StockAdjustment`.
- **Step 3.2:** Build `SuppliersModule`: Supplier profile, payment terms, GSTIN verification, outstanding balance ledger.
- **Step 3.3:** Build `PurchasesModule`:
  - Goods Received Note (GRN) workflow.
  - Automated batch generation from purchase lines (assigning batch numbers, manufacturing dates, expiry dates, purchase rates, and MRP).
  - Input GST tax ledger credit recording.
- **Step 3.4:** Build `InventoryModule`:
  - Batch-wise inventory calculations.
  - Near-expiry (30/60/90 days) and expired stock identification.
  - Stock adjustment workflows (breakage, leakage, expired stock write-offs) with mandatory audit logging.
  - Inter-store stock transfers between branches of the same tenant.

### Phase 4: Point of Sale (POS), Sales Engine & Indian Tax Billing
- **Step 4.1:** Model `Sale`, `SaleItem`, `Payment` in Prisma schema.
- **Step 4.2:** Build `SalesModule` with atomic database transactions (`prisma.$transaction`):
  - Fast barcode lookup and active batch retrieval.
  - **FEFO Allocation Engine:** Automatically selects and suggests batches closest to expiration.
  - **Financial Engine:** Precision Decimal calculations for item discounts, bill discounts, CGST, SGST, IGST, and round-off.
  - **Stock Deduction:** Synchronous inventory decrement with row-level locks to prevent overselling.
  - Payment handling: Multiple tender modes (Cash, UPI, Credit Card, Customer Credit).
  - Unique invoice numbering series per financial year (e.g. `INV/2026-27/0001`).

### Phase 5: Customer Ledger, Credit Sales & Returns Management
- **Step 5.1:** Model `Customer`, `CustomerLedger`, `Return`, `ReturnItem`.
- **Step 5.2:** Build `CustomersModule`:
  - Customer contact directory, credit limits, doctor details for prescriptions.
  - Double-entry customer credit ledger tracking (Debit on credit sale, Credit on repayment).
- **Step 5.3:** Build `ReturnsModule`:
  - Customer sales return: Restores inventory to batch stock, generates credit note or cash refund.
  - Supplier purchase return: Deducts inventory, generates debit note against supplier ledger.

### Phase 6: Real-Time Engine (Socket.IO) & Reporting/Analytics Subsystems
- **Step 6.1:** Build `RealtimeModule`:
  - Authenticated WebSocket Gateway at `/realtime`.
  - Room management scoped to `tenant_{tenantId}`.
  - Event dispatch triggers for `sales:created`, `purchases:created`, `inventory:updated`, `dashboard:refresh`.
- **Step 6.2:** Build `ReportsModule`:
  - Daily, weekly, monthly sales & profit reports.
  - GSTR-1 outward supplies report (B2B, B2C, HSN summary).
  - Inventory valuation reports (FIFO / Purchase cost vs. MRP value).
  - Schedule H1 compliance register export.
- **Step 6.3:** Build `HealthModule` & `AuditLogsModule` for system telemetry and compliance tracking.

### Phase 7: Frontend Page Development & Full API Integration
- **Step 7.1:** Align Next.js API client (`src/lib/api.ts`) to backend contracts and remove mock database dependencies.
- **Step 7.2:** Implement Authentication Views: Login, password recovery, session persistence with `medicare_access_token`.
- **Step 7.3:** Build High-Performance POS Screen:
  - Barcode autofocus, fast cart management, FEFO batch selection modal.
  - Instant GST summary, split payment modal, thermal receipt printing template.
- **Step 7.4:** Build Core Operations Screens:
  - Medicine catalog with filters, search, and category selectors.
  - Inventory dashboard with visual alerts for low stock and expiring batches.
  - Purchases and Supplier management with purchase invoice generation.
  - Customer directory with live ledger balance tracking.
  - Sales history, return processing, and credit notes.
- **Step 7.5:** Build Analytics Dashboard:
  - Real-time KPI cards (Today's Sales, Revenue, Low Stock, Near Expiry).
  - Recharts visualizations (7-day sales curve, top 5 fast-moving drugs).
  - Socket.IO live refresh + 15-second polling fallback.

### Phase 8: Quality Assurance, Security Hardening & Production Go-Live
- **Step 8.1:** Unit & Integration Testing:
  - Comprehensive tests for inventory calculations, discount math, and GST splits.
  - Concurrency tests verifying that two simultaneous checkouts cannot deplete the same batch below zero.
- **Step 8.2:** Security Audit:
  - Verification of tenant boundary isolation (preventing cross-tenant ID access).
  - XSS, CSRF, and SQL injection validation.
  - Rate limiting on authentication routes (`@nestjs/throttler`).
- **Step 8.3:** Production Build Verification:
  - `npm run build` validation for both backend and frontend.
  - Zero TypeScript errors, clean linter reports.

---

## 8. Risk Management Matrix & Operational Safeguards

| Identified Risk | Severity | Probability | Architectural Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| **Cross-Tenant Data Exposure** | Critical | Low | Enforce tenant isolation via Prisma middleware and `@TenantScoped()` parameter decorators. Automated integration tests specifically attempt cross-tenant reads. |
| **Inventory Overselling on High POS Concurrency** | High | Medium | Execute inventory updates inside Prisma database transactions with strict row locking (`FOR UPDATE`) on the `Inventory` and `MedicineBatch` records. |
| **Rounding Errors on Multi-Item GST Invoices** | Medium | High | Use `Prisma.Decimal` on all monetary fields. Tax is calculated per line item and rounded to 2 decimal places using bankers' rounding (round half to even). |
| **Dispensing Expired Medicines** | Critical | Low | Hard validation lock in `SalesService`: Any batch where `expiryDate <= CURRENT_DATE` is rejected at the API level, regardless of frontend state. |
| **Network Failure in Retail Stores** | Medium | High | Dual synchronization: Frontend works with 15s REST polling when WebSocket drops, displaying connection status to user. |

---

## 9. Immediate Next Steps for the Engineering Team (Sprint 0 Kickoff)

To commence execution cleanly without disrupting the existing frontend codebase:

1. **Create Backend Directory Structure:**  
   Initialize the isolated `backend/` NestJS 10 application alongside the existing Next.js frontend.
2. **Database Schema Initialization:**  
   Configure Prisma schema with MySQL database connection and multi-tenant models.
3. **Seed Baseline Data:**  
   Prepare reference tables for Indian states, standard GST rates (0%, 5%, 12%, 18%), and pharmaceutical dosage categories.
4. **Establish API Gateway Contracts:**  
   Provide Swagger OpenAPI specifications at `/api/docs` so frontend integration points match backend payloads exactly.
5. **Verify Authentication Handshake:**  
   Test JWT authentication flow between Next.js frontend client and NestJS backend.
