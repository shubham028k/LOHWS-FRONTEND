import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, Empty, Field, Progress, Screen, SectionHeader, TopBar } from '../components';
import { Campaign, campaigns, donations, formatINR } from '../data';
import { C, R, S, font, shadow } from '../theme';

export function Campaigns({ onOpen }: { onOpen: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const filters = ['All', 'Food', 'Education', 'Health', 'Shelter'];
  const q = query.trim().toLowerCase();
  const list = campaigns.filter((campaign) => {
    const matchesFilter = filter === 'All' || campaign.category === filter;
    const matchesQuery = !q || `${campaign.title} ${campaign.ngo} ${campaign.location}`.toLowerCase().includes(q);
    return matchesFilter && matchesQuery;
  });

  return (
    <Screen>
      <TopBar title="Browse campaigns" subtitle="Verified causes near you" />
      <Body>
        <Field placeholder="Search campaigns or NGOs" value={query} onChangeText={setQuery} />
        <View style={st.chipWrap}>
          {filters.map((item) => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={({ pressed }) => [st.chip, filter === item && st.chipOn, pressed && st.pressed]}
            >
              <Text style={[st.chipText, filter === item && st.chipTextOn]}>{item}</Text>
            </Pressable>
          ))}
        </View>

        {list.length === 0 ? (
          <Empty icon="🔎" title="No campaigns found" text="Try a different category or search term." />
        ) : (
          list.map((campaign) => <CampaignRow key={campaign.id} campaign={campaign} onPress={() => onOpen(campaign.id)} />)
        )}
      </Body>
    </Screen>
  );
}

export function CampaignDetail({
  id,
  onBack,
  onDonate,
}: {
  id?: string;
  onBack: () => void;
  onDonate: (id: string) => void;
}) {
  const campaign = campaigns.find((item) => item.id === id) ?? campaigns[0];
  if (!campaign) {
    return (
      <Screen>
        <TopBar title="Campaign" onBack={onBack} />
        <Empty title="Campaign not found" />
      </Screen>
    );
  }
  const pct = Math.round((campaign.raised / campaign.goal) * 100);
  return (
    <Screen>
      <TopBar title="Campaign details" onBack={onBack} right={<Badge label={`${pct}% funded`} tone="success" />} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <View style={[st.detailArt, shadow]}>
          <Text style={{ fontSize: 74 }}>{campaign.emoji}</Text>
          <View style={st.detailCategory}>
            <Text style={st.detailCategoryText}>{campaign.category}</Text>
          </View>
        </View>

        <View style={{ gap: 4 }}>
          <Text style={font.h2}>{campaign.title}</Text>
          <Text style={font.small}>
            by {campaign.ngo} • {campaign.location}
          </Text>
        </View>

        <Card style={{ gap: S.md }}>
          <Progress value={campaign.raised} max={campaign.goal} height={10} />
          <View style={st.detailStats}>
            <View style={{ flex: 1 }}>
              <Text style={st.detailStatValue}>{formatINR(campaign.raised)}</Text>
              <Text style={st.detailStatLabel}>raised</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.detailStatValue}>{campaign.donors}</Text>
              <Text style={st.detailStatLabel}>donors</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.detailStatValue}>{campaign.daysLeft}</Text>
              <Text style={st.detailStatLabel}>days left</Text>
            </View>
          </View>
          <Text style={st.goalText}>
            Goal {formatINR(campaign.goal)} • {formatINR(campaign.goal - campaign.raised)} still needed
          </Text>
        </Card>

        <SectionHeader title="The story" />
        <Card>
          <Text style={font.body}>{campaign.story}</Text>
        </Card>

        <SectionHeader title="Proof and updates" />
        <Card style={{ paddingVertical: S.xs }}>
          {[
            ['📸', 'Photos from the field', 'Uploaded by the NGO team'],
            ['🧾', 'Vendor bills attached', 'Every purchase is receipted'],
            ['✍️', 'Delivery signatures', 'Collected from each recipient'],
          ].map(([icon, title, text]) => (
            <View key={title} style={st.proofRow}>
              <View style={st.proofIcon}>
                <Text style={{ fontSize: 17 }}>{icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.proofTitle}>{title}</Text>
                <Text style={st.proofText}>{text}</Text>
              </View>
              <Badge label="Verified" tone="success" />
            </View>
          ))}
        </Card>
      </Body>

      <View style={st.stickyBar}>
        <View style={{ flex: 1 }}>
          <Text style={st.stickyLabel}>Your contribution</Text>
          <Text style={st.stickyValue}>100% goes to this cause</Text>
        </View>
        <Button label="Donate" icon="♥" onPress={() => onDonate(campaign.id)} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

