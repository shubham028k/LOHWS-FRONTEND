import { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardTypeOptions,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, R, S, font, shadow } from './theme';

export function Screen({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[st.screen, style]}>{children}</View>;
}

export function Body({ children, style, contentStyle }: { children: ReactNode; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView
      style={[st.body, style]}
      contentContainerStyle={[st.bodyContent, contentStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function TopBar({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  return (
    <View style={st.topBar}>
      {onBack ? (
        <Pressable onPress={onBack} style={({ pressed }) => [st.backBtn, pressed && st.pressed]} hitSlop={8}>
          <Text style={st.backIcon}>‹</Text>
        </Pressable>
      ) : (
        <View style={st.logoMark}>
          <Text style={st.logoMarkText}>L</Text>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={st.topTitle}>{title}</Text>
        {subtitle ? <Text style={st.topSubtitle}>{subtitle}</Text> : null}
      </View>
      {right ?? null}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  icon,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'accent' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const bg =
    variant === 'primary' ? C.primary : variant === 'accent' ? C.accent : variant === 'danger' ? C.danger : 'transparent';
  const fg = variant === 'accent' ? C.primaryDark : variant === 'ghost' ? C.primary : C.white;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        st.btn,
        { backgroundColor: bg, borderColor: variant === 'ghost' ? C.primary : bg },
        variant === 'ghost' && st.btnGhost,
        (disabled || loading) && st.btnDisabled,
        pressed && st.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Text style={[st.btnText, { color: fg }]}>{icon}</Text> : null}
          <Text style={[st.btnText, { color: fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Card({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [st.card, shadow, pressed && st.pressed, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[st.card, shadow, style]}>{children}</View>;
}

export function Pill({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.pill, active && st.pillActive, pressed && st.pressed]}>
      <Text style={[st.pillText, active && st.pillTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function Progress({ value, max, color = C.primary, height = 8 }: { value: number; max: number; color?: string; height?: number }) {
  const pct = Math.max(0, Math.min(100, Math.round((value / Math.max(1, max)) * 100)));
  return (
    <View style={[st.progressTrack, { height }]}>
      <View style={[st.progressFill, { width: `${pct}%`, backgroundColor: color, height }]} />
    </View>
  );
}

export function Field({
  label,
  style,
  keyboardType,
  ...props
}: TextInputProps & { label?: string; style?: StyleProp<ViewStyle>; keyboardType?: KeyboardTypeOptions }) {
  return (
    <View style={[st.fieldWrap, style]}>
      {label ? <Text style={st.fieldLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={C.muted}
        keyboardType={keyboardType}
        style={st.field}
        {...props}
      />
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={st.sectionHeader}>
      <Text style={st.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={st.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function StatTile({
  label,
  value,
  icon,
  tone = 'light',
}: {
  label: string;
  value: string;
  icon?: string;
  tone?: 'light' | 'navy' | 'amber';
}) {
  const bg = tone === 'navy' ? C.primary : tone === 'amber' ? C.accent : C.soft;
  const fg = tone === 'navy' ? C.white : C.ink;
  const sub = tone === 'navy' ? '#CBD6EF' : C.muted;
  return (
    <View style={[st.stat, { backgroundColor: bg }]}>
      {icon ? <Text style={st.statIcon}>{icon}</Text> : null}
      <Text style={[st.statValue, { color: fg }]}>{value}</Text>
      <Text style={[st.statLabel, { color: sub }]}>{label}</Text>
    </View>
  );
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const initial = name.trim().charAt(0).toUpperCase() || 'L';
  return (
    <View style={[st.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[st.avatarText, { fontSize: size * 0.4 }]}>{initial}</Text>
    </View>
  );
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'success' | 'warn' | 'danger' | 'navy' }) {
  const map = {
    neutral: { bg: '#F4EEE2', fg: C.muted },
    success: { bg: '#E3F5EF', fg: C.success },
    warn: { bg: '#FFF0D6', fg: C.amberText },
    danger: { bg: '#FBE5E7', fg: C.danger },
    navy: { bg: '#E7ECF7', fg: C.primary },
  }[tone];
  return (
    <View style={[st.badge, { backgroundColor: map.bg }]}>
      <Text style={[st.badgeText, { color: map.fg }]}>{label}</Text>
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  right,
  onPress,
  emoji,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  emoji?: string;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.row, pressed && st.pressed]}>
      {emoji ? (
        <View style={st.rowIcon}>
          <Text style={{ fontSize: 18 }}>{emoji}</Text>
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={st.rowTitle}>{title}</Text>
        {subtitle ? <Text style={st.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      {right ?? <Text style={st.chevron}>›</Text>}
    </Pressable>
  );
}

export function Empty({ icon = '📭', title, text }: { icon?: string; title: string; text?: string }) {
  return (
    <View style={st.empty}>
      <Text style={{ fontSize: 34 }}>{icon}</Text>
      <Text style={st.emptyTitle}>{title}</Text>
      {text ? <Text style={st.emptyText}>{text}</Text> : null}
    </View>
  );
}

export function Divider() {
  return <View style={st.divider} />;
}

export type TabItem = { key: string; label: string; icon: string };

export function BottomBar({ tabs, active, onTab }: { tabs: TabItem[]; active: string; onTab: (key: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[st.bottomBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {tabs.map((tab) => {
        const on = tab.key === active;
        return (
          <Pressable key={tab.key} onPress={() => onTab(tab.key)} style={({ pressed }) => [st.tab, pressed && st.pressed]}>
            <Text style={[st.tabIcon, !on && st.tabIconOff]}>{tab.icon}</Text>
            <Text style={[st.tabLabel, on && st.tabLabelOn]}>{tab.label}</Text>
            {on ? <View style={st.tabDot} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function HeroCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[st.hero, shadow, style]}>{children}</View>;
}

const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  body: { flex: 1 },
  bodyContent: { padding: S.lg, paddingBottom: 32, gap: S.md },
  pressed: { opacity: 0.75 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    paddingHorizontal: S.lg,
    paddingTop: S.sm,
    paddingBottom: S.md,
  },
  topTitle: { ...font.h3, fontSize: 18 },
  topSubtitle: { ...font.small, fontSize: 12, marginTop: 1 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.line,
  },
  backIcon: { fontSize: 30, lineHeight: 32, color: C.ink, marginTop: -3 },
  logoMark: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoMarkText: { color: C.accent, fontSize: 20, fontWeight: '900' },
  btn: {
    minHeight: 52,
    borderRadius: R.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: S.sm,
    paddingHorizontal: S.lg,
    borderWidth: 1.5,
  },
  btnGhost: { backgroundColor: 'transparent' },
  btnDisabled: { opacity: 0.45 },
  btnText: { fontSize: 16, fontWeight: '700' },
  card: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    padding: S.lg,
    borderWidth: 1,
    borderColor: '#F1E7D6',
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: R.pill,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
  },
  pillActive: { backgroundColor: C.primary, borderColor: C.primary },
  pillText: { fontSize: 13, fontWeight: '600', color: C.muted },
  pillTextActive: { color: C.white },
  progressTrack: { backgroundColor: '#EFE6D6', borderRadius: R.pill, overflow: 'hidden', width: '100%' },
  progressFill: { borderRadius: R.pill },
  fieldWrap: { gap: 6 },
  fieldLabel: { ...font.small, fontWeight: '600', color: C.ink },
  field: {
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: R.md,
    paddingHorizontal: S.lg,
    paddingVertical: 14,
    fontSize: 16,
    color: C.ink,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: S.sm },
  sectionTitle: { ...font.h3 },
  sectionAction: { color: C.primary, fontWeight: '700', fontSize: 13 },
  stat: { flex: 1, borderRadius: R.md, padding: S.md, gap: 2 },
  statIcon: { fontSize: 16, marginBottom: 2 },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 11, fontWeight: '600' },
  avatar: { backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: C.primaryDark, fontWeight: '800' },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: R.pill, alignSelf: 'flex-start' },
  badgeText: { fontSize: 10, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    paddingVertical: S.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EBDD',
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 15, fontWeight: '700', color: C.ink },
  rowSubtitle: { ...font.small, marginTop: 2 },
  chevron: { fontSize: 24, color: C.muted, marginTop: -2 },
  empty: { alignItems: 'center', paddingVertical: S.xxl, gap: S.sm },
  emptyTitle: { ...font.h3 },
  emptyText: { ...font.small, textAlign: 'center', maxWidth: 260 },
  divider: { height: 1, backgroundColor: C.line, marginVertical: S.sm },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 8,
    paddingHorizontal: 6,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 4 },
  tabIcon: { fontSize: 20 },
  tabIconOff: { opacity: 0.45 },
  tabLabel: { fontSize: 10, fontWeight: '700', color: C.muted },
  tabLabelOn: { color: C.primary },
  tabDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.accent, marginTop: 1 },
  hero: {
    backgroundColor: C.primary,
    borderRadius: R.xl,
    padding: S.xl,
    overflow: 'hidden',
  },
});
