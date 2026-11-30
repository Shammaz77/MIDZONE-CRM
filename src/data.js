// Seed data for the GreenStage Exhibitions CRM.
// "Today" in the demo is fixed so dashboards, reminders and deadlines stay consistent.
export const TODAY = '2026-10-30'

export const company = {
  name: 'GreenStage Exhibitions LLC',
  trn: '100345678900003',
  address: 'Office 1204, Bay Square Building 7, Business Bay, Dubai, UAE',
  phone: '+971 4 555 0192',
  email: 'sales@greenstage.ae',
}

// ---- roles & access ----
export const ROLES = ['Management', 'Sales Executive', 'Event Operations', 'Finance']
export const MODULES = [
  ['dashboard', 'Dashboard'], ['calendar', 'Calendar'], ['meetings', 'Meetings'], ['leads', 'Leads'], ['contacts', 'Institutions & Clients'], ['sales', 'Sales Pipeline'], ['quotations', 'Packages & Quotations'], ['coupons', 'Coupons'],
  ['bookings', 'Bookings'], ['exhibitions', 'Exhibitions'], ['coordination', 'Exhibitor Coordination'], ['payments', 'Payments & Invoices'],
  ['accounting', 'Accounts & Profitability'], ['inbox', 'Communications'], ['automation', 'Automation'], ['settings', 'Settings'],
]
export const ROLE_ACCESS = {
  'Management': MODULES.map(([k]) => k),
  'Sales Executive': ['dashboard', 'calendar', 'meetings', 'leads', 'contacts', 'sales', 'quotations', 'coupons', 'bookings', 'exhibitions', 'coordination', 'inbox'],
  'Event Operations': ['dashboard', 'calendar', 'meetings', 'contacts', 'bookings', 'exhibitions', 'coordination', 'inbox'],
  'Finance': ['dashboard', 'calendar', 'meetings', 'contacts', 'quotations', 'coupons', 'bookings', 'payments', 'accounting', 'inbox'],
}

// ---- growth: countries, currencies, services, team ----
// Supported trading currencies; rate = value of 1 unit in AED (reporting currency).
export const currencies = [
  { code: 'AED', name: 'UAE Dirham', rate: 1 },
  { code: 'USD', name: 'US Dollar', rate: 3.6725 },
  { code: 'SAR', name: 'Saudi Riyal', rate: 0.979 },
  { code: 'BHD', name: 'Bahraini Dinar', rate: 9.74 },
  { code: 'EGP', name: 'Egyptian Pound', rate: 0.0745 },
  { code: 'JOD', name: 'Jordanian Dinar', rate: 5.18 },
  { code: 'QAR', name: 'Qatari Riyal', rate: 1.01 },
  { code: 'OMR', name: 'Omani Rial', rate: 9.54 },
  { code: 'KWD', name: 'Kuwaiti Dinar', rate: 11.95 },
]
export const SUPPORTED_CURRENCIES = ['USD', 'AED', 'SAR', 'BHD', 'EGP', 'JOD']

export const countries = [
  { code: 'AE', name: 'United Arab Emirates', currency: 'AED', vat: 5, active: true },
  { code: 'SA', name: 'Saudi Arabia', currency: 'SAR', vat: 15, active: true },
  { code: 'QA', name: 'Qatar', currency: 'QAR', vat: 0, active: true },
  { code: 'OM', name: 'Oman', currency: 'OMR', vat: 5, active: true },
  { code: 'BH', name: 'Bahrain', currency: 'BHD', vat: 10, active: true },
  { code: 'EG', name: 'Egypt', currency: 'EGP', vat: 14, active: true },
  { code: 'JO', name: 'Jordan', currency: 'JOD', vat: 16, active: true },
  { code: 'KW', name: 'Kuwait', currency: 'KWD', vat: 0, active: false },
]

// quotation approval rules
export const APPROVAL = { discountLimit: 10 } // discounts above this % (or any complimentary item) need Management approval

export const services = [
  { id: 'S1', name: 'Booth Space', category: 'Core', price: 0, unit: 'per package', active: true, note: 'Priced per exhibition package' },
  { id: 'S2', name: 'Sponsorship', category: 'Core', price: 0, unit: 'per package', active: true, note: 'Priced per exhibition package' },
  { id: 'S3', name: 'Seminar / Talk Slot (30 min)', category: 'Add-on', price: 4500, unit: 'per slot', active: true },
  { id: 'S4', name: 'Lead Retrieval App', category: 'Add-on', price: 1800, unit: 'per booth', active: true },
  { id: 'S5', name: 'Student Visitor Database', category: 'Add-on', price: 3500, unit: 'per event', active: true },
  { id: 'S6', name: 'Premium Furniture Pack', category: 'Add-on', price: 2600, unit: 'per booth', active: true },
  { id: 'S7', name: 'Digital Screen Advertising', category: 'Add-on', price: 6000, unit: 'per event', active: false },
]

export const staff = [
  { id: 'U1', name: 'Omar Al Mansoori', role: 'Management', email: 'omar@greenstage.ae', country: 'AE', target: 0, commission: 0, active: true },
  { id: 'U2', name: 'Sara Khan', role: 'Sales Executive', email: 'sara@greenstage.ae', country: 'AE', target: 450000, commission: 5, active: true },
  { id: 'U3', name: 'Rahul Menon', role: 'Sales Executive', email: 'rahul@greenstage.ae', country: 'AE', target: 400000, commission: 5, active: true },
  { id: 'U4', name: 'Nora Al Qahtani', role: 'Sales Executive', email: 'nora@greenstage.ae', country: 'SA', target: 500000, commission: 4, active: true },
  { id: 'U5', name: 'Layla Haddad', role: 'Event Operations', email: 'layla@greenstage.ae', country: 'AE', target: 0, commission: 0, active: true },
  { id: 'U6', name: 'Arjun Pillai', role: 'Finance', email: 'arjun@greenstage.ae', country: 'AE', target: 0, commission: 0, active: true },
]

// ---- CRM ----
export const CONTACT_TYPES = ['Client', 'Prospect', 'University', 'Exhibitor', 'Sponsor', 'Partner']
export const INSTITUTION_TYPES = ['University', 'College', 'Medical School', 'Business School', 'Institute', 'Language School', 'School', 'Scholarship Body', 'Company', 'Association']
export const DEPARTMENTS = ['International Admissions', 'Marketing', 'Student Recruitment', 'Postgraduate Office', 'Partnerships', 'Finance', 'Management', 'Corporate Affairs']
export const SOURCES = ['Website', 'Online Booking', 'Email', 'Referral', 'Phone', 'WhatsApp', 'Previous Exhibitor', 'Event Walk-in']
export const STAGES = ['Inquiry', 'Contacted', 'Proposal Sent', 'Negotiation', 'Won', 'Lost']
export const QUOTE_STATUSES = ['Draft', 'Sent', 'Negotiation', 'Approved', 'Rejected']
export const COMM_TYPES = ['Call', 'Meeting', 'Email', 'WhatsApp', 'Visit', 'Note']

// people: every contact person under an institution (first = primary, mirrored into person/email/phone)
const c = (id, name, type, country, city, person, email, phone, owner, industry, tags = [], extra = {}) => ({
  id, name, type, country, city, person, email, phone, owner, industry, tags, created: '2026-03-01', notes: [],
  instType: extra.instType ?? (type === 'University' ? 'University' : type === 'Sponsor' || type === 'Exhibitor' ? 'Company' : 'Institute'),
  department: extra.department ?? 'International Admissions', website: extra.website ?? '',
  people: [{ id: `${id}-P1`, name: person, title: extra.title ?? 'Head of Department', department: extra.department ?? 'International Admissions', email, phone, whatsapp: phone, primary: true }, ...(extra.people ?? [])],
  history: extra.history ?? [],
})

