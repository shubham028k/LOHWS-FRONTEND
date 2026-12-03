import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, Field, Progress, Screen, SectionHeader, TopBar } from '../components';
import { HelpRequest, formatINR, requests } from '../data';
import { C, R, S, font, shadow } from '../theme';

export function Requests({ onNew, onOpen, onFundraiser }: { onNew: () => void; onOpen: (id: string) => void; onFundraiser: () => void }) {
  return (
    <Screen>
      <TopBar title="My requests" subtitle="Track every request end to end" />
      <Body>
        <Button label="Create a new request" icon="＋" onPress={onNew} />
        <SectionHeader title="Your requests" />
        {requests.map((request) => (
          <RequestCard key={request.id} request={request} onPress={() => onOpen(request.id)} />
        ))}
        <SectionHeader title="Fundraising" />
        <Card style={{ gap: S.sm }}>
          <Text style={st.infoTitle}>Start a fundraiser</Text>
          <Text style={font.small}>
            Raise support for a medical emergency, education or a community need. Our team reviews every fundraiser
            before it goes live.
          </Text>
          <Button label="Create fundraiser" icon="📣" variant="ghost" onPress={onFundraiser} style={{ minHeight: 44 }} />
        </Card>
        <Card style={{ gap: S.sm }}>
          <Text style={st.infoTitle}>How it works</Text>
          <Text style={font.small}>
            1. Submit what you need.{'\n'}2. Upload proof for verification.{'\n'}3. A verified NGO accepts your
            request.{'\n'}4. Track the visit and confirm delivery with a signature.
          </Text>
        </Card>
      </Body>
    </Screen>
  );
}

function RequestCard({ request, onPress }: { request: HelpRequest; onPress: () => void }) {
  const stages = ['Submitted', 'Assigned', 'Delivered'];
  const activeIndex = request.status === 'Delivered' ? 2 : request.status === 'Assigned' ? 1 : 0;
  return (
    <Card onPress={onPress} style={{ gap: S.sm }}>
      <View style={st.rowBetween}>
        <Badge label={request.status} tone={request.status === 'Delivered' ? 'success' : 'warn'} />
        <Text style={st.id}>{request.id}</Text>
      </View>
      <Text style={st.requestTitle}>{request.items}</Text>
      <Text style={st.meta}>
        {request.type} • {request.area} • {request.date}
      </Text>
      <View style={st.stageRow}>
        {stages.map((stage, index) => {
          const done = index <= activeIndex;
          return (
            <View key={stage} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <View style={[st.dot, done && st.dotOn]}>
                <Text style={[st.dotText, done && { color: C.white }]}>{done ? '✓' : index + 1}</Text>
              </View>
              <Text style={[st.stageLabel, done && { color: C.primary }]}>{stage}</Text>
            </View>
          );
        })}
      </View>
      <View style={st.rowBetween}>
        <Text style={st.ngo}>Handled by {request.ngo}</Text>
        <Text style={st.trackLink}>Track ›</Text>
      </View>
    </Card>
  );
}

const TYPES = ['Food and nutrition', 'Education support', 'Health', 'Shelter', 'Clothes', 'Other'];
const AREAS = ['Adhartal', 'Garha', 'Ranjhi', 'Katni'];
const PROOFS = ['Ration card', 'Aadhaar card', 'Photo of home', 'Medical paper', 'School fee slip'];
const ROUTES = [
  { key: 'Home delivery', text: 'NGO visits your home and hands over the kit.', icon: '🚚' },
  { key: 'NGO field visit', text: 'A field officer visits to verify before delivery.', icon: '🧾' },
  { key: 'Pick up from centre', text: 'Collect from the nearest NGO centre with your ID.', icon: '🏛️' },
];

