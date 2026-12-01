import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers/Providers';
import ClientLayout from './ClientLayout';

export const metadata: Metadata = {
  title: 'MediCare ERP — Indian Pharmacy Management SaaS',
  description: 'Enterprise Multi-Tenant Pharmacy Retail ERP with Indian GST and Schedule H1 Compliance',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased font-sans">
        <Providers>
          <ClientLayout>{children}</ClientLayout>
        </Providers>
      </body>
    </html>
  );
}