export const contacts = [
  c('C-101', 'Northbridge University Dubai', 'University', 'AE', 'Dubai', 'Dr. Helen Ward', 'h.ward@northbridge.ac.ae', '+971 4 320 1100', 'U2', 'Higher Education', ['Repeat', 'UK campus'], {
    title: 'Director of International Admissions', website: 'northbridge.ac.ae',
    people: [
      { id: 'C-101-P2', name: 'James Porter', title: 'Marketing Manager', department: 'Marketing', email: 'j.porter@northbridge.ac.ae', phone: '+971 4 320 1145', whatsapp: '+971 50 118 2290' },
      { id: 'C-101-P3', name: 'Aisha Rahman', title: 'Recruitment Officer', department: 'Student Recruitment', email: 'a.rahman@northbridge.ac.ae', phone: '+971 4 320 1160', whatsapp: '+971 55 412 0098' },
    ],
    history: [
      { year: 2024, event: 'Global Education Fair Dubai 2024', package: 'Premium Corner', amount: 'AED 30,000', notes: 'Strong lead volume' },
      { year: 2025, event: 'Global Education Fair Dubai 2025', package: 'Pavilion', amount: 'AED 55,000', notes: 'Upgraded to pavilion' },
      { year: 2025, event: 'Abu Dhabi Graduate Studies Fair 2025', package: 'Standard Booth', amount: 'AED 15,000', notes: '' },
    ] }),
  c('C-102', 'Westbury Business School', 'University', 'AE', 'Dubai', 'Karim Saleh', 'k.saleh@westbury.edu', '+971 4 377 2201', 'U2', 'Higher Education', ['MBA'], {
    instType: 'Business School', department: 'Postgraduate Office', title: 'MBA Admissions Lead',
    people: [{ id: 'C-102-P2', name: 'Fatima Noor', title: 'Finance Officer', department: 'Finance', email: 'f.noor@westbury.edu', phone: '+971 4 377 2240', whatsapp: '+971 52 300 1188' }],
    history: [{ year: 2025, event: 'Abu Dhabi Graduate Studies Fair 2025', package: 'Standard Booth', amount: 'AED 15,000', notes: 'First participation' }] }),
  c('C-103', 'Crescent Medical University', 'University', 'SA', 'Riyadh', 'Dr. Faisal Al Harbi', 'f.harbi@crescentmed.sa', '+966 11 455 2000', 'U4', 'Medical Education', ['Premium'], {
    instType: 'Medical School', title: 'Dean of Admissions',
    people: [{ id: 'C-103-P2', name: 'Huda Al Otaibi', title: 'Partnerships Coordinator', department: 'Partnerships', email: 'h.otaibi@crescentmed.sa', phone: '+966 11 455 2044', whatsapp: '+966 55 120 7741' }] }),
  c('C-104', 'Gulf Institute of Design', 'University', 'QA', 'Doha', 'Mariam Al Thani', 'mariam@gid.qa', '+974 4400 1200', 'U3', 'Art & Design', [], { instType: 'College', department: 'Marketing', title: 'Marketing Director' }),
  c('C-105', 'Al Noor College of Technology', 'University', 'OM', 'Muscat', 'Salim Al Busaidi', 'salim@alnoor.edu.om', '+968 2450 3300', 'U3', 'Engineering', [], { instType: 'College' }),
  c('C-106', 'EduTech Arabia', 'Exhibitor', 'AE', 'Dubai', 'Priya Nair', 'priya@edutecharabia.com', '+971 50 221 7788', 'U3', 'EdTech', ['Repeat'], {
    department: 'Marketing', title: 'Head of Marketing',
    history: [{ year: 2025, event: 'Global Education Fair Dubai 2025', package: 'Standard Booth', amount: 'AED 17,000', notes: '' }] }),
  c('C-107', 'LinguaPro Language Centres', 'Exhibitor', 'AE', 'Sharjah', 'Tom Becker', 'tom@linguapro.ae', '+971 6 554 1200', 'U2', 'Language Training', [], { instType: 'Language School' }),
  c('C-108', 'Falcon Visa & Study Services', 'Exhibitor', 'SA', 'Jeddah', 'Hussain Rahman', 'hussain@falconvisa.sa', '+966 12 667 4500', 'U4', 'Consultancy'),
  c('C-109', 'Al Waha Bank', 'Sponsor', 'AE', 'Abu Dhabi', 'Rania Khoury', 'rania.k@alwahabank.ae', '+971 2 610 9900', 'U2', 'Banking', ['Student loans'], { department: 'Corporate Affairs', title: 'Sponsorship Manager' }),
  c('C-110', 'Desert Telecom', 'Sponsor', 'SA', 'Riyadh', 'Omar Bakr', 'o.bakr@deserttelecom.sa', '+966 11 220 8800', 'U4', 'Telecom', [], { department: 'Marketing', title: 'Brand Director' }),
  c('C-111', 'Study Abroad Media', 'Partner', 'AE', 'Dubai', 'Jessica Lim', 'jess@studyabroadmedia.com', '+971 55 331 4400', 'U1', 'Media', ['Media partner'], { department: 'Partnerships' }),
  c('C-112', 'Gulf Student Union', 'Partner', 'QA', 'Doha', 'Yousef Al Kuwari', 'yousef@gulfstudents.org', '+974 5512 3344', 'U3', 'Association', [], { instType: 'Association', department: 'Partnerships' }),
  c('C-113', 'BrightPath Tutors', 'Prospect', 'AE', 'Dubai', 'Daniel Osei', 'daniel@brightpath.ae', '+971 52 909 1122', 'U3', 'Tutoring', [], { instType: 'Institute' }),
  c('C-114', 'Riverside International University', 'Prospect', 'SA', 'Dammam', 'Dr. Lina Farouk', 'lina.farouk@riverside.edu.sa', '+966 13 880 4100', 'U4', 'Higher Education', [], { instType: 'University' }),
  c('C-115', 'Summit Scholarships Foundation', 'Client', 'AE', 'Dubai', 'Ahmed Zaki', 'ahmed@summitscholar.org', '+971 4 299 7000', 'U2', 'Non-profit', [], { instType: 'Scholarship Body' }),
  c('C-116', 'Coastal Hospitality Academy', 'Prospect', 'OM', 'Salalah', 'Grace Mwangi', 'grace@coastalacademy.om', '+968 2329 1100', 'U3', 'Hospitality', [], { instType: 'College' }),
  c('C-117', 'Nile Valley University', 'Prospect', 'EG', 'Cairo', 'Prof. Tarek Mansour', 'tmansour@nilevalley.edu.eg', '+20 2 2735 4400', 'U3', 'Higher Education', [], { instType: 'University' }),
  c('C-118', 'Amman Applied Sciences College', 'Prospect', 'JO', 'Amman', 'Rana Haddad', 'r.haddad@aasc.edu.jo', '+962 6 535 9000', 'U2', 'Applied Sciences', [], { instType: 'College' }),
  c('C-119', 'Bahrain Institute of Banking', 'University', 'BH', 'Manama', 'Ali Al Jishi', 'ali.jishi@bib.bh', '+973 1781 5555', 'U4', 'Finance Education', [], { instType: 'Institute' }),
]

// ---- exhibitions, packages, booths ----
const pkg = (id, name, category, boothType, sqm, price, features) => ({ id, name, category, boothType, sqm, price, features })

// rows: [rowLetter, count, boothType]; taken: { boothId: 'Booked' | 'Reserved' }
const makeBooths = (rows, packages, taken = {}) =>
  rows.flatMap(([row, count, type]) => Array.from({ length: count }, (_, i) => {
    const id = `${row}${i + 1}`
    const p = packages.find((x) => x.boothType === type)
    return { id, type, sqm: p.sqm, status: taken[id] || 'Available' }
  }))

const dubaiPkgs = [
  pkg('P1', 'Standard Booth', 'University / Exhibitor', 'Standard', 9, 18000, ['9 sqm shell scheme', '2 chairs + 1 table', 'Fascia name board', '2 exhibitor passes', 'Listing in fair guide']),
  pkg('P2', 'Premium Corner', 'University / Exhibitor', 'Premium', 18, 32000, ['18 sqm corner booth', 'Lounge furniture', '4 exhibitor passes', 'Logo on floor plan', 'Social media mention']),
  pkg('P3', 'Pavilion', 'University', 'Pavilion', 36, 58000, ['36 sqm open space', 'Custom stand allowed', '8 exhibitor passes', 'Seminar slot included', 'Student database access']),
  pkg('P4', 'Gold Sponsor', 'Sponsor', null, 0, 75000, ['Logo on all marketing', 'Opening ceremony speech', 'Premium corner booth', 'Branded lanyards']),
  pkg('P5', 'Platinum Sponsor', 'Sponsor', null, 0, 120000, ['Title sponsorship', 'Main-stage branding', 'Pavilion booth', 'Exclusive category rights', 'VIP lounge access']),
]
const riyadhPkgs = [
  pkg('P1', 'Standard Booth', 'University / Exhibitor', 'Standard', 9, 19500, ['9 sqm shell scheme', 'Basic furniture', '2 exhibitor passes', 'Fair guide listing']),
  pkg('P2', 'Premium Corner', 'University / Exhibitor', 'Premium', 18, 35000, ['18 sqm corner booth', 'Lounge furniture', '4 exhibitor passes', 'Logo on floor plan']),
  pkg('P3', 'Pavilion', 'University', 'Pavilion', 36, 64000, ['36 sqm open space', '8 exhibitor passes', 'Seminar slot included']),
  pkg('P4', 'Strategic Sponsor', 'Sponsor', null, 0, 95000, ['Logo on all marketing', 'Panel discussion seat', 'Premium booth']),
]
// Doha fair is priced in USD
const dohaPkgs = [
  pkg('P1', 'Standard Booth', 'University / Exhibitor', 'Standard', 9, 4650, ['9 sqm shell scheme', 'Basic furniture', '2 exhibitor passes']),
  pkg('P2', 'Premium Corner', 'University / Exhibitor', 'Premium', 18, 8200, ['18 sqm corner booth', '4 exhibitor passes', 'Logo on floor plan']),
  pkg('P4', 'Event Sponsor', 'Sponsor', null, 0, 16500, ['Logo on all marketing', 'Branded registration desk']),
]
const cairoPkgs = [
  pkg('P1', 'Standard Booth', 'University / Exhibitor', 'Standard', 9, 85000, ['9 sqm shell scheme', 'Basic furniture', '2 exhibitor passes']),
  pkg('P2', 'Premium Corner', 'University / Exhibitor', 'Premium', 18, 150000, ['18 sqm corner booth', '4 exhibitor passes']),
  pkg('P4', 'Gold Sponsor', 'Sponsor', null, 0, 400000, ['Logo on all marketing', 'Stage branding']),
]
const ammanPkgs = [
  pkg('P1', 'Standard Booth', 'University / Exhibitor', 'Standard', 9, 2400, ['9 sqm shell scheme', 'Basic furniture', '2 exhibitor passes']),
  pkg('P2', 'Premium Corner', 'University / Exhibitor', 'Premium', 18, 4300, ['18 sqm corner booth', '4 exhibitor passes']),
]