export function NewRequest({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [type, setType] = useState('');
  const [area, setArea] = useState('');
  const [items, setItems] = useState('');
  const [story, setStory] = useState('');
  const [people, setPeople] = useState('1');
  const [proofs, setProofs] = useState<string[]>([]);
  const [route, setRoute] = useState('Home delivery');
  const [success, setSuccess] = useState(false);

  const canNext =
    step === 0
      ? Boolean(type)
      : step === 1
        ? area.trim().length > 1
        : step === 2
          ? items.trim().length > 2
          : step === 3
            ? proofs.length > 0
            : true;

  const next = () => {
    if (step < 5) {
      setStep(step + 1);
    } else {
      setSuccess(true);
    }
  };

  return (
    <Screen>
      <TopBar title="New request" subtitle={`Step ${step + 1} of 6`} onBack={step === 0 ? onBack : () => setStep(step - 1)} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <View style={st.progressRow}>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <View key={index} style={[st.progressSeg, index <= step && st.progressSegOn]} />
          ))}
        </View>

        {step === 0 ? (
          <>
            <Text style={font.h2}>What kind of help?</Text>
            <Text style={font.small}>Choose the category that fits best.</Text>
            <View style={st.optionWrap}>
              {TYPES.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setType(item)}
                  style={({ pressed }) => [st.option, type === item && st.optionOn, pressed && st.pressed]}
                >
                  <Text style={[st.optionText, type === item && st.optionTextOn]}>{item}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Text style={font.h2}>Where do you live?</Text>
            <Text style={font.small}>Nearest verified NGO will be assigned.</Text>
            <Field label="Area or locality" placeholder="e.g. Adhartal, Jabalpur" value={area} onChangeText={setArea} />
            <View style={st.optionWrap}>
              {AREAS.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setArea(item)}
                  style={({ pressed }) => [st.chip, area === item && st.chipOn, pressed && st.pressed]}
                >
                  <Text style={[st.chipText, area === item && st.chipTextOn]}>{item}</Text>
                </Pressable>
              ))}
            </View>
            <Field
              label="How many people need support?"
              placeholder="1"
              keyboardType="number-pad"
              value={people}
              onChangeText={(v) => setPeople(v.replace(/\D/g, '').slice(0, 2))}
            />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text style={font.h2}>What do you need?</Text>
            <Text style={font.small}>Be specific so the NGO can prepare the right kit.</Text>
            <Field
              label="Items needed"
              placeholder="e.g. One month ration kit for 4 people"
              value={items}
              onChangeText={setItems}
            />
            <Field
              label="Tell us your story (optional)"
              placeholder="Anything the NGO team should know"
              value={story}
              onChangeText={setStory}
              multiline
              numberOfLines={4}
              style={{ minHeight: 110 }}
            />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Text style={font.h2}>Add proof</Text>
            <Text style={font.small}>
              Attach at least one document so the NGO can verify quickly. Nothing is uploaded in this demo.
            </Text>
            <View style={st.optionWrap}>
              {PROOFS.map((item) => {
                const on = proofs.includes(item);
                return (
                  <Pressable
                    key={item}
                    onPress={() => setProofs((prev) => (on ? prev.filter((x) => x !== item) : [...prev, item]))}
                    style={({ pressed }) => [st.proofTile, on && st.proofTileOn, pressed && st.pressed]}
                  >
                    <Text style={[st.proofIcon, on && { color: C.success }]}>{on ? '✓' : '＋'}</Text>
                    <Text style={[st.proofLabel, on && { color: C.primary }]}>{item}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[font.small, { textAlign: 'center' }]}>
              {proofs.length ? `${proofs.length} proof selected` : 'Select at least one proof to continue'}
            </Text>
          </>
        ) : null}

        {step === 4 ? (
          <>
            <Text style={font.h2}>Choose delivery route</Text>
            <Text style={font.small}>Pick what works best for your family.</Text>
            {ROUTES.map((item) => {
              const on = route === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setRoute(item.key)}
                  style={({ pressed }) => [st.route, on && st.routeOn, pressed && st.pressed]}
                >
                  <Text style={{ fontSize: 22 }}>{item.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[st.routeTitle, on && { color: C.primary }]}>{item.key}</Text>
                    <Text style={st.meta}>{item.text}</Text>
                  </View>
                  <View style={[st.radio, on && st.radioOn]}>{on ? <View style={st.radioDot} /> : null}</View>
                </Pressable>
              );
            })}
          </>
        ) : null}

        {step === 5 ? (
          <>
            <Text style={font.h2}>Review your request</Text>
            <Card style={{ gap: S.sm }}>
              <ReviewRow label="Type" value={type || '—'} />
              <ReviewRow label="Area" value={area || '—'} />
              <ReviewRow label="People" value={people} />
              <ReviewRow label="Items" value={items || '—'} />
              <ReviewRow label="Route" value={route} />
              <ReviewRow label="Proof" value={proofs.join(', ') || '—'} />
              {story ? <ReviewRow label="Story" value={story} /> : null}
            </Card>
            <Text style={[font.small, { textAlign: 'center' }]}>
              By submitting, you agree to a field visit for verification. Your details stay private.
            </Text>
          </>
        ) : null}
      </Body>

      <View style={st.stickyBar}>
        {step > 0 ? <Button label="Back" variant="ghost" onPress={() => setStep(step - 1)} style={{ flex: 1 }} /> : null}
        <Button
          label={step === 5 ? 'Submit request' : 'Continue'}
          icon={step === 5 ? '✓' : '→'}
          disabled={!canNext}
          onPress={next}
          style={{ flex: 1.4 }}
        />
      </View>

      <Modal visible={success} transparent animationType="fade" onRequestClose={() => setSuccess(false)}>
        <View style={st.backdrop}>
          <View style={[st.modalCard, shadow]}>
            <View style={st.successCircle}>
              <Text style={st.successCheck}>✓</Text>
            </View>
            <Text style={font.h2}>Request submitted</Text>
            <Text style={[font.small, { textAlign: 'center' }]}>
              Your request is now with verified NGOs near {area || 'you'}. You can track it from My requests.
            </Text>
            <View style={st.receiptBox}>
              <Text style={st.receiptLabel}>Request ID</Text>
              <Text style={st.receiptValue}>LOHWS-REQ-2026-{Math.floor(850 + Math.random() * 99)}</Text>
            </View>
            <Button
              label="View my requests"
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

