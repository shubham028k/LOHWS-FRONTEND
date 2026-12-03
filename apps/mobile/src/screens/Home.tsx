import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar, Badge, Body, Card, HeroCard, Progress, Screen, SectionHeader, StatTile, TopBar } from '../components';
import {
  Campaign,
  Lang,
  Role,
  approvals,
  auditLog,
  campaigns,
  donations,
  formatINR,
  impactUpdates,
  nearbyNgos,
  queue,
  requests,
  stock,
} from '../data';
import { AppScreen } from '../nav';
import { C, R, S, font, shadow } from '../theme';

type Props = {
  role: Role;
  name: string;
  language: Lang;
  onNavigate: (screen: AppScreen) => void;
};

export function Home({ role, name, language, onNavigate }: Props) {
  if (role === 'seeker') return <SeekerHome name={name} language={language} onNavigate={onNavigate} />;
  if (role === 'field') return <FieldHome name={name} onNavigate={onNavigate} />;
  if (role === 'admin') return <AdminHome name={name} onNavigate={onNavigate} />;
  return <DonorHome name={name} language={language} onNavigate={onNavigate} />;
}

function DonorHome({ name, language, onNavigate }: { name: string; language: Lang; onNavigate: Props['onNavigate'] }) {
  const total = donations.reduce((sum, d) => sum + d.amount, 0);
  return (
    <Screen>
      <TopBar
        title={`${language === 'hi' ? 'नमस्ते' : 'Namaste'}, ${name}`}
        subtitle="Your giving at a glance"
        right={<Avatar name={name} />}
      />
      <Body>
        <HeroCard>
          <Text style={st.heroKicker}>YOUR IMPACT</Text>
          <Text style={st.heroValue}>{formatINR(total)}</Text>
          <Text style={st.heroText}>given across {donations.length} donations. Every rupee is receipted and traceable.</Text>
          <View style={st.heroRow}>
            <Pressable onPress={() => onNavigate({ name: 'campaigns' })} style={({ pressed }) => [st.heroBtn, pressed && st.pressed]}>
              <Text style={st.heroBtnText}>Donate now</Text>
            </Pressable>
            <Pressable onPress={() => onNavigate({ name: 'history' })} style={({ pressed }) => [st.heroGhost, pressed && st.pressed]}>
              <Text style={st.heroGhostText}>My giving</Text>
            </Pressable>
          </View>
        </HeroCard>

        <View style={st.statsRow}>
          <StatTile icon="💛" value="3" label="Causes supported" />
          <StatTile icon="🤝" value="12" label="Lives impacted" />
          <StatTile icon="🧾" value="4" label="Receipts" />
        </View>

        <SectionHeader title="Urgent causes" action="See all" onAction={() => onNavigate({ name: 'campaigns' })} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.hScroll}>
          {campaigns.slice(0, 3).map((campaign) => (
            <CampaignTile key={campaign.id} campaign={campaign} onPress={() => onNavigate({ name: 'campaign', id: campaign.id })} />
          ))}
        </ScrollView>

        <SectionHeader title="Impact updates" action="View all" onAction={() => onNavigate({ name: 'impact' })} />
        <Card style={{ paddingVertical: S.xs }}>
          {impactUpdates.map((update) => (
            <View key={update.title} style={st.updateRow}>
              <View style={st.updateIcon}>
                <Text style={{ fontSize: 18 }}>{update.emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.updateTitle}>{update.title}</Text>
                <Text style={st.updateMeta}>
                  {update.place} • {update.time}
                </Text>
              </View>
              <Badge label="Verified" tone="success" />
            </View>
          ))}
        </Card>

        <SectionHeader title="Explore LOHWS" />
        <View style={st.actionRow}>
          <ActionTile icon="🛡️" label="Trust" onPress={() => onNavigate({ name: 'trust' })} />
          <ActionTile icon="📅" label="Events" onPress={() => onNavigate({ name: 'events' })} />
          <ActionTile icon="📞" label="Contact" onPress={() => onNavigate({ name: 'contact' })} />
        </View>
        <View style={st.actionRow}>
          <ActionTile icon="📊" label="Transparency" onPress={() => onNavigate({ name: 'transparency' })} />
          <ActionTile icon="🖼️" label="Gallery" onPress={() => onNavigate({ name: 'gallery' })} />
          <ActionTile icon="🤝" label="Donate to" onPress={() => onNavigate({ name: 'recipients' })} />
        </View>
      </Body>
    </Screen>
  );
}