// exhibitor manuals & event instructions shared with confirmed exhibitors
const manualsFor = (city, moveIn) => [
  { id: 'MN1', title: 'Exhibitor Manual', type: 'Manual', desc: `Stand rules, health & safety, contractor guidelines and deadlines for ${city}.` },
  { id: 'MN2', title: 'Move-in & move-out schedule', type: 'Instructions', desc: `Build-up starts ${moveIn} 14:00. Shell-scheme exhibitors may access from 18:00. Dismantling after closing on the final day only.` },
  { id: 'MN3', title: 'Badge collection & check-in', type: 'Instructions', desc: 'Collect exhibitor badges at the Organiser Office with your booking reference. Check in daily at the exhibitor desk before 09:30.' },
]
const muscatPkgs = [
  pkg('P1', 'Standard Booth', 'University / Exhibitor', 'Standard', 9, 1700, ['9 sqm shell scheme', 'Basic furniture', '2 exhibitor passes']),
  pkg('P2', 'Premium Corner', 'University / Exhibitor', 'Premium', 18, 3000, ['18 sqm corner booth', '4 exhibitor passes']),
]
const abuDhabiPkgs = [
  pkg('P1', 'Standard Booth', 'University / Exhibitor', 'Standard', 9, 16000, ['9 sqm shell scheme', '2 exhibitor passes']),
  pkg('P2', 'Premium Corner', 'University / Exhibitor', 'Premium', 18, 29000, ['18 sqm corner booth', '4 exhibitor passes']),
]

export const EXHIBITION_STATUSES = ['Planning', 'Open for Booking', 'Sold Out', 'Completed']

export const exhibitions = [
  {
    id: 'E1', name: 'Global Education Fair Dubai 2026', country: 'AE', city: 'Dubai', venue: 'Dubai World Trade Centre – Hall 4',
    start: '2026-11-18', end: '2026-11-20', status: 'Open for Booking', target: 1400000, visitors: '18,000+ expected',
    categories: ['Universities', 'Language Schools', 'EdTech', 'Scholarship Bodies', 'Sponsors'],
    description: 'The region’s largest student recruitment fair, bringing 120+ institutions together with students and parents across three days.',
    earlyBird: { until: '2026-08-31', pct: 10 }, packages: dubaiPkgs, currency: 'AED', team: ['U2', 'U3'], floorPlan: null, manuals: manualsFor('Dubai World Trade Centre', '2026-11-17'),
    booths: makeBooths([['A', 10, 'Standard'], ['B', 10, 'Standard'], ['C', 6, 'Premium'], ['D', 4, 'Pavilion']], dubaiPkgs,
      { A1: 'Booked', A2: 'Booked', A3: 'Booked', A5: 'Booked', A6: 'Reserved', A8: 'Booked', B1: 'Booked', B2: 'Booked', B4: 'Booked', B7: 'Reserved', C1: 'Booked', C2: 'Booked', C4: 'Reserved', D1: 'Booked', D3: 'Booked' }),
  },
  {
    id: 'E2', name: 'Saudi Higher Education Expo 2027', country: 'SA', city: 'Riyadh', venue: 'Riyadh Front Exhibition & Conference Center',
    start: '2027-01-26', end: '2027-01-28', status: 'Open for Booking', target: 1600000, visitors: '22,000+ expected',
    categories: ['Universities', 'Medical Schools', 'Scholarship Bodies', 'Sponsors'],
    description: 'Connecting Saudi students with local and international universities in line with Vision 2030 education goals.',
    earlyBird: { until: '2026-11-30', pct: 10 }, packages: riyadhPkgs, currency: 'SAR', team: ['U4'], floorPlan: null, manuals: manualsFor('Riyadh Front', '2027-01-25'),
    booths: makeBooths([['A', 12, 'Standard'], ['B', 12, 'Standard'], ['C', 8, 'Premium'], ['D', 4, 'Pavilion']], riyadhPkgs,
      { A1: 'Booked', A2: 'Booked', A4: 'Reserved', B3: 'Booked', C1: 'Booked', C3: 'Reserved', D2: 'Booked' }),
  },
  {
    id: 'E3', name: 'Qatar Career & Study Fair 2027', country: 'QA', city: 'Doha', venue: 'Doha Exhibition & Convention Center',
    start: '2027-03-10', end: '2027-03-11', status: 'Open for Booking', target: 190000, visitors: '9,000+ expected',
    categories: ['Universities', 'Employers', 'Training Providers'],
    description: 'A two-day fair combining university admissions and graduate career opportunities.',
    earlyBird: { until: '2026-12-31', pct: 15 }, packages: dohaPkgs, currency: 'USD', team: ['U3'], floorPlan: null, manuals: manualsFor('DECC', '2027-03-09'),
    booths: makeBooths([['A', 10, 'Standard'], ['B', 6, 'Premium']], dohaPkgs, { A2: 'Booked', B1: 'Reserved' }),
  },
  {
    id: 'E4', name: 'Muscat Education Show 2027', country: 'OM', city: 'Muscat', venue: 'Oman Convention & Exhibition Centre',
    start: '2027-04-20', end: '2027-04-21', status: 'Planning', target: 90000, visitors: '6,000+ expected',
    categories: ['Universities', 'Colleges', 'Training Providers'],
    description: 'First edition in Oman — opening for bookings in December 2026.',
    earlyBird: null, packages: muscatPkgs, currency: 'OMR', team: ['U3'], floorPlan: null, manuals: [],
    booths: makeBooths([['A', 8, 'Standard'], ['B', 4, 'Premium']], muscatPkgs),
  },
  {
    id: 'E6', name: 'Egypt University Fair 2027', country: 'EG', city: 'Cairo', venue: 'Egypt International Exhibition Center – Hall 2',
    start: '2027-02-16', end: '2027-02-17', status: 'Open for Booking', target: 2500000, visitors: '15,000+ expected',
    categories: ['Universities', 'Language Schools', 'Scholarship Bodies'],
    description: 'Connecting Egyptian students with regional and international universities.',
    earlyBird: null, packages: cairoPkgs, currency: 'EGP', team: ['U3'], floorPlan: null, manuals: manualsFor('EIEC Cairo', '2027-02-15'),
    booths: makeBooths([['A', 10, 'Standard'], ['B', 4, 'Premium']], cairoPkgs, { A1: 'Reserved' }),
  },
  {
    id: 'E7', name: 'Jordan Study Abroad Expo 2027', country: 'JO', city: 'Amman', venue: 'Le Royal Amman – Grand Ballroom',
    start: '2027-05-04', end: '2027-05-05', status: 'Planning', target: 60000, visitors: '5,000+ expected',
    categories: ['Universities', 'Colleges'],
    description: 'Study abroad and local higher education expo in Amman.',
    earlyBird: null, packages: ammanPkgs, currency: 'JOD', team: ['U2'], floorPlan: null, manuals: [],
    booths: makeBooths([['A', 8, 'Standard'], ['B', 3, 'Premium']], ammanPkgs),
  },
  {
    id: 'E5', name: 'Abu Dhabi Graduate Studies Fair 2026', country: 'AE', city: 'Abu Dhabi', venue: 'ADNEC Centre – Hall 8',
    start: '2026-09-14', end: '2026-09-15', status: 'Completed', target: 450000, visitors: '7,400 attended',
    categories: ['Universities', 'Business Schools'],
    description: 'Postgraduate and MBA focused fair.', earlyBird: null, packages: abuDhabiPkgs, currency: 'AED', team: ['U2'], floorPlan: null, manuals: manualsFor('ADNEC', '2026-09-13'),
    booths: makeBooths([['A', 10, 'Standard'], ['B', 4, 'Premium']], abuDhabiPkgs,
      { A1: 'Booked', A2: 'Booked', A3: 'Booked', A4: 'Booked', A5: 'Booked', A6: 'Booked', A7: 'Booked', B1: 'Booked', B2: 'Booked', B3: 'Booked' }),
  },
]

