import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, Field, Screen } from '../components';
import { ROLES, Role, Lang } from '../data';
import { C, R, S, font, shadow } from '../theme';

type Step = 'welcome' | 'language' | 'role' | 'phone' | 'otp';

const ORDER: Step[] = ['welcome', 'language', 'role', 'phone', 'otp'];

export function AuthFlow({ onDone }: { onDone: (v: { role: Role; language: Lang; phone: string }) => void }) {
  const [step, setStep] = useState<Step>('welcome');
  const [language, setLanguage] = useState<Lang>('en');
  const [role, setRole] = useState<Role>('donor');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  const goBack = () => {
    const i = ORDER.indexOf(step);
    if (i <= 0) return false;
    setStep(ORDER[i - 1] ?? 'welcome');
    setError('');
    return true;
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => sub.remove();
  }, [step]);

  const next = () => {
    const i = ORDER.indexOf(step);
    const target = ORDER[i + 1];
    if (target) setStep(target);
  };

  const verify = () => {
    if (otp.replace(/\D/g, '').length !== 6) {
      setError('6 digit OTP daalo');
      return;
    }
    onDone({ role, language, phone });
  };

  if (step === 'welcome') {
    return (
      <Screen>
        <Body contentStyle={{ paddingTop: S.xxl }}>
          <View style={st.brandRow}>
            <View style={st.brandMark}>
              <Text style={st.brandMarkText}>L</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.brandName}>LOHWS</Text>
              <Text style={st.brandSub}>Light of Human Welfare Society</Text>
            </View>
          </View>

          <View style={[st.hero, shadow]}>
            <Text style={st.heroKicker}>COMMUNITY • DIGNITY • TRUST</Text>
            <Text style={st.heroTitle}>Help reaches the right hands.</Text>
            <Text style={st.heroText}>
              Donate with confidence, request essentials with dignity, and track every step from pledge to delivery.
            </Text>
            <View style={st.heroStats}>
              <View style={{ flex: 1 }}>
                <Text style={st.heroStatValue}>₹12.4L</Text>
                <Text style={st.heroStatLabel}>Given this year</Text>
              </View>
              <View style={st.heroDivider} />
              <View style={{ flex: 1 }}>
                <Text style={st.heroStatValue}>6,200+</Text>
                <Text style={st.heroStatLabel}>Lives reached</Text>
              </View>
              <View style={st.heroDivider} />
              <View style={{ flex: 1 }}>
                <Text style={st.heroStatValue}>48</Text>
                <Text style={st.heroStatLabel}>Partner NGOs</Text>
              </View>
            </View>
          </View>

          <View style={st.pointList}>
            {[
              ['🔒', 'Verified NGOs', 'Every partner is vetted before a campaign goes live.'],
              ['📦', 'Proof of delivery', 'Photos, signatures and stock logs for every dispatch.'],
              ['🧾', 'Transparent money', 'Track where each rupee goes with public receipts.'],
            ].map(([icon, title, text]) => (
              <View key={title} style={st.point}>
                <Text style={st.pointIcon}>{icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={st.pointTitle}>{title}</Text>
                  <Text style={st.pointText}>{text}</Text>
                </View>
              </View>
            ))}
          </View>

          <Button label="Get started" icon="→" onPress={next} />
          <Text style={st.legal}>By continuing you agree to our Terms and Privacy Policy.</Text>
        </Body>
      </Screen>
    );
  }

  if (step === 'language') {
    return (
      <Screen>
        <Body>
          <StepHeader step={2} title="Choose your language" subtitle="Aap apni bhasha me app chala sakte hain." onBack={goBack} />
          <LanguageCard
            title="English"
            subtitle="Continue in English"
            active={language === 'en'}
            onPress={() => setLanguage('en')}
            emoji="A"
          />
          <LanguageCard
            title="हिंदी"
            subtitle="हिंदी में आगे बढ़ें"
            active={language === 'hi'}
            onPress={() => setLanguage('hi')}
            emoji="अ"
          />
          <Button label="Continue" icon="→" onPress={next} style={{ marginTop: S.sm }} />
        </Body>
      </Screen>
    );
  }

  if (step === 'role') {
    return (
      <Screen>
        <Body>
          <StepHeader step={3} title="Choose your role" subtitle="Aap app kaise use karenge?" onBack={goBack} />
          {ROLES.map((item) => {
            const on = role === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setRole(item.key)}
                style={({ pressed }) => [st.roleCard, on && st.roleCardOn, pressed && st.pressed]}
              >
                <View style={[st.roleIcon, on && st.roleIconOn]}>
                  <Text style={{ fontSize: 22 }}>{item.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[st.roleTitle, on && st.roleTitleOn]}>{item.title}</Text>
                  <Text style={[st.roleSubtitle, on && st.roleSubtitleOn]}>{item.subtitle}</Text>
                </View>
                <View style={[st.radio, on && st.radioOn]}>{on ? <View style={st.radioDot} /> : null}</View>
              </Pressable>
            );
          })}
          <Button label="Continue" icon="→" onPress={next} style={{ marginTop: S.sm }} />
        </Body>
      </Screen>
    );
  }

  if (step === 'phone') {
    const digits = phone.replace(/\D/g, '');
    return (
      <Screen>
        <Body>
          <StepHeader step={4} title="Mobile number" subtitle="OTP se verify karenge. Demo me koi bhi 10 digit number chalega." onBack={goBack} />
          <Card style={{ gap: S.sm }}>
            <View style={st.phoneRow}>
              <View style={st.countryCode}>
                <Text style={st.countryCodeText}>+91</Text>
              </View>
              <Field
                style={{ flex: 1 }}
                placeholder="98765 43210"
                keyboardType="number-pad"
                maxLength={10}
                value={phone}
                onChangeText={(v) => {
                  setPhone(v.replace(/\D/g, '').slice(0, 10));
                  setError('');
                }}
              />
            </View>
            {error ? <Text style={st.error}>{error}</Text> : null}
            <Text style={st.helper}>A 6-digit OTP will be sent to this number.</Text>
          </Card>
          <Button
            label="Send OTP"
            icon="→"
            disabled={digits.length !== 10}
            onPress={() => {
              if (digits.length !== 10) {
                setError('10 digit mobile number daalo');
                return;
              }
              next();
            }}
          />
        </Body>
      </Screen>
    );
  }

  return (
    <Screen>
      <Body>
        <StepHeader step={5} title="Verify OTP" subtitle={`Sent to +91 ${phone}`} onBack={goBack} />
        <Card style={{ gap: S.md }}>
          <Field
            label="6-digit code"
            placeholder="123456"
            keyboardType="number-pad"
            maxLength={6}
            value={otp}
            onChangeText={(v) => {
              setOtp(v.replace(/\D/g, '').slice(0, 6));
              setError('');
            }}
            style={{ alignItems: 'center' }}
          />
          {error ? <Text style={st.error}>{error}</Text> : null}
          <Text style={st.helper}>Demo app: koi bhi 6 digit code chalega.</Text>
          <Pressable onPress={() => setOtp('123456')} hitSlop={8}>
            <Text style={st.resend}>Use demo OTP 123456</Text>
          </Pressable>
        </Card>
        <Button label="Verify and continue" icon="✓" disabled={otp.length !== 6} onPress={verify} />
      </Body>
    </Screen>
  );
}

