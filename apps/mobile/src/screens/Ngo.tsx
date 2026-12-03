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
  beneficiaryRows,
  formatINR,
  ngoProfile,
  projects,
  volunteerRows,
} from '../data';
import { C, R, S, font } from '../theme';

export function NgoDashboard({
  onNavigate,
  onBack,
}: {
  onNavigate: (screen: { name: 'projects' | 'volunteers' | 'beneficiaries' | 'ngoprofile' | 'queue' | 'stock' | 'drives' }) => void;
  onBack: () => void;
}) {
  const active = projects.filter((p) => p.status !== 'Completed');
  return (
    <Screen>
      <TopBar title="NGO dashboard" subtitle={ngoProfile.name} onBack={onBack} />
      <Body>
        <Card style={{ gap: S.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <View style={st.logo}>
              <Text style={{ fontSize: 26 }}>🏛️</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.title}>{ngoProfile.name}</Text>
              <Text style={st.meta}>{ngoProfile.area} • since {ngoProfile.since}</Text>
            </View>
            <Badge label="Verified" tone="success" />
          </View>
          <View style={st.rowBetween}>
            <Text style={st.meta}>{ngoProfile.focus}</Text>
            <Text style={st.link} onPress={() => onNavigate({ name: 'ngoprofile' })}>Profile ›</Text>
          </View>
        </Card>

        <View style={st.statsRow}>
          <StatTile icon="📁" value={String(active.length)} label="Active projects" tone="navy" />
          <StatTile icon="🙋" value={String(volunteerRows.length)} label="Volunteers" tone="amber" />
          <StatTile icon="👨‍👩‍👧" value={String(beneficiaryRows.length)} label="Beneficiaries" />
        </View>

        <SectionHeader title="Active projects" action="See all" onAction={() => onNavigate({ name: 'projects' })} />
        {active.slice(0, 2).map((project) => (
          <Card key={project.id} style={{ gap: S.sm }}>
            <View style={st.rowBetween}>
              <Text style={st.title}>{project.emoji} {project.title}</Text>
              <Badge label={project.status} tone={project.status === 'Active' ? 'success' : 'warn'} />
            </View>
            <Progress value={project.spent} max={project.budget} />
            <View style={st.rowBetween}>
              <Text style={st.meta}>{formatINR(project.spent)} of {formatINR(project.budget)}</Text>
              <Text style={st.meta}>{project.families} families</Text>
            </View>
          </Card>
        ))}

        <SectionHeader title="Today" />
        <View style={st.actionRow}>
          <ActionTile icon="📋" label="Queue" onPress={() => onNavigate({ name: 'queue' })} />
          <ActionTile icon="📦" label="Stock" onPress={() => onNavigate({ name: 'stock' })} />
          <ActionTile icon="🚚" label="Drives" onPress={() => onNavigate({ name: 'drives' })} />
        </View>

        <SectionHeader title="People" />
        <Card style={{ paddingVertical: S.xs }}>
          <Pressable onPress={() => onNavigate({ name: 'volunteers' })} style={({ pressed }) => [st.listRow, pressed && st.pressed]}>
            <Text style={{ fontSize: 20 }}>🙋</Text>
            <View style={{ flex: 1 }}>
              <Text style={st.listTitle}>Volunteers</Text>
              <Text style={st.meta}>{volunteerRows.filter((v) => v.status === 'Active').length} active in the field</Text>
            </View>
            <Text style={st.chevron}>›</Text>
          </Pressable>
          <Divider />
          <Pressable onPress={() => onNavigate({ name: 'beneficiaries' })} style={({ pressed }) => [st.listRow, pressed && st.pressed]}>
            <Text style={{ fontSize: 20 }}>👨‍👩‍👧</Text>
            <View style={{ flex: 1 }}>
              <Text style={st.listTitle}>Beneficiaries</Text>
              <Text style={st.meta}>{beneficiaryRows.length} verified households</Text>
            </View>
            <Text style={st.chevron}>›</Text>
          </Pressable>
        </Card>
      </Body>
    </Screen>
  );
}

export function NgoProfileScreen({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="NGO profile" subtitle="Organisation details" onBack={onBack} />
      <Body>
        <Card style={{ alignItems: 'center', gap: S.sm }}>
          <View style={[st.logo, { width: 72, height: 72, borderRadius: 22 }]}>
            <Text style={{ fontSize: 34 }}>🏛️</Text>
          </View>
          <Text style={st.bigTitle}>{ngoProfile.name}</Text>
          <Text style={st.meta}>{ngoProfile.focus}</Text>
          <Badge label="Verified partner" tone="success" />
        </Card>

        <SectionHeader title="Organisation" />
        <Card style={{ gap: S.sm }}>
          <Row label="Registered" value={ngoProfile.since} />
          <Divider />
          <Row label="Registration no." value={ngoProfile.registration} />
          <Divider />
          <Row label="Area" value={ngoProfile.area} />
          <Divider />
          <Row label="Team lead" value={ngoProfile.lead} />
          <Divider />
          <Row label="Phone" value={ngoProfile.phone} />
        </Card>

        <SectionHeader title="Bank account" />
        <Card style={{ gap: S.sm }}>
          <Row label="Account" value={ngoProfile.bank} />
          <Divider />
          <Row label="PAN" value="AAATL1234F" />
          <Divider />
          <Row label="80G" value="80G/2021/0457" />
        </Card>

        <Button
          label="Request profile update"
          variant="ghost"
          onPress={() => Alert.alert('Profile update', 'Changes are reviewed by the LOHWS team before going live.')}
        />
      </Body>
    </Screen>
  );
}

export function Projects({ onBack, onOpen }: { onBack: () => void; onOpen: (id: string) => void }) {
  const [filter, setFilter] = useState('All');
  const list = projects.filter((p) => filter === 'All' || p.status === filter);
  return (
    <Screen>
      <TopBar title="Projects" subtitle={`${projects.length} projects`} onBack={onBack} />
      <Body>
        <View style={st.chipWrap}>
          {['All', 'Active', 'Packing', 'Completed'].map((item) => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={({ pressed }) => [st.chip, filter === item && st.chipOn, pressed && st.pressed]}
            >
              <Text style={[st.chipText, filter === item && st.chipTextOn]}>{item}</Text>
            </Pressable>
          ))}
        </View>

        {list.map((project) => (
          <Card key={project.id} onPress={() => onOpen(project.id)} style={{ gap: S.sm }}>
            <View style={st.rowBetween}>
              <Badge
                label={project.status}
                tone={project.status === 'Completed' ? 'success' : project.status === 'Packing' ? 'warn' : 'navy'}
              />
              <Text style={st.code}>{project.id}</Text>
            </View>
            <Text style={st.title}>{project.emoji} {project.title}</Text>
            <Progress value={project.spent} max={project.budget} />
            <View style={st.rowBetween}>
              <Text style={st.meta}>{formatINR(project.spent)} of {formatINR(project.budget)}</Text>
              <Text style={st.meta}>{project.families} families</Text>
            </View>
          </Card>
        ))}
      </Body>
    </Screen>
  );
}

