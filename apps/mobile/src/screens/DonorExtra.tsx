import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Body,
  Button,
  Card,
  Divider,
  Field,
  HeroCard,
  ListRow,
  Progress,
  Screen,
  SectionHeader,
  TopBar,
} from '../components';
import {
  bankAccount,
  campaigns,
  donations,
  formatINR,
  impactUpdates,
  nearbyNgos,
  stories,
} from '../data';
import { C, R, S, font } from '../theme';

export function Receipt({
  id,
  onBack,
  onClose,
}: {
  id?: string;
  onBack: () => void;
  onClose: () => void;
}) {
  const item = donations.find((d) => d.id === id) ?? donations[0];
  if (!item) {
    return (
      <Screen>
        <TopBar title="Receipt" onBack={onBack} />
        <Body>
          <Text style={font.small}>No donation found.</Text>
        </Body>
      </Screen>
    );
  }
  return (
    <Screen>
      <TopBar title="Donation receipt" subtitle="80G tax exemption" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ backgroundColor: C.primary, borderColor: C.primary, gap: S.sm }}>
          <View style={st.rowBetween}>
            <Text style={st.receiptBrand}>LOHWS</Text>
            <Badge label="80G" tone="success" />
          </View>
          <Text style={st.receiptAmount}>{formatINR(item.amount)}</Text>
          <Text style={st.receiptSub}>Donation received with thanks</Text>
        </Card>

        <Card style={{ gap: S.sm }}>
          <ReceiptRow label="Receipt number" value={item.id} />
          <Divider />
          <ReceiptRow label="Donor" value="Rahul Sharma" />
          <Divider />
          <ReceiptRow label="Campaign" value={item.campaign} />
          <Divider />
          <ReceiptRow label="Date" value={item.date} />
          <Divider />
          <ReceiptRow label="Payment method" value={item.method} />
          <Divider />
          <ReceiptRow label="Status" value={item.status} />
        </Card>

        <Card style={{ gap: S.xs }}>
          <Text style={st.sectionLabel}>Tax details</Text>
          <Text style={st.bodyText}>
            Light of Human Welfare Society{'\n'}80G registration: 80G/2021/0457{'\n'}PAN: AAATL1234F{'\n'}Napier Town,
            Jabalpur, MP 482002
          </Text>
        </Card>

        <Card style={{ backgroundColor: C.soft, borderColor: C.accent, gap: 4 }}>
          <Text style={st.title}>Your impact</Text>
          <Text style={st.bodyText}>
            This donation helped provide essentials to families in Jabalpur. Photos and delivery proof are available in
            Impact updates.
          </Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button
          label="Share"
          icon="↗"
          variant="ghost"
          onPress={() => Alert.alert('Receipt', 'Sharing will be available once the backend is connected.')}
          style={{ flex: 1 }}
        />
        <Button label="Done" icon="✓" onPress={onClose} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={st.receiptRow}>
      <Text style={st.receiptLabel}>{label}</Text>
      <Text style={st.receiptValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

export function Impact({ onBack, onOpenCampaign }: { onBack: () => void; onOpenCampaign: (id: string) => void }) {
  return (
    <Screen>
      <TopBar title="Impact updates" subtitle="Proof from the field" onBack={onBack} />
      <Body>
        <HeroCard>
          <Text style={st.heroKicker}>YOUR GIVING AT WORK</Text>
          <Text style={st.heroTitle}>312 blankets. 80 school kits. One water filter.</Text>
          <Text style={st.heroText}>Every update below is backed by field photos and recipient signatures.</Text>
        </HeroCard>

        {impactUpdates.map((update) => (
          <Card key={update.title} style={{ gap: S.sm }}>
            <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}>
              <View style={st.iconBubble}>
                <Text style={{ fontSize: 24 }}>{update.emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.title}>{update.title}</Text>
                <Text style={st.meta}>{update.place} • {update.time}</Text>
              </View>
              <Badge label="Verified" tone="success" />
            </View>
          </Card>
        ))}

        <SectionHeader title="Campaign progress" />
        {campaigns.map((campaign) => (
          <Card key={campaign.id} onPress={() => onOpenCampaign(campaign.id)} style={{ gap: S.sm }}>
            <View style={st.rowBetween}>
              <Text style={st.title}>{campaign.title}</Text>
              <Text style={{ fontSize: 20 }}>{campaign.emoji}</Text>
            </View>
            <Progress value={campaign.raised} max={campaign.goal} />
            <View style={st.rowBetween}>
              <Text style={st.meta}>{formatINR(campaign.raised)} raised</Text>
              <Text style={st.meta}>{Math.round((campaign.raised / campaign.goal) * 100)}%</Text>
            </View>
          </Card>
        ))}

        <SectionHeader title="Stories" />
        {stories.slice(0, 3).map((story) => (
          <Card key={story.id} style={{ gap: S.xs }}>
            <Text style={st.title}>{story.emoji} {story.title}</Text>
            <Text style={st.bodyText}>{story.excerpt}</Text>
          </Card>
        ))}
      </Body>
    </Screen>
  );
}