export function Track({ id, onBack, onSign }: { id?: string; onBack: () => void; onSign: (id: string) => void }) {
  const request = requests.find((item) => item.id === id) ?? requests[0];
  const delivered = request?.status === 'Delivered';
  const steps = [
    { label: 'Request submitted', text: request?.date ?? '', done: true },
    { label: 'Details verified', text: 'Identity and area confirmed', done: true },
    { label: 'NGO assigned', text: request?.ngo ?? '', done: true },
    { label: 'Out for delivery', text: delivered ? 'Delivered' : 'Field team on the way', done: delivered },
    { label: delivered ? 'Delivered and signed' : 'Awaiting delivery', text: delivered ? 'Proof uploaded' : 'Expected in 2–3 days', done: delivered },
  ];

  return (
    <Screen>
      <TopBar title="Track request" subtitle={request?.id ?? 'Request'} onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: S.sm }}>
          <View style={st.rowBetween}>
            <Badge label={request?.status ?? 'In review'} tone={delivered ? 'success' : 'warn'} />
            <Text style={st.meta}>{request?.date ?? ''}</Text>
          </View>
          <Text style={st.requestTitle}>{request?.items ?? 'Request'}</Text>
          <Text style={st.meta}>
            {request?.type ?? ''} • {request?.area ?? ''}
          </Text>
          <Progress value={delivered ? 100 : 60} max={100} />
        </Card>

        <SectionHeader title="Timeline" />
        <Card style={{ gap: S.md }}>
          {steps.map((step, index) => (
            <View key={step.label} style={st.timelineRow}>
              <View style={{ alignItems: 'center' }}>
                <View style={[st.dot, step.done && st.dotOn]}>
                  <Text style={[st.dotText, step.done && { color: C.white }]}>{step.done ? '✓' : index + 1}</Text>
                </View>
                {index < steps.length - 1 ? <View style={[st.line, step.done && st.lineOn]} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: S.md }}>
                <Text style={st.timelineTitle}>{step.label}</Text>
                <Text style={st.meta}>{step.text}</Text>
              </View>
            </View>
          ))}
        </Card>

        <SectionHeader title="Assigned NGO" />
        <Card style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}>
          <View style={st.ngoIcon}>
            <Text style={{ fontSize: 22 }}>🏛️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.infoTitle}>{request?.ngo ?? 'NGO'}</Text>
            <Text style={st.meta}>Verified partner • Adhartal, Jabalpur</Text>
          </View>
          <Badge label="Verified" tone="success" />
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button
          label={delivered ? 'View delivery proof' : 'Confirm receipt'}
          icon={delivered ? '📸' : '✍️'}
          variant={delivered ? 'ghost' : 'primary'}
          onPress={() => onSign(request?.id ?? '')}
          style={{ flex: 1 }}
        />
      </View>
    </Screen>
  );
}

