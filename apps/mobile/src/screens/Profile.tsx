import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar, Badge, Body, Card, ListRow, Screen, SectionHeader, TopBar } from '../components';
import { Lang, ROLES, Role } from '../data';
import { AppScreen } from '../nav';
import { C, R, S, font } from '../theme';

export function Profile({
  name,
  role,
  language,
  phone,
  onNavigate,
  onEdit,
  onOpenWeb,
  onSignOut,
}: {
  name: string;
  role: Role;
  language: Lang;
  phone: string;
  onNavigate: (screen: AppScreen) => void;
  onEdit: () => void;
  onOpenWeb: () => void;
  onSignOut: () => void;
}) {
  const roleInfo = ROLES.find((item) => item.key === role);
  return (
    <Screen>
      <TopBar title="Profile" subtitle="Account and preferences" />
      <Body>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }} onPress={onEdit}>
          <Avatar name={name} size={58} />
          <View style={{ flex: 1 }}>
            <Text style={st.name}>{name}</Text>
            <Text style={st.meta}>+91 {phone || '98765 43210'}</Text>
            <View style={{ flexDirection: 'row', marginTop: 6 }}>
              <Badge label={roleInfo?.title ?? 'Member'} tone="navy" />
            </View>
            <Text style={st.editHint}>Tap to edit profile</Text>
          </View>
          <Text style={{ fontSize: 22 }}>{roleInfo?.icon ?? '👤'}</Text>
        </Card>

        <SectionHeader title="Preferences" />
        <Card style={{ paddingVertical: S.xs }}>
          <ListRow
            emoji="🌐"
            title="Language"
            subtitle={language === 'en' ? 'English' : 'हिंदी'}
            onPress={() => onNavigate({ name: 'langset' })}
            right={
              <View style={st.langToggle}>
                <Text style={st.langToggleText}>{language === 'en' ? 'EN' : 'हि'}</Text>
              </View>
            }
          />
          <ListRow
            emoji="📍"
            title="Location"
            subtitle="Country and city"
            onPress={() => onNavigate({ name: 'place' })}
          />
          <ListRow
            emoji="🔔"
            title="Notifications"
            subtitle="Campaign updates and receipts"
            onPress={() => onNavigate({ name: 'notifications' })}
          />
          <ListRow
            emoji="⚙️"
            title="Settings"
            subtitle="Language, alerts, privacy and support"
            onPress={() => onNavigate({ name: 'settings' })}
          />
          <ListRow
            emoji="🔒"
            title="Privacy and security"
            subtitle="OTP, devices and data"
            onPress={() => onNavigate({ name: 'privacy' })}
          />
          <ListRow
            emoji="💬"
            title="Help and support"
            subtitle="Talk to the LOHWS team"
            onPress={() => onNavigate({ name: 'help' })}
          />
        </Card>

        <SectionHeader title="Discover" />
        <Card style={{ paddingVertical: S.xs }}>
          {role === 'field' || role === 'admin' ? (
            <>
              <ListRow
                emoji="🏛️"
                title="NGO dashboard"
                subtitle="Projects, volunteers and beneficiaries"
                onPress={() => onNavigate({ name: 'ngodash' })}
              />
              <ListRow
                emoji="📁"
                title="Projects"
                subtitle="Active and completed work"
                onPress={() => onNavigate({ name: 'projects' })}
              />
              <ListRow
                emoji="🙋"
                title="Volunteers"
                subtitle="Registered field volunteers"
                onPress={() => onNavigate({ name: 'volunteers' })}
              />
              <ListRow
                emoji="👨‍👩‍👧"
                title="Beneficiaries"
                subtitle="Verified households"
                onPress={() => onNavigate({ name: 'beneficiaries' })}
              />
            </>
          ) : null}
          <ListRow emoji="🛡️" title="Our certificates" subtitle="12A, 80G, FCRA and Darpan" onPress={() => onNavigate({ name: 'trust' })} />
          <ListRow emoji="📅" title="Events" subtitle="Camps, drives and fundraisers" onPress={() => onNavigate({ name: 'events' })} />
          <ListRow emoji="📊" title="Transparency" subtitle="Where every rupee goes" onPress={() => onNavigate({ name: 'transparency' })} />
          <ListRow emoji="🖼️" title="Stories and gallery" subtitle="Real updates from the field" onPress={() => onNavigate({ name: 'gallery' })} />
          <ListRow emoji="🌐" title="Public campaign page" subtitle="What donors see when you share" onPress={() => onNavigate({ name: 'webcampaign' })} />
          <ListRow emoji="🙋" title="Volunteer" subtitle="Join the field team" onPress={() => onNavigate({ name: 'volunteer' })} />
          <ListRow emoji="🎫" title="Volunteer pass" subtitle="Show at the venue" onPress={() => onNavigate({ name: 'pass' })} />
          <ListRow emoji="📍" title="Contact us" subtitle="Phone, email and office" onPress={() => onNavigate({ name: 'contact' })} />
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
            onPress={() => onNavigate({ name: 'about' })}
          />
          <ListRow emoji="📄" title="Terms and privacy" subtitle="Version 1.0" onPress={() => onNavigate({ name: 'terms' })} />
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
  editHint: { ...font.small, fontSize: 10, marginTop: 4 },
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