export function Donate({
  id,
  onBack,
  onDone,
}: {
  id?: string;
  onBack: () => void;
  onDone: () => void;
}) {
  const campaign = campaigns.find((item) => item.id === id) ?? campaigns[0];
  const [amount, setAmount] = useState(1000);
  const [custom, setCustom] = useState('');
  const [method, setMethod] = useState('UPI');
  const [success, setSuccess] = useState(false);
  const chosen = custom ? Number(custom) || 0 : amount;

  const pay = () => {
    if (chosen < 10) return;
    setSuccess(true);
  };

  return (
    <Screen>
      <TopBar title="Donate" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}>
          <View style={st.donateArt}>
            <Text style={{ fontSize: 30 }}>{campaign?.emoji ?? '❤️'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.donateTitle} numberOfLines={2}>
              {campaign?.title ?? 'LOHWS cause'}
            </Text>
            <Text style={st.proofText}>{campaign?.ngo ?? 'Verified NGO'}</Text>
          </View>
        </Card>

        <SectionHeader title="Choose amount" />
        <View style={st.amountGrid}>
          {[500, 1000, 2500, 5000].map((value) => {
            const on = !custom && amount === value;
            return (
              <Pressable
                key={value}
                onPress={() => {
                  setAmount(value);
                  setCustom('');
                }}
                style={({ pressed }) => [st.amountTile, on && st.amountTileOn, pressed && st.pressed]}
              >
                <Text style={[st.amountText, on && st.amountTextOn]}>{formatINR(value)}</Text>
              </Pressable>
            );
          })}
        </View>
        <Field
          label="Or enter another amount"
          placeholder="₹ Amount"
          keyboardType="number-pad"
          value={custom}
          onChangeText={(v) => setCustom(v.replace(/\D/g, '').slice(0, 6))}
        />

        <SectionHeader title="Payment method" />
        {[
          { key: 'UPI', icon: '📱', text: 'Google Pay, PhonePe, Paytm' },
          { key: 'Card', icon: '💳', text: 'Credit or debit card' },
          { key: 'Netbanking', icon: '🏦', text: 'All major banks' },
        ].map((item) => {
          const on = method === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setMethod(item.key)}
              style={({ pressed }) => [st.methodRow, on && st.methodRowOn, pressed && st.pressed]}
            >
              <Text style={{ fontSize: 20 }}>{item.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={st.methodTitle}>{item.key}</Text>
                <Text style={st.proofText}>{item.text}</Text>
              </View>
              <View style={[st.radio, on && st.radioOn]}>{on ? <View style={st.radioDot} /> : null}</View>
            </Pressable>
          );
        })}

        <Card style={{ gap: 6 }}>
          <View style={st.summaryRow}>
            <Text style={st.summaryLabel}>Donation</Text>
            <Text style={st.summaryValue}>{formatINR(chosen)}</Text>
          </View>
          <View style={st.summaryRow}>
            <Text style={st.summaryLabel}>Platform fee</Text>
            <Text style={st.summaryValue}>₹0</Text>
          </View>
          <View style={[st.summaryRow, st.totalRow]}>
            <Text style={st.totalLabel}>Total</Text>
            <Text style={st.totalValue}>{formatINR(chosen)}</Text>
          </View>
        </Card>
      </Body>

      <View style={st.stickyBar}>
        <Button label={`Pay ${formatINR(chosen)}`} icon="🔒" disabled={chosen < 10} onPress={pay} style={{ flex: 1 }} />
      </View>

      <Modal visible={success} transparent animationType="fade" onRequestClose={() => setSuccess(false)}>
        <View style={st.modalBackdrop}>
          <View style={[st.modalCard, shadow]}>
            <View style={st.successCircle}>
              <Text style={st.successCheck}>✓</Text>
            </View>
            <Text style={font.h2}>Thank you!</Text>
            <Text style={[font.small, { textAlign: 'center' }]}>
              Your donation of {formatINR(chosen)} to {campaign?.title ?? 'LOHWS'} is confirmed.
            </Text>
            <View style={st.receiptBox}>
              <Text style={st.receiptLabel}>Receipt ID</Text>
              <Text style={st.receiptValue}>SAMPLE-{Math.floor(1000 + Math.random() * 9000)}</Text>
            </View>
            <Button
              label="Done"
              onPress={() => {
                setSuccess(false);
                onDone();
              }}
              style={{ alignSelf: 'stretch' }}
            />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

