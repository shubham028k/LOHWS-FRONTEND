import type { Role } from './data';

export type ScreenName =
  | 'home'
  | 'campaigns'
  | 'campaign'
  | 'donate'
  | 'history'
  | 'receipt'
  | 'impact'
  | 'recipients'
  | 'pledge'
  | 'bankpay'
  | 'upi'
  | 'cardpay'
  | 'requests'
  | 'newRequest'
  | 'track'
  | 'sign'
  | 'fundform'
  | 'fundstatus'
  | 'queue'
  | 'stock'
  | 'case'
  | 'visit'
  | 'batches'
  | 'intake'
  | 'qc'
  | 'drives'
  | 'manifest'
  | 'drivesign'
  | 'approvals'
  | 'review'
  | 'reviewfund'
  | 'live'
  | 'payout'
  | 'ngos'
  | 'ngo'
  | 'audit'
  | 'team'
  | 'donorlist'
  | 'donor'
  | 'contactset'
  | 'finance'
  | 'profile'
  | 'trust'
  | 'events'
  | 'contact'
  | 'transparency'
  | 'about'
  | 'terms'
  | 'notifications'
  | 'settings'
  | 'langset'
  | 'notifset'
  | 'privacy'
  | 'help'
  | 'gallery'
  | 'volunteer'
  | 'pass'
  | 'ngodash'
  | 'ngoprofile'
  | 'projects'
  | 'project'
  | 'volunteers'
  | 'beneficiaries'
  | 'editprofile'
  | 'place'
  | 'done'
  | 'webcampaign'
  | 'web';

export type AppScreen = { name: ScreenName; id?: string };

export type Tab = { key: ScreenName; label: string; icon: string };

export const TABS: Record<Role, Tab[]> = {
  donor: [
    { key: 'home', label: 'Home', icon: '⌂' },
    { key: 'campaigns', label: 'Causes', icon: '♥' },
    { key: 'history', label: 'My giving', icon: '₹' },
    { key: 'profile', label: 'Profile', icon: '☺' },
  ],
  seeker: [
    { key: 'home', label: 'Home', icon: '⌂' },
    { key: 'requests', label: 'Requests', icon: '☰' },
    { key: 'newRequest', label: 'New', icon: '＋' },
    { key: 'profile', label: 'Profile', icon: '☺' },
  ],
  field: [
    { key: 'home', label: 'Today', icon: '⌂' },
    { key: 'queue', label: 'Queue', icon: '☰' },
    { key: 'stock', label: 'Stock', icon: '▦' },
    { key: 'profile', label: 'Profile', icon: '☺' },
  ],
  admin: [
    { key: 'home', label: 'Dashboard', icon: '⌂' },
    { key: 'approvals', label: 'Approvals', icon: '✓' },
    { key: 'finance', label: 'Finance', icon: '₹' },
    { key: 'profile', label: 'Profile', icon: '☺' },
  ],
};
