/**
 * DRAFT legal documents, version 0.1. NOT reviewed by a lawyer. They must be checked by a Rwandan lawyer before launch.
 * Text in [[double brackets]] is a placeholder to fill in (shown highlighted on the site).
 * Numbers (fees, time limits, product limits) come from src/lib/config.ts so the documents always match how the product works.
 */
import { LISTING_PLANS, AUCTION, BID_INCREMENTS, FOOD, auctionFeeText, CANCEL_POLICIES, POLICY, PRICING, PROTECT, STAY_BOOKING, PRO_DISCOUNT_PCT } from '@/lib/config';

export type Block = string | { list: string[] };
export type Section = { id: string; h: string; body: Block[] };
export type LegalDoc = { slug: string; title: string; short: string; summary: string; sections: Section[] };

export const LEGAL_VERSION = 'Draft 0.1';
export const LEGAL_DATE = '25 November 2026';
const rwf = (n: number) => 'RWF ' + n.toLocaleString('en-US');
const CO = '[[COMPANY LEGAL NAME]]';
const CONTACT = '[[SUPPORT EMAIL]], [[SUPPORT PHONE]], [[OFFICE ADDRESS, KIGALI]]';

const terms: LegalDoc = {
  slug: 'terms', title: 'Terms of Use', short: 'Terms',
  summary: 'The rules for using IsokoX: what we do, what we don\'t, and what we expect from everyone who posts, buys, rents or sells.',
  sections: [
    { id: 'who', h: '1. Who we are', body: [
      `IsokoX is operated by ${CO}, a company registered in Rwanda with the Rwanda Development Board under company code [[RDB COMPANY CODE / TIN]], with its office at [[OFFICE ADDRESS, KIGALI]] ("IsokoX", "we", "us").`,
      'These Terms apply to everyone who uses the IsokoX website or app ("you"). By creating an account or using IsokoX you accept them. If you use IsokoX for a business, you accept them for that business too.',
    ] },
    { id: 'what', h: '2. What IsokoX does', body: [
      'IsokoX is a marketplace where people and businesses list homes, land, vehicles, goods and services, and where buyers and renters find and contact them.',
      { list: [
        'IsokoX introduces buyers and sellers. Unless you use IsokoX Protect, the sale or rental is agreed and paid directly between you and the other person. IsokoX is not a party to that agreement, not an agent of either side, and does not take a commission on it.',
        'IsokoX is not a real estate broker, a car dealer, a bank or a lender.',
        'When you use IsokoX Protect, IsokoX holds the payment under the IsokoX Protect Terms.',
      ] },
    ] },
    { id: 'accounts', h: '3. Your account', body: [
      { list: [
        'You must be at least 18 years old and able to enter into a contract.',
        'Give accurate information and keep it up to date. One person, one personal account.',
        'Keep your password secret. You are responsible for what happens under your account. Tell us at once if you think someone else has used it.',
        `After ${POLICY.loginMaxAttempts} wrong passwords we lock the account for ${POLICY.loginLockMinutes} minutes to protect it.`,
      ] },
    ] },
    { id: 'listings', h: '4. Listings', body: [
      'If you post a listing, you confirm that:',
      { list: [
        'you own the item or property, or are authorised in writing by the owner to rent or sell it;',
        'the description, price, photos and location are true, current and your own (or you have the right to use them);',
        'the item is legal to sell or rent in Rwanda, and is not on the list of prohibited items in the Seller and Business Terms.',
      ] },
      `A standard listing stays live for ${POLICY.listingLiveDays} days and can be renewed for free. Personal accounts can have up to ${POLICY.maxLivePerUser} active listings at a time, or more with a paid listing plan.`,
      'Changes to a public listing are checked by our team before buyers see them. We may edit formatting, ask for more information, refuse, pause or remove any listing that breaks these Terms, looks misleading or fraudulent, or duplicates another listing.',
    ] },
    { id: 'verification', h: '5. What "Verified" means', body: [
      'Homes, land and vehicles get a verification visit before going live. Electronics and furniture are checked by phone. Businesses show their registration documents before opening a store.',
      'Verification means our team checked the points on our checklist on the day we checked (for example, that the place exists, matches the photos, and that the person showed proof of ownership or authority). It is not a survey, a valuation, a legal title search or a guarantee of condition. Always inspect, ask questions and, for land and property, confirm ownership with the land registry before you pay.',
    ] },
    { id: 'contact', h: '6. Contacting other users', body: [
      'Phone numbers are not printed on listing pages. When you tap Call or WhatsApp, IsokoX counts the contact and opens your phone or WhatsApp with the number. Use contact details only to discuss the listing. Do not spam, harass or collect numbers.',
      'Stays booked through IsokoX and auctions work differently: buyers and sellers talk through IsokoX Messages until the deal is paid. Before that, phone numbers, email addresses and links typed in a message are hidden. Once the host accepts a booking, or the auction is paid, both sides can see each other\'s contact details.',
      'You must not use IsokoX to find a buyer, guest or seller and then take a deal that IsokoX handles (a stay booking or an auction) off IsokoX to avoid its fees or terms. Payments made outside IsokoX are not covered by refunds, IsokoX Protect or our dispute process, and reviews only come from deals made on IsokoX. We may warn you, and if it happens again we may hide your listings or suspend your account. [[LAWYER: confirm enforceability and wording]]',
    ] },
    { id: 'paid', h: '7. Paid services and refunds', body: [
      'Prices are shown before you pay, in Rwandan francs, and are paid by MTN MoMo, Airtel Money or card through our payment partner.',
      { list: [
        `Premium Express (promotion of a listing): ${PRICING.premium.map((p) => `${p.days} days ${rwf(p.amount)}`).join(', ')}. Refunded in full if you ask within ${POLICY.refundWindowHours} hours of paying, or if our team rejects or removes the listing for a reason other than a breach of these Terms.`,
        `Listing plans for agents, dealers and landlords: ${LISTING_PLANS.tiers.map((t) => `${t.label} ${rwf(t.monthly)} per month (${t.live} active listings, ${t.visits} verification visits a month)`).join(', ')}; ${LISTING_PLANS.periods.filter((p) => p.offPct).map((p) => `${p.offPct}% off for ${p.months} months`).join(', ')}. When a plan ends, listings stay up until they expire. [[REFUND RULE FOR LISTING PLANS]].`,
        `Business Pro plan: ${rwf(PRICING.businessYear)} per year. [[REFUND RULE FOR THE BUSINESS PLAN, e.g. pro-rata refund within 14 days]].`,
        `IsokoX Protect: a fee of ${PROTECT.feePct}% of the amount (minimum ${rwf(PROTECT.feeMin)}), paid by the owner from the payout, under the IsokoX Protect Terms. Buyers pay no fee.`,
      ] },
      'Prices may change. A change never affects a service you have already paid for. [[CONFIRM WHETHER PRICES INCLUDE VAT]].',
    ] },
    { id: 'conduct', h: '8. What you must not do', body: [
      { list: [
        'post false, misleading, stolen or copied content, or list something you are not allowed to sell or rent;',
        'ask for money outside IsokoX for a listing you do not control, or ask a buyer to pay a "viewing fee" or deposit before they have seen the item (unless through IsokoX Protect);',
        'impersonate anyone, including IsokoX staff or a business;',
        'harass, threaten or discriminate against anyone;',
        'scrape, copy or resell IsokoX data, or interfere with how IsokoX works;',
        'use IsokoX for anything illegal, including money laundering.',
      ] },
      'If you see any of this, use "Report this listing" or contact us.',
    ] },
    { id: 'content', h: '9. Your content', body: [
      'You keep ownership of the photos and text you upload. You give IsokoX a non-exclusive, royalty-free licence to host, resize, display and promote them on IsokoX and in IsokoX marketing while the listing is live and for a reasonable period after. We remove location data (GPS) from photos you upload.',
    ] },
    { id: 'suspension', h: '10. Suspension and closing accounts', body: [
      'We may suspend or close an account, and hide its listings, if it breaks these Terms or the law, or puts other users at risk. Where we can, we tell you why and give you a chance to respond. You can close your account at any time by contacting us; see the Privacy Policy for what we keep and why.',
    ] },
    { id: 'liability', h: '11. Our responsibility', body: [
      'We work hard to keep IsokoX accurate, safe and available, but we cannot promise it will always be error-free or uninterrupted.',
      'Except where the law does not allow us to limit it, and except for IsokoX Protect payments (covered by their own terms), IsokoX is not responsible for: the quality, safety, legality or ownership of what is listed; what users say or do; or a deal between users. Our total responsibility to you for any claim is limited to the amount you paid IsokoX in the 12 months before the claim, or [[AMOUNT, e.g. RWF 100,000]] if that is higher.',
      'Nothing in these Terms limits rights you have under Rwandan consumer protection law that cannot be limited.',
    ] },
    { id: 'law', h: '12. Disputes and the law', body: [
      'Contact us first: most problems are solved quickly. These Terms are governed by the laws of the Republic of Rwanda. Disputes that cannot be resolved go to [[COMPETENT COURT, e.g. the courts of Kigali / Commercial Court]], [[OR ARBITRATION AT THE KIGALI INTERNATIONAL ARBITRATION CENTRE (KIAC)]].',
    ] },
    { id: 'changes', h: '13. Changes to these Terms', body: [
      'We may update these Terms. We will show the new date at the top and, for important changes, tell you by SMS or in the app at least [[NUMBER]] days before they apply. If you keep using IsokoX after that, the new Terms apply.',
    ] },
    { id: 'contact-us', h: '14. Contact', body: [`${CO}: ${CONTACT}.`] },
  ],
};

