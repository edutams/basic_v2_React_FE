import { getOrganizations, getCommissionSchools } from '@/api/landlord/commission/commissionApi';

// Shared by ViewAgent.jsx (viewing a specific agent) and AgentDashboard.jsx
// (the logged-in agent's own dashboard) — both render OverviewTab's "Top
// Agents by Revenue" / "Top Schools by Revenue" tables and need the exact
// same real-data mapping for a given organization id.
export const fetchTopRevenueTables = async (organizationId) => {
  if (!organizationId) {
    return { topAgents: [], topRevenueSchools: [] };
  }

  const [organizationsRes, schoolsRes] = await Promise.all([
    getOrganizations({ organizationId }),
    getCommissionSchools({ organizationId }),
  ]);

  const topAgents = (organizationsRes?.data ?? [])
    .slice()
    .sort((a, b) => (b.earnings ?? 0) - (a.earnings ?? 0))
    .slice(0, 10)
    .map((org) => ({
      id: org.id,
      name: org.organization_name,
      handle: org.organization_email,
      level: `Level ${org.access_level}`,
      transaction: org.earnings ?? 0,
    }));

  const topRevenueSchools = (schoolsRes?.data ?? [])
    .slice()
    .map((school) => ({
      ...school,
      _revenue:
        (school.subscription_transaction_value ?? 0) + (school.transaction_value ?? 0),
    }))
    .sort((a, b) => b._revenue - a._revenue)
    .slice(0, 10)
    .map((school) => ({
      id: school.id,
      school: school.tenant_name,
      agent: school.organization_name,
      transaction: school._revenue,
    }));

  return { topAgents, topRevenueSchools };
};