export function ProjectDetail({ id, onBack }: { id?: string; onBack: () => void }) {
  const project = projects.find((p) => p.id === id) ?? projects[0];
  return (
    <Screen>
      <TopBar title="Project details" subtitle={project?.id ?? 'Project'} onBack={onBack} />
      <Body>
        <Card style={{ gap: S.sm }}>
          <Text style={st.title}>{project?.emoji} {project?.title}</Text>
          <Badge label={project?.status ?? 'Active'} tone={project?.status === 'Completed' ? 'success' : 'warn'} />
          <Progress value={project?.spent ?? 0} max={project?.budget ?? 1} />
          <View style={st.rowBetween}>
            <Text style={st.meta}>Spent {formatINR(project?.spent ?? 0)}</Text>
            <Text style={st.meta}>Budget {formatINR(project?.budget ?? 0)}</Text>
          </View>
        </Card>

        <SectionHeader title="Milestones" />
        <Card style={{ gap: S.md }}>
          {[
            ['Beneficiary list verified', true],
            ['Kits packed and QC passed', project?.status !== 'Packing'],
            ['Distribution completed', project?.status === 'Completed'],
            ['Proof uploaded', project?.status === 'Completed'],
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

        <SectionHeader title="Reach" />
        <View style={st.statsRow}>
          <StatTile icon="👨‍👩‍👧" value={String(project?.families ?? 0)} label="Families" tone="navy" />
          <StatTile icon="💰" value={formatINR(project?.spent ?? 0)} label="Spent" tone="amber" />
          <StatTile icon="📸" value="12" label="Proof photos" />
        </View>
      </Body>
    </Screen>
  );
}

export function Volunteers({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="Volunteers" subtitle={`${volunteerRows.length} registered`} onBack={onBack} />
      <Body>
        <Button
          label="Add volunteer"
          icon="＋"
          onPress={() => Alert.alert('Add volunteer', 'Volunteer onboarding will sync once the backend is connected.')}
        />
        {volunteerRows.map((volunteer) => (
          <Card key={volunteer.name} style={{ gap: S.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
              <Avatar name={volunteer.name} />
              <View style={{ flex: 1 }}>
                <Text style={st.title}>{volunteer.name}</Text>
                <Text style={st.meta}>{volunteer.role} • {volunteer.zone}</Text>
              </View>
              <Badge
                label={volunteer.status}
                tone={volunteer.status === 'Active' ? 'success' : volunteer.status === 'New' ? 'navy' : 'warn'}
              />
            </View>
            <View style={st.rowBetween}>
              <Text style={st.meta}>{volunteer.phone}</Text>
              <Text style={st.meta}>{volunteer.shifts} shifts</Text>
            </View>
          </Card>
        ))}
      </Body>
    </Screen>
  );
}

export function Beneficiaries({ onBack }: { onBack: () => void }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const list = beneficiaryRows.filter(
    (row) => !q || row.name.toLowerCase().includes(q) || row.area.toLowerCase().includes(q),
  );
  return (
    <Screen>
      <TopBar title="Beneficiaries" subtitle={`${beneficiaryRows.length} households`} onBack={onBack} />
      <Body>
        <Field
          label="Search"
          placeholder="Name or area"
          value={query}
          onChangeText={setQuery}
        />
        <View style={st.statsRow}>
          <StatTile icon="✅" value={String(beneficiaryRows.filter((r) => r.status === 'Verified').length)} label="Verified" tone="navy" />
          <StatTile icon="🔁" value={String(beneficiaryRows.filter((r) => r.status === 'Revisit').length)} label="Revisit" tone="amber" />
          <StatTile icon="🆕" value={String(beneficiaryRows.filter((r) => r.status === 'New').length)} label="New" />
        </View>
        {list.map((row) => (
          <Card key={row.name} style={{ gap: S.sm }}>
            <View style={st.rowBetween}>
              <Text style={st.title}>{row.name}</Text>
              <Badge
                label={row.status}
                tone={row.status === 'Verified' ? 'success' : row.status === 'New' ? 'navy' : 'warn'}
              />
            </View>
            <Text style={st.meta}>{row.area} • {row.household} people in the household</Text>
            <Text style={st.meta}>Last support: {row.lastSupport}</Text>
          </Card>
        ))}
        {list.length === 0 ? <Text style={[font.small, { textAlign: 'center' }]}>No beneficiary matches “{query}”.</Text> : null}
      </Body>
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

function ActionTile({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.actionTile, pressed && st.pressed]}>
      <Text style={{ fontSize: 22 }}>{icon}</Text>
      <Text style={st.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  pressed: { opacity: 0.75 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.md },
  title: { fontSize: 15, fontWeight: '800', color: C.ink },
  bigTitle: { fontSize: 20, fontWeight: '900', color: C.ink },
  meta: { ...font.small, fontSize: 11, marginTop: 1 },
  code: { fontSize: 10, color: C.muted, fontWeight: '600' },
  link: { fontSize: 12, fontWeight: '700', color: C.primary },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: { flexDirection: 'row', gap: S.sm },
  actionRow: { flexDirection: 'row', gap: S.sm },
  actionTile: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 1,
    borderColor: C.line,
    paddingVertical: S.md,
    alignItems: 'center',
    gap: 4,
  },
  actionLabel: { fontSize: 11, fontWeight: '700', color: C.ink },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: S.sm, paddingHorizontal: S.xs },
  listTitle: { fontSize: 14, fontWeight: '700', color: C.ink },
  chevron: { fontSize: 18, color: C.muted },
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
  chipText: { fontSize: 12, fontWeight: '600', color: C.muted },
  chipTextOn: { color: C.white },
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
  rowValue: { fontSize: 12, fontWeight: '700', color: C.ink, textAlign: 'right', flex: 1 },
});