const privacy: LegalDoc = {
  slug: 'privacy', title: 'Privacy Policy', short: 'Privacy',
  summary: 'What personal data IsokoX collects, why, who sees it, how long we keep it, and your rights under Rwanda\'s data protection law.',
  sections: [
    { id: 'controller', h: '1. Who is responsible', body: [
      `${CO} is the data controller for personal data processed through IsokoX. We are registered with the National Cyber Security Authority (NCSA) as a data controller under registration number [[NCSA REGISTRATION NUMBER]]. Our Data Protection Officer can be reached at [[DPO EMAIL]].`,
      'This policy follows Law No. 058/2021 of 13/10/2021 relating to the protection of personal data and privacy. [[LAWYER: confirm references and any implementing regulations]].',
    ] },
    { id: 'collect', h: '2. What we collect', body: [
      { list: [
        'Account: name, username, password (stored only as a secure hash), and optionally phone number and email, and your language.',
        'Listings and requests: what you post, photos, location (district, sector, address you give), price, and the name and phone number buyers use to contact you.',
        'Business accounts: business name, registered name, TIN / company code, address, phone, the applicant\'s role, and the registration documents you upload.',
        'Payments: amount, method, your Mobile Money number and the payment reference. Card details are handled by our payment partner, never stored by IsokoX.',
        'IsokoX Protect: the amounts, dates, messages and decisions in each protected payment, and the payout number of the owner.',
        'Verification visits: checklist results and staff notes.',
        'Use of IsokoX: pages viewed, listings saved, searches, and when you tap Call or WhatsApp (we count it). Device and log data such as IP address and browser, kept for security.',
      ] },
      'We remove location data (GPS) and other metadata from photos you upload.',
    ] },
    { id: 'why', h: '3. Why we use it, and on what basis', body: [
      { list: [
        'To provide IsokoX (accounts, listings, search, contact, payments): necessary to perform our contract with you.',
        'To keep IsokoX safe: verifying listings and businesses, preventing fraud, reviewing reports and edits: our legitimate interest and, where the law requires, legal obligation.',
        'To process payments and keep accounting and tax records: legal obligation.',
        'To send service messages by SMS (payment updates, verification visits, listing status): contract.',
        'Marketing messages: only with your consent, which you can withdraw at any time.',
        'Statistics to improve IsokoX (counted and summarised): legitimate interest.',
      ] },
    ] },
    { id: 'share', h: '4. Who sees your data', body: [
      { list: [
        'Other users: what you put in a listing or store page is public, except phone numbers, which are passed to a buyer\'s phone only when they tap Call or WhatsApp. In IsokoX Protect, the owner sees the buyer\'s name and phone and the buyer sees the owner\'s listing details.',
        'IsokoX staff, only as needed for their role (verification, call centre, finance). Staff read IsokoX Messages only when a conversation is evidence in a dispute or a report about that item.',
        'Service providers acting for us: hosting ([[HOSTING PROVIDER, COUNTRY]]), SMS ([[SMS PROVIDER]]), payments ([[LICENSED PAYMENT PARTNER]]). They may use the data only to provide their service to us.',
        'Authorities, when the law requires it or to protect people from fraud or harm.',
      ] },
      'We do not sell personal data.',
    ] },
    { id: 'transfer', h: '5. Data stored outside Rwanda', body: [
      '[[STATE WHERE DATA IS STORED. If outside Rwanda: the country, and the legal basis for the transfer (e.g. NCSA authorisation or appropriate safeguards) as required by Law No. 058/2021.]]',
    ] },
    { id: 'keep', h: '6. How long we keep it', body: [
      { list: [
        'Account data: while your account is open, then [[PERIOD]] after it is closed.',
        'Listings: while live, then [[PERIOD]] for records and fraud prevention.',
        'Business registration documents: while the business account is open, then [[PERIOD]].',
        'Payment and IsokoX Protect records: [[PERIOD REQUIRED FOR TAX AND ACCOUNTING, e.g. 10 years]].',
        'Security logs: [[PERIOD, e.g. 12 months]].',
      ] },
    ] },
    { id: 'rights', h: '7. Your rights', body: [
      'Under Rwandan law you can ask us to: tell you what data we hold and give you a copy; correct it; delete it; restrict or object to how we use it; move it to another service; and withdraw consent. You can also object to decisions made only by automated means.',
      `To use these rights, contact [[DPO EMAIL]]. We reply within [[TIME LIMIT REQUIRED BY LAW]]. If you are not satisfied, you can complain to the National Cyber Security Authority (NCSA).`,
    ] },
    { id: 'security', h: '8. Security', body: [
      'Passwords are hashed, sessions are signed, registration documents are stored privately and only you and authorised staff can open them, and phone numbers are kept out of page code. If a breach puts your data at risk, we will notify the NCSA and, where required, you, within the time the law requires.',
    ] },
    { id: 'children', h: '9. Children', body: ['IsokoX is for people aged 18 and over. We do not knowingly collect data from children.'] },
    { id: 'changes', h: '10. Changes', body: ['We will post any update here with a new date, and tell you about important changes in advance.'] },
    { id: 'contact-us', h: '11. Contact', body: [`${CO}, Data Protection Officer: [[DPO EMAIL]]. General: ${CONTACT}.`] },
  ],
};

