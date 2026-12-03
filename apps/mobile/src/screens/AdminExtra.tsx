import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Avatar,
  Badge,
  Body,
  Button,
  Card,
  Divider,
  Field,
  Progress,
  Screen,
  SectionHeader,
  StatTile,
  TopBar,
} from '../components';
import {
  Approval,
  PartnerNgo,
  approvals,
  auditLog,
  campaigns,
  donorRows,
  formatINR,
  partnerNgos,
  teamContact,
  teamMembers,
} from '../data';
import { C, R, S, font } from '../theme';

export function ReviewApplication({
  id,
  onBack,
  onDone,
}: {
  id?: string;
  onBack: () => void;
  onDone: () => void;
}) {
  const item: Approval = approvals.find((a) => a.id === id) ?? approvals[0]!;
  const [checks, setChecks] = useState<string[]>(['Documents verified']);
  const allDone = checks.length === 4;
  const extra = ['Documents verified', 'Field visit completed', 'Bank account verified', 'Office address confirmed'];

  return (
    <Screen>
      <TopBar title="Review application" subtitle={item?.kind ?? 'Approval'} onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: S.sm }}>
          <View style={st.rowBetween}>
            <Badge label={item?.kind ?? 'Application'} tone="navy" />
            <Text style={st.meta}>{item?.submitted ?? ''}</Text>
          </View>
          <Text style={st.title}>{item?.title ?? 'Application'}</Text>
          {item?.amount ? <Text style={st.amount}>{formatINR(item.amount)}</Text> : null}
          <Text style={st.bodyText}>
            Applicant has submitted registration papers, a verified bank account and a field plan for the next 6
            months.
          </Text>
        </Card>

        <SectionHeader title="Verification checklist" />
        <Card style={{ gap: S.md }}>
          {extra.map((label) => {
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
                {on ? <Badge label="Done" tone="success" /> : <Badge label="Pending" tone="warn" />}
              </Pressable>
            );
          })}
        </Card>

        <SectionHeader title="Documents" />
        <View style={st.docRow}>
          {['📄', '🪪', '🏦', '📋'].map((emoji) => (
            <View key={emoji} style={st.docTile}>
              <Text style={{ fontSize: 24 }}>{emoji}</Text>
              <Text style={st.docLabel}>Verified</Text>
            </View>
          ))}
        </View>

        <Card style={{ gap: 4 }}>
          <Text style={st.smallLabel}>Reviewer note</Text>
          <Text style={st.bodyText}>
            Approved applicants get a partner badge and can publish campaigns. Rejections must include a reason.
          </Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button
          label="Reject"
          variant="danger"
          onPress={() => {
            Alert.alert('Application rejected', 'The applicant will be notified with your reason.', [
              { text: 'OK', onPress: onDone },
            ]);
          }}
          style={{ flex: 1 }}
        />
        <Button
          label={allDone ? 'Approve' : `Approve (${checks.length}/4)`}
          icon="✓"
          disabled={!allDone}
          onPress={onDone}
          style={{ flex: 1.5 }}
        />
      </View>
    </Screen>
  );
}

export function ReviewFund({ id, onBack, onDone }: { id?: string; onBack: () => void; onDone: () => void }) {
  const campaign = campaigns.find((c) => c.id === id) ?? campaigns[0];
  const [verified, setVerified] = useState(false);
  return (
    <Screen>
      <TopBar title="Review fundraiser" subtitle="Story, proof and goal" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: S.sm }}>
          <View style={st.rowBetween}>
            <Badge label="Fundraiser" tone="warn" />
            <Text style={st.meta}>Submitted 2 hours ago</Text>
          </View>
          <Text style={st.title}>{campaign?.title ?? 'Fundraiser'}</Text>
          <Text style={st.bodyText}>{campaign?.summary ?? ''}</Text>
          <Progress value={campaign?.raised ?? 0} max={campaign?.goal ?? 1} />
          <View style={st.rowBetween}>
            <Text style={st.meta}>Goal {formatINR(campaign?.goal ?? 0)}</Text>
            <Text style={st.meta}>Organiser: Sunita Yadav</Text>
          </View>
        </Card>

        <SectionHeader title="Proof attached" />
        <View style={st.docRow}>
          {['🏥', '📄', '🪪', '📸'].map((emoji) => (
            <View key={emoji} style={st.docTile}>
              <Text style={{ fontSize: 24 }}>{emoji}</Text>
              <Text style={st.docLabel}>Seen</Text>
            </View>
          ))}
        </View>

        <Card style={{ gap: S.sm }}>
          <Text style={st.smallLabel}>Beneficiary story</Text>
          <Text style={st.bodyText}>
            “My father needs dialysis twice a week. The hospital has given an estimate of ₹48,000 for three months. We
            have attached the medical papers and hospital contact for verification.”
          </Text>
        </Card>

        <Pressable onPress={() => setVerified((v) => !v)} style={[st.checkRow, st.verifyRow, verified && st.verifyRowOn]}>
          <View style={[st.check, verified && st.checkOn]}>
            <Text style={[st.checkText, verified && { color: C.white }]}>{verified ? '✓' : ''}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.checkLabel}>Hospital and documents verified</Text>
            <Text style={st.meta}>Call the hospital before approving medical fundraisers.</Text>
          </View>
        </Pressable>
      </Body>
      <View style={st.stickyBar}>
        <Button label="Request changes" variant="ghost" onPress={onBack} style={{ flex: 1 }} />
        <Button label="Approve and publish" icon="✓" disabled={!verified} onPress={onDone} style={{ flex: 1.6 }} />
      </View>
    </Screen>
  );
}

