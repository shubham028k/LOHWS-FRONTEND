import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar, Badge, Body, Button, Card, Field, Progress, Screen, SectionHeader, TopBar } from '../components';
import { Campaign, formatINR } from '../data';
import { C, R, S, font, shadow } from '../theme';

export function EditProfile({
  name,
  phone,
  onBack,
  onSave,
}: {
  name: string;
  phone: string;
  onBack: () => void;
  onSave: (next: { name: string; phone: string; email: string; city: string }) => void;
}) {
  const [nextName, setNextName] = useState(name);
  const [nextPhone, setNextPhone] = useState(phone || '98765 43210');
  const [email, setEmail] = useState('rahul.sharma@example.com');
  const [city, setCity] = useState('Jabalpur, Madhya Pradesh');
  const valid = nextName.trim().length > 1 && nextPhone.replace(/\D/g, '').length >= 10;

  return (
    <Screen>
      <TopBar title="Edit profile" subtitle="Your details" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={{ alignItems: 'center', gap: S.sm }}>
          <Avatar name={nextName || name} size={70} />
          <Pressable onPress={() => Alert.alert('Photo', 'Camera access will be enabled in the production build.')}>
            <Text style={st.link}>Change photo</Text>
          </Pressable>
        </Card>

        <Field label="Full name" value={nextName} onChangeText={setNextName} placeholder="Your name" />
        <Field
          label="Mobile number"
          keyboardType="phone-pad"
          value={nextPhone}
          onChangeText={setNextPhone}
          placeholder="98765 43210"
        />
        <Field
          label="Email (optional)"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
        />
        <Field label="City" value={city} onChangeText={setCity} placeholder="City and state" />

        <Card style={{ backgroundColor: C.soft, borderColor: C.accent, gap: 4 }}>
          <Text style={st.smallLabel}>Privacy</Text>
          <Text style={st.bodyText}>
            Your phone number is only shared with the NGO handling your request. Donors see your name only if you
            choose to share your story.
          </Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button
          label="Save changes"
          icon="✓"
          disabled={!valid}
          onPress={() => onSave({ name: nextName.trim(), phone: nextPhone, email, city })}
          style={{ flex: 1 }}
        />
      </View>
    </Screen>
  );
}

const COUNTRIES = ['India'];
const CITIES = ['Jabalpur', 'Bhopal', 'Indore', 'Katni', 'Nagpur'];

export function Place({
  onBack,
  onDone,
  initialCity,
}: {
  onBack: () => void;
  onDone: (city: string) => void;
  initialCity?: string;
}) {
  const [country, setCountry] = useState('India');
  const [city, setCity] = useState(initialCity ?? 'Jabalpur');
  return (
    <Screen>
      <TopBar title="Country and city" subtitle="Helps us show nearby NGOs" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <SectionHeader title="Country" />
        <View style={st.chipWrap}>
          {COUNTRIES.map((item) => {
            const on = country === item;
            return (
              <Pressable
                key={item}
                onPress={() => setCountry(item)}
                style={({ pressed }) => [st.chip, on && st.chipOn, pressed && st.pressed]}
              >
                <Text style={[st.chipText, on && st.chipTextOn]}>{item}</Text>
              </Pressable>
            );
          })}
        </View>

        <SectionHeader title="City" />
        <View style={st.chipWrap}>
          {CITIES.map((item) => {
            const on = city === item;
            return (
              <Pressable
                key={item}
                onPress={() => setCity(item)}
                style={({ pressed }) => [st.chip, on && st.chipOn, pressed && st.pressed]}
              >
                <Text style={[st.chipText, on && st.chipTextOn]}>{item}</Text>
              </Pressable>
            );
          })}
        </View>

        <Field
          label="Or type your city"
          value={city}
          onChangeText={setCity}
          placeholder="City name"
        />

        <Card style={{ gap: S.sm }}>
          <Text style={st.title}>Why we ask</Text>
          <Text style={st.bodyText}>
            Location decides which verified NGOs can reach you. Jabalpur has 12 partner organisations; nearby districts
            have 4.
          </Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button
          label="Use this location"
          icon="📍"
          disabled={city.trim().length < 2}
          onPress={() => onDone(city.trim())}
          style={{ flex: 1 }}
        />
      </View>
    </Screen>
  );
}

