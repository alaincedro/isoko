import { PRO_DISCOUNT_PCT, AUCTION, AUCTION_PRESETS, CANCEL_POLICIES, FOOD, POLICY, PRICING, PROTECT, REVIEWS, STAY_BOOKING, auctionFeeText } from '@/lib/config';

/**
 * The IsokoX manual. Public guide (/guide) for people using the site, and the staff guide (/admin/guide) for the console
 * and for running the platform. Numbers come from config, so the text follows any change to fees or timings.
 * Each section: id (anchor), title, who it is for, and topics [heading, text, link?].
 */
export type Topic = [string, string, string?];
export type Section = { id: string; title: string; for: string; icon: string; topics: Topic[] };
const rwf = (n: number) => 'RWF ' + n.toLocaleString('en-US');

export const GUIDE: Section[] = [
  { id: 'start', title: 'Getting started', for: 'Everyone', icon: 'home', topics: [
    ['What IsokoX is', 'A marketplace for Rwanda with two doors at the top of every page: Market (homes, land, vehicles and products to buy or rent by the month, from people and verified businesses, including food and auctions) and Stays (hotels, guesthouses and homes by the night or day). One account works for both. Homes, land and vehicles are visited by the IsokoX team before they go live.'],
    ['Create an account', 'Tap the menu (top right), then Log in › Sign up. Choose a username and password. Your phone number is optional: it only fills in forms for you and is never shown on your listings.', '/login'],
    ['Language', 'Tap RW or EN in the header to switch between Kinyarwanda and English. Menus are translated; most page text is English for now.'],
    ['Your account', 'The account page has two modes. Using IsokoX: trips, bids and watchlist, protected payments, favourites, food orders and requests. Hosting & selling: your listings, products, orders, reservations, auctions and store. Tabs appear only when they apply to you.', '/account'],
    ['Forgot your password', 'On the log-in page tap “Reset it by text message”, enter your username and type the 6-digit code we text to the phone on your account (it works for 15 minutes). No phone on your account? Contact support. After five wrong passwords an account locks for 15 minutes.', '/login/reset'],
  ] },
  { id: 'find', title: 'Finding what you need', for: 'Buyers and guests', icon: 'search', topics: [
    ['Search box', 'Type what you want in your own words, in English, Kinyarwanda or French: “inzu kicukiro”, “toyota under 20m”, “3 bedroom house”, “frigo”. IsokoX understands typos, plurals, districts and price limits like “under 500k”, and suggests items as you type. It also picks the door: dates or words like “hotel” or “guesthouse” search Stays, everything else searches Market, and results tell you when the other door has matches too.'],
    ['Categories and filters', 'Under the search box, pick a category. Above the results, How you get it shows only items you can Book online, Buy with IsokoX Protect, win at Auction, Order from a menu, or Contact the seller about; every card shows the same words. Filters (top right) narrow by price, bedrooms, condition, verified, in stock, seller type and, for food, Open now, Delivers and Pickup. Sort by best match, newest, price or ending soonest.'],
    ['Stays by date', 'On Stays, choose where (a destination such as Musanze or Nyungwe, or any district), check-in, check-out and guests. You only see places free for every night, big enough for your group and that accept your number of nights. Cards then show the total for your stay.'],
    ['Favourites', 'Tap the heart on any card to save it. Find everything you saved in Account › Favourites.', '/account?tab=favorites'],
    ['Can’t find it? Make a request', `Describe what you need, where and your budget. The IsokoX team searches its network and calls you back within ${POLICY.requestCallbackHours} hours. Requests are free.`, '/request'],
  ] },
  { id: 'contact', title: 'Contacting sellers and IsokoX Messages', for: 'Buyers and guests', icon: 'chat', topics: [
    ['Call and WhatsApp', 'On homes, land, vehicles and products at a fixed price, tap Call or Message on WhatsApp. The message names the listing and its reference. Phone numbers are never printed on the page.'],
    ['IsokoX Messages', 'Stays booked through IsokoX and auctions use IsokoX Messages instead: “Message the host” or “Ask the seller a question”. You get a text message when someone replies; find all conversations under Messages in the menu.', '/messages'],
    ['Why contact details are hidden at first', 'Before a booking is accepted or an auction is paid, phone numbers, emails and links typed in messages are hidden. Once it is paid, both sides see each other’s numbers. Paying on IsokoX is what keeps your money protected: refunds, guarantees and reviews only cover deals made here.'],
    ['Stay safe', 'Never send a deposit to someone you met on IsokoX outside IsokoX. Use IsokoX Protect for rent and deposits. Report anything suspicious with “Report this listing”.'],
  ] },
  { id: 'protect', title: 'IsokoX Protect: paying safely', for: 'Buyers and owners', icon: 'shield', topics: [
    ['What it is', `On live homes, land and vehicles you can pay rent and deposit, or a reservation deposit, through IsokoX. The money is held until you have the keys. The buyer pays only the agreed amount; the owner pays IsokoX ${PROTECT.feePct}% (minimum ${rwf(PROTECT.feeMin)}) from the payout.`],
    ['How it works', `Tap “Pay rent safely” or “Reserve with a deposit” on the listing and pay with Mobile Money. The owner has ${PROTECT.ownerAcceptHours} hours to accept, or you are refunded in full. After the handover, confirm it and the owner is paid; if you don’t, the money goes to the owner ${PROTECT.releaseHours} hours after the handover date unless you report a problem.`],
    ['Problems', 'Report a problem from the payment page before the money is released. The IsokoX team reviews it and can refund you, pay the owner, or split the amount.'],
  ] },
  { id: 'stays', title: 'Booking a stay', for: 'Guests', icon: 'bed', topics: [
    ['Book and pay', `Pick your dates on the stay’s calendar, then Reserve. Pay with Mobile Money; the nights are held for you at once. Guests pay no service fee: the total is the nights you see.`],
    ['The host accepts', `The host has ${STAY_BOOKING.hostAcceptHours} hours to accept. If they decline or don’t answer, you get everything back. Once accepted, you can see the host’s phone on your booking page.`],
    ['Cancelling', Object.values(CANCEL_POLICIES).map((p) => `${p.label}: ${p.summary}`).join(' ') + ' The policy is shown on every stay before you book.'],
    ['During your stay', `If something is wrong, report it from your booking page after check-in and before the host is paid (${STAY_BOOKING.payoutHoursAfterCheckin} hours after check-in). The money is held while the team looks into it.`],
    ['Reviews', `After check-out you and the host have ${REVIEWS.windowDays} days to review each other. Reviews stay hidden until both have written one (or the window closes), so nobody can retaliate.`],
    ['Your trips', 'Upcoming and past stays are in Account › Trips.', '/account?tab=trips'],
  ] },
  { id: 'auctions', title: 'Bidding on auctions', for: 'Buyers', icon: 'gavel', topics: [
    ['Find auctions', 'Look for the Auction badge on cards, the Live auctions row on the Market page, or How you get it › Auction above the results. Cards show the current bid, number of bids and time left.', '/search?space=market&get=auction&sort=ending'],
    ['How bidding works', 'Enter the most you are willing to pay. IsokoX bids for you one step at a time, only as much as needed to keep you in the lead, up to your maximum. Nobody sees your maximum. If two people enter the same maximum, the earlier bid wins.'],
    ['Reserve and Buy It Now', 'Some sellers set a hidden reserve: below it the item doesn’t sell, and you see “reserve not met”. Buy It Now lets you buy at once at a fixed price until the first bid (or until bids reach the reserve).'],
    ['Ending', 'Auctions end exactly at the time shown, with no extension. You get texts when you are outbid, when you win, and a few hours before a watched auction ends.'],
    ['Winning and paying', `Pay within ${AUCTION.payHours} hours from the auction page. Homes, land and vehicles go through IsokoX Protect. Buyers pay no auction fee. If a winner doesn’t pay, the next bidder may get a second-chance offer.`],
    ['Bids and watchlist', 'Follow everything you bid on or watch in Account › Bids & watchlist.', '/account?tab=bids'],
  ] },
  { id: 'food', title: 'Ordering food', for: 'Customers', icon: 'bag', topics: [
    ['Order from a menu', 'Open a restaurant in Market › Food, add dishes with +, choose delivery or pickup and check the total. Restaurants show Open now or when they open.'],
    ['Pay now or WhatsApp', `Where the restaurant offers it, choose Pay now and pay with Mobile Money (no extra fee). IsokoX holds the money until the restaurant accepts, within ${FOOD.acceptMinutes} minutes; otherwise you are refunded in full. Or choose Order on WhatsApp and pay the restaurant directly.`],
    ['After ordering', 'Your order page updates by itself. Once accepted, questions about your food go to the restaurant. Past orders are in Account › Food orders.'],
  ] },
  { id: 'sell', title: 'Selling and renting out', for: 'Private sellers and landlords', icon: 'list', topics: [
    ['Post a listing', `Tap “Sell or host” and answer “What are you listing?”: IsokoX opens the right form (a stay, property, a vehicle, anything else, an auction, or your store). Choose a category, add details and photos, set the price and book a free verification visit for homes, land and vehicles. Listing is free and stays live ${POLICY.listingLiveDays} days; you can have up to ${POLICY.maxLivePerUser} live listings, or more with a listing plan (see What IsokoX costs).`, '/post'],
    ['Photos', `Add up to ${POLICY.maxPhotos} photos; large phone photos are fine. Drag to change the order (on a phone, press and hold): drop a photo on another one’s place and the rest move along. The first photo is the cover.`],
    ['Verification', 'For homes, land and vehicles, the team visits, checks the details and takes photos, then publishes the listing with a Verified badge. Electronics, furniture and other items are checked by phone.'],
    ['Editing', 'Edit from Account › My listings. On a public listing, changes wait for a quick staff check while buyers keep seeing the approved version. You see the result in Edits in review.'],
    ['Promote it', `Premium Express puts a listing at the top of search with an Urgent or Quick deal tag: ${PRICING.premium.map((p) => `${rwf(p.amount)} for ${p.days} days`).join(', ')}. Refunded within ${POLICY.refundWindowHours} hours, or if the listing is removed.`],
    ['Renew, sold, rented', 'Renew an expired listing for free. Mark it sold or rented when it’s done, so buyers stop calling.'],
  ] },
  { id: 'sell-auction', title: 'Selling by auction', for: 'Sellers', icon: 'gavel', topics: [
    ['Start an auction', 'Choose Auction under Selling format when you post, or tap “Auction it” on something you already listed (My listings, your listing page, or Products for stores).', '/post?format=auction'],
    ['Quick setup', `Say roughly what the item is worth and pick a style: ${AUCTION_PRESETS.map((p) => `${p.label} (${p.hint.replace(/\.$/, '')})`).join('; ')}. The starting bid, reserve, Buy It Now and duration are filled in; you can change anything.`],
    ['Rules', `Auctions run ${AUCTION.durations.join(', ')} days and end exactly on time. Buy It Now must be at least ${AUCTION.buyNowMinPct}% above the starting bid. You can’t bid on your own item. Homes, land and vehicles start after the verification visit.`],
    ['Fees', `Free to start. Only if it sells and the buyer pays: ${auctionFeeText()}. Business Pro stores pay ${PRO_DISCOUNT_PCT}% less. The form shows what you will receive as you type.`, '/pricing#sellers'],
    ['After the end', 'You get a text. Once the winner pays, you are paid (less the fee) and can contact each other to arrange the handover. Not sold? Relist from Account › Auctions.'],
  ] },
  { id: 'host', title: 'Hosting stays', for: 'Hosts and hotels', icon: 'calendar', topics: [
    ['List a stay', 'Private owners: post a home for rent priced per night. Hotels: add rooms as products priced per night. Set how many guests it sleeps, the minimum stay and a cancellation policy.'],
    ['Calendar', 'Open the calendar from My listings or Products. Tap a night, then another, then Block or Open. Booked nights are marked and can’t be opened.'],
    ['Booking requests', `Requests appear in Hosting › Reservations with a badge and a text message. Accept within ${STAY_BOOKING.hostAcceptHours} hours and add your Mobile Money number, or the guest is refunded. You are paid ${STAY_BOOKING.payoutHoursAfterCheckin} hours after check-in, less your ${STAY_BOOKING.hostFeePct}% host fee (${PRO_DISCOUNT_PCT}% less for Business Pro stores). It is the only fee on a booking.`],
    ['Reviews', 'Review your guest after check-out and reply once, publicly, to reviews about you (Hosting › Reviews).'],
  ] },
  { id: 'business', title: 'Business stores', for: 'Registered businesses', icon: 'shop', topics: [
    ['Open a business account', `Apply with your trading and registered name, business type, TIN and an RDB or RCA certificate. The team checks it, usually within ${POLICY.businessReviewHours} hours, and your store gets a Verified badge.`, '/businesses/new'],
    ['Your store', 'Edit your logo, cover photo, description, hours and address from Hosting › Business & store. Your store page lists everything you sell, with Call and WhatsApp buttons.'],
    ['Products', `Add products with up to ${POLICY.productMaxPhotos} photos, a price per item, piece, kg, bag, m², plate, night or as a Service, stock status and details. The free plan allows ${POLICY.businessFreeProducts} live products.`],
    ['Your tools', 'What your store can do depends on its main category: rooms and stays, rentals, auctions, food menu and orders, units and minimum orders. See Hosting › Business & store › Your tools.'],
    ['Business Pro', `${rwf(PRICING.businessYear)} a year: unlimited products, up to 6 featured products, top placement in search and the directory, and ${PRO_DISCOUNT_PCT}% off every success fee (stays, auctions, Pay now food).`],
  ] },
  { id: 'restaurants', title: 'Restaurants', for: 'Food businesses', icon: 'bag', topics: [
    ['Your menu', 'Add dishes as products in sections (Meals, Drinks, Catering…). Mark a dish out of stock to grey it out. Set opening hours, days, pickup and delivery, delivery districts, fee, time and minimum order in Edit store page › Food orders.', '/account/business/edit#food'],
    ['WhatsApp orders', 'Customers can always send their order to your WhatsApp with everything written out. You confirm and they pay you directly. Free.'],
    ['Pay now orders', `Switch on “Accept Mobile Money on IsokoX” and add a payout number. Paid orders arrive by text and in Hosting › Orders. Accept within ${FOOD.acceptMinutes} minutes and the money reaches you straight away, less ${FOOD.payFeePct}% of the food (minimum ${rwf(FOOD.payFeeMin)}). If you can’t take it, decline and the customer is refunded.`],
  ] },
  { id: 'agents', title: 'Agents', for: 'Agents', icon: 'users', topics: [
    ['Become an agent', `Agents bring buyers’ requests to IsokoX and earn ${rwf(POLICY.agentRewardPerMatch)} for each request that gets matched, paid monthly by Mobile Money. Apply from the menu; your dashboard shows your requests and earnings once approved.`, '/agents'],
  ] },
  { id: 'fees', title: 'Fees', for: 'Everyone', icon: 'wallet', topics: [
    ['What IsokoX costs', 'Buyers and guests never pay a fee: the price shown is the price paid. Listing, browsing and contacting are free for everyone. Sellers, hosts and businesses pay a share only when IsokoX collects the money for them (stays, auctions, IsokoX Protect, Pay now food), taken from the payout, or for extras they choose. Every fee, with a calculator, is on one page.', '/pricing'],
  ] },
];

