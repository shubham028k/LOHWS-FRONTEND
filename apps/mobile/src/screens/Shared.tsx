import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Body,
  Button,
  Card,
  Divider,
  Field,
  HeroCard,
  ListRow,
  Progress,
  Screen,
  SectionHeader,
  StatTile,
  TopBar,
} from '../components';
import {
  certificates,
  events,
  expenses,
  formatINR,
  notifications,
  stories,
  transparency,
} from '../data';
import { AppScreen } from '../nav';
import { C, R, S, font } from '../theme';

export function Notifications({ onBack }: { onBack: () => void }) {
  const [read, setRead] = useState<string[]>([]);
  const unread = notifications.filter((item) => item.unread && !read.includes(item.id)).length;
  return (
    <Screen>
      <TopBar title="Notifications" subtitle={unread ? `${unread} unread` : 'All caught up'} onBack={onBack} />
      <Body>
        {notifications.map((item) => {
          const isRead = !item.unread || read.includes(item.id);
          return (
            <Card
              key={item.id}
              onPress={() => setRead((prev) => [...new Set([...prev, item.id])])}
              style={{ gap: S.xs, borderColor: isRead ? '#F1E7D6' : C.accent }}
            >
              <View style={st.rowBetween}>
                <View style={st.iconBubble}>
                  <Text style={{ fontSize: 18 }}>{item.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.itemTitle}>{item.title}</Text>
                  <Text style={st.meta}>{item.time}</Text>
                </View>
                {isRead ? null : <View style={st.unreadDot} />}
              </View>
              <Text style={st.bodyText}>{item.body}</Text>
            </Card>
          );
        })}
      </Body>
    </Screen>
  );
}

export function Settings({
  onBack,
  onNavigate,
}: {
  onBack: () => void;
  onNavigate: (screen: AppScreen) => void;
}) {
  return (
    <Screen>
      <TopBar title="Settings" subtitle="Account, privacy and support" onBack={onBack} />
      <Body>
        <SectionHeader title="General" />
        <Card style={{ paddingVertical: S.xs }}>
          <ListRow emoji="🌐" title="Language" subtitle="English" onPress={() => onNavigate({ name: 'langset' })} />
          <ListRow emoji="🔔" title="Notifications" subtitle="Campaign, receipts and events" onPress={() => onNavigate({ name: 'notifset' })} />
          <ListRow emoji="🔒" title="Privacy and security" subtitle="OTP, devices and data" onPress={() => onNavigate({ name: 'privacy' })} />
        </Card>

        <SectionHeader title="Support" />
        <Card style={{ paddingVertical: S.xs }}>
          <ListRow emoji="💬" title="Help and support" subtitle="Talk to the LOHWS team" onPress={() => onNavigate({ name: 'help' })} />
          <ListRow emoji="📞" title="Contact us" subtitle="Phone, email and office" onPress={() => onNavigate({ name: 'contact' })} />
        </Card>

        <SectionHeader title="About" />
        <Card style={{ paddingVertical: S.xs }}>
          <ListRow emoji="ℹ️" title="About LOHWS" subtitle="Our mission and certificates" onPress={() => onNavigate({ name: 'about' })} />
          <ListRow emoji="🧾" title="Terms and privacy" subtitle="Version 1.0" onPress={() => onNavigate({ name: 'terms' })} />
        </Card>
      </Body>
    </Screen>
  );
}

export function LangSettings({
  onBack,
  language,
  onChange,
}: {
  onBack: () => void;
  language: 'en' | 'hi';
  onChange: (lang: 'en' | 'hi') => void;
}) {
  return (
    <Screen>
      <TopBar title="Language" subtitle="App display language" onBack={onBack} />
      <Body>
        {[
          { key: 'en' as const, title: 'English', sub: 'Continue in English', mark: 'A' },
          { key: 'hi' as const, title: 'हिंदी', sub: 'हिंदी में आगे बढ़ें', mark: 'अ' },
        ].map((item) => {
          const on = language === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => onChange(item.key)}
              style={({ pressed }) => [st.langCard, on && st.langCardOn, pressed && st.pressed]}
            >
              <View style={[st.langMark, on && st.langMarkOn]}>
                <Text style={[st.langMarkText, on && { color: C.primaryDark }]}>{item.mark}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[st.itemTitle, on && { color: C.primary }]}>{item.title}</Text>
                <Text style={st.meta}>{item.sub}</Text>
              </View>
              {on ? <Text style={st.check}>✓</Text> : null}
            </Pressable>
          );
        })}
        <Text style={[font.small, { textAlign: 'center' }]}>
          Language preference is saved on this device in the demo.
        </Text>
      </Body>
    </Screen>
  );
}