// ---- sales opportunities ----
const o = (id, contactId, exhibitionId, packageId, value, stage, owner, source, followUp, created, notes = []) =>
  ({ id, contactId, exhibitionId, packageId, value, stage, owner, source, followUp, created, notes })

export const opportunities = [
  o('O-2001', 'C-113', 'E1', 'P1', 18000, 'Inquiry', 'U3', 'Website', '2026-10-30', '2026-10-27', [{ date: '2026-10-27', by: 'U3', type: 'Email', text: 'Asked for floor plan and package list.' }]),
  o('O-2002', 'C-114', 'E2', 'P3', 64000, 'Contacted', 'U4', 'Referral', '2026-10-28', '2026-10-15', [{ date: '2026-10-20', by: 'U4', type: 'Call', text: 'Interested in pavilion, budget approval pending.' }]),
  o('O-2003', 'C-116', 'E4', 'P2', 3000, 'Inquiry', 'U3', 'Email', '2026-11-04', '2026-10-25'),
  o('O-2004', 'C-104', 'E3', 'P2', 8200, 'Proposal Sent', 'U3', 'Previous Exhibitor', '2026-11-02', '2026-10-10'),
  o('O-2005', 'C-110', 'E2', 'P4', 95000, 'Negotiation', 'U4', 'Phone', '2026-10-31', '2026-09-28', [{ date: '2026-10-22', by: 'U4', type: 'Meeting', text: 'Requested extra branding on lanyards. Discount request 5%.' }]),
  o('O-2006', 'C-107', 'E1', 'P1', 18000, 'Proposal Sent', 'U2', 'Previous Exhibitor', '2026-10-29', '2026-10-05'),
  o('O-2007', 'C-112', 'E3', 'P1', 4650, 'Negotiation', 'U3', 'Referral', '2026-11-06', '2026-10-18'),
  o('O-2008', 'C-101', 'E1', 'P3', 58000, 'Won', 'U2', 'Previous Exhibitor', '—', '2026-06-02'),
  o('O-2009', 'C-109', 'E1', 'P4', 75000, 'Won', 'U2', 'Phone', '—', '2026-05-12'),
  o('O-2010', 'C-103', 'E2', 'P3', 64000, 'Won', 'U4', 'Email', '—', '2026-07-19'),
  o('O-2011', 'C-106', 'E1', 'P2', 32000, 'Won', 'U3', 'Previous Exhibitor', '—', '2026-07-01'),
  o('O-2012', 'C-102', 'E1', 'P1', 18000, 'Won', 'U2', 'Website', '—', '2026-08-11'),
  o('O-2013', 'C-108', 'E2', 'P1', 19500, 'Won', 'U4', 'Online Booking', '—', '2026-09-03'),
  o('O-2014', 'C-115', 'E1', 'P1', 18000, 'Lost', 'U2', 'Website', '—', '2026-07-22', [{ date: '2026-08-15', by: 'U2', type: 'Call', text: 'Budget cut this year — revisit for 2027.' }]),
  o('O-2015', 'C-105', 'E3', 'P1', 4650, 'Negotiation', 'U3', 'Email', '2026-11-03', '2026-10-01'),
  o('O-2016', 'C-117', 'E6', 'P2', 150000, 'Contacted', 'U3', 'WhatsApp', '2026-11-02', '2026-10-20', [{ date: '2026-10-24', by: 'U3', type: 'WhatsApp', text: 'Sent package list on WhatsApp, waiting for budget.' }]),
  o('O-2017', 'C-118', 'E7', 'P1', 2400, 'Inquiry', 'U2', 'Email', '2026-11-05', '2026-10-28'),
  o('O-2018', 'C-119', 'E2', 'P1', 19500, 'Proposal Sent', 'U4', 'Phone', '2026-11-03', '2026-10-22'),
]

// ---- quotations ----
const q = (id, oppId, contactId, exhibitionId, items, discount, status, issued, validUntil, extra = {}) => ({ id, oppId, contactId, exhibitionId, items, discount, status, issued, validUntil, approval: null, notes: '', ...extra })
export const quotations = [
  q('Q-3001', 'O-2004', 'C-104', 'E3', [{ desc: 'Premium Corner (18 sqm)', qty: 1, price: 8200 }, { desc: 'Lead Retrieval App', qty: 1, price: 490 }], 0, 'Negotiation', '2026-10-21', '2026-11-04'),
  q('Q-3002', 'O-2006', 'C-107', 'E1', [{ desc: 'Standard Booth (9 sqm)', qty: 1, price: 18000 }], 0, 'Sent', '2026-10-14', '2026-10-31'),
  q('Q-3003', 'O-2005', 'C-110', 'E2', [{ desc: 'Strategic Sponsor package', qty: 1, price: 95000 }, { desc: 'Seminar / Talk Slot (30 min)', qty: 1, price: 4600 }], 12, 'Negotiation', '2026-10-23', '2026-11-12',
    { notes: 'Client asked for 12% off and lanyard branding.', approval: { status: 'Pending', reason: 'Multi-year sponsor, matching competitor offer', requestedBy: 'U4', requestedAt: '2026-10-27' } }),
  q('Q-3004', 'O-2008', 'C-101', 'E1', [{ desc: 'Pavilion (36 sqm)', qty: 1, price: 58000 }], 0, 'Approved', '2026-06-10', '2026-07-10'),
  q('Q-3005', 'O-2014', 'C-115', 'E1', [{ desc: 'Standard Booth (9 sqm)', qty: 1, price: 18000 }], 0, 'Rejected', '2026-07-25', '2026-08-25'),
  q('Q-3007', 'O-2007', 'C-112', 'E3', [{ desc: 'Standard Booth (9 sqm)', qty: 1, price: 4650, comp: true }, { desc: 'Media partnership – logo on student mailers', qty: 1, price: 0 }], 0, 'Draft', '2026-10-29', '2026-11-29',
    { notes: 'Complimentary booth in exchange for promoting the fair to 12,000 union members.', approval: { status: 'Pending', reason: 'Complimentary participation for student union partner', requestedBy: 'U3', requestedAt: '2026-10-29' } }),
  q('Q-3008', 'O-2018', 'C-119', 'E2', [{ desc: 'Standard Booth (9 sqm)', qty: 1, price: 19500 }], 0, 'Sent', '2026-10-25', '2026-11-08'),
  q('Q-3006', 'O-2015', 'C-105', 'E3', [{ desc: 'Standard Booth (9 sqm)', qty: 1, price: 4650 }, { desc: 'Premium Furniture Pack', qty: 1, price: 710 }], 0, 'Draft', '2026-10-29', '2026-11-28'),
]

