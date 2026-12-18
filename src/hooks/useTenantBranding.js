import { useContext } from 'react';
import { TenantAuthContext } from '../context/TenantContext/auth';
import { getFullImageUrl } from '../helpers/ImageHelper';

/**
 * Shared tenant branding (school name, uploaded logo, address, phone) for
 * report-card headers and anywhere else that must show the school's own
 * identity instead of placeholder content.
 *
 * Reads the tenantInfo already fetched by TenantAuthProvider
 * (/school_setup/get_current_tenant + get_academic_info) — no extra
 * request. Outside a TenantAuthProvider it degrades to blanks rather than
 * throwing, so template previews never crash.
 *
 * school_logo (get_current_tenant) is the school's own uploaded logo —
 * always what belongs here. logo_url (get_academic_info) is deliberately
 * the AGENT's logo first, falling back to the school's own only when the
 * agent has none (see getAcademicInfo()'s own docblock) — it exists for
 * the separate sidebar branding spot, not for "this school's identity".
 * Confirmed live, 2026-12-18: preferring logo_url here showed the AGENT's
 * logo on a school's own report cards whenever that agent had uploaded
 * one. school_logo must come first; logo_url is only a fallback for a
 * school that hasn't uploaded its own logo yet (better than nothing).
 */
export const useTenantBranding = () => {
  let tenantInfo = null;
  try {
    const ctx = useContext(TenantAuthContext);
    tenantInfo = ctx?.tenantInfo ?? null;
  } catch {
    // Rendered outside a TenantAuthProvider — fall back to blanks.
  }

  const rawLogo = tenantInfo?.school_logo || tenantInfo?.logo_url || null;

  return {
    schoolName: tenantInfo?.tenant_name || '',
    schoolLogo: rawLogo ? getFullImageUrl(rawLogo) : null,
    address: tenantInfo?.address || '',
    phone: tenantInfo?.phone || tenantInfo?.tenant_phone || '',
  };
};

export default useTenantBranding;