const NOTIF_PREFS = [
  { key: 'Campaign progress', sub: 'Updates when a cause you support moves forward', on: true },
  { key: 'Receipts', sub: '80G receipts and payment confirmations', on: true },
  { key: 'Events near me', sub: 'Camps and drives in your area', on: true },
  { key: 'Requests assigned', sub: 'When an NGO accepts your request', on: true },
  { key: 'Marketing', sub: 'Occasional stories and appeals', on: false },
];

export function NotifSettings({ onBack }: { onBack: () => void }) {
  const [prefs, setPrefs] = useState<Record<string, boolean>>(
    Object.fromEntries(NOTIF_PREFS.map((item) => [item.key, item.on])),
  );
  return (
    <Screen>
      <TopBar title="Notifications" subtitle="Choose what reaches you" onBack={onBack} />
      <Body>
        {NOTIF_PREFS.map((item) => {
          const on = Boolean(prefs[item.key]);
          return (
            <Card key={item.key} style={st.rowBetween}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={st.itemTitle}>{item.key}</Text>
                <Text style={st.meta}>{item.sub}</Text>
              </View>
              <Pressable
                onPress={() => setPrefs((prev) => ({ ...prev, [item.key]: !on }))}
                style={[st.toggle, on && st.toggleOn]}
                hitSlop={6}
              >
                <View style={[st.knob, on && st.knobOn]} />
              </Pressable>
            </Card>
          );
        })}
      </Body>
    </Screen>
  );
}

export function Privacy({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="Privacy and security" subtitle="Your data, your control" onBack={onBack} />
      <Body>
        <Card style={{ gap: S.sm }}>
          <Text style={st.itemTitle}>What we store</Text>
          <Text style={st.bodyText}>
            Your mobile number, name, city and the requests or donations you make. Location is used only to find nearby
            verified NGOs and is never shared publicly.
          </Text>
        </Card>
        <SectionHeader title="Security" />
        <Card style={{ paddingVertical: S.xs }}>
          <ListRow emoji="📱" title="Two-factor login" subtitle="OTP on every new device" right={<Badge label="On" tone="success" />} />
          <ListRow emoji="🔑" title="Active devices" subtitle="1 phone" right={<Badge label="1" tone="navy" />} />
          <ListRow emoji="🗑️" title="Delete my data" subtitle="Request account deletion" onPress={() => Alert.alert('Data deletion', 'In the demo this button shows where account deletion will live. No data is deleted.')} />
        </Card>
        <Text style={[font.small, { textAlign: 'center' }]}>
          LOHWS never sells personal data. Field visits are logged only to verify delivery.
        </Text>
      </Body>
    </Screen>
  );
}

export function Help({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="Help and support" subtitle="We usually reply within a day" onBack={onBack} />
      <Body>
        <Card style={{ gap: S.sm }}>
          <Text style={st.itemTitle}>Talk to the LOHWS team</Text>
          <Text style={st.meta}>Monday to Saturday, 10 am – 6 pm</Text>
          <Button label="Call +91 90000 00000" icon="📞" onPress={() => Linking.openURL('tel:+919000000000').catch(() => {})} />
          <Button label="Email support@lohws.org" icon="✉️" variant="ghost" onPress={() => Linking.openURL('mailto:support@lohws.org').catch(() => {})} />
        </Card>
        <SectionHeader title="Common questions" />
        {[
          ['How do I track my donation?', 'Open My giving to see every donation with its receipt and impact updates.'],
          ['How long does a request take?', 'Most requests are assigned within 48 hours and delivered within a week after verification.'],
          ['Is my donation tax exempt?', 'Yes. LOHWS has 80G status, so you receive a receipt for every eligible donation.'],
          ['How are NGOs verified?', 'Every partner NGO submits 12A, 80G and Darpan documents that our team checks before approval.'],
        ].map(([q, a]) => (
          <Card key={q} style={{ gap: S.xs }}>
            <Text style={st.itemTitle}>{q}</Text>
            <Text style={st.bodyText}>{a}</Text>
          </Card>
        ))}
      </Body>
    </Screen>
  );
}