export function CampaignControl({ onBack }: { onBack: () => void }) {
  const [paused, setPaused] = useState<string[]>([]);
  return (
    <Screen>
      <TopBar title="Campaign control" subtitle="Publish, pause and close" onBack={onBack} />
      <Body>
        <View style={st.statsRow}>
          <StatTile icon="🟢" value={String(campaigns.length - paused.length)} label="Live" tone="navy" />
          <StatTile icon="⏸️" value={String(paused.length)} label="Paused" tone="amber" />
          <StatTile icon="🎯" value="86%" label="Goal rate" />
        </View>
        {campaigns.map((campaign) => {
          const isPaused = paused.includes(campaign.id);
          return (
            <Card key={campaign.id} style={{ gap: S.sm }}>
              <View style={st.rowBetween}>
                <Badge label={isPaused ? 'Paused' : 'Live'} tone={isPaused ? 'warn' : 'success'} />
                <Text style={st.meta}>{Math.round((campaign.raised / campaign.goal) * 100)}% funded</Text>
              </View>
              <Text style={st.title}>{campaign.emoji} {campaign.title}</Text>
              <Progress value={campaign.raised} max={campaign.goal} color={isPaused ? C.muted : C.primary} />
              <Text style={st.meta}>{formatINR(campaign.raised)} of {formatINR(campaign.goal)}</Text>
              <View style={st.actionRow}>
                <Button
                  label={isPaused ? 'Resume' : 'Pause'}
                  icon={isPaused ? '▶️' : '⏸️'}
                  variant="ghost"
                  onPress={() => setPaused((prev) => (isPaused ? prev.filter((x) => x !== campaign.id) : [...prev, campaign.id]))}
                  style={{ flex: 1, minHeight: 42 }}
                />
                <Button
                  label="Close"
                  variant="ghost"
                  onPress={() => Alert.alert('Close campaign', 'Closing stops new donations but keeps the history.')}
                  style={{ flex: 1, minHeight: 42 }}
                />
              </View>
            </Card>
          );
        })}
      </Body>
    </Screen>
  );
}

