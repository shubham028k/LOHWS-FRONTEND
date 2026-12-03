import { useEffect, useState } from 'react';
import { BackHandler, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomBar } from './components';
import { Lang, Role } from './data';
import { AppScreen, ScreenName, TABS } from './nav';
import { Approvals, Finance } from './screens/Admin';
import { AuthFlow } from './screens/Auth';
import { CampaignDetail, Campaigns, Donate, History } from './screens/Donor';
import { Queue, Stock } from './screens/Field';
import { Home } from './screens/Home';
import { Profile } from './screens/Profile';
import { NewRequest, Requests } from './screens/Seeker';
import { WebPreview } from './screens/WebPreview';
import { C } from './theme';

type Stage = 'auth' | 'app';

const NAMES: Record<Role, string> = {
  donor: 'Rahul',
  seeker: 'Sunita',
  field: 'Priya',
  admin: 'Arjun',
};

export function AppRoot() {
  const [stage, setStage] = useState<Stage>('auth');
  const [role, setRole] = useState<Role>('donor');
  const [language, setLanguage] = useState<Lang>('en');
  const [phone, setPhone] = useState('');
  const [stack, setStack] = useState<AppScreen[]>([{ name: 'home' }]);

  const current = stack[stack.length - 1] ?? { name: 'home' as ScreenName };
  const name = NAMES[role];

  const push = (screen: AppScreen) => setStack((prev) => [...prev, screen]);
  const pop = () => setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  const goTab = (key: ScreenName) => setStack([{ name: key }]);

  useEffect(() => {
    if (stage !== 'app') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        pop();
        return true;
      }
      const home = TABS[role][0]?.key ?? 'home';
      if (current.name !== home) {
        setStack([{ name: home }]);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stage, stack, role, current.name]);

  const signOut = () => {
    setStage('auth');
    setStack([{ name: 'home' }]);
    setPhone('');
  };

  if (stage === 'auth') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" />
        <AuthFlow
          onDone={({ role: nextRole, language: nextLanguage, phone: nextPhone }) => {
            setRole(nextRole);
            setLanguage(nextLanguage);
            setPhone(nextPhone);
            setStack([{ name: 'home' }]);
            setStage('app');
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.body}>
        {renderScreen()}
        {stack.length === 1 ? (
          <BottomBar tabs={TABS[role]} active={current.name} onTab={(key) => goTab(key as ScreenName)} />
        ) : null}
      </View>
    </SafeAreaView>
  );

  function renderScreen() {
    switch (current.name) {
      case 'campaigns':
        return <Campaigns onOpen={(id) => push({ name: 'campaign', id })} />;
      case 'campaign':
        return (
          <CampaignDetail
            id={current.id}
            onBack={pop}
            onDonate={(id) => push({ name: 'donate', id })}
          />
        );
      case 'donate':
        return (
          <Donate
            id={current.id}
            onBack={pop}
            onDone={() => setStack([{ name: 'history' }])}
          />
        );
      case 'history':
        return <History />;
      case 'requests':
        return <Requests onNew={() => push({ name: 'newRequest' })} />;
      case 'newRequest':
        return <NewRequest onBack={pop} onDone={() => setStack([{ name: 'requests' }])} />;
      case 'queue':
        return <Queue />;
      case 'stock':
        return <Stock />;
      case 'approvals':
        return <Approvals />;
      case 'finance':
        return <Finance />;
      case 'profile':
        return (
          <Profile
            name={name}
            role={role}
            language={language}
            phone={phone}
            onToggleLanguage={() => setLanguage((prev) => (prev === 'en' ? 'hi' : 'en'))}
            onOpenWeb={() => push({ name: 'web' })}
            onSignOut={signOut}
          />
        );
      case 'web':
        return <WebPreview onBack={pop} />;
      case 'home':
      default:
        return <Home role={role} name={name} language={language} onNavigate={push} />;
    }
  }
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  body: { flex: 1 },
});