export function Done({
  title,
  text,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}: {
  title: string;
  text: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  return (
    <Screen>
      <Body contentStyle={{ justifyContent: 'center', flexGrow: 1 }}>
        <View style={st.doneWrap}>
          <View style={st.doneCircle}>
            <Text style={st.doneCheck}>✓</Text>
          </View>
          <Text style={st.doneTitle}>{title}</Text>
          <Text style={[st.bodyText, { textAlign: 'center' }]}>{text}</Text>
          <View style={{ alignSelf: 'stretch', gap: S.sm, marginTop: S.md }}>
            <Button label={primaryLabel} onPress={onPrimary} />
            {secondaryLabel && onSecondary ? (
              <Button label={secondaryLabel} variant="ghost" onPress={onSecondary} />
            ) : null}
          </View>
        </View>
      </Body>
    </Screen>
  );
}

export function PublicCampaign({
  campaign,
  onBack,
  onDonate,
}: {
  campaign: Campaign;
  onBack: () => void;
  onDonate: () => void;
}) {
  return (
    <Screen>
      <TopBar title="Campaign page" subtitle="Public preview" onBack={onBack} />
      <Body contentStyle={{ paddingBottom: 110 }}>
        <Card style={[st.hero, shadow]}>
          <Text style={{ fontSize: 44 }}>{campaign.emoji}</Text>
          <Text style={st.heroTitle}>{campaign.title}</Text>
          <Badge label={campaign.ngo} tone="navy" />
        </Card>

        <Card style={{ gap: S.sm }}>
          <Progress value={campaign.raised} max={campaign.goal} />
          <View style={st.rowBetween}>
            <Text style={st.raised}>{formatINR(campaign.raised)} raised</Text>
            <Text style={st.meta}>of {formatINR(campaign.goal)}</Text>
          </View>
          <View style={st.rowBetween}>
            <Text style={st.meta}>{campaign.donors} donors</Text>
            <Text style={st.meta}>{campaign.daysLeft} days left</Text>
          </View>
        </Card>

        <SectionHeader title="About this campaign" />
        <Text style={st.bodyText}>{campaign.summary}</Text>

        <SectionHeader title="What your money does" />
        <Card style={{ gap: S.sm }}>
          {[
            ['₹500', 'Ration kit for one family for two weeks'],
            ['₹1,000', 'Winter kit with blanket and warm clothes'],
            ['₹2,500', 'School kit for two children'],
          ].map(([amount, text]) => (
            <View key={amount} style={st.rowBetween}>
              <Text style={st.amount}>{amount}</Text>
              <Text style={[st.meta, { flex: 1, textAlign: 'right' }]}>{text}</Text>
            </View>
          ))}
        </Card>

        <Card style={{ backgroundColor: C.soft, borderColor: C.accent, gap: 4 }}>
          <Text style={st.smallLabel}>Verified by LOHWS</Text>
          <Text style={st.bodyText}>
            Field visits, delivery photos and recipient signatures are checked before funds are released.
          </Text>
        </Card>
      </Body>
      <View style={st.stickyBar}>
        <Button label="Donate to this campaign" icon="❤️" onPress={onDonate} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  pressed: { opacity: 0.75 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.md },
  title: { fontSize: 15, fontWeight: '800', color: C.ink },
  meta: { ...font.small, fontSize: 11 },
  bodyText: { ...font.small, fontSize: 13, lineHeight: 19 },
  smallLabel: { fontSize: 10, color: C.muted, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase' },
  link: { fontSize: 13, fontWeight: '700', color: C.primary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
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
  doneWrap: { alignItems: 'center', gap: S.md, paddingHorizontal: S.lg },
  doneCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#E3F5EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneCheck: { fontSize: 46, color: C.success, fontWeight: '900' },
  doneTitle: { fontSize: 26, fontWeight: '900', color: C.ink, textAlign: 'center' },
  hero: { backgroundColor: C.primary, borderColor: C.primary, alignItems: 'center', gap: S.sm },
  heroTitle: { fontSize: 22, fontWeight: '900', color: C.white, textAlign: 'center', lineHeight: 29 },
  raised: { fontSize: 18, fontWeight: '900', color: C.primary },
  amount: { fontSize: 15, fontWeight: '900', color: C.primary, width: 64 },
});