export function History({
  onOpen,
  onPledge,
  onBankPay,
}: {
  onOpen?: (id: string) => void;
  onPledge?: () => void;
  onBankPay?: () => void;
}) {
  const total = donations.reduce((sum, item) => sum + item.amount, 0);
  return (
    <Screen>
      <TopBar title="My giving" subtitle={`${donations.length} donations • ${formatINR(total)} total`} />
      <Body>
        <Card style={{ gap: 4 }}>
          <Text style={st.receiptLabel}>Total given</Text>
          <Text style={st.historyTotal}>{formatINR(total)}</Text>
          <Text style={st.proofText}>All donations are eligible for 80G receipts. Tap a donation to open its receipt.</Text>
        </Card>

        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <Button label="Pledge goods" icon="📦" variant="ghost" onPress={onPledge} style={{ flex: 1, minHeight: 44 }} />
          <Button label="Bank / UPI" icon="🏦" variant="ghost" onPress={onBankPay} style={{ flex: 1, minHeight: 44 }} />
        </View>

        <SectionHeader title="Donation history" />
        {donations.map((item) => (
          <Card key={item.id} onPress={() => onOpen?.(item.id)} style={{ gap: S.sm }}>
            <View style={st.summaryRow}>
              <View style={{ flex: 1 }}>
                <Text style={st.historyTitle}>{item.campaign}</Text>
                <Text style={st.proofText}>
                  {item.date} • {item.method}
                </Text>
              </View>
              <Text style={st.historyAmount}>{formatINR(item.amount)}</Text>
            </View>
            <View style={st.summaryRow}>
              <Text style={st.txnId}>{item.id}</Text>
              <Badge label={item.status} tone="success" />
            </View>
          </Card>
        ))}
      </Body>
    </Screen>
  );
}

function CampaignRow({ campaign, onPress }: { campaign: Campaign; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ gap: S.sm }}>
      <View style={st.rowTop}>
        <View style={st.listArt}>
          <Text style={{ fontSize: 28 }}>{campaign.emoji}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={st.rowBadges}>
            <Badge label={campaign.category} tone="navy" />
            <Text style={st.daysLeft}>{campaign.daysLeft} days left</Text>
          </View>
          <Text style={st.listTitle} numberOfLines={2}>
            {campaign.title}
          </Text>
          <Text style={st.proofText}>
            {campaign.ngo} • {campaign.location}
          </Text>
        </View>
      </View>
      <Progress value={campaign.raised} max={campaign.goal} />
      <View style={st.summaryRow}>
        <Text style={st.listRaised}>
          {formatINR(campaign.raised)} <Text style={st.proofText}>of {formatINR(campaign.goal)}</Text>
        </Text>
        <Text style={st.donorCount}>{campaign.donors} donors</Text>
      </View>
    </Card>
  );
}