export function ConfirmReceipt({ id, onBack, onDone }: { id?: string; onBack: () => void; onDone: () => void }) {
  const request = requests.find((item) => item.id === id) ?? requests[0];
  const [name, setName] = useState('');
  const [signature, setSignature] = useState(false);
  const [otp, setOtp] = useState('');

  const canConfirm = signature && name.trim().length > 1 && otp.length === 4;

  return (
    <Screen>
      <TopBar title="Confirm receipt" subtitle={request?.id ?? 'Request'} onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: S.sm }}>
          <Text style={st.infoTitle}>{request?.items ?? 'Delivery'}</Text>
          <Text style={st.meta}>
            {request?.area ?? ''} • Delivered by {request?.ngo ?? 'NGO'}
          </Text>
        </Card>

        <Text style={font.h3}>Sign to confirm</Text>
        <Pressable
          onPress={() => setSignature(true)}
          style={[st.signPad, signature && st.signPadOn]}
        >
          {signature ? (
            <Text style={st.signatureText}>Sunita Yadav</Text>
          ) : (
            <>
              <Text style={{ fontSize: 26 }}>✍️</Text>
              <Text style={st.meta}>Tap to add your signature</Text>
            </>
          )}
        </Pressable>
        <Text style={[font.small, { textAlign: 'center' }]}>
          {signature ? 'Signature captured' : 'Recipient signature is required for proof of delivery.'}
        </Text>

        <Field label="Recipient name" placeholder="Full name" value={name} onChangeText={setName} />
        <Field
          label="Delivery OTP (demo: 1234)"
          placeholder="4-digit code"
          keyboardType="number-pad"
          maxLength={4}
          value={otp}
          onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 4))}
        />
        <Pressable onPress={() => setOtp('1234')} hitSlop={8}>
          <Text style={st.link}>Use demo OTP 1234</Text>
        </Pressable>
      </Body>
      <View style={st.stickyBar}>
        <Button label="Confirm delivery" icon="✓" disabled={!canConfirm} onPress={onDone} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

