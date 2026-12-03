export type Role = 'donor' | 'seeker' | 'field' | 'admin';
export type Lang = 'en' | 'hi';

export const ROLES: {
  key: Role;
  title: string;
  subtitle: string;
  icon: string;
}[] = [
  { key: 'donor', title: 'Donor', subtitle: 'Support causes and track your giving', icon: '❤️' },
  { key: 'seeker', title: 'Need help', subtitle: 'Request essentials for your family', icon: '🤝' },
  { key: 'field', title: 'NGO field team', subtitle: 'Visits, stock and distributions', icon: '🚚' },
  { key: 'admin', title: 'Super admin', subtitle: 'Approvals, finance and partner NGOs', icon: '🛡️' },
];

export type Campaign = {
  id: string;
  title: string;
  ngo: string;
  location: string;
  category: 'Food' | 'Education' | 'Health' | 'Shelter';
  raised: number;
  goal: number;
  donors: number;
  daysLeft: number;
  emoji: string;
  summary: string;
  story: string;
};

export const campaigns: Campaign[] = [
  {
    id: 'c1',
    title: 'Winter kits for 400 families',
    ngo: 'Narmada Seva Samiti',
    location: 'Adhartal, Jabalpur',
    category: 'Shelter',
    raised: 186000,
    goal: 300000,
    donors: 214,
    daysLeft: 12,
    emoji: '🧣',
    summary: 'Blankets, warm clothes and heaters for families living in temporary shelters.',
    story:
      'Temperatures in Jabalpur drop below 8°C in December. Your contribution provides a blanket, two warm garments and a hot meal kit to a family for the entire winter season.',
  },
  {
    id: 'c2',
    title: 'School kits for Ranjhi children',
    ngo: 'Ranjhi Youth Collective',
    location: 'Ranjhi, Jabalpur',
    category: 'Education',
    raised: 94000,
    goal: 150000,
    donors: 132,
    daysLeft: 9,
    emoji: '🎒',
    summary: 'Bags, notebooks and uniforms so 250 children can start school with dignity.',
    story:
      'Many children in Ranjhi miss the first month of school because their families cannot afford basic supplies. Each kit costs ₹600 and covers one child for a full year.',
  },
  {
    id: 'c3',
    title: 'Clean water for Garha basti',
    ngo: 'Garha Jan Sahyog',
    location: 'Garha, Jabalpur',
    category: 'Health',
    raised: 212000,
    goal: 250000,
    donors: 301,
    daysLeft: 4,
    emoji: '💧',
    summary: 'A community water filter and monthly testing for 120 households.',
    story:
      'Groundwater in Garha has high iron content. A community filtration unit will give 120 families safe drinking water and reduce waterborne illness among children.',
  },
  {
    id: 'c4',
    title: 'Emergency food for Katni families',
    ngo: 'Sample Relief Trust',
    location: 'Katni, Madhya Pradesh',
    category: 'Food',
    raised: 48000,
    goal: 120000,
    donors: 76,
    daysLeft: 18,
    emoji: '🍚',
    summary: 'One month of ration for families affected by the recent floods.',
    story:
      'Flooding has displaced 90 families in Katni. A ₹1,200 ration kit covers rice, atta, dal, oil and salt for a family of five for one month.',
  },
];

export type HelpRequest = {
  id: string;
  type: string;
  area: string;
  items: string;
  status: 'In review' | 'Assigned' | 'Delivered';
  date: string;
  ngo: string;
};

export const requests: HelpRequest[] = [
  {
    id: 'LOHWS-REQ-2026-0842',
    type: 'Food and nutrition',
    area: 'Adhartal, Jabalpur',
    items: 'Ration kit for 5 people',
    status: 'Assigned',
    date: '28 Nov 2026',
    ngo: 'Narmada Seva Samiti',
  },
  {
    id: 'LOHWS-REQ-2026-0817',
    type: 'Education support',
    area: 'Ranjhi, Jabalpur',
    items: 'School kit for 2 children',
    status: 'Delivered',
    date: '12 Nov 2026',
    ngo: 'Ranjhi Youth Collective',
  },
];