const protect: LegalDoc = {
  slug: 'protect', title: 'IsokoX Protect Terms', short: 'IsokoX Protect',
  summary: 'How protected payments work: when your money is held, when it is released, refunds, problems and fees.',
  sections: [
    { id: 'what', h: '1. What IsokoX Protect is', body: [
      `IsokoX Protect lets a buyer or renter pay for a home, land or vehicle listed on IsokoX through IsokoX instead of directly to the owner. The money is collected and held by our licensed payment partner, [[LICENSED PAYMENT PARTNER]], licensed by the National Bank of Rwanda under [[LICENCE TYPE AND NUMBER]], on IsokoX's instructions, until the handover is confirmed.`,
      'IsokoX Protect is not insurance, a loan or a guarantee of the item. It protects the payment: the owner is paid only once the steps below are complete.',
      'These terms add to the Terms of Use. If they conflict on a protected payment, these terms apply.',
    ] },
    { id: 'pay', h: '2. Paying', body: [
      { list: [
        'You and the owner agree the amount (for example the first month\'s rent and a deposit, or a reservation deposit for a sale) and the handover date before you pay.',
        `You pay that amount and nothing more. The owner pays IsokoX a fee of ${PROTECT.feePct}% (minimum ${rwf(PROTECT.feeMin)}), taken from the payout. Payments started before [[DATE THIS VERSION APPLIES]] keep the earlier rule (a fee paid by the buyer on top).`,
        `Amounts between ${rwf(PROTECT.minAmount)} and ${rwf(PROTECT.maxAmount)} per payment. Your Mobile Money provider\'s own limits also apply.`,
        'The payment is complete when you approve the prompt on your phone and our partner confirms it.',
      ] },
    ] },
    { id: 'accept', h: '3. The owner accepts', body: [
      `The owner has ${PROTECT.ownerAcceptHours} hours to accept. If they decline or do not accept in time, you receive a full refund of everything you paid. Before the owner accepts you can also cancel for a full refund.`,
      'By accepting, the owner confirms the amount and handover date, that they can hand over what is listed, and the Mobile Money number to be paid on.',
    ] },
    { id: 'release', h: '4. Handover and release', body: [
      { list: [
        'At the handover, check that the home, plot or vehicle matches the listing and what you agreed.',
        'If it does, confirm in the app. The amount, less the owner\'s IsokoX Protect fee, is then paid to the owner.',
        `If you do nothing, the amount (less the fee) is paid to the owner automatically ${PROTECT.releaseHours} hours after the end of the handover date.`,
        'Once released, a payment cannot be reversed through IsokoX Protect.',
      ] },
    ] },
    { id: 'problems', h: '5. Problems', body: [
      'If something is wrong (for example, the owner does not hand over, or the place is materially different from the listing), report it in the app before the payment is released. The money stays held while our team reviews it.',
      `Our team contacts both sides, may ask for photos, documents or a visit, and decides within [[TARGET, e.g. 5 working days]] to refund you, pay the owner, or split the amount. We explain the decision to both sides. A decision by IsokoX does not stop either side from going to court.`,
    ] },
    { id: 'refunds', h: '6. Refunds and fees', body: [
      { list: [
        'Full refund (owner declined, did not accept in time, you cancelled before acceptance, or our team decides in your favour in full): everything you paid. The owner pays no fee.',
        'Partial refund after a problem: the part decided by our team goes back to you; the owner\'s fee is taken from the part paid to the owner.',
        'Refunds go back to the Mobile Money number or card you paid with, usually within [[REFUND TIME, e.g. 1 to 3 working days]].',
        'The fee is taken only when money is released to the owner.',
      ] },
    ] },
    { id: 'rules', h: '7. Rules', body: [
      { list: [
        'Use IsokoX Protect only for a real deal on an IsokoX listing. Do not use it to move money for other purposes.',
        'Owners must not ask the buyer to cancel and pay outside IsokoX after a protected payment has started.',
        'We may hold, refuse or report payments we reasonably believe are fraudulent or illegal, as the law requires.',
      ] },
    ] },
    { id: 'contact-us', h: '8. Contact', body: [`${CO}: ${CONTACT}.`] },
    { id: 'stays', h: 'Stays booked on IsokoX', body: [
      'This section applies when you book a stay (a hotel room or a home let by the night) through IsokoX. The rest of these terms apply to stays too, except where this section says otherwise.',
      { list: [
        `Price. The guest pays the nightly price times the number of nights, with no service fee. The host pays an IsokoX fee of ${STAY_BOOKING.hostFeePct}% of the nights (${PRO_DISCOUNT_PCT}% less for Business Pro stores), taken from the payout. Bookings made before [[DATE THIS VERSION APPLIES]] keep the fees shown when they were made.`,
        `Request and acceptance. The guest pays when sending the request and the nights are held. The host has ${STAY_BOOKING.hostAcceptHours} hours to accept. If the host declines or does not reply, the guest gets everything back.`,
        `Payout. IsokoX pays the host ${STAY_BOOKING.payoutHoursAfterCheckin} hours after check-in (check-in counts from ${STAY_BOOKING.checkinHour}:00 Kigali time), unless the guest reports a problem before then.`,
        ...Object.values(CANCEL_POLICIES).map((c) => `${c.label} cancellation: ${c.summary}`),
        'If the host cancels a confirmed stay, the guest gets everything back.',
        'Problems. If the place is not as described or cannot be used, the guest reports it in the app before the payout time. The payout is held while our team speaks to both sides and decides how much of the nights goes back to the guest. [[LAWYER: confirm dispute wording and consumer-law interaction]]',
        'Hosts are responsible for any licence their stay needs, including registration with the Rwanda Development Board for tourism accommodation. [[LAWYER: confirm which hosts need an RDB tourism licence]]',
      ] },
    ] },
  ],
};

