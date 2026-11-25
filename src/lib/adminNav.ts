// Which staff roles can open each admin section. ADMIN can open everything.
// An empty list means ADMIN only.
export const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', icon: 'grid', roles: ['VERIFIER', 'CALLCENTRE', 'FINANCE'] },
  { href: '/admin/verification', label: 'Verification queue', icon: 'shield', roles: ['VERIFIER'] },
  { href: '/admin/requests', label: 'Requests', icon: 'chat', roles: ['CALLCENTRE'] },
  { href: '/admin/listings', label: 'Listings & reports', icon: 'list', roles: ['VERIFIER'] },
  { href: '/admin/people', label: 'Users, agents & businesses', icon: 'users', roles: [] },
  { href: '/admin/revenue', label: 'Revenue & payments', icon: 'wallet', roles: ['FINANCE'] },
  { href: '/admin/settings', label: 'Settings', icon: 'sliders', roles: [] },
] as const;

export const rolesFor = (href: string): string[] => [...(ADMIN_NAV.find((n) => n.href === href)?.roles ?? [])];
export const canOpen = (staffRole: string | null, roles: readonly string[]) => staffRole === 'ADMIN' || (!!staffRole && roles.includes(staffRole));

// Success messages shown after an admin action redirects with ?done=<key>.
export const DONE_MSG: Record<string, string> = {
  approved: 'Listing approved and published.',
  changes: 'Owner asked for changes.',
  rejected: 'Listing rejected. Any paid promotion was refunded.',
  saved: 'Checklist saved.',
  assigned: 'Visit assigned to you.',
  request: 'Request updated.',
  unpublished: 'Listing unpublished.',
  restored: 'Listing restored.',
  report: 'Report closed.',
  suspended: 'Account suspended. Their listings are hidden.',
  reinstated: 'Account reinstated.',
  agent: 'Agent application updated.',
  business: 'Business badge updated.',
  paid: 'Payment confirmed.',
  refunded: 'Payment refunded.',
  password: 'Temporary password set. Share it with the person privately.',
  staff: 'Staff member saved.',
  unstaffed: 'Staff access removed.',
};