export function Payout({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [amount, setAmount] = useState('84000');
  const [note, setNote] = useState('');
  const [proof, setProof] = useState(false);
  const valid = Number(amount) >= 1000 && note.trim().length > 4 && proof;
  return (
    <Screen>
      <TopBar title="Fund release" subtitle="Payout with proof" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: S.sm }}>
          <Text style={st.title}>Ranjhi Youth Collective</Text>
          <Text style={st.meta}>Verified partner • Ranjhi, Jabalpur</Text>
          <View style={st.rowBetween}>
            <Text style={st.meta}>Available balance</Text>
            <Text style={st.amount}>{formatINR(248000)}</Text>
          </View>
        </Card>

        <Field
          label="Release amount (₹)"
          keyboardType="number-pad"
          value={amount}
          onChangeText={(v) => setAmount(v.replace(/\D/g, '').slice(0, 7))}
        />
        <Field
          label="Purpose"
          placeholder="e.g. 250 school kits — December drive"
          value={note}
          onChangeText={setNote}
        />

        <Card style={{ gap: S.sm }}>
          <Text style={st.smallLabel}>Bank account</Text>
          <Row label="Account" value="XXXX 4521" />
          <Divider />
          <Row label="IFSC" value="SBIN0001234" />
          <Divider />
          <Row label="Beneficiary" value="Ranjhi Youth Collective" />
        </Card>

        <Pressable onPress={() => setProof((v) => !v)} style={[st.checkRow, st.verifyRow, proof && st.verifyRowOn]}>
          <View style={[st.check, proof && st.checkOn]}>
            <Text style={[st.checkText, proof && { color: C.white }]}>{proof ? '✓' : ''}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.checkLabel}>Supporting invoice attached</Text>
            <Text style={st.meta}>Required for every release above ₹10,000.</Text>
          </View>
        </Pressable>

        <Card style={{ backgroundColor: C.soft, borderColor: C.accent, gap: 4 }}>
          <Text style={st.smallLabel}>After release</Text>
          <Text style={st.bodyText}>
            The NGO uploads delivery proof within 7 days. Unspent money returns to the campaign balance automatically.
          </Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button
          label="Release funds"
          icon="→"
          disabled={!valid}
          onPress={() =>
            Alert.alert('Funds released', `${formatINR(Number(amount))} sent to Ranjhi Youth Collective.`, [
              { text: 'Done', onPress: onDone },
            ])
          }
          style={{ flex: 1 }}
        />
      </View>
    </Screen>
  );
}

export function PartnerNgos({ onBack, onOpen }: { onBack: () => void; onOpen: (name: string) => void }) {
  return (
    <Screen>
      <TopBar title="Partner NGOs" subtitle={`${partnerNgos.length} partners`} onBack={onBack} />
      <Body>
        <View style={st.statsRow}>
          <StatTile icon="🏛️" value={String(partnerNgos.length)} label="Partners" tone="navy" />
          <StatTile icon="✅" value={String(partnerNgos.filter((n) => n.status === 'Active').length)} label="Active" tone="amber" />
          <StatTile icon="💰" value="₹10.9L" label="Raised" />
        </View>
        {partnerNgos.map((ngo) => (
          <Card key={ngo.name} onPress={() => onOpen(ngo.name)} style={{ gap: S.sm }}>
            <View style={st.rowBetween}>
              <Text style={st.title}>{ngo.name}</Text>
              <Badge
                label={ngo.status}
                tone={ngo.status === 'Active' ? 'success' : ngo.status === 'Paused' ? 'danger' : 'warn'}
              />
            </View>
            <Text style={st.meta}>{ngo.area} • {ngo.campaigns} campaigns</Text>
            <View style={st.rowBetween}>
              <Text style={st.amount}>{formatINR(ngo.raised)}</Text>
              <Text style={st.link}>Vetting ›</Text>
            </View>
          </Card>
        ))}
      </Body>
    </Screen>
  );
}

export function NgoVetting({ name, onBack, onDone }: { name?: string; onBack: () => void; onDone: () => void }) {
  const ngo: PartnerNgo = partnerNgos.find((n) => n.name === name) ?? partnerNgos[0]!;
  const [checks, setChecks] = useState<string[]>([]);
  const items = ['Registration certificate', 'PAN and 12A', '80G certificate', 'Bank verification', 'Field visit'];
  return (
    <Screen>
      <TopBar title="NGO vetting" subtitle={ngo?.name ?? 'Partner'} onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: S.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <View style={st.logo}>
              <Text style={{ fontSize: 24 }}>🏛️</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.title}>{ngo?.name}</Text>
              <Text style={st.meta}>{ngo?.area} • {ngo?.campaigns} campaigns</Text>
            </View>
            <Badge label={ngo?.status ?? 'New'} tone="warn" />
          </View>
        </Card>

        <SectionHeader title="Vetting checklist" />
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

        <Card style={{ gap: S.sm }}>
          <Text style={st.smallLabel}>Field notes</Text>
          <Text style={st.bodyText}>
            Team visited the office and met two staff members. Records for the last drive matched the stock ledger.
          </Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button
          label={`Verify partner (${checks.length}/${items.length})`}
          icon="✓"
          disabled={checks.length !== items.length}
          onPress={onDone}
          style={{ flex: 1 }}
        />
      </View>
    </Screen>
  );
}