const sellers: LegalDoc = {
  slug: 'sellers', title: 'Seller and Business Terms', short: 'Seller terms',
  summary: 'Extra rules for anyone listing on IsokoX: verification visits, business accounts, product listings, plans and prohibited items.',
  sections: [
    { id: 'apply', h: '1. Who these apply to', body: ['Everyone who posts a listing, opens a business account or lists products on IsokoX, in addition to the Terms of Use.'] },
    { id: 'visits', h: '2. Verification visits', body: [
      { list: [
        `Homes, land and vehicles need a free verification visit before going live. We aim to visit within ${POLICY.visitSlaHours} hours of your booking.`,
        'At the visit, show proof that you own the item or are authorised to list it (for example a land title, a vehicle registration (carte jaune), or a signed authorisation from the owner), and let our team take photos.',
        'Our team may decline to publish a listing that does not pass the checklist, and will tell you what is missing.',
      ] },
    ] },
    { id: 'business', h: '3. Business accounts', body: [
      { list: [
        'A business account is for a business registered in Rwanda: a company or sole trader registered with RDB, or a cooperative registered with RCA.',
        'You must upload a genuine registration certificate and give the TIN / company code. You confirm you are the owner or authorised to represent the business. We may call the business phone to check.',
        'Your store page and products go public only after our team approves your documents. We may ask for more information, reject an application, or suspend a business later if the information turns out to be false.',
        'Changing the business name, sector or registration details goes through IsokoX support.',
      ] },
    ] },
    { id: 'products', h: '4. Products and services', body: [
      { list: [
        'List products only in your sector\'s categories, with a true title, price, photos and availability. "Price on request" is allowed; misleading prices are not.',
        'Keep stock status current. Mark items out of stock or hide them when unavailable.',
        `Free plan: up to ${POLICY.businessFreeProducts} live products. Pro plan (${rwf(PRICING.businessYear)} per year): unlimited products, up to 6 featured products and top placement.`,
        'Our team may remove a product that breaks these terms and will show you the reason.',
      ] },
    ] },
    { id: 'food', h: 'Restaurants: orders paid on IsokoX', body: [
      { list: [
        `A restaurant may switch on "Pay now". Customers then pay the menu price and delivery fee through IsokoX with Mobile Money when they order. They pay no extra fee.`,
        `The restaurant must accept or decline each paid order within ${FOOD.acceptMinutes} minutes. If it declines or does not answer, the customer is refunded in full and the restaurant receives nothing.`,
        `When the restaurant accepts, IsokoX pays the order total to the restaurant's Mobile Money number straight away, less a fee of ${FOOD.payFeePct}% of the food (minimum ${rwf(FOOD.payFeeMin)}). IsokoX does not hold the money after that.`,
        'Once accepted, the restaurant is responsible for the food, the delivery and any refund for a wrong, late or missing order, as with orders sent on WhatsApp. IsokoX may help with a complaint but does not decide it.',
        'Orders sent on WhatsApp are not paid through IsokoX and carry no fee. [[LAWYER: confirm payment-facilitation wording with the licensed payment partner]]',
      ] },
    ] },
    { id: 'edits', h: '5. Editing listings', body: ['You can change any information on your listing except its category. Changes to a public listing are reviewed by our team before buyers see them; until then buyers see the approved version.'] },
    { id: 'prohibited', h: '6. Prohibited items and services', body: [
      { list: [
        'anything illegal to sell or rent in Rwanda, stolen goods, or goods you do not have the right to sell;',
        'weapons, ammunition and explosives;',
        'drugs and controlled substances, and prescription medicines without the required licence;',
        'counterfeit goods and items that break someone\'s intellectual property;',
        'wildlife and protected species, and products from them;',
        'personal data, accounts or documents (IDs, licences, certificates);',
        'land or property without the right to sell or rent it, or with a dispute you have not disclosed;',
        'vehicles without valid registration documents, unless clearly stated and legal;',
        'adult content and services; gambling; financial products that require a licence you do not hold;',
        '[[ANY OTHER ITEMS RESTRICTED UNDER RWANDAN LAW OR ISOKOX POLICY]].',
      ] },
    ] },
    { id: 'conduct', h: '7. Dealing with buyers', body: [
      { list: [
        'Reply honestly and on time. Do not ask buyers for money before they have seen the item, except through IsokoX Protect.',
        'Honour the price and terms in your listing, or update the listing first.',
        'Do not use buyers\' contact details for anything other than their enquiry.',
      ] },
    ] },
    { id: 'agents', h: '8. IsokoX agents', body: [
      `Approved IsokoX agents earn ${rwf(POLICY.agentRewardPerMatch)} for each buyer request they bring that our team marks as matched, paid monthly by Mobile Money. Agents act for IsokoX only in bringing requests, must not charge buyers or sellers any fee in IsokoX's name, and follow these terms. [[AGENT AGREEMENT: tax status, payment schedule, ending the arrangement]].`,
    ] },
    { id: 'contact-us', h: '9. Contact', body: [`${CO}: ${CONTACT}.`] },
  ],
};

