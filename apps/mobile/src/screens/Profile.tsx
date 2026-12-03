import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar, Badge, Body, Card, ListRow, Screen, SectionHeader, TopBar } from '../components';
import { Lang, ROLES, Role } from '../data';
import { C, R, S, font } from '../theme';

export function Profile({
  name,
  role,
  language,
  phone,
  onToggleLanguage,
  onOpenWeb,
  onSignOut,
}: {
  name: string;
  role: Role;
  language: Lang;
  phone: string;
  onToggleLanguage: () => void;
  onOpenWeb: () => void;
  onSignOut: () => void;
}) {
  const roleInfo = ROLES.find((item) => item.key === role);
  return (
    <Screen>
      <TopBar title="Profile" subtitle="Account and preferences" />
      <Body>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          <Avatar name={name} size={58} />
          <View style={{ flex: 1 }}>
            <Text style={st.name}>{name}</Text>
            <Text style={st.meta}>+91 {phone || '98765 43210'}</Text>
            <View style={{ flexDirection: 'row', marginTop: 6 }}>
              <Badge label={roleInfo?.title ?? 'Member'} tone="navy" />
            </View>
          </View>
          <Text style={{ fontSize: 22 }}>{roleInfo?.icon ?? '👤'}</Text>
        </Card>

        <SectionHeader title="Preferences" />
        <Card style={{ paddingVertical: S.xs }}>
          <ListRow
            emoji="🌐"
            title="Language"
            subtitle={language === 'en' ? 'English' : 'हिंदी'}
            onPress={onToggleLanguage}
            right={
              <View style={st.langToggle}>
                <Text style={st.langToggleText}>{language === 'en' ? 'EN' : 'हि'}</Text>
              </View>
            }
          />
          <ListRow emoji="🔔" title="Notifications" subtitle="Campaign updates and receipts" onPress={() => Alert.alert('Notifications', 'Notification settings will be available in the next update.')} />
          <ListRow emoji="🔒" title="Privacy and security" subtitle="OTP, devices and data" onPress={() => Alert.alert('Privacy', 'Your data is stored securely. Full controls are coming soon.')} />
          <ListRow emoji="💬" title="Help and support" subtitle="Talk to the LOHWS team" onPress={() => Alert.alert('Help', 'Email: support@lohws.org\nPhone: +91 90000 00000')} />
        </Card>

        <SectionHeader title="About" />
        <Card style={{ paddingVertical: S.xs }}>
          <ListRow
            emoji="📱"
            title="Open web demo"
            subtitle="Full 83-screen HTML prototype"
            onPress={onOpenWeb}
          />
          <ListRow
            emoji="ℹ️"
            title="About LOHWS"
            subtitle="Light of Human Welfare Society"
            onPress={() => Alert.alert('LOHWS', 'A transparent giving platform connecting donors, NGOs and families in need.')}
          />
          <ListRow emoji="📄" title="Terms and privacy" subtitle="Version 1.0" onPress={() => Alert.alert('Terms', 'Demo terms. Final legal copy will be added before launch.')} />
        </Card>

        <Pressable onPress={onSignOut} style={({ pressed }) => [st.signOut, pressed && { opacity: 0.7 }]}>
          <Text style={st.signOutText}>Sign out</Text>
        </Pressable>
        <Text style={st.version}>LOHWS app • v0.1.0 • Made in Jabalpur</Text>
      </Body>
    </Screen>
  );
}

const st = StyleSheet.create({
  name: { fontSize: 18, fontWeight: '800', color: C.ink },
  meta: { ...font.small, marginTop: 1 },
  langToggle: {
    width: 42,
    height: 26,
    borderRadius: R.pill,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langToggleText: { color: C.white, fontSize: 11, fontWeight: '800' },
  signOut: {
    marginTop: S.md,
    minHeight: 50,
    borderRadius: R.md,
    borderWidth: 1.5,
    borderColor: '#F0C9CD',
    backgroundColor: '#FDF2F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: { color: C.danger, fontSize: 15, fontWeight: '700' },
  version: { ...font.small, fontSize: 11, textAlign: 'center', marginTop: S.xs },
});