export function AuditLog({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="Audit log" subtitle="Every important action" onBack={onBack} />
      <Body>
        <Card style={{ backgroundColor: C.primary, gap: 4 }}>
          <Text style={[st.smallLabel, { color: '#CBD6EF' }]}>Today</Text>
          <Text style={st.auditBig}>{auditLog.length + 5} events</Text>
          <Text style={[font.small, { color: '#CBD6EF' }]}>Actions are immutable and time-stamped.</Text>
        </Card>

        <SectionHeader title="Recent activity" />
        {auditLog.map((item, index) => (
          <Card key={item.time} style={st.auditRow}>
            <View style={{ alignItems: 'center' }}>
              <View style={st.auditDot} />
              {index < auditLog.length - 1 ? <View style={st.auditLine} /> : null}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={st.auditTitle}>{item.action}</Text>
              <Text style={st.meta}>{item.who} • {item.time}</Text>
            </View>
          </Card>
        ))}

        <SectionHeader title="System events" />
        <Card style={{ gap: S.sm }}>
          {[
            ['09:10', 'Stock sync completed for 3 warehouses'],
            ['08:45', 'Daily reconciliation finished with 0 mismatches'],
            ['07:30', 'Nightly backup uploaded to secure storage'],
          ].map(([time, text]) => (
            <View key={time} style={st.rowBetween}>
              <Text style={st.logTime}>{time}</Text>
              <Text style={[st.meta, { flex: 1, textAlign: 'right' }]}>{text}</Text>
            </View>
          ))}
        </Card>
      </Body>
    </Screen>
  );
}