// ---- exhibitor coordination (after a booking is confirmed) ----
export const FURNITURE_ITEMS = ['Chair', 'Table', 'Information counter', 'Lockable cabinet', 'Brochure rack', 'Lounge sofa', 'Bar stool', 'TV screen 55 inch', 'Waste bin', 'Coat hanger']
export const ARTWORK_STATUSES = ['Not started', 'Submitted', 'Changes requested', 'Approved']
export const VISA_STATUSES = ['Requested', 'In progress', 'Letter issued', 'Rejected']
const rep = (id, name, title, email, phone, nationality, passport, checkins = {}) => ({ id, name, title, email, phone, nationality, passport, badge: true, checkins })
const coordSeed = {
  'B-5001': {
    profile: { logo: null, description: 'UK-accredited university offering 60+ undergraduate and postgraduate programmes in Dubai Knowledge Park.', website: 'northbridge.ac.ae', programmes: 'Business, Engineering, Computing, Law', submitted: '2026-10-02' },
    reps: [rep('R1', 'Dr. Helen Ward', 'Director of Admissions', 'h.ward@northbridge.ac.ae', '+971 4 320 1100', 'United Kingdom', '5481XXXX'), rep('R2', 'Aisha Rahman', 'Recruitment Officer', 'a.rahman@northbridge.ac.ae', '+971 55 412 0098', 'UAE', '—'), rep('R3', 'Mark Ellis', 'Admissions Counsellor', 'm.ellis@northbridge.ac.uk', '+44 20 7946 0012', 'United Kingdom', '5523XXXX')],
    branding: { fascia: 'NORTHBRIDGE UNIVERSITY DUBAI', colors: 'Navy #1B2A4A, Gold #C9A227', notes: 'Own contractor building a custom pavilion stand; drawings approved.', artworkStatus: 'Approved', artwork: null },
    furniture: [{ item: 'Lounge sofa', qty: 2 }, { item: 'Brochure rack', qty: 2 }, { item: 'TV screen 55 inch', qty: 1 }],
    electrical: { sockets: 4, powerKw: 5, lighting: '6 spotlights', notes: '24h power for fridge' },
    requirementsSubmitted: '2026-10-05',
    visa: [{ id: 'V1', repId: 'R3', name: 'Mark Ellis', nationality: 'United Kingdom', passport: '5523XXXX', arrival: '2026-11-16', status: 'Letter issued', requestedAt: '2026-10-08', issuedAt: '2026-10-10' }],
    manualsAck: ['MN1', 'MN2', 'MN3'], feedback: null,
  },
  'B-5003': {
    profile: { logo: null, description: 'Learning-management and AI tutoring platform used by 300+ schools in the GCC.', website: 'edutecharabia.com', programmes: '', submitted: '2026-10-20' },
    reps: [rep('R1', 'Priya Nair', 'Head of Marketing', 'priya@edutecharabia.com', '+971 50 221 7788', 'India', 'Z4412XXXX'), rep('R2', 'Vikram Shah', 'Product Specialist', 'vikram@edutecharabia.com', '+91 98200 11223', 'India', 'Z5590XXXX')],
    branding: { fascia: 'EDUTECH ARABIA', colors: 'Purple #5B2A86', notes: 'Needs extra counter — see email 30 Oct', artworkStatus: 'Submitted', artwork: null },
    furniture: [{ item: 'Information counter', qty: 2 }, { item: 'Bar stool', qty: 3 }],
    electrical: { sockets: 3, powerKw: 3, lighting: 'Standard', notes: '' },
    requirementsSubmitted: null,
    visa: [{ id: 'V1', repId: 'R2', name: 'Vikram Shah', nationality: 'India', passport: 'Z5590XXXX', arrival: '2026-11-16', status: 'Requested', requestedAt: '2026-10-28', issuedAt: null }],
    manualsAck: ['MN1'], feedback: null,
  },
  'B-4901': {
    profile: { logo: null, description: 'AACSB-accredited business school.', website: 'westbury.edu', programmes: 'MBA, EMBA, MSc Finance', submitted: '2026-08-20' },
    reps: [rep('R1', 'Karim Saleh', 'MBA Admissions Lead', 'k.saleh@westbury.edu', '+971 4 377 2201', 'Jordan', '—', { '2026-09-14': '08:52', '2026-09-15': '09:05' }), rep('R2', 'Fatima Noor', 'Finance Officer', 'f.noor@westbury.edu', '+971 52 300 1188', 'UAE', '—', { '2026-09-14': '09:20' })],
    branding: { fascia: 'WESTBURY BUSINESS SCHOOL', colors: 'Maroon', notes: '', artworkStatus: 'Approved', artwork: null },
    furniture: [{ item: 'Chair', qty: 2 }, { item: 'Table', qty: 1 }], electrical: { sockets: 1, powerKw: 1, lighting: 'Standard', notes: '' }, requirementsSubmitted: '2026-08-25',
    visa: [], manualsAck: ['MN1', 'MN2', 'MN3'],
    feedback: { rating: 4, nps: 8, leads: 140, comments: 'Good quality postgraduate visitors. Day 2 was quieter.', rebook: true, at: '2026-09-18' },
  },
  'B-4902': {
    profile: { logo: null, description: 'UK-accredited university in Dubai.', website: 'northbridge.ac.ae', programmes: 'MBA, MSc', submitted: '2026-08-10' },
    reps: [rep('R1', 'James Porter', 'Marketing Manager', 'j.porter@northbridge.ac.ae', '+971 50 118 2290', 'United Kingdom', '—', { '2026-09-14': '08:40', '2026-09-15': '08:45' })],
    branding: { fascia: 'NORTHBRIDGE UNIVERSITY', colors: 'Navy', notes: '', artworkStatus: 'Approved', artwork: null },
    furniture: [], electrical: { sockets: 2, powerKw: 2, lighting: 'Standard', notes: '' }, requirementsSubmitted: '2026-08-12',
    visa: [], manualsAck: ['MN1', 'MN2', 'MN3'],
    feedback: { rating: 5, nps: 10, leads: 260, comments: 'Excellent organisation and footfall. Will book a pavilion next year.', rebook: true, at: '2026-09-17' },
  },
  'B-4903': {
    profile: { logo: null, description: 'EdTech platform.', website: 'edutecharabia.com', programmes: '', submitted: '2026-08-01' },
    reps: [rep('R1', 'Priya Nair', 'Head of Marketing', 'priya@edutecharabia.com', '+971 50 221 7788', 'India', 'Z4412XXXX', { '2026-09-14': '09:31' })],
    branding: { fascia: 'EDUTECH ARABIA', colors: 'Purple', notes: '', artworkStatus: 'Approved', artwork: null },
    furniture: [], electrical: { sockets: 2, powerKw: 2, lighting: 'Standard', notes: '' }, requirementsSubmitted: '2026-08-05',
    visa: [], manualsAck: ['MN1'],
    feedback: { rating: 3, nps: 6, leads: 45, comments: 'Audience more postgraduate than K-12 — not our main target.', rebook: false, at: '2026-09-20' },
  },
}

// ---- bookings & payments ----
const b = (id, contactId, exhibitionId, packageId, boothId, addons, status, agreement, source, owner, created, schedule) =>
  ({ id, contactId, exhibitionId, packageId, boothId, addons, status, agreement, source, owner, created, schedule })

export const bookings = [
  b('B-5001', 'C-101', 'E1', 'P3', 'D1', ['S5'], 'Confirmed', { signed: true, by: 'Dr. Helen Ward', at: '2026-06-14' }, 'Sales', 'U2', '2026-06-12',
    [{ label: 'Deposit (30%)', due: '2026-06-30', pct: 30 }, { label: 'Balance (70%)', due: '2026-10-20', pct: 70 }]),
  b('B-5002', 'C-109', 'E1', 'P4', null, [], 'Confirmed', { signed: true, by: 'Rania Khoury', at: '2026-05-20' }, 'Sales', 'U2', '2026-05-18',
    [{ label: 'Deposit (50%)', due: '2026-06-15', pct: 50 }, { label: 'Balance (50%)', due: '2026-11-01', pct: 50 }]),
  b('B-5003', 'C-106', 'E1', 'P2', 'C1', ['S4'], 'Confirmed', { signed: true, by: 'Priya Nair', at: '2026-07-04' }, 'Sales', 'U3', '2026-07-02',
    [{ label: 'Deposit (30%)', due: '2026-07-20', pct: 30 }, { label: 'Balance (70%)', due: '2026-11-05', pct: 70, deferred: { from: '2026-10-25', reason: 'Awaiting client PO approval', by: 'U6' } }]),
  b('B-5004', 'C-102', 'E1', 'P1', 'A3', [], 'Confirmed', { signed: true, by: 'Karim Saleh', at: '2026-08-14' }, 'Online', 'U2', '2026-08-12',
    [{ label: 'Deposit (30%)', due: '2026-08-31', pct: 30 }, { label: 'Balance (70%)', due: '2026-10-15', pct: 70 }]),
  b('B-5005', 'C-103', 'E2', 'P3', 'D2', ['S3'], 'Confirmed', { signed: true, by: 'Dr. Faisal Al Harbi', at: '2026-07-25' }, 'Sales', 'U4', '2026-07-22',
    [{ label: 'Deposit (30%)', due: '2026-08-15', pct: 30 }, { label: 'Balance (70%)', due: '2026-12-26', pct: 70 }]),
  b('B-5006', 'C-108', 'E2', 'P1', 'B3', [], 'Confirmed', { signed: false }, 'Online', 'U4', '2026-09-03',
    [{ label: 'Deposit (30%)', due: '2026-09-20', pct: 30 }, { label: 'Balance (70%)', due: '2026-12-26', pct: 70 }]),
  b('B-5007', 'C-111', 'E1', 'P1', 'A6', [], 'Pending', { signed: false }, 'Online', 'U1', '2026-10-28',
    [{ label: 'Deposit (30%)', due: '2026-11-04', pct: 30 }, { label: 'Balance (70%)', due: '2026-11-15', pct: 70 }]),
  // completed Abu Dhabi fair (Sep 2026)
  b('B-4901', 'C-102', 'E5', 'P1', 'A1', [], 'Confirmed', { signed: true, by: 'Karim Saleh', at: '2026-06-02' }, 'Sales', 'U2', '2026-06-01',
    [{ label: 'Deposit (30%)', due: '2026-06-10', pct: 30 }, { label: 'Balance (70%)', due: '2026-08-31', pct: 70 }]),
  b('B-4902', 'C-101', 'E5', 'P2', 'B1', [], 'Confirmed', { signed: true, by: 'Dr. Helen Ward', at: '2026-05-20' }, 'Sales', 'U2', '2026-05-18',
    [{ label: 'Full payment', due: '2026-08-15', pct: 100 }]),
  b('B-4903', 'C-106', 'E5', 'P1', 'A2', [], 'Confirmed', { signed: true, by: 'Priya Nair', at: '2026-06-20' }, 'Online', 'U3', '2026-06-18',
    [{ label: 'Deposit (30%)', due: '2026-06-25', pct: 30 }, { label: 'Balance (70%)', due: '2026-08-31', pct: 70 }]),
  b('B-4904', 'C-115', 'E5', 'P1', 'A4', [], 'Cancelled', { signed: false }, 'Online', 'U2', '2026-07-01',
    [{ label: 'Deposit (30%)', due: '2026-07-08', pct: 30 }, { label: 'Balance (70%)', due: '2026-08-31', pct: 70 }]),
].map((bk) => ({ ...bk, coord: coordSeed[bk.id] ?? null, reminders: [] }))

