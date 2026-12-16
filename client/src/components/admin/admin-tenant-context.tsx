"use client";

import { createContext, useContext } from "react";

const AdminTenantContext = createContext<string | null>(null);

export function AdminTenantProvider({
  tenantSlug,
  children,
}: {
  tenantSlug: string | null;
  children: React.ReactNode;
}) {
  return (
    <AdminTenantContext.Provider value={tenantSlug}>
      {children}
    </AdminTenantContext.Provider>
  );
}

export function useAdminTenantSlug() {
  return useContext(AdminTenantContext);
}