export type StockItem = {
  name: string;
  qty: number;
  max: number;
  unit: string;
  emoji: string;
};

export const stock: StockItem[] = [
  { name: 'Blankets', qty: 1250, max: 1600, unit: 'pcs', emoji: '🛏️' },
  { name: 'School kits', qty: 320, max: 600, unit: 'kits', emoji: '🎒' },
  { name: 'Grocery kits', qty: 86, max: 300, unit: 'kits', emoji: '🍚' },
  { name: 'Warm clothes', qty: 540, max: 900, unit: 'pcs', emoji: '🧥' },
];

export type Donation = {
  id: string;
  campaign: string;
  amount: number;
  date: string;
  method: string;
  status: 'Completed' | 'Pending';
};

export const donations: Donation[] = [
  { id: 'SAMPLE-0457', campaign: 'Winter kits for 400 families', amount: 1000, date: '29 Nov 2026', method: 'UPI', status: 'Completed' },
  { id: 'SAMPLE-0456', campaign: 'Clean water for Garha basti', amount: 500, date: '22 Nov 2026', method: 'UPI', status: 'Completed' },
  { id: 'SAMPLE-0455', campaign: 'School kits for Ranjhi children', amount: 2500, date: '10 Nov 2026', method: 'Card', status: 'Completed' },
  { id: 'SAMPLE-0451', campaign: 'Emergency food for Katni families', amount: 750, date: '02 Nov 2026', method: 'UPI', status: 'Completed' },
];

export type Approval = {
  id: string;
  title: string;
  kind: 'NGO registration' | 'Campaign' | 'Fund release';
  submitted: string;
  amount?: number;
};

export const approvals: Approval[] = [
  { id: 'a1', title: 'Narmada Seva Samiti', kind: 'NGO registration', submitted: 'Today, 9:20 am' },
  { id: 'a2', title: 'Winter kits for 400 families', kind: 'Campaign', submitted: 'Yesterday, 6:40 pm', amount: 300000 },
  { id: 'a3', title: 'Ranjhi Youth Collective', kind: 'Fund release', submitted: 'Yesterday, 2:10 pm', amount: 84000 },
  { id: 'a4', title: 'Garha Jan Sahyog', kind: 'NGO registration', submitted: '27 Nov 2026' },
];

export type Txn = {
  id: string;
  label: string;
  amount: number;
  type: 'in' | 'out';
  date: string;
};

export const txns: Txn[] = [
  { id: 't1', label: 'Donation pool settlement', amount: 184500, type: 'in', date: '29 Nov 2026' },
  { id: 't2', label: 'Winter kit vendor payout', amount: 96000, type: 'out', date: '28 Nov 2026' },
  { id: 't3', label: 'UPI donations batch', amount: 67200, type: 'in', date: '27 Nov 2026' },
  { id: 't4', label: 'School kit procurement', amount: 41000, type: 'out', date: '26 Nov 2026' },
];

export const impactUpdates = [
  { title: '312 blankets distributed', place: 'Adhartal', time: '2 days ago', emoji: '🧣' },
  { title: '80 school kits handed over', place: 'Ranjhi', time: '4 days ago', emoji: '🎒' },
  { title: 'Water filter installed', place: 'Garha', time: '1 week ago', emoji: '💧' },
];

export const nearbyNgos = [
  { name: 'Narmada Seva Samiti', area: 'Adhartal', distance: '1.2 km', verified: true },
  { name: 'Garha Jan Sahyog', area: 'Garha', distance: '2.8 km', verified: true },
  { name: 'Ranjhi Youth Collective', area: 'Ranjhi', distance: '4.1 km', verified: true },
];