export const STAFF_GUIDE: Section[] = [
  { id: 'roles', title: 'Staff accounts and roles', for: 'All staff', icon: 'users', topics: [
    ['Staff only do admin work', 'Logging in as staff opens the admin console. Public pages send staff back to the console; case pages (a listing, store, booking, auction, payment or conversation) open read-only under a dark Staff view bar. Staff who also buy or sell use a separate customer account.'],
    ['Roles', 'ADMIN can open everything. VERIFIER: verification queue, listing changes, businesses, listings and reports, reviews, auctions. CALLCENTRE: requests. FINANCE: IsokoX Protect, revenue and payments. Sections you can’t open are hidden.'],
    ['People', 'Admin › Users & agents: approve agents, reset a password (share the temporary one privately), suspend bad actors. Staff roles are managed in Settings.', '/admin/people'],
  ] },
  { id: 'trust', title: 'Trust: keeping listings honest', for: 'Verifiers', icon: 'shield', topics: [
    ['Verification queue', `New homes, land and vehicles wait here with the owner’s chosen visit slot. Assign the visit to yourself, visit within ${POLICY.visitSlaHours} hours, tick the checklist (ownership, address, photos, price, description), then approve, ask for changes with a note, or reject. Approving publishes the listing with the Verified badge.`, '/admin/verification'],
    ['Listing changes', 'Edits to public listings wait here, shown side by side with the live version. Approve, or reject with a note the owner sees.', '/admin/edits'],
    ['Businesses', 'Check each application against the 4-point checklist and its documents (private files). Approve, ask for information, or reject with a note. Approved stores go live at once.', '/admin/businesses'],
    ['Listings and reports', 'Search any listing, unpublish or restore it, and handle reports from buyers. To stop a bad actor, suspend them in Users & agents: all their listings are hidden.', '/admin/listings'],
    ['Reviews', 'Filter by low ratings or hidden reviews. Hide a review only for a listed reason (abusive, personal details, not about the stay, fake, threats). A low rating is never a reason to hide.', '/admin/reviews'],
    ['Auctions', 'See live auctions with real bidder names and maximums. Remove a bid with a reason (the price is recalculated and the bidder told), or cancel an auction with a reason (seller and bidders are told).', '/admin/auctions'],
  ] },
  { id: 'money', title: 'Money', for: 'Finance and admins', icon: 'wallet', topics: [
    ['IsokoX Protect', 'All held payments: protected deals, stay bookings and transfers. Disputes and stay problems land here: refund, pay out, or split. The badge counts what needs a decision.', '/admin/protect'],
    ['Revenue and payments', 'Every payment with its status. Confirm manual payments and refund promotions. Revenue counts only IsokoX’s own money (promotions, plans and fees), never money held for buyers, guests or sellers.', '/admin/revenue'],
    ['Online timers (ADMIN)', 'For a paid package, set exactly when a listing or product is online: find it by reference, pick the package, set the start and end. It goes offline by itself at the end.', '/admin/timers'],
    ['Reading messages', 'Staff can open an IsokoX Messages conversation only when it is evidence: a disputed stay booking between the two people, or an open report on the listing.'],
  ] },
  { id: 'catalogue', title: 'Catalogue and settings', for: 'Admins', icon: 'list', topics: [
    ['Categories', 'Add, rename, reorder, hide or delete categories and sub-categories. Each top category sets its door (Market or Stays, under “Shown under”), whether private people can post, sale or rent, verification visit, condition, and its business tools. Changes apply across the site at once. Categories with items can only be hidden.', '/admin/categories'],
    ['Requests', `The call centre works the request board: call back within ${POLICY.requestCallbackHours} hours, move requests through New › Searching › Matched › Called back › Closed. The overview flags late ones.`, '/admin/requests'],
    ['Settings', 'Prices, rules and staff. Prices and rules are changed in src/lib/config.ts by a developer; staff accounts are managed here.', '/admin/settings'],
  ] },
  { id: 'running', title: 'Running the platform', for: 'Owner and developers', icon: 'sliders', topics: [
    ['Switches (environment)', `PROTECT_MODE: live (payments on IsokoX work), preview (shown as coming soon) or off. While not live, stays, auctions and food fall back to dealing directly and IsokoX Messages is not enforced. AUCTION_FREE_UNTIL (YYYY-MM-DD): auction launch offer, no seller fee before that date. STAFF_PASSWORD (12+ characters): the password of every staff account on the live site, applied on each deploy, so the shared demo password never opens the admin console. DEMO_PASSWORD: one shared password in front of the whole site (isokox.crt.rw).`],
    ['Timers', `Schedule POST /api/cron/protect every 5 to 15 minutes with the CRON_SECRET. It refunds unanswered Protect deals, stay requests and food orders (restaurants have ${FOOD.acceptMinutes} minutes), pays hosts after check-in, releases deals and closes auctions.`],
    ['Payments and SMS', 'Money moves only through the gateway in src/lib/payments.ts (mock in development) and texts through src/lib/sms.ts. Adding the licensed Mobile Money gateway is one entry with four functions: collect, payout, refund, parseWebhook.'],
    ['Numbers', 'Fees, timings and limits live in src/lib/config.ts, and the pricing page, forms, legal drafts and this guide read them from there. Decisions and their reasons are in DECISIONS.md.'],
    ['Legal', 'Terms, Privacy, IsokoX Protect Terms, Auction Rules and Seller Terms are drafts (not lawyer-reviewed), shown with a draft banner at /legal.', '/legal'],
  ] },
];