function SeekerHome({ name, language, onNavigate }: { name: string; language: Lang; onNavigate: Props['onNavigate'] }) {
  const active = requests[0];
  return (
    <Screen>
      <TopBar
        title={`${language === 'hi' ? 'नमस्ते' : 'Namaste'}, ${name}`}
        subtitle="Help is one request away"
        right={<Avatar name={name} />}
      />
      <Body>
        <HeroCard style={{ backgroundColor: C.secondary }}>
          <Text style={st.heroKicker}>NEED HELP?</Text>
          <Text style={st.heroTitle}>Request essentials with dignity.</Text>
          <Text style={st.heroText}>Tell us what you need. A verified NGO near you will pick it up.</Text>
          <Pressable onPress={() => onNavigate({ name: 'newRequest' })} style={({ pressed }) => [st.heroBtn, pressed && st.pressed]}>
            <Text style={st.heroBtnText}>Create a request</Text>
          </Pressable>
        </HeroCard>

        <SectionHeader title="Active request" action="My requests" onAction={() => onNavigate({ name: 'requests' })} />
        {active ? (
          <Card onPress={() => onNavigate({ name: 'requests' })} style={{ gap: S.sm }}>
            <View style={st.rowBetween}>
              <Badge label={active.status} tone={active.status === 'Delivered' ? 'success' : 'warn'} />
              <Text style={st.tinyId}>{active.id}</Text>
            </View>
            <Text style={st.requestTitle}>{active.items}</Text>
            <Text style={st.requestMeta}>
              {active.type} • {active.area}
            </Text>
            <View style={st.steps}>
              {['Submitted', 'Assigned', 'Delivered'].map((label, index) => {
                const done = active.status === 'Delivered' ? true : active.status === 'Assigned' ? index <= 1 : index === 0;
                return (
                  <View key={label} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                    <View style={[st.stepDot, done && st.stepDotOn]}>
                      <Text style={[st.stepDotText, done && { color: C.white }]}>{done ? '✓' : index + 1}</Text>
                    </View>
                    <Text style={[st.stepLabel, done && { color: C.primary }]}>{label}</Text>
                  </View>
                );
              })}
            </View>
          </Card>
        ) : null}

        <SectionHeader title="NGOs near you" />
        <Card style={{ paddingVertical: S.xs }}>
          {nearbyNgos.map((ngo) => (
            <View key={ngo.name} style={st.ngoRow}>
              <View style={st.updateIcon}>
                <Text style={{ fontSize: 18 }}>🏛️</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.updateTitle}>{ngo.name}</Text>
                <Text style={st.updateMeta}>
                  {ngo.area} • {ngo.distance}
                </Text>
              </View>
              {ngo.verified ? <Badge label="Verified" tone="success" /> : null}
            </View>
          ))}
        </Card>

        <SectionHeader title="What can you request?" />
        <View style={st.chipWrap}>
          {['Food', 'Education', 'Health', 'Shelter', 'Clothes'].map((item) => (
            <View key={item} style={st.categoryChip}>
              <Text style={st.categoryText}>{item}</Text>
            </View>
          ))}
        </View>
      </Body>
    </Screen>
  );
}

function FieldHome({ name, onNavigate }: { name: string; onNavigate: Props['onNavigate'] }) {
  const lowStock = stock.filter((item) => item.qty / item.max < 0.4);
  return (
    <Screen>
      <TopBar title="Today" subtitle="Field team • Jabalpur" right={<Avatar name={name} />} />
      <Body>
        <View style={st.statsRow}>
          <StatTile icon="📍" value="3" label="Visits today" tone="navy" />
          <StatTile icon="📥" value="2" label="Pending sync" tone="amber" />
          <StatTile icon="⚠️" value={String(lowStock.length)} label="Stock alerts" />
        </View>

        <SectionHeader title="Next visit" action="Open queue" onAction={() => onNavigate({ name: 'queue' })} />
        {queue[0] ? (
          <Card onPress={() => onNavigate({ name: 'case', id: queue[0]?.id ?? '' })} style={{ gap: S.sm }}>
            <View style={st.rowBetween}>
              <Badge label={queue[0].priority} tone="warn" />
              <Text style={st.tinyId}>{queue[0].id}</Text>
            </View>
            <Text style={st.requestTitle}>{queue[0].name}</Text>
            <Text style={st.requestMeta}>
              {queue[0].items} • {queue[0].area}
            </Text>
            <Text style={st.visitTime}>{queue[0].status}</Text>
          </Card>
        ) : null}

        <SectionHeader title="Low stock" action="Warehouse" onAction={() => onNavigate({ name: 'stock' })} />
        <Card style={{ gap: S.md }}>
          {lowStock.map((item) => (
            <View key={item.name} style={{ gap: 6 }}>
              <View style={st.rowBetween}>
                <Text style={st.stockName}>
                  {item.emoji} {item.name}
                </Text>
                <Text style={st.stockQty}>
                  {item.qty} / {item.max}
                </Text>
              </View>
              <Progress value={item.qty} max={item.max} color={item.qty / item.max < 0.3 ? C.danger : C.accent} />
            </View>
          ))}
        </Card>

        <SectionHeader title="Quick actions" />
        <View style={st.actionRow}>
          <ActionTile icon="📋" label="Queue" onPress={() => onNavigate({ name: 'queue' })} />
          <ActionTile icon="📦" label="Stock" onPress={() => onNavigate({ name: 'stock' })} />
          <ActionTile icon="🚚" label="Drives" onPress={() => onNavigate({ name: 'drives' })} />
        </View>
        <View style={st.actionRow}>
          <ActionTile icon="🗂️" label="Batches" onPress={() => onNavigate({ name: 'batches' })} />
          <ActionTile icon="📥" label="Pledges" onPress={() => onNavigate({ name: 'intake' })} />
          <ActionTile icon="✅" label="QC" onPress={() => onNavigate({ name: 'batches' })} />
        </View>
        <View style={st.actionRow}>
          <ActionTile icon="🏛️" label="NGO" onPress={() => onNavigate({ name: 'ngodash' })} />
          <ActionTile icon="👨‍👩‍👧" label="People" onPress={() => onNavigate({ name: 'beneficiaries' })} />
          <ActionTile icon="🙋" label="Volunteers" onPress={() => onNavigate({ name: 'volunteers' })} />
        </View>
      </Body>
    </Screen>
  );
}