export const queue = [
  { id: 'LOHWS-REQ-2026-0842', name: 'Sunita Yadav', area: 'Adhartal', items: 'Ration kit', status: 'Visit today', priority: 'High' },
  { id: 'LOHWS-REQ-2026-0839', name: 'Imran Khan', area: 'Garha', items: 'School kits', status: 'Visit today', priority: 'Medium' },
  { id: 'LOHWS-REQ-2026-0831', name: 'Meena Patel', area: 'Ranjhi', items: 'Warm clothes', status: 'Scheduled', priority: 'Low' },
];

export const auditLog = [
  { time: 'Today, 2:10 pm', who: 'Field officer Priya Tiwari', action: 'Added visit photos to LOHWS-REQ-2026-0842' },
  { time: 'Today, 11:05 am', who: 'Super admin', action: 'Published campaign LOHWS-FUND-2026-0107' },
  { time: 'Yesterday, 6:40 pm', who: 'Finance team', action: 'Released ₹84,000 to Ranjhi Youth Collective' },
];

export const formatINR = (value: number) =>
  `₹${value.toLocaleString('en-IN')}`;

export type Certificate = { title: string; issuer: string; year: string; id: string };
export const certificates: Certificate[] = [
  { title: '12A Registration', issuer: 'Income Tax Department', year: '2021', id: 'AAATL1234F' },
  { title: '80G Tax Exemption', issuer: 'Income Tax Department', year: '2021', id: '80G/2021/0457' },
  { title: 'FCRA Registration', issuer: 'Ministry of Home Affairs', year: '2022', id: 'FCRA/2022/118' },
  { title: 'NITI Aayog Darpan', issuer: 'NITI Aayog', year: '2020', id: 'MP/2020/0098321' },
  { title: 'CSR-1 Filing', issuer: 'MCA', year: '2023', id: 'CSR00019832' },
  { title: 'Audited Accounts FY 24-25', issuer: 'Sharma & Associates', year: '2025', id: 'AUD/25/067' },
];

export type NgoEvent = {
  id: string;
  title: string;
  date: string;
  time: string;
  place: string;
  type: 'Distribution' | 'Camp' | 'Fundraiser' | 'Volunteer';
  summary: string;
  emoji: string;
  seats: number;
};
export const events: NgoEvent[] = [
  {
    id: 'e1',
    title: 'Winter kit distribution drive',
    date: 'Sun, 14 Dec 2026',
    time: '10:00 am – 2:00 pm',
    place: 'Adhartal community hall, Jabalpur',
    type: 'Distribution',
    summary: 'Help hand over blankets and warm clothes to 120 families. Volunteers needed for packing and crowd support.',
    emoji: '🧣',
    seats: 18,
  },
  {
    id: 'e2',
    title: 'Free health check-up camp',
    date: 'Sat, 20 Dec 2026',
    time: '9:00 am – 4:00 pm',
    place: 'Garha basti, Jabalpur',
    type: 'Camp',
    summary: 'Doctors and volunteers run a free check-up, medicines and referral desk for 300 residents.',
    emoji: '🩺',
    seats: 9,
  },
  {
    id: 'e3',
    title: 'Ranjhi school kit handover',
    date: 'Wed, 07 Jan 2027',
    time: '11:00 am – 1:00 pm',
    place: 'Ranjhi government school',
    type: 'Distribution',
    summary: 'Give school bags, notebooks and uniforms to 250 children on their first day back.',
    emoji: '🎒',
    seats: 24,
  },
  {
    id: 'e4',
    title: 'Community kitchen fundraiser',
    date: 'Fri, 23 Jan 2027',
    time: '6:00 pm onwards',
    place: 'Napier Town community centre',
    type: 'Fundraiser',
    summary: 'An evening of local food and music to fund a month of community meals.',
    emoji: '🍲',
    seats: 60,
  },
];