export const payments = [
  { id: 'PAY-791', bookingId: 'B-4901', date: '2026-06-09', amount: 5040, method: 'Bank Transfer', ref: 'TT-WB-1101' },
  { id: 'PAY-792', bookingId: 'B-4901', date: '2026-08-28', amount: 11760, method: 'Bank Transfer', ref: 'TT-WB-1180' },
  { id: 'PAY-793', bookingId: 'B-4902', date: '2026-08-12', amount: 30450, method: 'Bank Transfer', ref: 'TT-NB-60012' },
  { id: 'PAY-794', bookingId: 'B-4903', date: '2026-06-24', amount: 5040, method: 'Card', ref: 'CARD-3310' },
  { id: 'PAY-795', bookingId: 'B-4903', date: '2026-08-30', amount: 11760, method: 'Card', ref: 'CARD-3391' },
  { id: 'PAY-801', bookingId: 'B-5001', date: '2026-06-28', amount: 19373, method: 'Bank Transfer', ref: 'TT-NB-77812' },
  { id: 'PAY-802', bookingId: 'B-5001', date: '2026-10-18', amount: 45202, method: 'Bank Transfer', ref: 'TT-NB-90211' },
  { id: 'PAY-803', bookingId: 'B-5002', date: '2026-06-12', amount: 39375, method: 'Bank Transfer', ref: 'AWB-55120' },
  { id: 'PAY-804', bookingId: 'B-5003', date: '2026-07-18', amount: 10647, method: 'Card', ref: 'CARD-4421' },
  { id: 'PAY-805', bookingId: 'B-5004', date: '2026-08-30', amount: 5670, method: 'Card', ref: 'CARD-9910' },
  { id: 'PAY-806', bookingId: 'B-5005', date: '2026-08-14', amount: 23664, method: 'Bank Transfer', ref: 'TT-CMU-1180' },
]

// ---- email ----
export const emails = [
  { id: 'M-1', folder: 'Inbox', from: 'priya@edutecharabia.com', to: 'sales@greenstage.ae', contactId: 'C-106', subject: 'Booth C1 – furniture layout', date: '2026-10-30 09:12', read: false, body: 'Hi team,\n\nCould you share the furniture layout options for our premium corner booth? We would like to add an extra counter.\n\nThanks,\nPriya' },
  { id: 'M-2', folder: 'Inbox', from: 'mariam@gid.qa', to: 'rahul@greenstage.ae', contactId: 'C-104', subject: 'Re: Quotation Q-3001 – Qatar Career & Study Fair', date: '2026-10-29 15:40', read: false, body: 'Dear Rahul,\n\nThank you for the quotation. Is it possible to move to a booth closer to the main entrance? Otherwise we are ready to proceed.\n\nRegards,\nMariam' },
  { id: 'M-3', folder: 'Inbox', from: 'daniel@brightpath.ae', to: 'sales@greenstage.ae', contactId: 'C-113', subject: 'Exhibiting at Global Education Fair', date: '2026-10-27 11:05', read: true, body: 'Hello,\n\nWe are a tutoring centre interested in exhibiting. Please send packages and the floor plan.\n\nDaniel' },
  { id: 'M-4', folder: 'Inbox', from: 'o.bakr@deserttelecom.sa', to: 'nora@greenstage.ae', contactId: 'C-110', subject: 'Sponsorship terms', date: '2026-10-26 13:22', read: true, body: 'Nora,\n\nWe reviewed the proposal. Our management requests a 5% discount and branding on lanyards.\n\nOmar' },
  { id: 'M-5', folder: 'Sent', from: 'sara@greenstage.ae', to: 'tom@linguapro.ae', contactId: 'C-107', subject: 'Your quotation Q-3002 – Global Education Fair Dubai 2026', date: '2026-10-14 10:00', read: true, opens: 3, clicks: 1, body: 'Dear Tom,\n\nPlease find your quotation for a Standard Booth attached. You can review and accept it from your client portal.\n\nBest regards,\nSara' },
  { id: 'M-6', folder: 'Sent', from: 'arjun@greenstage.ae', to: 'karim.saleh@westbury.edu', contactId: 'C-102', subject: 'Payment reminder – Booking B-5004', date: '2026-10-10 09:00', read: true, opens: 1, clicks: 0, auto: true, body: 'Dear Karim,\n\nThis is a friendly reminder that the balance for booking B-5004 is due on 15 Oct 2026.\n\nFinance Team' },
  { id: 'M-7', folder: 'Sent', from: 'rahul@greenstage.ae', to: 'tmansour@nilevalley.edu.eg', contactId: 'C-117', subject: 'Invitation to exhibit at Egypt University Fair 2027', date: '2026-10-20 10:30', read: true, opens: 2, clicks: 1, template: 'T1', track: true, body: 'Dear Prof. Tarek Mansour,\n\nWe are delighted to invite Nile Valley University to exhibit at Egypt University Fair 2027.\n\nKind regards,\nRahul Menon' },
  { id: 'M-8', folder: 'Sent', from: 'sara@greenstage.ae', to: 'r.haddad@aasc.edu.jo', contactId: 'C-118', subject: 'Invitation to exhibit at Jordan Study Abroad Expo 2027', date: '2026-10-22 09:10', read: true, opens: 0, clicks: 0, template: 'T1', track: true, body: 'Dear Rana Haddad,\n\nWe are delighted to invite Amman Applied Sciences College to exhibit at Jordan Study Abroad Expo 2027.\n\nKind regards,\nSara Khan' },
  { id: 'M-9', folder: 'Sent', from: 'nora@greenstage.ae', to: 'ali.jishi@bib.bh', contactId: 'C-119', subject: 'Participation packages – Saudi Higher Education Expo 2027', date: '2026-10-21 14:00', read: true, opens: 4, clicks: 2, template: 'T2', track: true, body: 'Dear Ali,\n\nPlease find our participation packages attached.\n\nBest regards,\nNora' },
  { id: 'M-10', folder: 'Inbox', from: 'ali.jishi@bib.bh', to: 'nora@greenstage.ae', contactId: 'C-119', subject: 'Re: Participation packages – Saudi Higher Education Expo 2027', date: '2026-10-22 08:40', read: true, body: 'Dear Nora,\n\nThank you. Please send a formal quotation for a standard booth.\n\nAli' },
]

// ---- automation ----
export const automations = [
  { id: 'R1', name: 'Booking confirmation email', trigger: 'Online booking submitted', action: 'Email the client a booking receipt and reserve the booth', active: true, runs: 42 },
  { id: 'R2', name: 'Auto-generate quotation', trigger: 'Opportunity moved to “Proposal Sent”', action: 'Create a quotation from the selected package', active: true, runs: 61 },
  { id: 'R3', name: 'Follow-up reminder', trigger: 'Follow-up date is today or overdue', action: 'Notify the owner and email the client a follow-up', active: true, runs: 118 },
  { id: 'R4', name: 'Payment due reminder', trigger: 'Payment deadline within 7 days', action: 'Email the client a payment reminder', active: true, runs: 37 },
  { id: 'R5', name: 'Overdue payment notice', trigger: 'Payment deadline has passed', action: 'Email the client and alert Finance', active: true, runs: 12 },
  { id: 'R6', name: 'Payment receipt', trigger: 'Payment recorded', action: 'Email the client a payment confirmation', active: true, runs: 54 },
  { id: 'R8', name: 'No-response follow-up', trigger: 'Invitation / offer email unanswered for 5 days', action: 'Send a follow-up email and log it on the institution', active: true, runs: 23 },
  { id: 'R7', name: 'Quotation expiry follow-up', trigger: 'Quotation expires within 3 days', action: 'Remind the client and the sales owner', active: false, runs: 9 },
]

