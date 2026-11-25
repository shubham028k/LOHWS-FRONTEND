import { useMemo, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';

import { findScreen, roleOrder, roles, type Role, type ScreenDefinition } from '@/data/screens';
import { darkTheme, lightTheme, type Theme } from '@/theme/tokens';

type Stage = 'welcome' | 'app';

const dashboardStats: Record<Role, Array<[string, string]>> = {
  DON: [['Given', '₹12.5k'], ['Sponsorships', '2'], ['Saved causes', '4'], ['Updates', '7']],
  NGO: [['Needs in review', '12'], ['Funds settled', '₹2.4L'], ['Goods pledges', '18'], ['Active campaigns', '6']],
  REQ: [['Active requests', '3'], ['In review', '1'], ['Assistance', '2'], ['Messages', '4']],
  ADM: [['Verified NGOs', '84'], ['Open cases', '9'], ['Review queue', '17'], ['Security alerts', '2']]
};

const roleActions: Record<Role, string[]> = {
  DON: ['Explore verified needs', 'Donate money', 'Pledge goods'],
  NGO: ['Review requirements', 'Inspect goods', 'Allocate settled funds'],
  REQ: ['Create requirement', 'Upload evidence', 'Track assistance'],
  ADM: ['Review NGO cases', 'Open safeguarding queue', 'Inspect audit events']
};

export function LohwsPrototype() {
  const [stage, setStage] = useState<Stage>('welcome');
  const [role, setRole] = useState<Role>('DON');
  const [screenCode, setScreenCode] = useState(roles.DON.home);
  const [dark, setDark] = useState(false);
  const [notice, setNotice] = useState('');
  const theme = dark ? darkTheme : lightTheme;
  const styles = useMemo(() => createStyles(theme), [theme]);
  const roleDefinition = roles[role];
  const screen = findScreen(role, screenCode);

  const switchRole = (nextRole: Role) => {
    setRole(nextRole);
    setScreenCode(roles[nextRole].home);
    setNotice('');
  };

  const openScreen = (code: string) => {
    setScreenCode(code);
    setNotice('');
  };

  if (stage === 'welcome') {
    return (
      <SafeAreaView style={styles.welcomeSafeArea}>
        <View style={styles.welcomeGlowOne} />
        <View style={styles.welcomeGlowTwo} />
        <View style={styles.welcomeContent}>
          <View style={styles.mark}>
            <Text style={styles.markText}>L</Text>
          </View>
          <Text style={styles.welcomeEyebrow}>LIGHT OF HUMAN WELFARE SOCIETY</Text>
          <Text style={styles.welcomeTitle}>Small acts.{`\n`}Lasting change.</Text>
          <Text style={styles.welcomeCopy}>
            Discover verified needs, coordinate assistance and follow every contribution through one
            transparent workspace.
          </Text>
          <View style={styles.promiseRow}>
            <Promise theme={theme} icon="✓" label="Verified" />
            <Promise theme={theme} icon="◎" label="Transparent" />
            <Promise theme={theme} icon="♡" label="Human" />
          </View>
          <Pressable style={styles.startButton} onPress={() => setStage('app')}>
            <Text style={styles.startButtonText}>Open interactive demo</Text>
            <Text style={styles.startButtonArrow}>→</Text>
          </Pressable>
          <Text style={styles.demoDisclaimer}>Local UI prototype · no real accounts or transactions</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header dark={dark} onToggleTheme={() => setDark((value) => !value)} styles={styles} />
      <RoleSwitcher role={role} onChange={switchRole} styles={styles} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {screenCode === roleDefinition.home ? (
          <Dashboard role={role} onOpen={openScreen} styles={styles} />
        ) : (
          <FeatureScreen
            role={role}
            screen={screen}
            notice={notice}
            onNotice={setNotice}
            onBack={() => openScreen(roleDefinition.home)}
            styles={styles}
          />
        )}
      </ScrollView>
      <BottomNavigation role={role} activeCode={screenCode} onOpen={openScreen} styles={styles} />
    </SafeAreaView>
  );
}

function Promise({ icon, label, theme }: { icon: string; label: string; theme: Theme }) {
  return (
    <View style={promiseStyles.item}>
      <View style={[promiseStyles.icon, { backgroundColor: theme.successSoft }]}>
        <Text style={[promiseStyles.iconText, { color: theme.secondary }]}>{icon}</Text>
      </View>
      <Text style={[promiseStyles.label, { color: theme.muted }]}>{label}</Text>
    </View>
  );
}

function Header({
  dark,
  onToggleTheme,
  styles
}: {
  dark: boolean;
  onToggleTheme: () => void;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerMark}><Text style={styles.headerMarkText}>L</Text></View>
      <View style={styles.headerBrand}>
        <Text style={styles.headerTitle}>LOHWS</Text>
        <Text style={styles.headerSubtitle}>Light of Human Welfare Society</Text>
      </View>
      <Pressable accessibilityLabel="Toggle color theme" style={styles.headerButton} onPress={onToggleTheme}>
        <Text style={styles.headerButtonText}>{dark ? '☀' : '☾'}</Text>
      </Pressable>
      <Pressable accessibilityLabel="Notifications" style={styles.headerButton}>
        <Text style={styles.headerButtonText}>♢</Text>
        <View style={styles.notificationDot} />
      </Pressable>
    </View>
  );
}

function RoleSwitcher({
  role,
  onChange,
  styles
}: {
  role: Role;
  onChange: (role: Role) => void;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.roleArea}>
      <Text style={styles.roleLabel}>DEMO PANEL</Text>
      <View style={styles.roleSwitcher}>
        {roleOrder.map((item) => (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{ selected: role === item }}
            onPress={() => onChange(item)}
            style={[styles.roleButton, role === item && styles.roleButtonActive]}
          >
            <Text style={[styles.roleButtonText, role === item && styles.roleButtonTextActive]}>
              {roles[item].shortName}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Dashboard({
  role,
  onOpen,
  styles
}: {
  role: Role;
  onOpen: (code: string) => void;
  styles: ReturnType<typeof createStyles>;
}) {
  const definition = roles[role];
  return (
    <>
      <Text style={styles.pageEyebrow}>{definition.name.toUpperCase()} PANEL</Text>
      <Text style={styles.pageTitle}>{role === 'DON' || role === 'REQ' ? 'Home' : 'Overview'}</Text>
      <View style={styles.hero}>
        <View style={styles.heroOrbLarge} />
        <View style={styles.heroOrbSmall} />
        <Text style={styles.heroOverline}>WELCOME TO LOHWS</Text>
        <Text style={styles.heroTitle}>{definition.hero}</Text>
        <Text style={styles.heroCopy}>Fictional data for interface demonstration only.</Text>
      </View>
      <Text style={styles.sectionTitle}>At a glance</Text>
      <View style={styles.statGrid}>
        {dashboardStats[role].map(([label, value]) => (
          <View key={label} style={styles.statCard}>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statLabel}>{label}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.sectionTitle}>Quick actions</Text>
      <View style={styles.actionRow}>
        {roleActions[role].map((action, index) => {
          const destination = definition.screens[index + 1] ?? definition.screens[0];
          return (
            <Pressable key={action} style={styles.actionCard} onPress={() => destination && onOpen(destination.code)}>
              <View style={styles.actionIcon}><Text style={styles.actionIconText}>{destination?.icon ?? '+'}</Text></View>
              <Text style={styles.actionText}>{action}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.sectionHeadingRow}>
        <Text style={styles.sectionTitle}>All panel features</Text>
        <Text style={styles.sectionCount}>{definition.screens.length} screens</Text>
      </View>
      {definition.screens.filter((item) => item.code !== definition.home).map((item) => (
        <Pressable key={item.code} style={styles.screenLink} onPress={() => onOpen(item.code)}>
          <View style={styles.screenIcon}><Text style={styles.screenIconText}>{item.icon}</Text></View>
          <View style={styles.screenLinkBody}>
            <Text style={styles.screenCode}>{item.code}</Text>
            <Text style={styles.screenTitle}>{item.title}</Text>
            <Text style={styles.screenDescription}>{item.description}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ))}
      <Text style={styles.footer}>LOHWS · Mobile UI prototype · 46 mapped screens</Text>
    </>
  );
}

function FeatureScreen({
  role,
  screen,
  notice,
  onNotice,
  onBack,
  styles
}: {
  role: Role;
  screen: ScreenDefinition;
  notice: string;
  onNotice: (notice: string) => void;
  onBack: () => void;
  styles: ReturnType<typeof createStyles>;
}) {
  const isSensitive = role === 'ADM' || screen.code === 'NGO-11';
  return (
    <>
      <Pressable style={styles.backButton} onPress={onBack}>
        <Text style={styles.backButtonText}>‹ Back to overview</Text>
      </Pressable>
      <View style={styles.introCard}>
        <Text style={styles.introCode}>{screen.code} · {roles[role].name}</Text>
        <Text style={styles.introTitle}>{screen.title}</Text>
        <Text style={styles.introDescription}>{screen.description}</Text>
      </View>
      <View style={styles.noticeCard}>
        <Text style={styles.noticeIcon}>{isSensitive ? '!' : '✓'}</Text>
        <Text style={styles.noticeText}>
          {isSensitive
            ? 'Restricted demo area. Sensitive records are fictional and access is not real authorization.'
            : 'Local interface demo. No network request, upload, payment or external message will occur.'}
        </Text>
      </View>
      <View style={styles.formCard}>
        <Text style={styles.formTitle}>{getFormTitle(screen.code)}</Text>
        <Text style={styles.inputLabel}>{getFieldLabels(screen.code)[0]}</Text>
        <TextInput
          placeholder={getFieldLabels(screen.code)[0]}
          placeholderTextColor={styles.inputPlaceholder.color}
          style={styles.input}
        />
        <Text style={styles.inputLabel}>{getFieldLabels(screen.code)[1]}</Text>
        <TextInput
          multiline
          placeholder={getFieldLabels(screen.code)[1]}
          placeholderTextColor={styles.inputPlaceholder.color}
          style={[styles.input, styles.textArea]}
        />
        <View style={styles.choiceRow}>
          {['Draft', 'In review', 'Complete'].map((item, index) => (
            <View key={item} style={[styles.choiceChip, index === 1 && styles.choiceChipActive]}>
              <Text style={[styles.choiceText, index === 1 && styles.choiceTextActive]}>{item}</Text>
            </View>
          ))}
        </View>
        <Pressable
          style={styles.primaryButton}
          onPress={() => onNotice('Demo action saved locally. No server or external service was contacted.')}
        >
          <Text style={styles.primaryButtonText}>{getActionLabel(screen.code)}</Text>
        </Pressable>
      </View>
      {notice ? <View style={styles.successCard}><Text style={styles.successText}>✓ {notice}</Text></View> : null}
      <Text style={styles.sectionTitle}>Recent activity</Text>
      {['Updated just now', 'Reviewed yesterday', 'Created 3 days ago'].map((item, index) => (
        <View key={item} style={styles.activityRow}>
          <View style={[styles.activityDot, index === 0 && styles.activityDotActive]} />
          <View style={styles.activityBody}>
            <Text style={styles.activityTitle}>{index === 0 ? screen.title : 'Demo workflow event'}</Text>
            <Text style={styles.activityMeta}>{item} · Fictional record</Text>
          </View>
        </View>
      ))}
    </>
  );
}

function BottomNavigation({
  role,
  activeCode,
  onOpen,
  styles
}: {
  role: Role;
  activeCode: string;
  onOpen: (code: string) => void;
  styles: ReturnType<typeof createStyles>;
}) {
  const definition = roles[role];
  const candidates = [definition.screens[0], definition.screens[1], definition.screens[4], definition.screens.at(-1)]
    .filter((item): item is ScreenDefinition => Boolean(item));
  return (
    <View style={styles.bottomNav}>
      {candidates.map((item, index) => {
        const active = activeCode === item.code;
        return (
          <Pressable key={item.code} style={styles.navButton} onPress={() => onOpen(item.code)}>
            <View style={[styles.navIcon, active && styles.navIconActive]}>
              <Text style={[styles.navIconText, active && styles.navIconTextActive]}>{item.icon}</Text>
            </View>
            <Text numberOfLines={1} style={[styles.navText, active && styles.navTextActive]}>
              {index === 0 ? 'Home' : item.title.split(' ')[0]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function getFormTitle(code: string) {
  if (code.startsWith('DON')) return 'Contribution details';
  if (code.startsWith('NGO')) return 'Operational workspace';
  if (code.startsWith('REQ')) return 'Request details';
  return 'Review controls';
}

function getFieldLabels(code: string): [string, string] {
  if (code.includes('05') || code.includes('06')) return ['Amount or quantity', 'Notes and designation'];
  if (code.startsWith('ADM')) return ['Case reference', 'Decision reason'];
  if (code.startsWith('NGO')) return ['Record name', 'Internal notes'];
  if (code.startsWith('REQ')) return ['Requirement title', 'Describe the assistance needed'];
  return ['Title', 'Additional details'];
}

function getActionLabel(code: string) {
  if (code.startsWith('ADM')) return 'Record demo decision';
  if (code.startsWith('NGO')) return 'Save operational draft';
  if (code.startsWith('REQ')) return 'Save request draft';
  return 'Continue demo';
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: theme.background },
    welcomeSafeArea: { flex: 1, backgroundColor: '#F4FAFF', overflow: 'hidden' },
    welcomeGlowOne: { position: 'absolute', width: 320, height: 320, borderRadius: 180, backgroundColor: '#D9F0FF', top: -90, right: -110 },
    welcomeGlowTwo: { position: 'absolute', width: 300, height: 300, borderRadius: 180, backgroundColor: '#DCF6EA', bottom: -120, left: -130 },
    welcomeContent: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, paddingBottom: 22 },
    mark: { width: 76, height: 76, borderRadius: 24, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginBottom: 25, shadowColor: '#075BC7', shadowOpacity: 0.17, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 5 },
    markText: { color: '#075BC7', fontSize: 42, fontWeight: '900' },
    welcomeEyebrow: { color: '#087F61', fontSize: 11, fontWeight: '800', letterSpacing: 1.6, marginBottom: 12 },
    welcomeTitle: { color: '#102747', fontSize: 42, lineHeight: 47, fontWeight: '900', letterSpacing: -1.6 },
    welcomeCopy: { color: '#526B82', fontSize: 15, lineHeight: 23, marginTop: 17 },
    promiseRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 28, marginBottom: 30 },
    startButton: { minHeight: 56, borderRadius: 18, backgroundColor: '#075BC7', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, shadowColor: '#075BC7', shadowOpacity: 0.25, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, elevation: 5 },
    startButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
    startButtonArrow: { color: '#FFFFFF', fontSize: 24 },
    demoDisclaimer: { color: '#71859A', textAlign: 'center', fontSize: 10, marginTop: 13 },
    header: { minHeight: 68, backgroundColor: theme.primary, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, gap: 9, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
    headerMark: { width: 39, height: 39, borderRadius: 11, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
    headerMarkText: { color: '#075BC7', fontSize: 23, fontWeight: '900' },
    headerBrand: { flex: 1 },
    headerTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '900', letterSpacing: 0.3 },
    headerSubtitle: { color: '#E5F2FF', fontSize: 9, marginTop: 1 },
    headerButton: { width: 38, height: 38, borderRadius: 13, backgroundColor: '#FFFFFF20', borderWidth: 1, borderColor: '#FFFFFF35', alignItems: 'center', justifyContent: 'center' },
    headerButtonText: { color: '#FFFFFF', fontSize: 19 },
    notificationDot: { position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFB449', top: 7, right: 7 },
    roleArea: { backgroundColor: theme.background, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 5 },
    roleLabel: { color: theme.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.2, marginBottom: 6 },
    roleSwitcher: { flexDirection: 'row', backgroundColor: theme.surface, borderRadius: 14, borderWidth: 1, borderColor: theme.line, padding: 4 },
    roleButton: { flex: 1, minHeight: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    roleButtonActive: { backgroundColor: theme.primary },
    roleButtonText: { color: theme.muted, fontSize: 11, fontWeight: '700' },
    roleButtonTextActive: { color: '#FFFFFF' },
    scrollContent: { padding: 15, paddingBottom: 32 },
    pageEyebrow: { color: theme.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.35, marginTop: 2 },
    pageTitle: { color: theme.text, fontSize: 28, fontWeight: '900', letterSpacing: -0.8, marginTop: 3, marginBottom: 13 },
    hero: { minHeight: 169, backgroundColor: '#08734E', borderRadius: 20, padding: 20, justifyContent: 'flex-end', overflow: 'hidden', marginBottom: 22 },
    heroOrbLarge: { position: 'absolute', width: 210, height: 210, borderRadius: 120, backgroundColor: '#FFFFFF12', right: -57, bottom: -91 },
    heroOrbSmall: { position: 'absolute', width: 74, height: 74, borderRadius: 42, backgroundColor: '#FFFFFF1F', right: 27, top: 21 },
    heroOverline: { color: '#D8F6E9', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
    heroTitle: { color: '#FFFFFF', fontSize: 25, lineHeight: 30, fontWeight: '900', maxWidth: '78%', marginTop: 6 },
    heroCopy: { color: '#DDF4E9', fontSize: 10, marginTop: 8 },
    sectionTitle: { color: theme.text, fontSize: 18, fontWeight: '900', marginBottom: 11, marginTop: 4 },
    sectionHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20 },
    sectionCount: { color: theme.muted, fontSize: 11 },
    statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 20 },
    statCard: { width: '48.5%', minHeight: 92, borderRadius: 16, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface, padding: 14, justifyContent: 'center' },
    statValue: { color: theme.text, fontSize: 24, fontWeight: '900' },
    statLabel: { color: theme.muted, fontSize: 11, marginTop: 5 },
    actionRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
    actionCard: { flex: 1, minHeight: 112, borderRadius: 16, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface, padding: 10, justifyContent: 'space-between' },
    actionIcon: { width: 39, height: 39, borderRadius: 13, backgroundColor: theme.soft, alignItems: 'center', justifyContent: 'center' },
    actionIconText: { color: theme.primary, fontSize: 20, fontWeight: '800' },
    actionText: { color: theme.text, fontSize: 11, lineHeight: 15, fontWeight: '700' },
    screenLink: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderRadius: 16, borderWidth: 1, borderColor: theme.line, minHeight: 84, padding: 12, marginBottom: 9 },
    screenIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: theme.soft, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
    screenIconText: { color: theme.primary, fontSize: 20, fontWeight: '800' },
    screenLinkBody: { flex: 1 },
    screenCode: { color: theme.secondary, fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },
    screenTitle: { color: theme.text, fontSize: 14, fontWeight: '800', marginTop: 2 },
    screenDescription: { color: theme.muted, fontSize: 10, lineHeight: 14, marginTop: 3 },
    chevron: { color: theme.muted, fontSize: 25, marginLeft: 8 },
    footer: { color: theme.muted, fontSize: 10, textAlign: 'center', marginTop: 20 },
    backButton: { alignSelf: 'flex-start', minHeight: 38, justifyContent: 'center', marginBottom: 5 },
    backButtonText: { color: theme.primary, fontWeight: '800', fontSize: 13 },
    introCard: { backgroundColor: theme.primary, borderRadius: 20, padding: 19, marginBottom: 12 },
    introCode: { color: '#D7EBFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
    introTitle: { color: '#FFFFFF', fontSize: 25, fontWeight: '900', marginTop: 7 },
    introDescription: { color: '#E4F1FF', fontSize: 12, lineHeight: 18, marginTop: 6 },
    noticeCard: { flexDirection: 'row', gap: 10, borderRadius: 14, backgroundColor: theme.soft, padding: 12, marginBottom: 12 },
    noticeIcon: { color: theme.primary, fontSize: 16, fontWeight: '900' },
    noticeText: { flex: 1, color: theme.text, fontSize: 11, lineHeight: 16 },
    formCard: { borderRadius: 17, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line, padding: 15, marginBottom: 12 },
    formTitle: { color: theme.text, fontSize: 17, fontWeight: '900', marginBottom: 14 },
    inputLabel: { color: theme.text, fontSize: 11, fontWeight: '700', marginBottom: 6 },
    input: { minHeight: 47, borderRadius: 12, borderWidth: 1, borderColor: theme.line, color: theme.text, backgroundColor: theme.background, paddingHorizontal: 12, marginBottom: 13, fontSize: 13 },
    inputPlaceholder: { color: theme.muted },
    textArea: { minHeight: 92, paddingTop: 12, textAlignVertical: 'top' },
    choiceRow: { flexDirection: 'row', gap: 7, marginBottom: 15 },
    choiceChip: { borderRadius: 15, borderWidth: 1, borderColor: theme.line, paddingHorizontal: 10, paddingVertical: 7 },
    choiceChipActive: { backgroundColor: theme.soft, borderColor: theme.primary },
    choiceText: { color: theme.muted, fontSize: 10, fontWeight: '700' },
    choiceTextActive: { color: theme.primary },
    primaryButton: { minHeight: 49, borderRadius: 15, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' },
    primaryButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
    successCard: { borderRadius: 14, backgroundColor: theme.successSoft, padding: 13, marginBottom: 16 },
    successText: { color: theme.secondary, fontSize: 11, fontWeight: '700', lineHeight: 16 },
    activityRow: { flexDirection: 'row', backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line, borderRadius: 14, padding: 12, marginBottom: 8, alignItems: 'center' },
    activityDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: theme.line, marginRight: 11 },
    activityDotActive: { backgroundColor: theme.secondary },
    activityBody: { flex: 1 },
    activityTitle: { color: theme.text, fontSize: 12, fontWeight: '800' },
    activityMeta: { color: theme.muted, fontSize: 10, marginTop: 3 },
    bottomNav: { flexDirection: 'row', minHeight: 74, backgroundColor: theme.surface, borderTopWidth: 1, borderTopColor: theme.line, paddingHorizontal: 8, paddingTop: 7, paddingBottom: 5 },
    navButton: { flex: 1, alignItems: 'center' },
    navIcon: { width: 48, height: 35, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    navIconActive: { backgroundColor: theme.primary },
    navIconText: { color: theme.muted, fontSize: 18, fontWeight: '800' },
    navIconTextActive: { color: '#FFFFFF' },
    navText: { color: theme.muted, fontSize: 9, fontWeight: '600', marginTop: 3, maxWidth: 78 },
    navTextActive: { color: theme.primary, fontWeight: '800' }
  });
}

const promiseStyles = StyleSheet.create({
  item: { alignItems: 'center', width: '31%' },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  iconText: { fontSize: 19, fontWeight: '900' },
  label: { fontSize: 11, fontWeight: '700' }
});