function AdminHome({ name, onNavigate }: { name: string; onNavigate: Props['onNavigate'] }) {
  return (
    <Screen>
      <TopBar title="Dashboard" subtitle="Super admin • LOHWS" right={<Avatar name={name} />} />
      <Body>
        <View style={st.statsRow}>
          <StatTile icon="⏳" value={String(approvals.length)} label="Pending approvals" tone="navy" />
          <StatTile icon="💰" value="₹12.4L" label="Raised this year" tone="amber" />
          <StatTile icon="🏛️" value="48" label="Partner NGOs" />
        </View>

        <SectionHeader title="Approval queue" action="See all" onAction={() => onNavigate({ name: 'approvals' })} />
        <Card style={{ paddingVertical: S.xs }}>
          {approvals.slice(0, 3).map((item) => (
            <View key={item.id} style={st.approvalRow}>
              <View style={st.updateIcon}>
                <Text style={{ fontSize: 18 }}>{item.kind === 'NGO registration' ? '🏛️' : item.kind === 'Campaign' ? '📣' : '💸'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.updateTitle}>{item.title}</Text>
                <Text style={st.updateMeta}>
                  {item.kind} • {item.submitted}
                </Text>
              </View>
              <Pressable onPress={() => onNavigate({ name: 'review', id: item.id })} style={({ pressed }) => [st.miniBtn, pressed && st.pressed]}>
                <Text style={st.miniBtnText}>Review</Text>
              </Pressable>
            </View>
          ))}
        </Card>

        <SectionHeader title="Quick actions" />
        <View style={st.actionRow}>
          <ActionTile icon="✅" label="Approvals" onPress={() => onNavigate({ name: 'approvals' })} />
          <ActionTile icon="💳" label="Finance" onPress={() => onNavigate({ name: 'finance' })} />
          <ActionTile icon="🛡️" label="Audit" onPress={() => onNavigate({ name: 'audit' })} />
        </View>
        <View style={st.actionRow}>
          <ActionTile icon="🏛️" label="NGOs" onPress={() => onNavigate({ name: 'ngos' })} />
          <ActionTile icon="👥" label="Team" onPress={() => onNavigate({ name: 'team' })} />
          <ActionTile icon="🧾" label="Donors" onPress={() => onNavigate({ name: 'donorlist' })} />
        </View>
        <View style={st.actionRow}>
          <ActionTile icon="📣" label="Campaigns" onPress={() => onNavigate({ name: 'live' })} />
          <ActionTile icon="💸" label="Payout" onPress={() => onNavigate({ name: 'payout' })} />
          <ActionTile icon="📞" label="Contact" onPress={() => onNavigate({ name: 'contactset' })} />
        </View>

        <SectionHeader title="Recent activity" action="Audit log" onAction={() => onNavigate({ name: 'audit' })} />
        <Card style={{ paddingVertical: S.xs }}>
          {auditLog.map((item) => (
            <View key={item.time} style={st.auditRow}>
              <View style={st.auditDot} />
              <View style={{ flex: 1 }}>
                <Text style={st.updateTitle}>{item.action}</Text>
                <Text style={st.updateMeta}>
                  {item.who} • {item.time}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      </Body>
    </Screen>
  );
}

function CampaignTile({ campaign, onPress }: { campaign: Campaign; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.campaignTile, shadow, pressed && st.pressed]}>
      <View style={st.campaignArt}>
        <Text style={{ fontSize: 34 }}>{campaign.emoji}</Text>
        <View style={st.campaignArtBadge}>
          <Text style={st.campaignArtBadgeText}>{campaign.daysLeft}d left</Text>
        </View>
      </View>
      <Text style={st.campaignTitle} numberOfLines={2}>
        {campaign.title}
      </Text>
      <Text style={st.campaignNgo} numberOfLines={1}>
        {campaign.ngo}
      </Text>
      <Progress value={campaign.raised} max={campaign.goal} />
      <View style={st.rowBetween}>
        <Text style={st.campaignRaised}>{formatINR(campaign.raised)}</Text>
        <Text style={st.campaignGoal}>of {formatINR(campaign.goal)}</Text>
      </View>
    </Pressable>
  );
}

function ActionTile({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.actionTile, pressed && st.pressed]}>
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      <Text style={st.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  pressed: { opacity: 0.75 },
  heroKicker: { color: C.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.3 },
  heroValue: { color: C.white, fontSize: 34, fontWeight: '900', letterSpacing: -0.8, marginTop: 4 },
  heroTitle: { color: C.white, fontSize: 25, fontWeight: '800', lineHeight: 31, marginTop: 4 },
  heroText: { color: '#CBD6EF', fontSize: 13, lineHeight: 20, marginTop: 4 },
  heroRow: { flexDirection: 'row', gap: S.sm, marginTop: S.md },
  heroBtn: { backgroundColor: C.accent, borderRadius: R.md, paddingHorizontal: S.lg, paddingVertical: 12 },
  heroBtnText: { color: C.primaryDark, fontWeight: '800', fontSize: 14 },
  heroGhost: { borderWidth: 1.5, borderColor: '#5B74A8', borderRadius: R.md, paddingHorizontal: S.lg, paddingVertical: 12 },
  heroGhostText: { color: C.white, fontWeight: '700', fontSize: 14 },
  statsRow: { flexDirection: 'row', gap: S.sm },
  hScroll: { gap: S.md, paddingRight: S.sm },
  campaignTile: {
    width: 220,
    backgroundColor: C.card,
    borderRadius: R.lg,
    padding: S.md,
    gap: 6,
    borderWidth: 1,
    borderColor: '#F1E7D6',
  },
  campaignArt: {
    height: 84,
    borderRadius: R.md,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  campaignArtBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: C.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: R.pill,
  },
  campaignArtBadgeText: { color: C.accent, fontSize: 9, fontWeight: '800' },
  campaignTitle: { fontSize: 14, fontWeight: '800', color: C.ink, lineHeight: 19, minHeight: 38 },
  campaignNgo: { ...font.small, fontSize: 11 },
  campaignRaised: { fontSize: 12, fontWeight: '800', color: C.primary },
  campaignGoal: { fontSize: 10, color: C.muted },
  updateRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: S.sm },
  updateIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateTitle: { fontSize: 14, fontWeight: '700', color: C.ink },
  updateMeta: { ...font.small, fontSize: 11, marginTop: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tinyId: { fontSize: 10, color: C.muted, fontWeight: '600' },
  requestTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  requestMeta: { ...font.small },
  steps: { flexDirection: 'row', marginTop: S.sm },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F1E7D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotOn: { backgroundColor: C.primary },
  stepDotText: { fontSize: 11, fontWeight: '800', color: C.muted },
  stepLabel: { fontSize: 10, fontWeight: '600', color: C.muted },
  ngoRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: S.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: R.pill,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
  },
  categoryText: { fontSize: 13, fontWeight: '600', color: C.ink },
  visitTime: { fontSize: 12, fontWeight: '700', color: C.primary },
  stockName: { fontSize: 13, fontWeight: '700', color: C.ink },
  stockQty: { fontSize: 11, color: C.muted, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: S.sm },
  actionTile: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: R.md,
    paddingVertical: S.md,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#F1E7D6',
  },
  actionLabel: { fontSize: 12, fontWeight: '700', color: C.ink },
  approvalRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: S.sm },
  miniBtn: { backgroundColor: C.primary, borderRadius: R.pill, paddingHorizontal: S.md, paddingVertical: 7 },
  miniBtnText: { color: C.white, fontSize: 11, fontWeight: '800' },
  auditRow: { flexDirection: 'row', gap: S.md, paddingVertical: S.sm, alignItems: 'flex-start' },
  auditDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent, marginTop: 6 },
});