const inc = BID_INCREMENTS.slice(0, 6).map(([upTo, step], i, all) => `${i === 0 ? 'Under' : `${rwf(all[i - 1][0])} to under`} ${rwf(upTo)}: ${rwf(step)}`);
const auctions: LegalDoc = {
  slug: 'auctions', title: 'Auction Rules', short: 'Auctions',
  summary: 'How auctions on IsokoX work: bidding for you up to your maximum, reserve prices, Buy It Now, fixed end times, paying, and what happens when a winner doesn\'t pay.',
  sections: [
    { id: 'what', h: '1. What these rules cover', body: [
      'Some sellers sell an item by auction instead of at a fixed price. These rules apply to every auction on IsokoX, in addition to the Terms of Use and the Seller and Business Terms. If they conflict on an auction, these rules apply.',
      `The seller is selling the item to the winning bidder. IsokoX runs the auction and, where payments through IsokoX are switched on, collects the payment. IsokoX is not the seller and does not own the item. [[LAWYER: confirm whether online auctions need a licence or registration in Rwanda (auctioneer rules, consumer protection) and how a sale by online auction is treated]]`,
    ] },
    { id: 'bid', h: '2. Bidding', body: [
      { list: [
        'You need an IsokoX account to bid. You must be at least 18 and able to pay.',
        'You enter the most you are willing to pay (your maximum bid). IsokoX bids for you, one increment at a time, only as much as needed to keep you in the lead, up to your maximum. Other people never see your maximum.',
        `The increment depends on the current price: ${inc.join('; ')}; and so on up to ${rwf(BID_INCREMENTS[BID_INCREMENTS.length - 1][1])} on higher prices.`,
        'If two bidders enter the same maximum, the bid placed first wins.',
        'A bid is a promise to buy if you win. You can raise your maximum, but you cannot withdraw a bid, except where IsokoX agrees (for example a clear typo reported straight away). [[LAWYER: confirm bid-retraction wording and any cooling-off rights for consumers]]',
        'Sellers must not bid on their own items or ask anyone to bid for them to push the price up (shill bidding). IsokoX removes such bids and may cancel the auction and suspend the accounts involved.',
        'In the bid history, bidders are shown with hidden names (for example "e***c"). IsokoX staff can see who bid.',
      ] },
    ] },
    { id: 'reserve', h: '3. Reserve price and Buy It Now', body: [
      { list: [
        'A seller may set a reserve: a hidden lowest price. If bidding ends below it, the item does not sell. The page shows only whether the reserve has been met.',
        `A seller may set a Buy It Now price, at least ${AUCTION.buyNowMinPct}% above the starting bid. Anyone can buy at that price until the first bid is placed, or, on an auction with a reserve, until bids reach the reserve. Buying it ends the auction at once.`,
      ] },
    ] },
    { id: 'end', h: '4. When an auction ends', body: [
      { list: [
        `An auction runs for the number of days the seller chose (${AUCTION.durations.join(', ')} days) and ends exactly at the time shown, Kigali time. Bids placed in the last minutes do not extend it.`,
        'Auctions on homes, land and vehicles start only after our verification visit, when the listing goes live.',
        'The highest bidder at the end wins, at the current price shown, if the reserve (if any) is met.',
        `We text the winner and the seller, bidders who have been outbid, and people watching an auction ${AUCTION.endingSoonHours} hours before it ends. Texts are a courtesy: check the auction page, since a text can arrive late.`,
      ] },
    ] },
    { id: 'pay', h: '5. Paying', body: [
      { list: [
        `The winner must pay within ${AUCTION.payHours} hours of the end.`,
        `Homes, land and vehicles are paid through IsokoX Protect (see the IsokoX Protect Terms): the money is held until the winner confirms the handover. Above ${rwf(PROTECT.maxAmount)}, the winner pays a ${AUCTION.depositPct}% deposit through IsokoX Protect and the balance to the seller at handover, after checking the documents (for example the land title or the vehicle registration). [[LAWYER: confirm deposit wording and transfer-of-ownership steps for land and vehicles]]`,
        `Other items are paid through IsokoX to the seller. The buyer pays no fee. Starting an auction is free; the seller pays an auction fee only when the item sells and the buyer pays, taken from the payout: ${auctionFeeText()}. Business Pro stores pay ${AUCTION.proDiscountPct}% less. Auctions started during a launch offer announced on IsokoX pay no fee. No fee is charged when there are no bids, the reserve is not met or the buyer does not pay.`,
        'While payments through IsokoX are not yet switched on, the winner pays the seller directly and the seller confirms it in IsokoX.',
      ] },
    ] },
    { id: 'unpaid', h: '6. If the winner does not pay', body: [
      { list: [
        `If the winner doesn\'t pay in time, IsokoX offers the item to the next-highest bidder at that bidder\'s maximum bid (a second-chance offer). They have ${AUCTION.offerHours} hours to accept and then ${AUCTION.payHours} hours to pay. This can happen up to ${AUCTION.secondChanceMax} times.`,
        'Not paying for an item you won counts against your account. Repeated non-payment can lead to your account being limited or suspended. [[LAWYER: confirm whether IsokoX or the seller can claim damages from a non-paying winner]]',
      ] },
    ] },
    { id: 'cancel', h: '7. Cancelled auctions and removed bids', body: [
      'IsokoX may cancel an auction or remove a bid, with a reason, if it suspects fraud, shill bidding, a fake account, an item that is not as described or not available, or a breach of these rules. The seller and the bidders are told by text. A cancelled auction has no winner. Money already paid through IsokoX Protect is handled under the IsokoX Protect Terms.',
    ] },
    { id: 'contact-us', h: '8. Contact', body: [`${CO}: ${CONTACT}.`] },
  ],
};

export const LEGAL_DOCS: LegalDoc[] = [terms, privacy, protect, sellers, auctions];
export const legalDoc = (slug: string) => LEGAL_DOCS.find((d) => d.slug === slug);
