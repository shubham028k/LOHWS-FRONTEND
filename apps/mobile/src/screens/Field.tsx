import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, Field, Progress, Screen, SectionHeader, TopBar } from '../components';
import { formatINR, queue, stock } from '../data';
import { C, R, S, font, shadow } from '../theme';

export function Queue({ onOpen }: { onOpen?: (id: string) => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [done, setDone] = useState<string[]>([]);
  const active = queue.find((item) => item.id === openId);

  return (
    <Screen>
      <TopBar title="Inspection queue" subtitle={`${queue.length} visits assigned`} />
      <Body>
        <View style={st.summaryRow}>
          <Card style={{ flex: 1, alignItems: 'center', gap: 2 }}>
            <Text style={st.statValue}>{queue.length}</Text>
            <Text style={st.statLabel}>Assigned</Text>
          </Card>
          <Card style={{ flex: 1, alignItems: 'center', gap: 2 }}>
            <Text style={st.statValue}>{done.length}</Text>
            <Text style={st.statLabel}>Completed</Text>
          </Card>
          <Card style={{ flex: 1, alignItems: 'center', gap: 2 }}>
            <Text style={st.statValue}>{queue.length - done.length}</Text>
            <Text style={st.statLabel}>Pending</Text>
          </Card>
        </View>

        <SectionHeader title="Today's visits" />
        {queue.map((item) => {
          const completed = done.includes(item.id);
          return (
            <Card key={item.id} style={{ gap: S.sm }} onPress={() => onOpen?.(item.id)}>
              <View style={st.rowBetween}>
                <Badge
                  label={completed ? 'Completed' : item.priority}
                  tone={completed ? 'success' : item.priority === 'High' ? 'danger' : 'warn'}
                />
                <Text style={st.id}>{item.id}</Text>
              </View>
              <Text style={st.name}>{item.name}</Text>
              <Text style={st.meta}>
                {item.items} • {item.area}
              </Text>
              <View style={st.rowBetween}>
                <Text style={st.visit}>{completed ? 'Proof uploaded' : item.status}</Text>
                <Button
                  label={completed ? 'View' : 'Open visit'}
                  variant={completed ? 'ghost' : 'primary'}
                  onPress={() => {
                    setOpenId(item.id);
                    setNotes('');
                  }}
                  style={{ minHeight: 38, paddingHorizontal: S.md }}
                />
              </View>
            </Card>
          );
        })}
      </Body>

      <Modal visible={Boolean(active)} transparent animationType="slide" onRequestClose={() => setOpenId(null)}>
        <View style={st.backdrop}>
          <View style={[st.sheet, shadow]}>
            <View style={st.handle} />
            <Text style={font.h2}>{active?.name}</Text>
            <Text style={font.small}>
              {active?.items} • {active?.area}
            </Text>

            <Card style={{ gap: S.sm }}>
              {[
                ['Identity verified', true],
                ['Visit photos added', false],
                ['Recipient signature', false],
              ].map(([label, ok]) => (
                <View key={String(label)} style={st.checkRow}>
                  <View style={[st.check, ok && st.checkOn]}>
                    <Text style={[st.checkText, ok && { color: C.white }]}>{ok ? '✓' : ''}</Text>
                  </View>
                  <Text style={st.checkLabel}>{label}</Text>
                  {!ok ? <Badge label="Pending" tone="warn" /> : null}
                </View>
              ))}
            </Card>

            <Field
              label="Visit notes"
              placeholder="What did you observe at the home?"
              value={notes}
              onChangeText={setNotes}
              multiline
              style={{ minHeight: 84 }}
            />

            <View style={st.sheetActions}>
              <Button label="Close" variant="ghost" onPress={() => setOpenId(null)} style={{ flex: 1 }} />
              <Button
                label="Submit report"
                icon="✓"
                onPress={() => {
                  if (openId) setDone((prev) => [...new Set([...prev, openId])]);
                  setOpenId(null);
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

export function Stock({
  onOpenBatches,
  onOpenIntake,
}: {
  onOpenBatches?: () => void;
  onOpenIntake?: () => void;
}) {
  const [requested, setRequested] = useState<string[]>([]);
  return (
    <Screen>
      <TopBar title="Warehouse stock" subtitle="Narmada Seva Samiti • Adhartal" />
      <Body>
        <Card style={{ gap: 4 }}>
          <Text style={st.statLabel}>Total stock value</Text>
          <Text style={st.stockValue}>{formatINR(284500)}</Text>
          <Text style={font.small}>Updated today at 9:10 am</Text>
        </Card>

        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <Button label="Batch ledger" icon="▦" variant="ghost" onPress={onOpenBatches} style={{ flex: 1, minHeight: 44 }} />
          <Button label="Pledge intake" icon="📦" variant="ghost" onPress={onOpenIntake} style={{ flex: 1, minHeight: 44 }} />
        </View>

        <SectionHeader title="Stock levels" />
        {stock.map((item) => {
          const ratio = item.qty / item.max;
          const low = ratio < 0.4;
          const isRequested = requested.includes(item.name);
          return (
            <Card key={item.name} style={{ gap: S.sm }}>
              <View style={st.rowBetween}>
                <Text style={st.stockName}>
                  {item.emoji} {item.name}
                </Text>
                <Badge label={low ? 'Low stock' : 'Healthy'} tone={low ? 'warn' : 'success'} />
              </View>
              <Progress value={item.qty} max={item.max} color={ratio < 0.3 ? C.danger : ratio < 0.5 ? C.accent : C.success} />
              <View style={st.rowBetween}>
                <Text style={st.stockQty}>
                  {item.qty} {item.unit} available
                </Text>
                <Text style={st.stockMax}>of {item.max}</Text>
              </View>
              {low ? (
                <Button
                  label={isRequested ? 'Restock requested' : 'Request restock'}
                  variant={isRequested ? 'ghost' : 'accent'}
                  disabled={isRequested}
                  onPress={() => setRequested((prev) => [...prev, item.name])}
                  style={{ minHeight: 40 }}
                />
              ) : null}
            </Card>
          );
        })}
      </Body>
    </Screen>
  );
}

const st = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryRow: { flexDirection: 'row', gap: S.sm },
  statValue: { fontSize: 22, fontWeight: '900', color: C.primary },
  statLabel: { fontSize: 11, color: C.muted, fontWeight: '600' },
  id: { fontSize: 10, color: C.muted, fontWeight: '600' },
  name: { fontSize: 17, fontWeight: '800', color: C.ink },
  meta: { ...font.small },
  visit: { fontSize: 12, fontWeight: '700', color: C.primary },
  backdrop: { flex: 1, backgroundColor: '#14213F99', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: C.bg,
    borderTopLeftRadius: R.xl,
    borderTopRightRadius: R.xl,
    padding: S.xl,
    paddingBottom: S.xxl,
    gap: S.md,
  },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: C.line, alignSelf: 'center', marginBottom: S.sm },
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
  sheetActions: { flexDirection: 'row', gap: S.sm },
  stockValue: { fontSize: 28, fontWeight: '900', color: C.primary, letterSpacing: -0.5 },
  stockName: { fontSize: 14, fontWeight: '800', color: C.ink },
  stockQty: { fontSize: 12, fontWeight: '700', color: C.ink },
  stockMax: { fontSize: 11, color: C.muted },
});
