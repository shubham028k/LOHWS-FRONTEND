import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, Screen, SectionHeader, TopBar } from '../components';
import { Approval, approvals, auditLog, formatINR, txns } from '../data';
import { C, R, S, font, shadow } from '../theme';

export function Approvals({
  onReview,
  reviewed = {},
}: {
  onReview?: (id: string) => void;
  reviewed?: Record<string, 'approved' | 'rejected'>;
}) {
  const [filter, setFilter] = useState('All');
  const [local, setLocal] = useState<Record<string, 'approved' | 'rejected'>>({});
  const [open, setOpen] = useState<Approval | null>(null);
  const status = { ...local, ...reviewed };
  const filters = ['All', 'NGO registration', 'Campaign', 'Fund release'];
  const list = approvals.filter((item) => filter === 'All' || item.kind === filter);

  return (
    <Screen>
      <TopBar title="Approvals" subtitle={`${Object.keys(status).length} of ${approvals.length} reviewed`} />
      <Body>
        <View style={st.chipWrap}>
          {filters.map((item) => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={({ pressed }) => [st.chip, filter === item && st.chipOn, pressed && st.pressed]}
            >
              <Text style={[st.chipText, filter === item && st.chipTextOn]}>{item === 'NGO registration' ? 'NGOs' : item}</Text>
            </Pressable>
          ))}
        </View>

        {list.map((item) => {
          const state = status[item.id];
          return (
            <Card key={item.id} style={{ gap: S.sm }}>
              <View style={st.rowBetween}>
                <Badge
                  label={state ? state.toUpperCase() : item.kind}
                  tone={state === 'approved' ? 'success' : state === 'rejected' ? 'danger' : 'warn'}
                />
                <Text style={st.time}>{item.submitted}</Text>
              </View>
              <Text style={st.title}>{item.title}</Text>
              {item.amount ? <Text style={st.amount}>{formatINR(item.amount)}</Text> : null}
              <View style={st.rowBetween}>
                <Text style={st.meta}>{item.kind}</Text>
                {state ? (
                  <Text style={[st.reviewed, { color: state === 'approved' ? C.success : C.danger }]}>
                    {state === 'approved' ? 'Approved' : 'Rejected'}
                  </Text>
                ) : (
                  <Pressable onPress={() => (onReview ? onReview(item.id) : setOpen(item))} hitSlop={6}>
                    <Text style={st.reviewLink}>Review ›</Text>
                  </Pressable>
                )}
              </View>
            </Card>
          );
        })}

        <SectionHeader title="Recent audit log" />
        <Card style={{ paddingVertical: S.xs }}>
          {auditLog.map((item) => (
            <View key={item.time} style={st.auditRow}>
              <View style={st.auditDot} />
              <View style={{ flex: 1 }}>
                <Text style={st.auditTitle}>{item.action}</Text>
                <Text style={st.meta}>
                  {item.who} • {item.time}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      </Body>

      <Modal visible={Boolean(open)} transparent animationType="slide" onRequestClose={() => setOpen(null)}>
        <View style={st.backdrop}>
          <View style={[st.sheet, shadow]}>
            <View style={st.handle} />
            <Badge label={open?.kind ?? ''} tone="navy" />
            <Text style={font.h2}>{open?.title}</Text>
            <Text style={font.small}>Submitted {open?.submitted}</Text>
            {open?.amount ? <Text style={st.modalAmount}>{formatINR(open.amount)}</Text> : null}

            <Card style={{ gap: S.sm }}>
              <Text style={st.checklistTitle}>Checks</Text>
              {['Documents verified', 'Field visit completed', 'Bank account verified'].map((label) => (
                <View key={label} style={st.checkRow}>
                  <View style={st.checkOn}>
                    <Text style={{ color: C.white, fontSize: 11, fontWeight: '900' }}>✓</Text>
                  </View>
                  <Text style={st.checkLabel}>{label}</Text>
                </View>
              ))}
            </Card>

            <View style={st.sheetActions}>
              <Button
                label="Reject"
                variant="danger"
                onPress={() => {
                  if (open) setLocal((prev) => ({ ...prev, [open.id]: 'rejected' }));
                  setOpen(null);
                }}
                style={{ flex: 1 }}
              />
              <Button
                label="Approve"
                icon="✓"
                onPress={() => {
                  if (open) setLocal((prev) => ({ ...prev, [open.id]: 'approved' }));
                  setOpen(null);
                }}
                style={{ flex: 1.5 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

export function Finance({ onPayout, onAudit }: { onPayout?: () => void; onAudit?: () => void }) {
  const inflow = txns.filter((item) => item.type === 'in').reduce((sum, item) => sum + item.amount, 0);
  const outflow = txns.filter((item) => item.type === 'out').reduce((sum, item) => sum + item.amount, 0);
  return (
    <Screen>
      <TopBar title="Reconciliation" subtitle="Donations, payouts and proof" />
      <Body>
        <View style={st.summaryRow}>
          <Card style={{ flex: 1, gap: 2 }}>
            <Text style={st.summaryLabel}>Inflow</Text>
            <Text style={[st.summaryValue, { color: C.success }]}>{formatINR(inflow)}</Text>
          </Card>
          <Card style={{ flex: 1, gap: 2 }}>
            <Text style={st.summaryLabel}>Outflow</Text>
            <Text style={[st.summaryValue, { color: C.danger }]}>{formatINR(outflow)}</Text>
          </Card>
        </View>

        <Card style={{ backgroundColor: C.primary, gap: 4 }}>
          <Text style={[st.summaryLabel, { color: '#CBD6EF' }]}>Available balance</Text>
          <Text style={st.balance}>{formatINR(inflow - outflow)}</Text>
          <Text style={[font.small, { color: '#CBD6EF' }]}>Across 3 verified campaigns</Text>
        </Card>

        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <Button label="Release funds" icon="→" onPress={onPayout} style={{ flex: 1, minHeight: 44 }} />
          <Button label="Audit log" icon="📜" variant="ghost" onPress={onAudit} style={{ flex: 1, minHeight: 44 }} />
        </View>

        <SectionHeader title="Recent transactions" />
        {txns.map((item) => (
          <Card key={item.id} style={st.txnRow}>
            <View style={[st.txnIcon, { backgroundColor: item.type === 'in' ? '#E3F5EF' : '#FBE5E7' }]}>
              <Text style={{ fontSize: 16, color: item.type === 'in' ? C.success : C.danger, fontWeight: '900' }}>
                {item.type === 'in' ? '↓' : '↑'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.txnTitle}>{item.label}</Text>
              <Text style={st.meta}>{item.date}</Text>
            </View>
            <Text style={[st.txnAmount, { color: item.type === 'in' ? C.success : C.ink }]}>
              {item.type === 'in' ? '+' : '-'}
              {formatINR(item.amount)}
            </Text>
          </Card>
        ))}
      </Body>
    </Screen>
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
  chipText: { fontSize: 12, fontWeight: '600', color: C.muted },
  chipTextOn: { color: C.white },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  time: { fontSize: 10, color: C.muted, fontWeight: '600' },
  title: { fontSize: 16, fontWeight: '800', color: C.ink },
  amount: { fontSize: 15, fontWeight: '800', color: C.primary },
  meta: { ...font.small, fontSize: 11 },
  reviewed: { fontSize: 12, fontWeight: '800' },
  reviewLink: { fontSize: 12, fontWeight: '700', color: C.primary },
  auditRow: { flexDirection: 'row', gap: S.md, paddingVertical: S.sm, alignItems: 'flex-start' },
  auditDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent, marginTop: 6 },
  auditTitle: { fontSize: 13, fontWeight: '700', color: C.ink },
  backdrop: { flex: 1, backgroundColor: '#14213F99', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: C.bg,
    borderTopLeftRadius: R.xl,
    borderTopRightRadius: R.xl,
    padding: S.xl,
    paddingBottom: S.xxl,
    gap: S.md,
  },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: C.line, alignSelf: 'center', marginBottom: S.xs },
  modalAmount: { fontSize: 26, fontWeight: '900', color: C.primary },
  checklistTitle: { fontSize: 13, fontWeight: '800', color: C.ink },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  checkOn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkLabel: { fontSize: 13, color: C.ink, fontWeight: '600' },
  sheetActions: { flexDirection: 'row', gap: S.sm },
  summaryRow: { flexDirection: 'row', gap: S.sm },
  summaryLabel: { fontSize: 11, color: C.muted, fontWeight: '600' },
  summaryValue: { fontSize: 18, fontWeight: '800' },
  balance: { fontSize: 32, fontWeight: '900', color: C.accent, letterSpacing: -0.6 },
  txnRow: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  txnIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  txnTitle: { fontSize: 13, fontWeight: '700', color: C.ink },
  txnAmount: { fontSize: 13, fontWeight: '800' },
});
