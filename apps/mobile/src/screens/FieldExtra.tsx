import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, Divider, Field, Progress, Screen, SectionHeader, TopBar } from '../components';
import { batches, drives, formatINR, pledgesIncoming, queue, requests } from '../data';
import { C, R, S, font } from '../theme';

export function CaseDetails({ id, onBack, onStartVisit }: { id?: string; onBack: () => void; onStartVisit: () => void }) {
  const request = requests.find((item) => item.id === id) ?? requests[0];
  const person = queue.find((item) => item.id === id) ?? queue[0];
  return (
    <Screen>
      <TopBar title="Case details" subtitle={request?.id ?? 'Request'} onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: S.sm }}>
          <View style={st.rowBetween}>
            <Badge label={person?.priority ?? 'Medium'} tone={person?.priority === 'High' ? 'danger' : 'warn'} />
            <Text style={st.meta}>{person?.status ?? 'Visit today'}</Text>
          </View>
          <Text style={st.name}>{person?.name ?? 'Beneficiary'}</Text>
          <Text style={st.meta}>{person?.items ?? request?.items ?? 'Ration kit'} • {person?.area ?? request?.area ?? ''}</Text>
          <Progress value={60} max={100} />
          <Text style={st.meta}>Verification 60% complete</Text>
        </Card>

        <SectionHeader title="Household" />
        <Card style={{ gap: S.sm }}>
          <Row label="Family size" value="5 people" />
          <Divider />
          <Row label="Phone" value="+91 98765 43210" />
          <Divider />
          <Row label="Address" value={`${person?.area ?? 'Adhartal'}, near community hall`} />
          <Divider />
          <Row label="Request type" value={request?.type ?? 'Food and nutrition'} />
          <Divider />
          <Row label="Requested" value={request?.date ?? '28 Nov 2026'} />
        </Card>

        <SectionHeader title="Verification checklist" />
        <Card style={{ gap: S.md }}>
          {[
            ['Identity verified', true],
            ['Address confirmed', true],
            ['Need assessed', true],
            ['Photos uploaded', false],
            ['Recipient signature', false],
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

        <SectionHeader title="Documents and photos" />
        <View style={st.photoRow}>
          {['🪪', '🏠', '📄', '📸'].map((emoji) => (
            <View key={emoji} style={st.photoTile}>
              <Text style={{ fontSize: 26 }}>{emoji}</Text>
            </View>
          ))}
        </View>

        <SectionHeader title="Timeline" />
        <Card style={{ gap: S.sm }}>
          {[
            ['Request submitted', request?.date ?? '28 Nov'],
            ['Assigned to you', 'Today, 9:20 am'],
            ['Visit scheduled', person?.status ?? 'Visit today'],
          ].map(([label, when]) => (
            <View key={label} style={st.timelineRow}>
              <View style={st.timelineDot} />
              <View style={{ flex: 1 }}>
                <Text style={st.itemTitle}>{label}</Text>
                <Text style={st.meta}>{when}</Text>
              </View>
            </View>
          ))}
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button label="Start visit report" icon="📝" onPress={onStartVisit} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

export function VisitReport({ id, onBack, onDone }: { id?: string; onBack: () => void; onDone: () => void }) {
  const person = queue.find((item) => item.id === id) ?? queue[0];
  const [need, setNeed] = useState('');
  const [items, setItems] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState(0);
  const [signed, setSigned] = useState(false);
  const canSubmit = need.trim().length > 2 && items.trim().length > 2 && photos > 0 && signed;

  return (
    <Screen>
      <TopBar title="Visit report" subtitle={person?.name ?? 'Beneficiary'} onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: 4 }}>
          <Text style={st.itemTitle}>{person?.name ?? 'Beneficiary'}</Text>
          <Text style={st.meta}>{person?.area ?? ''} • {person?.items ?? ''}</Text>
        </Card>

        <Field
          label="Observed need"
          placeholder="What did you see at the home?"
          value={need}
          onChangeText={setNeed}
          multiline
          style={{ minHeight: 80 }}
        />
        <Field
          label="Items delivered"
          placeholder="e.g. 1 ration kit, 2 blankets"
          value={items}
          onChangeText={setItems}
        />

        <SectionHeader title="Photos" />
        <View style={st.photoRow}>
          {[0, 1, 2].map((index) => (
            <Pressable
              key={index}
              onPress={() => setPhotos((prev) => Math.max(prev, index + 1))}
              style={[st.photoTile, index < photos && st.photoTileOn]}
            >
              <Text style={{ fontSize: 22, color: index < photos ? C.success : C.muted }}>{index < photos ? '✓' : '＋'}</Text>
              <Text style={st.photoLabel}>{index < photos ? 'Photo' : 'Add'}</Text>
            </Pressable>
          ))}
        </View>

        <Field
          label="Notes (optional)"
          placeholder="Anything the office should know"
          value={notes}
          onChangeText={setNotes}
          multiline
          style={{ minHeight: 80 }}
        />

        <Pressable onPress={() => setSigned(true)} style={[st.signRow, signed && st.signRowOn]}>
          <View style={[st.check, signed && st.checkOn]}>
            <Text style={[st.checkText, signed && { color: C.white }]}>{signed ? '✓' : ''}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.itemTitle}>Recipient signature collected</Text>
            <Text style={st.meta}>Tap to confirm the beneficiary signed the delivery</Text>
          </View>
        </Pressable>
      </Body>
      <View style={st.stickyBar}>
        <Button label="Submit report" icon="✓" disabled={!canSubmit} onPress={onDone} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

export function Batches({ onBack, onQc }: { onBack: () => void; onQc: (id: string) => void }) {
  return (
    <Screen>
      <TopBar title="Stock batch ledger" subtitle="Every batch, expiry and location" onBack={onBack} />
      <Body>
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <Card style={{ flex: 1, gap: 2 }}>
            <Text style={st.statValue}>{batches.length}</Text>
            <Text style={st.meta}>Active batches</Text>
          </Card>
          <Card style={{ flex: 1, gap: 2 }}>
            <Text style={st.statValue}>{batches.filter((b) => b.status === 'Expiring').length}</Text>
            <Text style={st.meta}>Expiring soon</Text>
          </Card>
          <Card style={{ flex: 1, gap: 2 }}>
            <Text style={st.statValue}>{batches.filter((b) => b.status === 'Low').length}</Text>
            <Text style={st.meta}>Low stock</Text>
          </Card>
        </View>

        <SectionHeader title="Batches" />
        {batches.map((batch) => (
          <Card key={batch.id} onPress={() => onQc(batch.id)} style={{ gap: S.sm }}>
            <View style={st.rowBetween}>
              <Text style={st.itemTitle}>{batch.item}</Text>
              <Badge
                label={batch.status}
                tone={batch.status === 'Healthy' ? 'success' : batch.status === 'Low' ? 'danger' : 'warn'}
              />
            </View>
            <Text style={st.code}>{batch.id} • {batch.warehouse}</Text>
            <View style={st.rowBetween}>
              <Text style={st.qty}>{batch.qty} {batch.unit}</Text>
              <Text style={st.meta}>Expiry: {batch.expiry}</Text>
            </View>
          </Card>
        ))}
      </Body>
    </Screen>
  );
}

export function PledgeIntake({ onBack }: { onBack: () => void }) {
  const [accepted, setAccepted] = useState<string[]>([]);
  return (
    <Screen>
      <TopBar title="Pledge intake" subtitle="Goods promised by donors" onBack={onBack} />
      <Body>
        <Card style={{ backgroundColor: C.soft, borderColor: C.accent, gap: 4 }}>
          <Text style={st.itemTitle}>3 pledges waiting</Text>
          <Text style={st.meta}>Schedule a pickup, then record the items in the warehouse.</Text>
        </Card>
        {pledgesIncoming.map((pledge) => {
          const on = accepted.includes(pledge.id);
          return (
            <Card key={pledge.id} style={{ gap: S.sm }}>
              <View style={st.rowBetween}>
                <Badge label={on ? 'Scheduled' : pledge.status} tone={on ? 'success' : pledge.status === 'Received' ? 'navy' : 'warn'} />
                <Text style={st.code}>{pledge.id}</Text>
              </View>
              <Text style={st.itemTitle}>{pledge.item} • {pledge.qty} units</Text>
              <Text style={st.meta}>From {pledge.donor}</Text>
              <Text style={st.place}>📍 {pledge.pickup}</Text>
              <Text style={st.meta}>{pledge.time}</Text>
              {pledge.status !== 'Received' ? (
                <Button
                  label={on ? 'Pickup scheduled' : 'Schedule pickup'}
                  variant={on ? 'ghost' : 'accent'}
                  disabled={on}
                  onPress={() => setAccepted((prev) => [...prev, pledge.id])}
                  style={{ minHeight: 42 }}
                />
              ) : null}
            </Card>
          );
        })}
      </Body>
    </Screen>
  );
}

export function QualityCheck({ id, onBack, onDone }: { id?: string; onBack: () => void; onDone: () => void }) {
  const batch = batches.find((item) => item.id === id) ?? batches[0];
  const [checks, setChecks] = useState<string[]>([]);
  const items = ['Packaging intact', 'Expiry valid', 'Quantity counted', 'Photos attached'];
  const complete = checks.length === items.length;

  return (
    <Screen>
      <TopBar title="Quality check" subtitle={batch?.id ?? 'Batch'} onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: S.sm }}>
          <Text style={st.itemTitle}>{batch?.item ?? 'Stock'}</Text>
          <Text style={st.meta}>{batch?.qty} {batch?.unit} • {batch?.warehouse}</Text>
          <Progress value={checks.length} max={items.length} />
        </Card>
        <SectionHeader title="Checklist" />
        <Card style={{ gap: S.md }}>
          {items.map((label) => {
            const on = checks.includes(label);
            return (
              <Pressable
                key={label}
                onPress={() => setChecks((prev) => (on ? prev.filter((x) => x !== label) : [...prev, label]))}
                style={st.checkRow}
              >
                <View style={[st.check, on && st.checkOn]}>
                  <Text style={[st.checkText, on && { color: C.white }]}>{on ? '✓' : ''}</Text>
                </View>
                <Text style={st.checkLabel}>{label}</Text>
                {on ? <Badge label="Pass" tone="success" /> : <Badge label="Pending" tone="warn" />}
              </Pressable>
            );
          })}
        </Card>
        <Text style={[font.small, { textAlign: 'center' }]}>
          {complete ? 'All checks passed. Batch is ready for dispatch.' : 'Complete every check before dispatch.'}
        </Text>
      </Body>
      <View style={st.stickyBar}>
        <Button label="Approve batch" icon="✓" disabled={!complete} onPress={onDone} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

export function DispatchDrives({ onBack, onOpen }: { onBack: () => void; onOpen: (id: string) => void }) {
  return (
    <Screen>
      <TopBar title="Distribution drives" subtitle="Plan, pack and deliver" onBack={onBack} />
      <Body>
        {drives.map((drive) => (
          <Card key={drive.id} onPress={() => onOpen(drive.id)} style={{ gap: S.sm }}>
            <View style={st.rowBetween}>
              <Badge
                label={drive.status}
                tone={drive.status === 'Completed' ? 'success' : drive.status === 'Packing' ? 'warn' : 'navy'}
              />
              <Text style={st.code}>{drive.id}</Text>
            </View>
            <Text style={st.itemTitle}>{drive.title}</Text>
            <Text style={st.meta}>{drive.date} • {drive.place}</Text>
            <Text style={st.meta}>{drive.items}</Text>
            <View style={st.rowBetween}>
              <Text style={st.place}>👨‍👩‍👧 {drive.families} families</Text>
              <Text style={st.meta}>{drive.team}</Text>
            </View>
          </Card>
        ))}
      </Body>
    </Screen>
  );
}

export function Manifest({ id, onBack, onSign }: { id?: string; onBack: () => void; onSign: () => void }) {
  const drive = drives.find((item) => item.id === id) ?? drives[0];
  return (
    <Screen>
      <TopBar title="Dispatch list" subtitle={drive?.id ?? 'Drive'} onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: S.sm }}>
          <Text style={st.itemTitle}>{drive?.title ?? 'Drive'}</Text>
          <Text style={st.meta}>{drive?.date} • {drive?.place}</Text>
          <Text style={st.meta}>{drive?.items}</Text>
        </Card>

        <SectionHeader title="Load list" />
        <Card style={{ gap: S.sm }}>
          {(drive?.items ?? '').split('+').map((part) => (
            <View key={part} style={st.rowBetween}>
              <Text style={st.itemTitle}>{part.trim()}</Text>
              <Badge label="Loaded" tone="success" />
            </View>
          ))}
          <Divider />
          <View style={st.rowBetween}>
            <Text style={st.meta}>Total families</Text>
            <Text style={st.itemTitle}>{drive?.families ?? 0}</Text>
          </View>
        </Card>

        <SectionHeader title="Recipients" />
        {queue.map((person) => (
          <Card key={person.id} style={st.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={st.itemTitle}>{person.name}</Text>
              <Text style={st.meta}>{person.area} • {person.items}</Text>
            </View>
            <Badge label="Pending" tone="warn" />
          </Card>
        ))}

        <Card style={{ backgroundColor: C.soft, borderColor: C.accent, gap: 4 }}>
          <Text style={st.itemTitle}>Proof of distribution</Text>
          <Text style={st.bodyText}>
            Collect one signature per family. Photos of the handover are required for the report.
          </Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button label="Collect signature" icon="✍️" onPress={onSign} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

export function DriveSign({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [signature, setSignature] = useState(false);
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const canSubmit = signature && name.trim().length > 1 && otp.length === 4;

  return (
    <Screen>
      <TopBar title="Recipient signature" subtitle="Proof of distribution" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Pressable onPress={() => setSignature(true)} style={[st.signPad, signature && st.signPadOn]}>
          {signature ? (
            <Text style={st.signatureText}>Sunita Yadav</Text>
          ) : (
            <>
              <Text style={{ fontSize: 26 }}>✍️</Text>
              <Text style={st.meta}>Tap to capture signature</Text>
            </>
          )}
        </Pressable>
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
        <Card style={{ gap: 4 }}>
          <Text style={st.meta}>Delivery value</Text>
          <Text style={st.qty}>{formatINR(1200)}</Text>
          <Text style={st.meta}>Ration kit for one family</Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button label="Confirm distribution" icon="✓" disabled={!canSubmit} onPress={onDone} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={st.rowBetween}>
      <Text style={st.meta}>{label}</Text>
      <Text style={st.rowValue}>{value}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.md },
  name: { fontSize: 20, fontWeight: '800', color: C.ink },
  meta: { ...font.small, fontSize: 11, marginTop: 1 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: C.ink },
  bodyText: { ...font.small, fontSize: 13, lineHeight: 19 },
  code: { fontSize: 10, color: C.muted, fontWeight: '600', letterSpacing: 0.3 },
  place: { fontSize: 11, color: C.secondary, fontWeight: '600' },
  qty: { fontSize: 18, fontWeight: '800', color: C.primary },
  statValue: { fontSize: 20, fontWeight: '900', color: C.primary },
  rowValue: { fontSize: 12, fontWeight: '700', color: C.ink, textAlign: 'right', flex: 1 },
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
  photoRow: { flexDirection: 'row', gap: S.sm },
  photoTile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: R.md,
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoTileOn: { borderStyle: 'solid', borderColor: C.success, backgroundColor: '#F1FAF7' },
  photoLabel: { fontSize: 10, fontWeight: '600', color: C.muted },
  timelineRow: { flexDirection: 'row', gap: S.md, alignItems: 'flex-start' },
  timelineDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.accent, marginTop: 6 },
  signRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    backgroundColor: C.card,
    borderRadius: R.md,
    padding: S.md,
    borderWidth: 1.5,
    borderColor: C.line,
  },
  signRowOn: { borderColor: C.success, backgroundColor: '#F1FAF7' },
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
});
