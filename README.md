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