export type Story = { id: string; title: string; excerpt: string; emoji: string; read: string };
export const stories: Story[] = [
  {
    id: 's1',
    title: 'Sunita got her ration kit in 3 days',
    excerpt: 'A single mother of three in Adhartal requested help on a Monday. By Thursday a verified NGO team had visited, verified and delivered a month of groceries.',
    emoji: '🍚',
    read: '3 min read',
  },
  {
    id: 's2',
    title: '80 children started school on time',
    excerpt: 'Ranjhi Youth Collective packed 80 school kits with bags, notebooks and uniforms so no child missed the first week of class.',
    emoji: '🎒',
    read: '2 min read',
  },
  {
    id: 's3',
    title: 'Clean water changed a whole basti',
    excerpt: 'A community filter installed in Garha now gives 120 households safe drinking water, cutting waterborne illness among children.',
    emoji: '💧',
    read: '4 min read',
  },
  {
    id: 's4',
    title: 'Volunteers packed 1,250 blankets in one day',
    excerpt: 'Forty volunteers from three NGOs came together to sort, pack and label winter kits before the cold wave hit Jabalpur.',
    emoji: '🧣',
    read: '2 min read',
  },
];

export type NotificationItem = {
  id: string;
  title: string;
  body: string;
  time: string;
  unread: boolean;
  emoji: string;
};
export const notifications: NotificationItem[] = [
  {
    id: 'n1',
    title: 'Your donation reached the field',
    body: '312 winter kits were distributed in Adhartal. Photos and signatures are attached.',
    time: '2 hours ago',
    unread: true,
    emoji: '🧣',
  },
  {
    id: 'n2',
    title: 'New impact update',
    body: 'Narmada Seva Samiti added 6 photos to "Winter kits for 400 families".',
    time: 'Yesterday',
    unread: true,
    emoji: '📸',
  },
  {
    id: 'n3',
    title: 'Your 80G receipt is ready',
    body: 'Receipt for your ₹1,000 donation is available in My giving.',
    time: '2 days ago',
    unread: false,
    emoji: '🧾',
  },
  {
    id: 'n4',
    title: 'Event near you',
    body: 'A health check-up camp is happening in Garha on 20 Dec. Volunteers welcome.',
    time: '4 days ago',
    unread: false,
    emoji: '📅',
  },
];

export const transparency = {
  raised: 1240000,
  spent: 986500,
  adminShare: 6,
  beneficiaries: 6200,
  audits: 4,
};

export const expenses = [
  { label: 'Ration and food kits', amount: 412000, share: 42 },
  { label: 'Education and school kits', amount: 236000, share: 24 },
  { label: 'Health camps and medicine', amount: 164500, share: 17 },
  { label: 'Shelter and winter kits', amount: 118000, share: 12 },
  { label: 'Admin and operations', amount: 56000, share: 5 },
];

export const bankAccount = {
  accountName: 'Light of Human Welfare Society',
  bank: 'State Bank of India',
  branch: 'Napier Town, Jabalpur',
  accountNo: '3021 4478 9910',
  ifsc: 'SBIN0004567',
  upi: 'lohws@sbi',
  note: 'Add "Winter kit" in the transfer note so we can tag your donation.',
};

export type Batch = {
  id: string;
  item: string;
  qty: number;
  unit: string;
  expiry: string;
  warehouse: string;
  status: 'Healthy' | 'Expiring' | 'Low';
};
export const batches: Batch[] = [
  { id: 'BATCH-2401', item: 'Blankets', qty: 620, unit: 'pcs', expiry: '—', warehouse: 'Adhartal main', status: 'Healthy' },
  { id: 'BATCH-2402', item: 'Blankets', qty: 630, unit: 'pcs', expiry: '—', warehouse: 'Adhartal main', status: 'Healthy' },
  { id: 'BATCH-2388', item: 'Grocery kits', qty: 58, unit: 'kits', expiry: 'Mar 2027', warehouse: 'Garha annex', status: 'Low' },
  { id: 'BATCH-2375', item: 'Medicines', qty: 120, unit: 'strips', expiry: 'Jan 2027', warehouse: 'Garha annex', status: 'Expiring' },
  { id: 'BATCH-2390', item: 'School kits', qty: 320, unit: 'kits', expiry: '—', warehouse: 'Ranjhi store', status: 'Healthy' },
];