export function Recipients({
  onBack,
  onDonate,
}: {
  onBack: () => void;
  onDonate: (campaignId: string) => void;
}) {
  return (
    <Screen>
      <TopBar title="Who you can donate to" subtitle="Verified NGOs near Jabalpur" onBack={onBack} />
      <Body>
        <Text style={font.small}>
          Every organisation below is vetted by the LOHWS team. Choose an active cause to contribute.
        </Text>
        {nearbyNgos.map((ngo) => {
          const cause = campaigns.find((c) => c.ngo === ngo.name);
          return (
            <Card key={ngo.name} style={{ gap: S.sm }}>
              <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}>
                <View style={st.iconBubble}>
                  <Text style={{ fontSize: 22 }}>🏛️</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.title}>{ngo.name}</Text>
                  <Text style={st.meta}>{ngo.area} • {ngo.distance} away</Text>
                </View>
                {ngo.verified ? <Badge label="Verified" tone="success" /> : null}
              </View>
              {cause ? (
                <>
                  <Text style={st.bodyText}>{cause.summary}</Text>
                  <Progress value={cause.raised} max={cause.goal} />
                  <View style={st.rowBetween}>
                    <Text style={st.meta}>{formatINR(cause.raised)} of {formatINR(cause.goal)}</Text>
                    <Button label="Donate" onPress={() => onDonate(cause.id)} style={{ minHeight: 40, paddingHorizontal: S.lg }} />
                  </View>
                </>
              ) : (
                <Text style={st.meta}>No active campaign right now.</Text>
              )}
            </Card>
          );
        })}
      </Body>
    </Screen>
  );
}

const PLEDGE_ITEMS = ['Blankets', 'School kits', 'Ration kits', 'Warm clothes', 'Medicines', 'Other'];

export function Pledge({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [item, setItem] = useState('');
  const [qty, setQty] = useState('10');
  const [address, setAddress] = useState('');
  const [done, setDone] = useState(false);

  const submit = () => {
    if (!item || Number(qty) < 1 || address.trim().length < 3) return;
    setDone(true);
  };

  return (
    <Screen>
      <TopBar title="Pledge goods" subtitle="Give items instead of money" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: S.sm }}>
          <Text style={st.title}>How pledging works</Text>
          <Text style={st.bodyText}>
            Choose what you want to give, tell us the quantity and pickup address. Our field team collects the items,
            records them in the warehouse and sends you proof of delivery.
          </Text>
        </Card>

        <SectionHeader title="What are you giving?" />
        <View style={st.chipWrap}>
          {PLEDGE_ITEMS.map((option) => {
            const on = item === option;
            return (
              <Pressable
                key={option}
                onPress={() => setItem(option)}
                style={({ pressed }) => [st.chip, on && st.chipOn, pressed && st.pressed]}
              >
                <Text style={[st.chipText, on && st.chipTextOn]}>{option}</Text>
              </Pressable>
            );
          })}
        </View>

        <Field
          label="Quantity"
          placeholder="10"
          keyboardType="number-pad"
          value={qty}
          onChangeText={(v) => setQty(v.replace(/\D/g, '').slice(0, 4))}
        />
        <Field
          label="Pickup address"
          placeholder="Where should we collect the items?"
          value={address}
          onChangeText={setAddress}
          multiline
          style={{ minHeight: 90 }}
        />

        {done ? (
          <Card style={{ backgroundColor: '#E3F5EF', borderColor: '#B8E6D9', gap: 4 }}>
            <Text style={[st.title, { color: C.success }]}>Pledge confirmed ✓</Text>
            <Text style={st.bodyText}>
              We will call you to schedule a pickup. Thank you for giving {qty} {item.toLowerCase() || 'items'}.
            </Text>
          </Card>
        ) : null}
      </Body>
      <View style={st.stickyBar}>
        <Button
          label={done ? 'Back to giving' : 'Confirm pledge'}
          icon="✓"
          disabled={!done && (!item || Number(qty) < 1 || address.trim().length < 3)}
          onPress={() => (done ? onDone() : submit())}
          style={{ flex: 1 }}
        />
      </View>
    </Screen>
  );
}

