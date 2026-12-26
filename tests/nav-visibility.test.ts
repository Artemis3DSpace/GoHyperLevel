import { describe, expect, it } from 'vitest';
import { effectivePrefs } from '../server/services/appearance-model.js';
import { isSimple, proOn, splitNav } from '../server/services/areas-model.js';

// web/src/api.ts reads localStorage at module load; stub it cleanly in Node test env.
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => void store.clear(),
  };
}
const { can, canSeeInNav } = await import('../web/src/session.js');

describe('Admin Pro/Full sidebar mode & tier-independent nav visibility', () => {
  const sampleOrder = ['dashboard', 'contacts', 'companies', 'opportunities', 'campaigns', 'funnels', 'forms', 'workflows', 'intelligence', 'find-companies', 'find-people', 'settings'];

  it('defaults admin accounts to Pro / Full mode on clean defaults and even when agency defaults set Simple-mode goals', () => {
    const cleanEff = effectivePrefs({}, {}, {}, true);
    expect(isSimple(cleanEff.goals)).toBe(false);
    expect(proOn('contacts.advanced', cleanEff.goals, cleanEff.pro)).toBe(true);
    expect(splitNav({ order: sampleOrder, goals: cleanEff.goals, pinned: [], unpinned: [], promoted: [] }).more).toEqual([]);

    const agencySimpleEff = effectivePrefs({ goals: ['leads'] }, {}, { modules: true }, true);
    expect(agencySimpleEff.goals).toEqual(['all']);
    expect(isSimple(agencySimpleEff.goals)).toBe(false);
    expect(proOn('contacts.advanced', agencySimpleEff.goals, agencySimpleEff.pro)).toBe(true);
    const split = splitNav({ order: sampleOrder, goals: agencySimpleEff.goals, pinned: [], unpinned: [], promoted: [] });
    expect(split.core).toEqual(sampleOrder);
    expect(split.more).toEqual([]);
  });

  it('keeps non-admin defaults unchanged when agency sets Simple-mode goals', () => {
    const eff = effectivePrefs({ goals: ['leads'] }, {}, { modules: true }, false);
    expect(eff.goals).toEqual(['leads']);
    expect(isSimple(eff.goals)).toBe(true);
  });

  it('shows all permitted pages in sidebar navigation regardless of subscription tier while preserving can() entitlement gating', () => {
    const adminWithBlockedTier = {
      user: { id: 'u1', email: 'admin@example.com', name: 'Admin', role: 'admin' as const, permissions: null },
      saas: { plan: { id: 'starter' }, blocked: ['campaigns', 'funnels', 'workflows', 'personal'], banner: null },
      hr: { is_hr: true, employee: false, is_manager: false },
    };
    // Sidebar visibility ignores saas.blocked
    expect(canSeeInNav(adminWithBlockedTier, 'campaigns')).toBe(true);
    expect(canSeeInNav(adminWithBlockedTier, 'funnels')).toBe(true);
    expect(canSeeInNav(adminWithBlockedTier, 'workflows')).toBe(true);
    expect(canSeeInNav(adminWithBlockedTier, 'hr')).toBe(true);

    // Route-level / entitlement can() still enforces saas.blocked
    expect(can(adminWithBlockedTier, 'campaigns')).toBe(false);
    expect(can(adminWithBlockedTier, 'funnels')).toBe(false);
    expect(can(adminWithBlockedTier, 'workflows')).toBe(false);
    expect(can(adminWithBlockedTier, 'hr')).toBe(false);

    // Member with explicit permission restrictions still cannot see unpermitted areas
    const restrictedMember = {
      user: { id: 'u2', email: 'm@example.com', name: 'Member', role: 'member' as const, permissions: ['contacts'] },
      saas: { plan: { id: 'starter' }, blocked: ['contacts', 'campaigns'], banner: null },
      hr: null,
    };
    expect(canSeeInNav(restrictedMember, 'contacts')).toBe(true);
    expect(canSeeInNav(restrictedMember, 'campaigns')).toBe(false);
  });
});
