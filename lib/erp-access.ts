/**
 * Who may request ERP pages. Enforced in middleware, i.e. BEFORE any page renders. A redirect() in a layout is
 * not enough: Next renders the page in parallel, so its data would still be streamed to a signed-out visitor.
 */

/** Roles that may open invoice and payment pages (the same roles the ERP menu shows them to). */
export const BILLING_ROLES = ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'];
const BILLING_PATHS = ['/erp/invoices', '/erp/payments'];

export type ErpDecision = 'allow' | 'login' | 'forbidden';

export const isErpPath = (pathname: string) => pathname === '/erp' || pathname.startsWith('/erp/');

export function erpAccess(pathname: string, token: { role?: unknown } | null): ErpDecision {
  if (!isErpPath(pathname) || pathname === '/erp/login') return 'allow';
  if (!token) return 'login';
  const billing = BILLING_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (billing && !BILLING_ROLES.includes(String(token.role))) return 'forbidden';
  return 'allow';
}