export const automationLog = [
  { date: '2026-10-28 16:02', rule: 'R1', text: 'Booking B-5007 received from Study Abroad Media — confirmation emailed, booth A6 reserved' },
  { date: '2026-10-21 10:15', rule: 'R2', text: 'Quotation Q-3001 generated for Gulf Institute of Design' },
  { date: '2026-10-18 14:30', rule: 'R6', text: 'Payment receipt sent to Northbridge University Dubai (PAY-802)' },
  { date: '2026-10-10 09:00', rule: 'R4', text: 'Payment reminder sent to Westbury Business School (B-5004)' },
]

// ---- client portal demo users ----
export const portalUsers = [
  { contactId: 'C-101', email: 'h.ward@northbridge.ac.ae' },
  { contactId: 'C-104', email: 'mariam@gid.qa' },
  { contactId: 'C-107', email: 'tom@linguapro.ae' },
  { contactId: 'C-110', email: 'o.bakr@deserttelecom.sa' },
  { contactId: 'C-108', email: 'hussain@falconvisa.sa' },
  { contactId: 'C-102', email: 'k.saleh@westbury.edu' },
  { contactId: 'C-106', email: 'priya@edutecharabia.com' },
]

// ---- accounting: expenses & cost sheets (budgets) ----
// amounts are in the exhibition's currency
export const EXPENSE_CATEGORIES = [
  ['Venue rental', 'Direct'], ['Stand build & shell scheme', 'Direct'], ['Furniture & AV', 'Direct'], ['Electrical', 'Direct'],
  ['Marketing & advertising', 'Direct'], ['Printing & signage', 'Direct'], ['Staff travel', 'Direct'], ['Accommodation', 'Direct'],
  ['Catering & hospitality', 'Direct'], ['Security & cleaning', 'Direct'], ['Visitor registration', 'Direct'],
  ['Office overheads', 'Indirect'], ['Salaries allocation', 'Indirect'], ['Software & subscriptions', 'Indirect'], ['Insurance', 'Indirect'], ['Bank charges', 'Indirect'],
]
const ex_ = (id, exhibitionId, category, type, desc, amount, date, vendor) => ({ id, exhibitionId, category, type, desc, amount, date, vendor })
export const expenses = [
  ex_('X-101', 'E1', 'Venue rental', 'Direct', 'Hall 4 rental – 3 days + 2 build days', 380000, '2026-06-01', 'DWTC'),
  ex_('X-102', 'E1', 'Stand build & shell scheme', 'Direct', 'Shell scheme for 30 booths (deposit)', 120000, '2026-09-15', 'Expo Builders LLC'),
  ex_('X-103', 'E1', 'Marketing & advertising', 'Direct', 'Social media & Google Ads – phase 1', 65000, '2026-09-01', 'Spark Digital'),
  ex_('X-104', 'E1', 'Printing & signage', 'Direct', 'Fair guide print run 20,000', 22000, '2026-10-20', 'Al Ghurair Printing'),
  ex_('X-105', 'E1', 'Office overheads', 'Indirect', 'Allocated office rent (Q4)', 30000, '2026-10-01', 'Internal'),
  ex_('X-106', 'E1', 'Salaries allocation', 'Indirect', 'Sales & ops team time allocation', 85000, '2026-10-01', 'Internal'),
  ex_('X-201', 'E5', 'Venue rental', 'Direct', 'ADNEC Hall 8 – 2 days', 140000, '2026-05-10', 'ADNEC'),
  ex_('X-202', 'E5', 'Stand build & shell scheme', 'Direct', 'Shell scheme 14 booths', 52000, '2026-09-01', 'Expo Builders LLC'),
  ex_('X-203', 'E5', 'Marketing & advertising', 'Direct', 'Campaign – postgraduate audience', 38000, '2026-08-10', 'Spark Digital'),
  ex_('X-204', 'E5', 'Catering & hospitality', 'Direct', 'Exhibitor lunch 2 days', 9500, '2026-09-15', 'Fresh Bites Catering'),
  ex_('X-205', 'E5', 'Security & cleaning', 'Direct', 'Security staff + cleaning', 7200, '2026-09-15', 'Guardian Services'),
  ex_('X-206', 'E5', 'Salaries allocation', 'Indirect', 'Team allocation', 30000, '2026-09-30', 'Internal'),
  ex_('X-207', 'E5', 'Bank charges', 'Indirect', 'Card & transfer fees', 1400, '2026-09-30', 'Bank'),
  ex_('X-301', 'E2', 'Venue rental', 'Direct', 'Riyadh Front – deposit 50%', 210000, '2026-08-20', 'Riyadh Front'),
  ex_('X-302', 'E2', 'Marketing & advertising', 'Direct', 'Snapchat & X campaign', 40000, '2026-10-10', 'Najd Media'),
]

const bl = (id, exhibitionId, category, type, amount, notes = '') => ({ id, exhibitionId, category, type, amount, notes })
export const budgets = [
  bl('BG-1', 'E1', 'Venue rental', 'Direct', 380000), bl('BG-2', 'E1', 'Stand build & shell scheme', 'Direct', 210000, 'Shell scheme + feature areas'),
  bl('BG-3', 'E1', 'Furniture & AV', 'Direct', 45000), bl('BG-4', 'E1', 'Marketing & advertising', 'Direct', 150000, 'Phase 1 + 2'),
  bl('BG-5', 'E1', 'Printing & signage', 'Direct', 30000), bl('BG-6', 'E1', 'Catering & hospitality', 'Direct', 25000),
  bl('BG-7', 'E1', 'Security & cleaning', 'Direct', 18000), bl('BG-8', 'E1', 'Office overheads', 'Indirect', 30000), bl('BG-9', 'E1', 'Salaries allocation', 'Indirect', 90000),
  bl('BG-10', 'E5', 'Venue rental', 'Direct', 140000), bl('BG-11', 'E5', 'Stand build & shell scheme', 'Direct', 50000),
  bl('BG-12', 'E5', 'Marketing & advertising', 'Direct', 35000), bl('BG-13', 'E5', 'Catering & hospitality', 'Direct', 10000),
  bl('BG-14', 'E5', 'Security & cleaning', 'Direct', 8000), bl('BG-15', 'E5', 'Salaries allocation', 'Indirect', 30000),
  bl('BG-16', 'E2', 'Venue rental', 'Direct', 420000), bl('BG-17', 'E2', 'Stand build & shell scheme', 'Direct', 230000),
  bl('BG-18', 'E2', 'Marketing & advertising', 'Direct', 160000), bl('BG-19', 'E2', 'Staff travel', 'Direct', 35000), bl('BG-20', 'E2', 'Accommodation', 'Direct', 28000),
]

export const commissionPayouts = [
  { id: 'CP-1', staffId: 'U2', amount: 4000, date: '2026-09-30', note: 'Q3 payout' },
]

// ---- communication templates (email + WhatsApp) ----
// placeholders: {{person}} {{institution}} {{event}} {{venue}} {{dates}} {{city}} {{sender}}
export const templates = [
  { id: 'T1', channel: 'Email', purpose: 'Invitation', name: 'Exhibition invitation', subject: 'Invitation to exhibit at {{event}}',
    body: 'Dear {{person}},\n\nWe are delighted to invite {{institution}} to exhibit at {{event}}, taking place at {{venue}} on {{dates}}.\n\nThe fair brings thousands of prospective students and parents together with leading institutions. Booths are allocated on a first-come basis — early-bird rates are available now.\n\nI would be happy to share the floor plan and packages.\n\nKind regards,\n{{sender}}' },
  { id: 'T2', channel: 'Email', purpose: 'Participation offer', name: 'Participation offer', subject: 'Participation packages – {{event}}',
    body: 'Dear {{person}},\n\nThank you for your interest in {{event}}. Please find our participation and sponsorship packages attached, together with the latest floor plan.\n\nWe can hold a booth for {{institution}} for 7 days while you review.\n\nBest regards,\n{{sender}}' },
  { id: 'T3', channel: 'Email', purpose: 'Follow-up', name: 'Quotation follow-up', subject: 'Following up – {{event}}',
    body: 'Dear {{person}},\n\nI wanted to check whether you had a chance to review our proposal for {{event}}. Booths are filling quickly — happy to answer any questions.\n\nBest regards,\n{{sender}}' },
  { id: 'T4', channel: 'Email', purpose: 'Exhibitor', name: 'Exhibitor manual & instructions', subject: 'Exhibitor manual & move-in schedule – {{event}}',
    body: 'Dear {{person}},\n\nThank you for confirming your participation. Your exhibitor manual, move-in schedule and badge instructions are now available in your client portal under “Exhibitor kit”.\n\nPlease submit your logo, representative details and furniture/electrical requirements before the deadline.\n\nBest regards,\n{{sender}}' },
  { id: 'T5', channel: 'Email', purpose: 'Feedback', name: 'Post-event feedback', subject: 'How was {{event}}?',
    body: 'Dear {{person}},\n\nThank you for exhibiting at {{event}}. We would value 2 minutes of your feedback — please rate the event in your client portal.\n\nBest regards,\n{{sender}}' },
  { id: 'T6', channel: 'WhatsApp', purpose: 'Invitation', name: 'WhatsApp invitation', subject: '',
    body: 'Hello {{person}}, this is {{sender}} from GreenStage Exhibitions. {{institution}} is invited to exhibit at {{event}} ({{dates}}, {{city}}). Shall I send you the packages and floor plan?' },
  { id: 'T7', channel: 'WhatsApp', purpose: 'Follow-up', name: 'WhatsApp follow-up', subject: '',
    body: 'Hi {{person}}, just following up on {{event}}. Booths are filling fast — would you like me to hold one for {{institution}}?' },
  { id: 'T8', channel: 'WhatsApp', purpose: 'Payment', name: 'WhatsApp payment reminder', subject: '',
    body: 'Hello {{person}}, a friendly reminder that a payment for {{event}} is due. You can pay securely from the client portal. Thank you!' },
]