export function TeamRoles({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="Team and roles" subtitle={`${teamMembers.length} members`} onBack={onBack} />
      <Body>
        <Button
          label="Invite team member"
          icon="＋"
          onPress={() => Alert.alert('Invite', 'Invites will be sent once the backend is connected.')}
        />
        {teamMembers.map((member) => (
          <Card key={member.name} style={{ gap: S.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
              <Avatar name={member.name} />
              <View style={{ flex: 1 }}>
                <Text style={st.title}>{member.name}</Text>
                <Text style={st.meta}>{member.role} • {member.zone}</Text>
              </View>
              <Badge
                label={member.lastActive === 'Online now' ? 'Online' : 'Away'}
                tone={member.lastActive === 'Online now' ? 'success' : 'neutral'}
              />
            </View>
            <View style={st.rowBetween}>
              <Text style={st.meta}>{member.phone}</Text>
              <Text style={st.link}>{member.lastActive}</Text>
            </View>
          </Card>
        ))}
        <Card style={{ backgroundColor: C.soft, borderColor: C.accent, gap: 4 }}>
          <Text style={st.smallLabel}>Roles</Text>
          <Text style={st.bodyText}>
            Super admins approve applications and releases. Finance can reconcile. Field leads manage visits. Verifiers
            can only review proofs.
          </Text>
        </Card>
      </Body>
    </Screen>
  );
}

export function DonorHistory({ onBack, onOpen }: { onBack: () => void; onOpen: (name: string) => void }) {
  const total = donorRows.reduce((sum, row) => sum + row.total, 0);
  return (
    <Screen>
      <TopBar title="Donor history" subtitle={`${donorRows.length} donors • ${formatINR(total)}`} onBack={onBack} />
      <Body>
        <Card style={{ backgroundColor: C.primary, gap: 4 }}>
          <Text style={[st.smallLabel, { color: '#CBD6EF' }]}>Lifetime giving</Text>
          <Text style={st.auditBig}>{formatINR(total)}</Text>
          <Text style={[font.small, { color: '#CBD6EF' }]}>Across {donorRows.length} donors</Text>
        </Card>
        {donorRows.map((row) => (
          <Card key={row.name} onPress={() => onOpen(row.name)} style={{ gap: S.sm }}>
            <View style={st.rowBetween}>
              <Text style={st.title}>{row.name}</Text>
              <Badge
                label={row.tier}
                tone={row.tier === 'Gold' ? 'warn' : row.tier === 'Regular' ? 'navy' : 'neutral'}
              />
            </View>
            <View style={st.rowBetween}>
              <Text style={st.meta}>{row.count} donations • last {row.last}</Text>
              <Text style={st.amount}>{formatINR(row.total)}</Text>
            </View>
          </Card>
        ))}
      </Body>
    </Screen>
  );
}

export function DonorProfile({ name, onBack }: { name?: string; onBack: () => void }) {
  const row = donorRows.find((d) => d.name === name) ?? donorRows[0];
  return (
    <Screen>
      <TopBar title="Donor profile" subtitle="Giving history" onBack={onBack} />
      <Body>
        <Card style={{ alignItems: 'center', gap: S.sm }}>
          <Avatar name={row?.name ?? 'Donor'} size={64} />
          <Text style={st.title}>{row?.name}</Text>
          <Badge label={row?.tier ?? 'Regular'} tone="navy" />
          <Text style={st.auditBig}>{formatINR(row?.total ?? 0)}</Text>
          <Text style={st.meta}>{row?.count} donations • last {row?.last}</Text>
        </Card>
        <SectionHeader title="Recent donations" />
        <Card style={{ gap: S.sm }}>
          {[
            ['Winter kits for 400 families', '₹1,000', '29 Nov 2026'],
            ['Clean water for Garha basti', '₹500', '22 Nov 2026'],
            ['School kits for Ranjhi children', '₹2,500', '10 Nov 2026'],
          ].map(([title, amount, date]) => (
            <View key={title} style={st.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={st.checkLabel}>{title}</Text>
                <Text style={st.meta}>{date}</Text>
              </View>
              <Text style={st.amount}>{amount}</Text>
            </View>
          ))}
        </Card>
        <Button
          label="Send thank-you note"
          variant="ghost"
          onPress={() => Alert.alert('Thank you', 'A thank-you note draft will open once messaging is connected.')}
        />
      </Body>
    </Screen>
  );
}

export function TeamContactSettings({ onBack }: { onBack: () => void }) {
  const [phone, setPhone] = useState(teamContact.phone);
  const [hours, setHours] = useState(teamContact.hours);
  return (
    <Screen>
      <TopBar title="Team contact" subtitle="Shown in Help and support" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ gap: S.sm }}>
          <Text style={st.title}>{teamContact.name}</Text>
          <Text style={st.meta}>{teamContact.role}</Text>
          <Text style={st.meta}>{teamContact.email}</Text>
        </Card>
        <Field label="Help phone number" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
        <Field label="Support hours" value={hours} onChangeText={setHours} />
        <Card style={{ backgroundColor: C.soft, borderColor: C.accent, gap: 4 }}>
          <Text style={st.smallLabel}>Live preview</Text>
          <Text style={st.bodyText}>Call {phone}\n{hours}\n{teamContact.email}</Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button
          label="Save contact"
          icon="✓"
          onPress={() => Alert.alert('Saved', 'Help and support will show the new number.', [{ text: 'OK', onPress: onBack }])}
          style={{ flex: 1 }}
        />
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
  statsRow: { flexDirection: 'row', gap: S.sm },
  actionRow: { flexDirection: 'row', gap: S.sm, marginTop: S.xs },
  title: { fontSize: 16, fontWeight: '800', color: C.ink },
  amount: { fontSize: 16, fontWeight: '900', color: C.primary },
  meta: { ...font.small, fontSize: 11, marginTop: 1 },
  bodyText: { ...font.small, fontSize: 13, lineHeight: 19 },
  smallLabel: { fontSize: 10, color: C.muted, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase' },
  link: { fontSize: 12, fontWeight: '700', color: C.primary },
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
  docRow: { flexDirection: 'row', gap: S.sm },
  docTile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: R.md,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  docLabel: { fontSize: 9, fontWeight: '700', color: C.muted },
  verifyRow: {
    backgroundColor: C.card,
    borderRadius: R.md,
    padding: S.md,
    borderWidth: 1.5,
    borderColor: C.line,
  },
  verifyRowOn: { borderColor: C.success, backgroundColor: '#F1FAF7' },
  logo: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  auditBig: { fontSize: 28, fontWeight: '900', color: C.accent, letterSpacing: -0.5 },
  auditRow: { flexDirection: 'row', gap: S.md, alignItems: 'flex-start' },
  auditDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.accent, marginTop: 5 },
  auditLine: { width: 2, flex: 1, backgroundColor: C.line, marginTop: 3, minHeight: 28 },
  auditTitle: { fontSize: 13, fontWeight: '700', color: C.ink },
  logTime: { fontSize: 11, fontWeight: '700', color: C.primary, width: 44 },
  rowValue: { fontSize: 12, fontWeight: '700', color: C.ink, textAlign: 'right', flex: 1 },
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
