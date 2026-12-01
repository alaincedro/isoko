// Which staff roles can open each admin section. ADMIN can open everything.
// An empty list means ADMIN only.
// Grouped by job. `group` is the heading in the sidebar ('' = no heading).
export const ADMIN_GROUPS = ['', 'Trust', 'Money', 'Catalogue', 'People', 'Settings'] as const;
export const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', icon: 'grid', group: '', roles: ['VERIFIER', 'CALLCENTRE', 'FINANCE'] },
  { href: '/admin/verification', label: 'Verification queue', icon: 'shield', group: 'Trust', roles: ['VERIFIER'] },
  { href: '/admin/edits', label: 'Listing changes', icon: 'clock', group: 'Trust', roles: ['VERIFIER'] },
  { href: '/admin/businesses', label: 'Businesses', icon: 'shop', group: 'Trust', roles: ['VERIFIER'] },
  { href: '/admin/listings', label: 'Listings & reports', icon: 'flag', group: 'Trust', roles: ['VERIFIER'] },
  { href: '/admin/reviews', label: 'Reviews', icon: 'chat', group: 'Trust', roles: ['VERIFIER'] },
  { href: '/admin/auctions', label: 'Auctions', icon: 'gavel', group: 'Trust', roles: ['VERIFIER'] }, // live auctions, bid histories, cancel an auction or a bid
  { href: '/admin/protect', label: 'IsokoX Protect', icon: 'shield', group: 'Money', roles: ['FINANCE'] },
  { href: '/admin/revenue', label: 'Revenue & payments', icon: 'wallet', group: 'Money', roles: ['FINANCE'] },
  { href: '/admin/timers', label: 'Online timers', icon: 'clock', group: 'Money', roles: [] }, // ADMIN only: periods paid packages stay online
  { href: '/admin/categories', label: 'Categories', icon: 'list', group: 'Catalogue', roles: [] },
  { href: '/admin/people', label: 'Users & agents', icon: 'users', group: 'People', roles: [] },
  { href: '/admin/requests', label: 'Requests', icon: 'chat', group: 'People', roles: ['CALLCENTRE'] },
  { href: '/admin/settings', label: 'Settings', icon: 'sliders', group: 'Settings', roles: [] },
  { href: '/admin/guide', label: 'Staff guide', icon: 'list', group: 'Settings', roles: ['VERIFIER', 'CALLCENTRE', 'FINANCE'] },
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
  business: 'Business updated.',
  'biz-approved': 'Business approved. Its page is live and it can add products.',
  'biz-needs_info': 'Applicant asked for more information.',
  'biz-rejected': 'Application rejected.',
  product: 'Product updated.',
  deal: 'Decision saved and money moved.',
  'cat-added': 'Category added. It now appears across the site.',
  'sub-added': 'Sub-category added.',
  'cat-saved': 'Category saved.',
  'cat-hidden': 'Hidden everywhere on the site. Items in it are kept.',
  'cat-shown': 'Visible on the site again.',
  'cat-deleted': 'Category deleted.',
  'cat-moved': 'Order updated.',
  transfer: 'Transfer status updated.',
  'edit-approved': 'Changes approved. Buyers now see the new version.',
  'edit-rejected': 'Changes rejected. The owner sees your note.',
  paid: 'Payment confirmed.',
  refunded: 'Payment refunded.',
  password: 'Temporary password set. Share it with the person privately.',
  staff: 'Staff member saved.',
  'review-hidden': 'Review hidden from the site. The author and the reviewed side keep their copy.',
  'review-shown': 'Review visible again.',
  timer: 'Online timer saved. The item shows only inside this period.',
  'timer-cleared': 'Timer removed. Normal listing rules apply again.',
  unstaffed: 'Staff access removed.',
  'auction-cancelled': 'Auction cancelled. The seller and bidders were told by SMS.',
  'bid-cancelled': 'Bid removed. The price and highest bidder were recalculated.',
};
