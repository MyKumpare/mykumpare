// Shared grouping for the weekly news reports (digest + monitor).
// Firms are grouped by their firm type so the report reads in a meaningful
// order: Investment Manager first, then Allocator, then the remaining types.

export const FIRM_TYPE_ORDER = [
  'Investment Manager',
  'Allocator',
  'Manager of Managers',
  'Investment Consultant',
  'Securities Brokerage',
  'Trade Organizations',
];

export function firmTypeRank(firmType?: string | null): number {
  const idx = FIRM_TYPE_ORDER.indexOf(String(firmType || '').trim());
  return idx === -1 ? FIRM_TYPE_ORDER.length : idx;
}

// Attaches the firm_type to every news group and orders the groups by firm type
// (Investment Manager first), then by item count within each type.
export async function groupFirmsByType(client: any, firmGroups: any[]): Promise<any[]> {
  const ids = Array.from(new Set(
    firmGroups
      .map((g: any) => g.firm_id)
      .filter((id: string) => id && id !== 'unknown')
  ));

  const typeById = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    const res: any = await client.entities.Firm.filter({ id: { $in: chunk } }, '-created_date', 100);
    const items = Array.isArray(res) ? res : (res?.items || []);
    for (const firm of items) typeById.set(firm.id, firm.firm_type || 'Unknown');
  }

  return firmGroups
    .map((g: any) => ({ ...g, firm_type: typeById.get(g.firm_id) || 'Unknown' }))
    .sort((a: any, b: any) => {
      const rank = firmTypeRank(a.firm_type) - firmTypeRank(b.firm_type);
      if (rank !== 0) return rank;
      return b.items.length - a.items.length;
    });
}