export function Trust({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="Our certificates" subtitle="Registered, audited and transparent" onBack={onBack} />
      <Body>
        <HeroCard style={{ backgroundColor: C.primary }}>
          <Text style={st.heroKicker}>VERIFIED ORGANISATION</Text>
          <Text style={st.heroTitle}>Every rupee is accounted for.</Text>
          <Text style={st.heroText}>
            LOHWS is a registered society with 12A, 80G, FCRA and Darpan credentials. Annual accounts are audited by an
            independent chartered accountant.
          </Text>
        </HeroCard>
        <SectionHeader title="Registrations" />
        {certificates.map((item) => (
          <Card key={item.id} style={{ gap: S.xs }}>
            <View style={st.rowBetween}>
              <Text style={st.itemTitle}>{item.title}</Text>
              <Badge label="Verified" tone="success" />
            </View>
            <Text style={st.meta}>{item.issuer} • {item.year}</Text>
            <Text style={st.code}>{item.id}</Text>
          </Card>
        ))}
        <Text style={[font.small, { textAlign: 'center' }]}>
          Original certificates are available on request at support@lohws.org.
        </Text>
      </Body>
    </Screen>
  );
}

export function Events({ onBack }: { onBack: () => void }) {
  const [joined, setJoined] = useState<string[]>([]);
  return (
    <Screen>
      <TopBar title="Events" subtitle="Camps, drives and fundraisers" onBack={onBack} />
      <Body>
        {events.map((event) => {
          const on = joined.includes(event.id);
          return (
            <Card key={event.id} style={{ gap: S.sm }}>
              <View style={st.rowBetween}>
                <Badge label={event.type} tone="navy" />
                <Text style={st.meta}>{event.seats} spots left</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}>
                <View style={st.eventArt}>
                  <Text style={{ fontSize: 30 }}>{event.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.itemTitle}>{event.title}</Text>
                  <Text style={st.meta}>{event.date}</Text>
                  <Text style={st.meta}>{event.time}</Text>
                </View>
              </View>
              <Text style={st.bodyText}>{event.summary}</Text>
              <Text style={st.place}>📍 {event.place}</Text>
              <Button
                label={on ? 'You are registered' : 'Register to attend'}
                variant={on ? 'ghost' : 'accent'}
                disabled={on}
                onPress={() => setJoined((prev) => [...prev, event.id])}
                style={{ minHeight: 44 }}
              />
            </Card>
          );
        })}
      </Body>
    </Screen>
  );
}

export function Contact({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="Contact us" subtitle="Reach the LOHWS team" onBack={onBack} />
      <Body>
        <Card style={{ gap: S.md }}>
          <ContactRow icon="📞" label="Phone" value="+91 90000 00000" onPress={() => Linking.openURL('tel:+919000000000').catch(() => {})} />
          <Divider />
          <ContactRow icon="✉️" label="Email" value="support@lohws.org" onPress={() => Linking.openURL('mailto:support@lohws.org').catch(() => {})} />
          <Divider />
          <ContactRow icon="🌐" label="Website" value="lohws-frontend.onrender.com" onPress={() => Linking.openURL('https://lohws-frontend.onrender.com').catch(() => {})} />
        </Card>
        <SectionHeader title="Office" />
        <Card style={{ gap: 4 }}>
          <Text style={st.itemTitle}>Light of Human Welfare Society</Text>
          <Text style={st.bodyText}>2nd floor, Vijay Nagar Main Road,{'\n'}Napier Town, Jabalpur,{'\n'}Madhya Pradesh 482002</Text>
          <Text style={st.meta}>Monday to Saturday, 10 am – 6 pm</Text>
        </Card>
        <Card style={{ backgroundColor: C.soft, borderColor: C.accent, gap: 4 }}>
          <Text style={st.itemTitle}>Need urgent help?</Text>
          <Text style={st.bodyText}>
            If you or your family need food, medicine or shelter today, create a request in the app. A verified NGO
            near you will be assigned.
          </Text>
        </Card>
      </Body>
    </Screen>
  );
}