function StepHeader({
  step,
  title,
  subtitle,
  onBack,
}: {
  step: number;
  title: string;
  subtitle: string;
  onBack: () => void;
}) {
  return (
    <View style={{ gap: S.md, marginBottom: S.sm }}>
      <View style={st.stepRow}>
        <Pressable onPress={onBack} style={({ pressed }) => [st.backBtn, pressed && st.pressed]} hitSlop={8}>
          <Text style={st.backIcon}>‹</Text>
        </Pressable>
        <View style={st.stepTrack}>
          <View style={[st.stepFill, { width: `${(step / 5) * 100}%` }]} />
        </View>
        <Text style={st.stepText}>{step}/5</Text>
      </View>
      <Text style={font.h1}>{title}</Text>
      <Text style={font.small}>{subtitle}</Text>
    </View>
  );
}

function LanguageCard({
  title,
  subtitle,
  active,
  onPress,
  emoji,
}: {
  title: string;
  subtitle: string;
  active: boolean;
  onPress: () => void;
  emoji: string;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.langCard, active && st.langCardOn, pressed && st.pressed]}>
      <View style={[st.langIcon, active && st.langIconOn]}>
        <Text style={[st.langIconText, active && { color: C.white }]}>{emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[st.langTitle, active && { color: C.white }]}>{title}</Text>
        <Text style={[st.langSubtitle, active && { color: '#CBD6EF' }]}>{subtitle}</Text>
      </View>
      {active ? <Text style={st.langCheck}>✓</Text> : null}
    </Pressable>
  );
}