const st = StyleSheet.create({
  pressed: { opacity: 0.75 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: R.pill,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
  },
  chipOn: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: C.muted },
  chipTextOn: { color: C.white },
  rowTop: { flexDirection: 'row', gap: S.md, alignItems: 'flex-start' },
  listArt: {
    width: 66,
    height: 66,
    borderRadius: R.md,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBadges: { flexDirection: 'row', alignItems: 'center', gap: S.sm, justifyContent: 'space-between' },
  daysLeft: { fontSize: 10, fontWeight: '700', color: C.amberText },
  listTitle: { fontSize: 15, fontWeight: '800', color: C.ink, marginTop: 3, lineHeight: 20 },
  listRaised: { fontSize: 13, fontWeight: '800', color: C.primary },
  donorCount: { fontSize: 10, color: C.muted, fontWeight: '600' },
  detailArt: {
    height: 180,
    borderRadius: R.xl,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailCategory: {
    position: 'absolute',
    top: S.md,
    left: S.md,
    backgroundColor: C.primary,
    paddingHorizontal: S.md,
    paddingVertical: 5,
    borderRadius: R.pill,
  },
  detailCategoryText: { color: C.accent, fontSize: 10, fontWeight: '800' },
  detailStats: { flexDirection: 'row' },
  detailStatValue: { fontSize: 18, fontWeight: '800', color: C.ink },
  detailStatLabel: { fontSize: 11, color: C.muted },
  goalText: { fontSize: 11, color: C.muted },
  proofRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: S.sm },
  proofIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proofTitle: { fontSize: 13, fontWeight: '700', color: C.ink },
  proofText: { ...font.small, fontSize: 11, marginTop: 1 },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    backgroundColor: C.card,
    paddingHorizontal: S.lg,
    paddingTop: S.md,
    paddingBottom: S.xl,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  stickyLabel: { fontSize: 10, color: C.muted, fontWeight: '600' },
  stickyValue: { fontSize: 12, fontWeight: '700', color: C.primary },
  donateArt: {
    width: 56,
    height: 56,
    borderRadius: R.md,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donateTitle: { fontSize: 14, fontWeight: '800', color: C.ink },
  amountGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  amountTile: {
    width: '48%',
    paddingVertical: S.lg,
    borderRadius: R.md,
    borderWidth: 1.5,
    borderColor: C.line,
    backgroundColor: C.card,
    alignItems: 'center',
  },
  amountTileOn: { backgroundColor: C.primary, borderColor: C.primary },
  amountText: { fontSize: 17, fontWeight: '800', color: C.ink },
  amountTextOn: { color: C.white },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    padding: S.md,
    borderRadius: R.md,
    borderWidth: 1.5,
    borderColor: C.line,
    backgroundColor: C.card,
  },
  methodRowOn: { borderColor: C.primary, backgroundColor: '#F3F6FC' },
  methodTitle: { fontSize: 14, fontWeight: '700', color: C.ink },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: C.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.primary },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 13, color: C.muted },
  summaryValue: { fontSize: 13, fontWeight: '700', color: C.ink },
  totalRow: { borderTopWidth: 1, borderTopColor: C.line, paddingTop: S.sm, marginTop: 2 },
  totalLabel: { fontSize: 15, fontWeight: '800', color: C.ink },
  totalValue: { fontSize: 18, fontWeight: '900', color: C.primary },
  modalBackdrop: {
    flex: 1,
    backgroundColor: '#14213F99',
    alignItems: 'center',
    justifyContent: 'center',
    padding: S.xl,
  },
  modalCard: {
    backgroundColor: C.card,
    borderRadius: R.xl,
    padding: S.xl,
    alignItems: 'center',
    gap: S.md,
    width: '100%',
  },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E3F5EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCheck: { fontSize: 34, color: C.success, fontWeight: '900' },
  receiptBox: {
    alignSelf: 'stretch',
    backgroundColor: C.soft,
    borderRadius: R.md,
    padding: S.md,
    alignItems: 'center',
  },
  receiptLabel: { fontSize: 10, color: C.muted, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  receiptValue: { fontSize: 16, fontWeight: '800', color: C.primary, marginTop: 2 },
  historyTotal: { fontSize: 30, fontWeight: '900', color: C.primary, letterSpacing: -0.5 },
  historyTitle: { fontSize: 13, fontWeight: '700', color: C.ink },
  historyAmount: { fontSize: 16, fontWeight: '800', color: C.primary },
  txnId: { fontSize: 10, color: C.muted, fontWeight: '600' },
});