function ContactRow({ icon, label, value, onPress }: { icon: string; label: string; value: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.contactRow, pressed && st.pressed]}>
      <View style={st.iconBubble}>
        <Text style={{ fontSize: 18 }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={st.tiny}>{label}</Text>
        <Text style={st.itemTitle}>{value}</Text>
      </View>
      <Text style={st.chevron}>›</Text>
    </Pressable>
  );
}

export function Transparency({ onBack }: { onBack: () => void }) {
  const spentPct = Math.round((transparency.spent / transparency.raised) * 100);
  return (
    <Screen>
      <TopBar title="Transparency" subtitle="Where every rupee goes" onBack={onBack} />
      <Body>
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <StatTile icon="💰" value={`₹${(transparency.raised / 100000).toFixed(1)}L`} label="Raised this year" tone="navy" />
          <StatTile icon="📤" value={`₹${(transparency.spent / 100000).toFixed(1)}L`} label="Spent on programmes" tone="amber" />
        </View>
        <Card style={{ gap: S.sm }}>
          <View style={st.rowBetween}>
            <Text style={st.itemTitle}>Utilisation</Text>
            <Text style={st.pct}>{spentPct}%</Text>
          </View>
          <Progress value={transparency.spent} max={transparency.raised} height={10} />
          <Text style={st.meta}>
            {transparency.adminShare}% goes to admin and operations. {100 - transparency.adminShare}% reaches programmes
            directly.
          </Text>
        </Card>
        <SectionHeader title="Expense breakdown" />
        <Card style={{ gap: S.md }}>
          {expenses.map((item) => (
            <View key={item.label} style={{ gap: 5 }}>
              <View style={st.rowBetween}>
                <Text style={st.expenseLabel}>{item.label}</Text>
                <Text style={st.expenseValue}>{formatINR(item.amount)}</Text>
              </View>
              <Progress value={item.share} max={100} color={C.secondary} height={6} />
            </View>
          ))}
        </Card>
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <StatTile value={String(transparency.beneficiaries)} label="Lives reached" />
          <StatTile value={String(transparency.audits)} label="Independent audits" />
        </View>
        <Text style={[font.small, { textAlign: 'center' }]}>
          Audited accounts are published every year. Ask for the latest report at support@lohws.org.
        </Text>
      </Body>
    </Screen>
  );
}

export function About({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="About LOHWS" subtitle="Light of Human Welfare Society" onBack={onBack} />
      <Body>
        <HeroCard>
          <Text style={st.heroKicker}>SINCE 2019 • JABALPUR</Text>
          <Text style={st.heroTitle}>Dignity, not charity.</Text>
          <Text style={st.heroText}>
            We connect donors, verified NGOs and families who need help — so support reaches the right hands with proof
            at every step.
          </Text>
        </HeroCard>
        <Card style={{ gap: S.sm }}>
          <Text style={st.itemTitle}>Our mission</Text>
          <Text style={st.bodyText}>
            LOHWS exists to make giving transparent and receiving dignified. Every request is verified by a field
            team, every donation is receipted, and every delivery is backed by photos and signatures.
          </Text>
        </Card>
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <StatTile value="₹12.4L" label="Given this year" tone="navy" />
          <StatTile value="6,200+" label="Lives reached" tone="amber" />
          <StatTile value="48" label="Partner NGOs" />
        </View>
        <SectionHeader title="Credentials" action="See all" onAction={() => {}} />
        <Card style={{ paddingVertical: S.xs }}>
          {certificates.slice(0, 4).map((item) => (
            <ListRow key={item.id} emoji="📄" title={item.title} subtitle={`${item.issuer} • ${item.year}`} right={<Badge label="Verified" tone="success" />} />
          ))}
        </Card>
      </Body>
    </Screen>
  );
}