export type GoodsPledge = {
  id: string;
  donor: string;
  item: string;
  qty: number;
  pickup: string;
  time: string;
  status: 'New' | 'Scheduled' | 'Received';
};
export const pledgesIncoming: GoodsPledge[] = [
  { id: 'PLG-0457', donor: 'Rahul Sharma', item: 'Blankets', qty: 25, pickup: 'Vijay Nagar, Jabalpur', time: 'Today, 4:00 pm', status: 'New' },
  { id: 'PLG-0456', donor: 'Meera Jain', item: 'School kits', qty: 40, pickup: 'Napier Town', time: 'Tomorrow, 11:00 am', status: 'Scheduled' },
  { id: 'PLG-0455', donor: 'Aditya Verma', item: 'Ration kits', qty: 15, pickup: 'Garha', time: 'Yesterday', status: 'Received' },
];

export type Drive = {
  id: string;
  title: string;
  date: string;
  place: string;
  items: string;
  families: number;
  status: 'Planned' | 'Packing' | 'Completed';
  team: string;
};
export const drives: Drive[] = [
  { id: 'DRV-2026-014', title: 'Adhartal winter kits', date: 'Sun, 14 Dec', place: 'Adhartal community hall', items: '120 blankets + ration', families: 120, status: 'Packing', team: 'Priya, Imran, 6 volunteers' },
  { id: 'DRV-2026-013', title: 'Garha health camp supplies', date: 'Sat, 20 Dec', place: 'Garha basti', items: 'Medicines + 80 hygiene kits', families: 80, status: 'Planned', team: 'Priya, 4 volunteers' },
  { id: 'DRV-2026-012', title: 'Ranjhi school kits', date: 'Wed, 07 Jan', place: 'Ranjhi govt school', items: '250 school kits', families: 250, status: 'Planned', team: 'Imran, 10 volunteers' },
  { id: 'DRV-2026-011', title: 'Katni food relief', date: '22 Nov', place: 'Katni flood relief camp', items: '90 ration kits', families: 90, status: 'Completed', team: 'Priya, Imran' },
];

export const volunteerPass = {
  name: 'Rahul Sharma',
  id: 'LOHWS-VOL-2026-0193',
  role: 'Distribution volunteer',
  zone: 'Adhartal, Jabalpur',
  validTill: '31 Mar 2027',
  bloodGroup: 'B+',
  emergency: '+91 98765 43210',
};

export type PartnerNgo = {
  name: string;
  area: string;
  campaigns: number;
  raised: number;
  status: 'Active' | 'Under review' | 'Paused';
};
export const partnerNgos: PartnerNgo[] = [
  { name: 'Narmada Seva Samiti', area: 'Adhartal', campaigns: 4, raised: 412000, status: 'Active' },
  { name: 'Garha Jan Sahyog', area: 'Garha', campaigns: 3, raised: 238000, status: 'Active' },
  { name: 'Ranjhi Youth Collective', area: 'Ranjhi', campaigns: 5, raised: 356000, status: 'Active' },
  { name: 'Katni Relief Trust', area: 'Katni', campaigns: 1, raised: 84000, status: 'Under review' },
];

export type TeamMember = {
  name: string;
  role: 'Super admin' | 'Finance' | 'Field lead' | 'Verifier';
  zone: string;
  phone: string;
  lastActive: string;
};
export const teamMembers: TeamMember[] = [
  { name: 'Arjun Mehta', role: 'Super admin', zone: 'All zones', phone: '+91 98765 43210', lastActive: 'Online now' },
  { name: 'Priya Tiwari', role: 'Field lead', zone: 'Adhartal', phone: '+91 90000 11223', lastActive: '12 min ago' },
  { name: 'Imran Khan', role: 'Verifier', zone: 'Garha', phone: '+91 90000 44556', lastActive: '1 hour ago' },
  { name: 'Neha Agrawal', role: 'Finance', zone: 'All zones', phone: '+91 90000 77889', lastActive: 'Yesterday' },
];