// ---- WhatsApp Business conversations ----
export const whatsapp = [
  { id: 'W-1', contactId: 'C-117', dir: 'out', text: 'Hello Prof. Tarek, this is Rahul from GreenStage Exhibitions. Nile Valley University is invited to exhibit at Egypt University Fair 2027 (16–17 Feb 2027, Cairo). Shall I send you the packages and floor plan?', date: '2026-10-22 11:04', status: 'read', by: 'U3' },
  { id: 'W-2', contactId: 'C-117', dir: 'in', text: 'Yes please, send them. We are interested in a premium corner.', date: '2026-10-22 12:30', status: 'read' },
  { id: 'W-3', contactId: 'C-117', dir: 'out', text: 'Sent to your email. Premium Corner is EGP 150,000 + VAT. I can hold B2 for you until Friday.', date: '2026-10-24 09:15', status: 'delivered', by: 'U3' },
  { id: 'W-4', contactId: 'C-106', dir: 'in', text: 'Hi, can we get one more counter at C1? Will pay extra.', date: '2026-10-30 08:55', status: 'read' },
  { id: 'W-5', contactId: 'C-108', dir: 'out', text: 'Hello Hussain, a friendly reminder to sign the participation agreement for Saudi Higher Education Expo 2027 in your client portal. Thank you!', date: '2026-10-20 10:00', status: 'read', by: 'U4', auto: true },
]

// ---- calendar: meetings with clients / internal ----
export const MEETING_TYPES = ['Online', 'In person', 'Phone call']
export const MEETING_PLATFORMS = ['Google Meet', 'Zoom']
export const MEETING_STATUSES = ['Scheduled', 'Completed', 'Cancelled']
const mt = (id, title, date, start, end, type, contactId, exhibitionId, staff, location, notes = '', status = 'Scheduled', online = {}) => ({ id, title, date, start, end, type, contactId, exhibitionId, staff, location, notes, status, platform: '', link: '', ...online })
export const meetings = [
  mt('MT-1', 'Booth upgrade discussion', '2026-10-30', '10:00', '10:45', 'Online', 'C-101', 'E1', ['U2'], '', 'Walk through corner booth options and pricing.', 'Scheduled', { platform: 'Google Meet', link: 'https://meet.google.com/kxv-hwpq-trz' }),
  mt('MT-2', 'Weekly sales review', '2026-10-30', '15:00', '16:00', 'In person', null, null, ['U1', 'U2', 'U3', 'U4'], 'Head office – Meeting room 2'),
  mt('MT-3', 'Sponsorship terms follow-up', '2026-11-02', '11:30', '12:00', 'Phone call', 'C-110', 'E2', ['U4'], '', 'Client asked for 5% discount and lanyard branding.'),
  mt('MT-4', 'Floor plan sign-off with venue', '2026-11-04', '09:30', '11:00', 'In person', null, 'E1', ['U5', 'U1'], 'Dubai World Trade Centre – Hall 4'),
  mt('MT-5', 'Exhibitor briefing call', '2026-11-11', '14:00', '15:00', 'Online', null, 'E1', ['U5'], '', '', 'Scheduled', { platform: 'Zoom', link: 'https://zoom.us/j/84213590762?pwd=Gs7kQm2Lw9xRbT' }),
  mt('MT-6', 'Payment plan review', '2026-10-28', '12:00', '12:30', 'Online', 'C-102', 'E1', ['U6', 'U2'], '', '', 'Completed', { platform: 'Google Meet', link: 'https://meet.google.com/bqr-mzdn-fwe' }),
]

// ---- coupon codes for online booking ----
// type 'percent' = % off; 'amount' = fixed value off, in the exhibition's currency when tied to one, otherwise in AED (converted)
export const coupons = [
  { id: 'CPN-1', code: 'EARLYBIRD10', description: 'Early-bird 10% off any package', type: 'percent', value: 10, exhibitionId: null, validFrom: '2026-10-01', validUntil: '2026-12-31', maxUses: 50, minSpend: 0, active: true, created: '2026-10-01' },
  { id: 'CPN-2', code: 'WELCOME500', description: 'AED 500 off for first-time exhibitors', type: 'amount', value: 500, exhibitionId: null, validFrom: '2026-10-01', validUntil: '2027-03-31', maxUses: 0, minSpend: 5000, active: true, created: '2026-10-05' },
  { id: 'CPN-3', code: 'DUBAI2026', description: 'Global Education Fair Dubai partner offer', type: 'amount', value: 1500, exhibitionId: 'E1', validFrom: '2026-10-15', validUntil: '2026-11-10', maxUses: 10, minSpend: 0, active: true, created: '2026-10-15' },
  { id: 'CPN-4', code: 'SUMMER25', description: 'Summer campaign (ended)', type: 'percent', value: 25, exhibitionId: null, validFrom: '2026-06-01', validUntil: '2026-09-30', maxUses: 20, minSpend: 0, active: true, created: '2026-06-01' },
]

// ---- leads: unqualified enquiries, converted into an institution (client) + optional pipeline opportunity ----
export const LEAD_STATUSES = ['New', 'Contacted', 'Qualified', 'Unqualified', 'Converted']
const ld = (id, name, instType, country, city, person, title, email, phone, source, exhibitionId, owner, status, created, followUp, notes = [], extra = {}) =>
  ({ id, name, instType, country, city, person, title, email, phone, source, exhibitionId, owner, status, created, followUp, notes, website: '', converted: null, ...extra })
export const leads = [
  ld('L-1001', 'Westbrook Business School', 'Business School', 'AE', 'Dubai', 'Priya Nair', 'MBA Admissions Manager', 'p.nair@westbrook-bs.ae', '+971 4 388 2140', 'Website', 'E1', 'U2', 'New', '2026-10-29', '2026-10-31', [], { website: 'westbrook-bs.ae' }),
  ld('L-1002', 'Al Noor Medical College', 'Medical School', 'SA', 'Jeddah', 'Dr. Faisal Al Harbi', 'Dean of Admissions', 'f.alharbi@alnoormed.edu.sa', '+966 12 655 3100', 'Event Walk-in', 'E2', 'U4', 'Contacted', '2026-10-22', '2026-11-03', [{ date: '2026-10-24', by: 'U4', type: 'Call', text: 'Interested in a Premium Corner; wants floor plan.' }]),
  ld('L-1003', 'Lakeshore University', 'University', 'QA', 'Doha', 'Mark Ellison', 'Director, International Recruitment', 'm.ellison@lakeshore.edu', '+974 4410 2200', 'Referral', 'E3', 'U3', 'Qualified', '2026-10-15', '2026-11-01', [{ date: '2026-10-20', by: 'U3', type: 'Meeting', text: 'Budget approved for Doha; decision this week.' }]),
  ld('L-1004', 'Gulf Hospitality Institute', 'Institute', 'BH', 'Manama', 'Sana Yusuf', 'Marketing Lead', 's.yusuf@ghi.edu.bh', '+973 1755 4120', 'Email', null, 'U2', 'New', '2026-10-28', '2026-11-02'),
  ld('L-1005', 'Crescent Language Academy', 'Language School', 'JO', 'Amman', 'Lina Haddad', 'Centre Manager', 'lina@crescentlang.jo', '+962 6 555 0190', 'WhatsApp', 'E7', 'U3', 'Unqualified', '2026-10-10', '—', [{ date: '2026-10-12', by: 'U3', type: 'Note', text: 'No budget this year; revisit in 2027.' }]),
  ld('L-1006', 'Northgate College of Engineering', 'College', 'OM', 'Muscat', 'Ahmed Al Balushi', 'Student Recruitment Officer', 'a.balushi@northgate.edu.om', '+968 2450 7788', 'Phone', 'E4', 'U2', 'Contacted', '2026-10-26', '2026-11-04'),
]