export function Terms({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="Terms and privacy" subtitle="Version 1.0 • Demo copy" onBack={onBack} />
      <Body>
        {[
          ['Using the app', 'You must provide accurate details when creating a request or donating. Requests are verified by an NGO field team before any delivery.'],
          ['Donations', 'Donations are voluntary. Eligible donations receive an 80G receipt. LOHWS does not offer refunds once a donation is settled.'],
          ['Privacy', 'We store your name, phone, city and activity to run the service. We never sell personal data or publish your identity without consent.'],
          ['Requests', 'A request may be declined if it cannot be verified or is outside our partner network. You can track every status change in the app.'],
          ['Conduct', 'Harassment of field staff or false claims can lead to your account being suspended.'],
        ].map(([title, text]) => (
          <Card key={title} style={{ gap: S.xs }}>
            <Text style={st.itemTitle}>{title}</Text>
            <Text style={st.bodyText}>{text}</Text>
          </Card>
        ))}
        <Text style={[font.small, { textAlign: 'center' }]}>
          This is demo copy. Final legal text will be added before public launch.
        </Text>
      </Body>
    </Screen>
  );
}

export function Gallery({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="Stories and gallery" subtitle="Real updates from the field" onBack={onBack} />
      <Body>
        <View style={st.mosaic}>
          {['🧣', '🎒', '💧', '🍚', '🩺', '🏠'].map((emoji) => (
            <View key={emoji} style={st.mosaicTile}>
              <Text style={{ fontSize: 34 }}>{emoji}</Text>
            </View>
          ))}
        </View>
        <SectionHeader title="Latest stories" />
        {stories.map((story) => (
          <Card key={story.id} style={{ gap: S.sm }}>
            <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}>
              <View style={st.eventArt}>
                <Text style={{ fontSize: 28 }}>{story.emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.itemTitle}>{story.title}</Text>
                <Text style={st.meta}>{story.read}</Text>
              </View>
            </View>
            <Text style={st.bodyText}>{story.excerpt}</Text>
          </Card>
        ))}
      </Body>
    </Screen>
  );
}

const INTERESTS = ['Distribution', 'Packing', 'Health camps', 'Teaching', 'Photography', 'Driving'];