export function Fundraiser({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [title, setTitle] = useState('');
  const [goal, setGoal] = useState('');
  const [story, setStory] = useState('');
  const canSubmit = title.trim().length > 3 && Number(goal) >= 1000 && story.trim().length > 10;

  return (
    <Screen>
      <TopBar title="Fundraiser" subtitle="Raise support for a cause" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ backgroundColor: C.soft, borderColor: C.accent, gap: 4 }}>
          <Text style={st.infoTitle}>Before you start</Text>
          <Text style={font.small}>
            Fundraisers are reviewed by the LOHWS team within 24 hours. You will need a photo, a clear story and proof
            of the need.
          </Text>
        </Card>
        <Field label="Fundraiser title" placeholder="e.g. Help my father's dialysis" value={title} onChangeText={setTitle} />
        <Field
          label="Goal amount (₹)"
          placeholder="50000"
          keyboardType="number-pad"
          value={goal}
          onChangeText={(v) => setGoal(v.replace(/\D/g, '').slice(0, 7))}
        />
        <Field
          label="Your story"
          placeholder="Explain the need, who it helps and how funds will be used"
          value={story}
          onChangeText={setStory}
          multiline
          style={{ minHeight: 130 }}
        />
        <Card style={{ gap: 4 }}>
          <Text style={st.meta}>Goal preview</Text>
          <Text style={st.goalPreview}>{goal ? formatINR(Number(goal)) : '₹0'}</Text>
          <Text style={st.meta}>0% raised • review pending</Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button label="Submit for review" icon="✓" disabled={!canSubmit} onPress={onDone} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

export function FundraiserStatus({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="Fundraiser status" subtitle="Under review" onBack={onBack} />
      <Body>
        <Card style={{ alignItems: 'center', gap: S.sm }}>
          <View style={st.pendingCircle}>
            <Text style={{ fontSize: 30 }}>⏳</Text>
          </View>
          <Text style={font.h2}>Review in progress</Text>
          <Text style={[font.small, { textAlign: 'center' }]}>
            Our team is checking your fundraiser. Most reviews finish within 24 hours.
          </Text>
        </Card>
        <SectionHeader title="Checklist" />
        <Card style={{ gap: S.md }}>
          {[
            ['Story received', true],
            ['Proof attached', true],
            ['Team review', false],
            ['Live for donations', false],
          ].map(([label, done]) => (
            <View key={String(label)} style={st.checkRow}>
              <View style={[st.check, done && st.checkOn]}>
                <Text style={[st.checkText, done && { color: C.white }]}>{done ? '✓' : ''}</Text>
              </View>
              <Text style={st.checkLabel}>{label}</Text>
              {done ? <Badge label="Done" tone="success" /> : <Badge label="Pending" tone="warn" />}
            </View>
          ))}
        </Card>
        <Text style={[font.small, { textAlign: 'center' }]}>
          We will notify you as soon as the fundraiser is live.
        </Text>
      </Body>
    </Screen>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={st.reviewRow}>
      <Text style={st.reviewLabel}>{label}</Text>
      <Text style={st.reviewValue}>{value}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  pressed: { opacity: 0.75 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.sm },
  id: { fontSize: 10, color: C.muted, fontWeight: '600' },
  requestTitle: { fontSize: 16, fontWeight: '800', color: C.ink },
  meta: { ...font.small },
  stageRow: { flexDirection: 'row', marginTop: S.sm },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F1E7D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotOn: { backgroundColor: C.primary },
  dotText: { fontSize: 11, fontWeight: '800', color: C.muted },
  stageLabel: { fontSize: 10, fontWeight: '600', color: C.muted },
  ngo: { fontSize: 11, color: C.secondary, fontWeight: '600' },
  trackLink: { fontSize: 11, fontWeight: '700', color: C.primary },
  infoTitle: { fontSize: 14, fontWeight: '800', color: C.ink },
  progressRow: { flexDirection: 'row', gap: 5 },
  progressSeg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#EADCC6' },
  progressSegOn: { backgroundColor: C.primary },
  optionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  option: {
    width: '48%',
    padding: S.md,
    borderRadius: R.md,
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderColor: C.line,
  },
  optionOn: { backgroundColor: C.primary, borderColor: C.primary },
  optionText: { fontSize: 13, fontWeight: '700', color: C.ink },
  optionTextOn: { color: C.white },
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
  proofTile: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    padding: S.md,
    borderRadius: R.md,
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderColor: C.line,
  },
  proofTileOn: { borderColor: C.success, backgroundColor: '#F1FAF7' },
  proofIcon: { fontSize: 16, fontWeight: '900', color: C.muted },
  proofLabel: { fontSize: 12, fontWeight: '700', color: C.ink, flex: 1 },
  route: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    padding: S.md,
    borderRadius: R.md,
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderColor: C.line,
  },
  routeOn: { borderColor: C.primary, backgroundColor: '#F3F6FC' },
  routeTitle: { fontSize: 14, fontWeight: '800', color: C.ink },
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
  reviewRow: { flexDirection: 'row', gap: S.md, justifyContent: 'space-between' },
  reviewLabel: { fontSize: 12, color: C.muted, fontWeight: '600', width: 70 },
  reviewValue: { fontSize: 13, fontWeight: '700', color: C.ink, flex: 1, textAlign: 'right' },
  backdrop: {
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
  receiptValue: { fontSize: 15, fontWeight: '800', color: C.primary, marginTop: 2 },
  timelineRow: { flexDirection: 'row', gap: S.md },
  line: { width: 2, flex: 1, backgroundColor: '#EADCC6', marginVertical: 2 },
  lineOn: { backgroundColor: C.primary },
  timelineTitle: { fontSize: 14, fontWeight: '700', color: C.ink },
  ngoIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signPad: {
    height: 140,
    borderRadius: R.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: C.line,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  signPadOn: { borderStyle: 'solid', borderColor: C.success, backgroundColor: '#F1FAF7' },
  signatureText: { fontSize: 30, fontStyle: 'italic', fontWeight: '600', color: C.primary, letterSpacing: 1 },
  link: { color: C.primary, fontWeight: '700', fontSize: 13 },
  goalPreview: { fontSize: 28, fontWeight: '900', color: C.primary },
  pendingCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: C.success, borderColor: C.success },
  checkText: { fontSize: 12, fontWeight: '900', color: C.muted },
  checkLabel: { flex: 1, fontSize: 13, fontWeight: '600', color: C.ink },
});