export type DonorRow = { name: string; total: number; count: number; last: string; tier: 'Gold' | 'Regular' | 'New' };
export const donorRows: DonorRow[] = [
  { name: 'Rahul Sharma', total: 4750, count: 4, last: '29 Nov 2026', tier: 'Regular' },
  { name: 'Meera Jain', total: 12500, count: 9, last: '27 Nov 2026', tier: 'Gold' },
  { name: 'Aditya Verma', total: 2000, count: 2, last: '21 Nov 2026', tier: 'New' },
  { name: 'Sneha Gupta', total: 7800, count: 6, last: '18 Nov 2026', tier: 'Regular' },
  { name: 'Vikram Singh', total: 25000, count: 14, last: '12 Nov 2026', tier: 'Gold' },
];

export const teamContact = {
  name: 'Priya Tiwari',
  role: 'Field team lead',
  phone: '+91 90000 11223',
  email: 'team@lohws.org',
  hours: 'Mon–Sat, 10 am – 7 pm',
};

export const ngoProfile = {
  name: 'Narmada Seva Samiti',
  area: 'Adhartal, Jabalpur',
  since: '2019',
  registration: 'MP/2019/0184721',
  focus: 'Food, education and winter relief',
  bank: 'State Bank of India • XXXX 4521',
  lead: 'Priya Tiwari',
  phone: '+91 90000 11223',
};

export type ProjectRow = {
  id: string;
  title: string;
  status: 'Active' | 'Packing' | 'Completed';
  families: number;
  budget: number;
  spent: number;
  emoji: string;
};
export const projects: ProjectRow[] = [
  { id: 'PRJ-014', title: 'Adhartal winter kits', status: 'Active', families: 120, budget: 240000, spent: 148000, emoji: '🧣' },
  { id: 'PRJ-013', title: 'Garha health camp', status: 'Packing', families: 80, budget: 160000, spent: 92000, emoji: '🏥' },
  { id: 'PRJ-012', title: 'Ranjhi school kits', status: 'Active', families: 250, budget: 375000, spent: 210000, emoji: '🎒' },
  { id: 'PRJ-011', title: 'Katni food relief', status: 'Completed', families: 90, budget: 108000, spent: 108000, emoji: '🍚' },
];

export type VolunteerRow = {
  name: string;
  role: string;
  zone: string;
  shifts: number;
  phone: string;
  status: 'Active' | 'On leave' | 'New';
};
export const volunteerRows: VolunteerRow[] = [
  { name: 'Rahul Sharma', role: 'Distribution volunteer', zone: 'Adhartal', shifts: 7, phone: '+91 98765 43210', status: 'Active' },
  { name: 'Meera Jain', role: 'Packing volunteer', zone: 'Garha', shifts: 4, phone: '+91 91234 56780', status: 'Active' },
  { name: 'Aditya Verma', role: 'Field volunteer', zone: 'Ranjhi', shifts: 2, phone: '+91 99887 76655', status: 'New' },
  { name: 'Sneha Gupta', role: 'Medical volunteer', zone: 'Adhartal', shifts: 9, phone: '+91 90909 12121', status: 'On leave' },
];

export type BeneficiaryRow = {
  name: string;
  area: string;
  household: number;
  lastSupport: string;
  status: 'Verified' | 'Revisit' | 'New';
};
export const beneficiaryRows: BeneficiaryRow[] = [
  { name: 'Sunita Yadav', area: 'Adhartal', household: 5, lastSupport: 'Ration kit • 28 Nov', status: 'Verified' },
  { name: 'Imran Khan', area: 'Garha', household: 4, lastSupport: 'School kits • 24 Nov', status: 'Verified' },
  { name: 'Meena Patel', area: 'Ranjhi', household: 3, lastSupport: 'Warm clothes • 19 Nov', status: 'Revisit' },
  { name: 'Ramesh Kumar', area: 'Katni', household: 6, lastSupport: 'Food relief • 22 Nov', status: 'Verified' },
  { name: 'Lata Bai', area: 'Adhartal', household: 2, lastSupport: 'New request', status: 'New' },
];