export function Volunteer({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const canSubmit = name.trim().length > 1 && phone.replace(/\D/g, '').length === 10 && picked.length > 0;

  return (
    <Screen>
      <TopBar title="Volunteer sign-up" subtitle="Give a few hours, change a day" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <HeroCard style={{ backgroundColor: C.secondary }}>
          <Text style={st.heroKicker}>JOIN THE FIELD TEAM</Text>
          <Text style={st.heroTitle}>Volunteers make delivery possible.</Text>
        </HeroCard>
        <Field label="Full name" placeholder="Your name" value={name} onChangeText={setName} />
        <Field
          label="Mobile number"
          placeholder="98765 43210"
          keyboardType="number-pad"
          maxLength={10}
          value={phone}
          onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
        />
        <Field label="Area" placeholder="e.g. Adhartal, Jabalpur" value={area} onChangeText={setArea} />
        <SectionHeader title="How can you help?" />
        <View style={st.chipWrap}>
          {INTERESTS.map((item) => {
            const on = picked.includes(item);
            return (
              <Pressable
                key={item}
                onPress={() => setPicked((prev) => (on ? prev.filter((x) => x !== item) : [...prev, item]))}
                style={({ pressed }) => [st.chip, on && st.chipOn, pressed && st.pressed]}
              >
                <Text style={[st.chipText, on && st.chipTextOn]}>{item}</Text>
              </Pressable>
            );
          })}
        </View>
      </Body>
      <View style={st.stickyBar}>
        <Button label="Create volunteer pass" icon="✓" disabled={!canSubmit} onPress={onDone} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

export function VolunteerPass({ onBack, name }: { onBack: () => void; name: string }) {
  return (
    <Screen>
      <TopBar title="Volunteer pass" subtitle="Show this at the venue" onBack={onBack} />
      <Body>
        <Card style={{ backgroundColor: C.primary, borderColor: C.primary, gap: S.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <View style={st.passMark}>
              <Text style={st.passMarkText}>L</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.passBrand}>LOHWS VOLUNTEER</Text>
              <Text style={st.passName}>{name || 'Rahul Sharma'}</Text>
            </View>
            <View style={st.passQr}>
              <Text style={{ fontSize: 26 }}>▦</Text>
            </View>
          </View>
          <View style={st.passRow}>
            <View style={{ flex: 1 }}>
              <Text style={st.passLabel}>PASS ID</Text>
              <Text style={st.passValue}>LOHWS-VOL-2026-0193</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.passLabel}>VALID TILL</Text>
              <Text style={st.passValue}>31 Mar 2027</Text>
            </View>
          </View>
          <View style={st.passRow}>
            <View style={{ flex: 1 }}>
              <Text style={st.passLabel}>ROLE</Text>
              <Text style={st.passValue}>Distribution volunteer</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.passLabel}>ZONE</Text>
              <Text style={st.passValue}>Adhartal, Jabalpur</Text>
            </View>
          </View>
        </Card>
        <Card style={{ gap: S.sm }}>
          <Text style={st.itemTitle}>What happens next</Text>
          <Text style={st.bodyText}>
            Our team will call you before the next drive. Carry a government ID on the day. You will get a briefing and
            a volunteer t-shirt at the venue.
          </Text>
        </Card>
        <Text style={[font.small, { textAlign: 'center' }]}>This pass is issued in the demo and is not a legal ID.</Text>
      </Body>
    </Screen>
  );
}

const st = StyleSheet.create({
  pressed: { opacity: 0.75 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.md },
  iconBubble: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { fontSize: 15, fontWeight: '700', color: C.ink },
  meta: { ...font.small, fontSize: 11, marginTop: 1 },
  bodyText: { ...font.small, fontSize: 13, lineHeight: 19 },
  tiny: { ...font.small, fontSize: 10, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  unreadDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.accent },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    backgroundColor: C.card,
    borderRadius: R.lg,
    padding: S.lg,
    borderWidth: 1.5,
    borderColor: C.line,
  },
  langCardOn: { borderColor: C.primary, backgroundColor: '#F3F6FC' },
  langMark: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langMarkOn: { backgroundColor: C.accent },
  langMarkText: { fontSize: 19, fontWeight: '800', color: C.primary },
  check: { color: C.primary, fontSize: 20, fontWeight: '900' },
  toggle: {
    width: 47,
    height: 28,
    borderRadius: R.pill,
    backgroundColor: '#E6DCCB',
    padding: 3,
    justifyContent: 'center',
  },
  toggleOn: { backgroundColor: C.primary },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.white },
  knobOn: { alignSelf: 'flex-end' },
  heroKicker: { color: C.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.3 },
  heroTitle: { color: C.white, fontSize: 23, fontWeight: '800', lineHeight: 29, marginTop: 4 },
  heroText: { color: '#CBD6EF', fontSize: 13, lineHeight: 20, marginTop: 4 },
  code: { fontSize: 12, fontWeight: '700', color: C.secondary, letterSpacing: 0.6 },
  eventArt: {
    width: 58,
    height: 58,
    borderRadius: R.md,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  place: { fontSize: 11, color: C.secondary, fontWeight: '600' },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  chevron: { fontSize: 22, color: C.muted },
  pct: { fontSize: 16, fontWeight: '800', color: C.primary },
  expenseLabel: { fontSize: 12, fontWeight: '600', color: C.ink },
  expenseValue: { fontSize: 12, fontWeight: '800', color: C.primary },
  mosaic: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  mosaicTile: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: R.md,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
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
  passMark: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passMarkText: { color: C.primaryDark, fontSize: 25, fontWeight: '900' },
  passBrand: { color: C.accent, fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  passName: { color: C.white, fontSize: 18, fontWeight: '800' },
  passQr: { backgroundColor: C.white, borderRadius: 10, padding: 4 },
  passRow: { flexDirection: 'row', gap: S.md, borderTopWidth: 1, borderTopColor: '#3A517F', paddingTop: S.sm },
  passLabel: { color: '#9FB0D4', fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  passValue: { color: C.white, fontSize: 12, fontWeight: '700', marginTop: 2 },
});