const st = StyleSheet.create({
  pressed: { opacity: 0.75 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  brandMark: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkText: { color: C.accent, fontSize: 26, fontWeight: '900' },
  brandName: { fontSize: 22, fontWeight: '900', color: C.ink, letterSpacing: 1 },
  brandSub: { ...font.small, fontSize: 12 },
  hero: { backgroundColor: C.primary, borderRadius: R.xl, padding: S.xl, gap: S.md, marginTop: S.sm },
  heroKicker: { color: C.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  heroTitle: { color: C.white, fontSize: 27, fontWeight: '800', lineHeight: 33, letterSpacing: -0.4 },
  heroText: { color: '#C9D4EA', fontSize: 14, lineHeight: 21 },
  heroStats: { flexDirection: 'row', alignItems: 'center', marginTop: S.sm, gap: S.sm },
  heroStatValue: { color: C.accent, fontSize: 17, fontWeight: '800' },
  heroStatLabel: { color: '#C9D4EA', fontSize: 10, marginTop: 2 },
  heroDivider: { width: 1, height: 30, backgroundColor: '#3A517F' },
  pointList: { gap: S.md, marginVertical: S.sm },
  point: { flexDirection: 'row', gap: S.md, alignItems: 'flex-start' },
  pointIcon: {
    fontSize: 18,
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.soft,
    textAlign: 'center',
    lineHeight: 40,
  },
  pointTitle: { fontSize: 15, fontWeight: '700', color: C.ink },
  pointText: { ...font.small, marginTop: 1 },
  legal: { ...font.small, fontSize: 11, textAlign: 'center' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: S.md },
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
  stepTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#EADCC6', overflow: 'hidden' },
  stepFill: { height: 6, backgroundColor: C.accent },
  stepText: { ...font.small, fontSize: 12, fontWeight: '700' },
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
  langCardOn: { backgroundColor: C.primary, borderColor: C.primary },
  langIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langIconOn: { backgroundColor: '#2B4678' },
  langIconText: { fontSize: 20, fontWeight: '800', color: C.primary },
  langTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  langSubtitle: { ...font.small, marginTop: 2 },
  langCheck: { color: C.accent, fontSize: 20, fontWeight: '800' },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    backgroundColor: C.card,
    borderRadius: R.lg,
    padding: S.lg,
    borderWidth: 1.5,
    borderColor: C.line,
  },
  roleCardOn: { borderColor: C.primary, backgroundColor: '#F3F6FC' },
  roleIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleIconOn: { backgroundColor: C.accent },
  roleTitle: { fontSize: 16, fontWeight: '800', color: C.ink },
  roleTitleOn: { color: C.primary },
  roleSubtitle: { ...font.small, marginTop: 2 },
  roleSubtitleOn: { color: C.secondary },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: C.primary },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: C.primary },
  phoneRow: { flexDirection: 'row', gap: S.sm, alignItems: 'flex-end' },
  countryCode: {
    height: 54,
    paddingHorizontal: S.md,
    borderRadius: R.md,
    borderWidth: 1.5,
    borderColor: C.line,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countryCodeText: { fontSize: 16, fontWeight: '700', color: C.ink },
  error: { color: C.danger, fontSize: 13, fontWeight: '600' },
  helper: { ...font.small, fontSize: 12 },
  resend: { color: C.primary, fontWeight: '700', fontSize: 13 },
});
