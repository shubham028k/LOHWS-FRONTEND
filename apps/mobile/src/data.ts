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
