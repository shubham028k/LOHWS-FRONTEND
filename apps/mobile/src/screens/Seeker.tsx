import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, Field, Screen, SectionHeader, TopBar } from '../components';
import { HelpRequest, requests } from '../data';
import { C, R, S, font, shadow } from '../theme';

export function Requests({ onNew }: { onNew: () => void }) {
  return (
    <Screen>
      <TopBar title="My requests" subtitle="Track every request end to end" />
      <Body>
        <Button label="Create a new request" icon="＋" onPress={onNew} />
        <SectionHeader title="Your requests" />
        {requests.map((request) => (
          <RequestCard key={request.id} request={request} />
        ))}
        <Card style={{ gap: S.sm }}>
          <Text style={st.infoTitle}>How it works</Text>
          <Text style={font.small}>
            1. Submit what you need.{'\n'}2. A verified NGO accepts your request.{'\n'}3. Track the visit and confirm
            delivery with a signature.
          </Text>
        </Card>
      </Body>
    </Screen>
  );
}

function RequestCard({ request }: { request: HelpRequest }) {
  const stages = ['Submitted', 'Assigned', 'Delivered'];
  const activeIndex = request.status === 'Delivered' ? 2 : request.status === 'Assigned' ? 1 : 0;
  return (
    <Card style={{ gap: S.sm }}>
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
      <Text style={st.ngo}>Handled by {request.ngo}</Text>
    </Card>
  );
}

const TYPES = ['Food and nutrition', 'Education support', 'Health', 'Shelter', 'Clothes', 'Other'];
const AREAS = ['Adhartal', 'Garha', 'Ranjhi', 'Katni'];

export function NewRequest({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [type, setType] = useState('');
  const [area, setArea] = useState('');
  const [items, setItems] = useState('');
  const [story, setStory] = useState('');
  const [people, setPeople] = useState('1');
  const [success, setSuccess] = useState(false);

  const canNext =
    step === 0 ? Boolean(type) : step === 1 ? area.trim().length > 1 : step === 2 ? items.trim().length > 2 : true;

  return (
    <Screen>
      <TopBar title="New request" subtitle={`Step ${step + 1} of 4`} onBack={step === 0 ? onBack : () => setStep(step - 1)} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <View style={st.progressRow}>
          {[0, 1, 2, 3].map((index) => (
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
            <Text style={font.h2}>Review your request</Text>
            <Card style={{ gap: S.sm }}>
              <ReviewRow label="Type" value={type || '—'} />
              <ReviewRow label="Area" value={area || '—'} />
              <ReviewRow label="People" value={people} />
              <ReviewRow label="Items" value={items || '—'} />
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
          label={step === 3 ? 'Submit request' : 'Continue'}
          icon={step === 3 ? '✓' : '→'}
          disabled={!canNext}
          onPress={() => {
            if (step < 3) {
              setStep(step + 1);
            } else {
              setSuccess(true);
            }
          }}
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
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
  infoTitle: { fontSize: 14, fontWeight: '800', color: C.ink },
  progressRow: { flexDirection: 'row', gap: 6 },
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
});