export function BankPay({
  onBack,
  onDone,
  initial = 'bank',
}: {
  onBack: () => void;
  onDone: () => void;
  initial?: 'bank' | 'upi' | 'card';
}) {
  const [method, setMethod] = useState<'bank' | 'upi' | 'card'>(initial);
  const [cardNo, setCardNo] = useState('4111 1111 1111 1111');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('');
  return (
    <Screen>
      <TopBar title={method === 'card' ? 'Card payment' : 'Bank transfer'} subtitle="Direct to LOHWS account" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <View style={st.segment}>
          {[
            { key: 'bank' as const, label: 'Bank' },
            { key: 'upi' as const, label: 'UPI' },
            { key: 'card' as const, label: 'Card' },
          ].map((tab) => {
            const on = method === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setMethod(tab.key)}
                style={[st.segmentItem, on && st.segmentItemOn]}
              >
                <Text style={[st.segmentText, on && st.segmentTextOn]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {method === 'card' ? (
          <Card style={{ gap: S.md }}>
            <Field
              label="Card number"
              keyboardType="number-pad"
              value={cardNo}
              onChangeText={(v) => setCardNo(v.replace(/[^\d ]/g, '').slice(0, 19))}
            />
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              <View style={{ flex: 1 }}>
                <Field label="Expiry" placeholder="MM/YY" value={expiry} onChangeText={setExpiry} />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label="CVV"
                  placeholder="123"
                  keyboardType="number-pad"
                  secureTextEntry
                  maxLength={3}
                  value={cvv}
                  onChangeText={(v) => setCvv(v.replace(/\D/g, ''))}
                />
              </View>
            </View>
            <Text style={st.meta}>Demo only — no real card is charged. Use any 16 digits.</Text>
          </Card>
        ) : (
          <Card style={{ gap: S.md }}>
            {method === 'bank' ? (
              <>
                <BankRow label="Account name" value={bankAccount.accountName} />
                <Divider />
                <BankRow label="Bank" value={`${bankAccount.bank}, ${bankAccount.branch}`} />
                <Divider />
                <BankRow label="Account number" value={bankAccount.accountNo} />
                <Divider />
                <BankRow label="IFSC" value={bankAccount.ifsc} />
              </>
            ) : (
              <>
                <BankRow label="UPI ID" value={bankAccount.upi} />
                <Divider />
                <BankRow label="Name" value={bankAccount.accountName} />
              </>
            )}
          </Card>
        )}

        <Card style={{ backgroundColor: C.soft, borderColor: C.accent, gap: 4 }}>
          <Text style={st.title}>Important</Text>
          <Text style={st.bodyText}>{bankAccount.note}</Text>
        </Card>

        <Card style={{ gap: S.sm }}>
          <Text style={st.title}>After you transfer</Text>
          <Text style={st.bodyText}>
            Tap the button below and we will match your transfer, send you an 80G receipt and add the donation to My
            giving. In the demo this creates a sample record.
          </Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button
          label={method === 'bank' ? 'I have transferred' : method === 'upi' ? 'I have paid via UPI' : 'Pay securely'}
          icon="✓"
          disabled={method === 'card' && (cardNo.replace(/\D/g, '').length < 16 || cvv.length < 3)}
          onPress={onDone}
          style={{ flex: 1 }}
        />
      </View>
    </Screen>
  );
}

function BankRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={st.receiptRow}>
      <Text style={st.receiptLabel}>{label}</Text>
      <Text style={st.receiptValue}>{value}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  pressed: { opacity: 0.75 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.md },
  title: { fontSize: 15, fontWeight: '700', color: C.ink },
  meta: { ...font.small, fontSize: 11, marginTop: 1 },
  bodyText: { ...font.small, fontSize: 13, lineHeight: 19 },
  sectionLabel: { ...font.small, fontSize: 10, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase' },
  iconBubble: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptBrand: { color: C.accent, fontSize: 18, fontWeight: '900', letterSpacing: 2 },
  receiptAmount: { color: C.white, fontSize: 36, fontWeight: '900', letterSpacing: -0.8 },
  receiptSub: { color: '#CBD6EF', fontSize: 12 },
  receiptRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: S.md },
  receiptLabel: { ...font.small, fontSize: 12, color: C.muted, flexShrink: 0 },
  receiptValue: { ...font.body, fontSize: 13, fontWeight: '700', color: C.ink, flex: 1, textAlign: 'right' },
  heroKicker: { color: C.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.3 },
  heroTitle: { color: C.white, fontSize: 22, fontWeight: '800', lineHeight: 28, marginTop: 4 },
  heroText: { color: '#CBD6EF', fontSize: 13, lineHeight: 20, marginTop: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: R.pill,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
  },
  chipOn: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: C.muted },
  chipTextOn: { color: C.white },
  segment: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderRadius: R.md,
    padding: 4,
    borderWidth: 1,
    borderColor: C.line,
    gap: 4,
  },
  segmentItem: { flex: 1, paddingVertical: 9, borderRadius: R.sm, alignItems: 'center' },
  segmentItemOn: { backgroundColor: C.primary },
  segmentText: { fontSize: 13, fontWeight: '700', color: C.muted },
  segmentTextOn: { color: C.white },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: S.sm,
    backgroundColor: C.card,
    paddingHorizontal: S.lg,
    paddingTop: S.md,
    paddingBottom: S.xl,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
});
