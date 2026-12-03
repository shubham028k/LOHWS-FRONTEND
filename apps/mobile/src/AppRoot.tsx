import { useEffect, useState } from 'react';
import { BackHandler, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomBar } from './components';
import { Lang, Role, approvals, campaigns } from './data';
import { AppScreen, ScreenName, TABS } from './nav';
import { Approvals, Finance } from './screens/Admin';
import {
  AuditLog,
  CampaignControl,
  DonorHistory,
  DonorProfile,
  NgoVetting,
  PartnerNgos,
  Payout,
  ReviewApplication,
  ReviewFund,
  TeamContactSettings,
  TeamRoles,
} from './screens/AdminExtra';
import { AuthFlow } from './screens/Auth';
import { CampaignDetail, Campaigns, Donate, History } from './screens/Donor';
import { BankPay, Impact, Pledge, Receipt, Recipients } from './screens/DonorExtra';
import { Queue, Stock } from './screens/Field';
import {
  Batches,
  CaseDetails,
  DispatchDrives,
  DriveSign,
  Manifest,
  PledgeIntake,
  QualityCheck,
  VisitReport,
} from './screens/FieldExtra';
import { Home } from './screens/Home';
import { Profile } from './screens/Profile';
import { ConfirmReceipt, Fundraiser, FundraiserStatus, NewRequest, Requests, Track } from './screens/Seeker';
import {
  About,
  Contact,
  Events,
  Gallery,
  Help,
  LangSettings,
  NotifSettings,
  Notifications,
  Privacy,
  Settings,
  Terms,
  Transparency,
  Trust,
  Volunteer,
  VolunteerPass,
} from './screens/Shared';
import { WebPreview } from './screens/WebPreview';
import {
  Beneficiaries,
  NgoDashboard,
  NgoProfileScreen,
  ProjectDetail,
  Projects,
  Volunteers,
} from './screens/Ngo';
import { Done, EditProfile, Place, PublicCampaign } from './screens/SharedExtra';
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
  const [reviewed, setReviewed] = useState<Record<string, 'approved' | 'rejected'>>({});
  const [names, setNames] = useState<Record<Role, string>>(NAMES);

  const current = stack[stack.length - 1] ?? { name: 'home' as ScreenName };
  const name = names[role];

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
        return (
          <History
            onOpen={(id) => push({ name: 'receipt', id })}
            onPledge={() => push({ name: 'pledge' })}
            onBankPay={() => push({ name: 'bankpay' })}
          />
        );
      case 'receipt':
        return (
          <Receipt
            id={current.id}
            onBack={pop}
            onClose={() => setStack([{ name: 'history' }])}
          />
        );
      case 'impact':
        return <Impact onBack={pop} onOpenCampaign={(id) => push({ name: 'campaign', id })} />;
      case 'recipients':
        return <Recipients onBack={pop} onDonate={(id) => push({ name: 'donate', id })} />;
      case 'pledge':
        return <Pledge onBack={pop} onDone={() => setStack([{ name: 'history' }])} />;
      case 'bankpay':
        return <BankPay onBack={pop} onDone={() => setStack([{ name: 'history' }])} />;
      case 'upi':
        return <BankPay initial="upi" onBack={pop} onDone={() => setStack([{ name: 'history' }])} />;
      case 'cardpay':
        return <BankPay initial="card" onBack={pop} onDone={() => setStack([{ name: 'history' }])} />;
      case 'notifications':
        return <Notifications onBack={pop} />;
      case 'settings':
        return (
          <Settings
            onBack={pop}
            onNavigate={(screen) => {
              if (screen.name === 'langset' || screen.name === 'notifset' || screen.name === 'privacy' || screen.name === 'help' || screen.name === 'contact' || screen.name === 'about' || screen.name === 'terms') {
                push(screen);
              }
            }}
          />
        );
      case 'langset':
        return (
          <LangSettings
            onBack={pop}
            language={language}
            onChange={(next) => setLanguage(next)}
          />
        );
      case 'notifset':
        return <NotifSettings onBack={pop} />;
      case 'privacy':
        return <Privacy onBack={pop} />;
      case 'help':
        return <Help onBack={pop} />;
      case 'trust':
        return <Trust onBack={pop} />;
      case 'events':
        return <Events onBack={pop} />;
      case 'contact':
        return <Contact onBack={pop} />;
      case 'transparency':
        return <Transparency onBack={pop} />;
      case 'about':
        return <About onBack={pop} />;
      case 'terms':
        return <Terms onBack={pop} />;
      case 'gallery':
        return <Gallery onBack={pop} />;
      case 'volunteer':
        return <Volunteer onBack={pop} onDone={() => setStack([{ name: 'pass' }])} />;
      case 'pass':
        return <VolunteerPass onBack={pop} name={name} />;
      case 'ngodash':
        return <NgoDashboard onBack={pop} onNavigate={push} />;
      case 'ngoprofile':
        return <NgoProfileScreen onBack={pop} />;
      case 'projects':
        return <Projects onBack={pop} onOpen={(id) => push({ name: 'project', id })} />;
      case 'project':
        return <ProjectDetail id={current.id} onBack={pop} />;
      case 'volunteers':
        return <Volunteers onBack={pop} />;
      case 'beneficiaries':
        return <Beneficiaries onBack={pop} />;
      case 'editprofile':
        return (
          <EditProfile
            name={name}
            phone={phone}
            onBack={pop}
            onSave={(next) => {
              setNames((prev) => ({ ...prev, [role]: next.name }));
              setPhone(next.phone);
              setStack([{ name: 'profile' }]);
            }}
          />
        );
      case 'place':
        return <Place onBack={pop} onDone={() => pop()} />;
      case 'done':
        return (
          <Done
            title="All done"
            text="Your action is complete. You can track everything from your home screen."
            primaryLabel="Go home"
            onPrimary={() => setStack([{ name: 'home' }])}
          />
        );
      case 'webcampaign':
        return (
          <PublicCampaign
            campaign={campaigns[0]!}
            onBack={pop}
            onDonate={() => push({ name: 'donate', id: campaigns[0]?.id })}
          />
        );
      case 'requests':
        return (
          <Requests
            onNew={() => push({ name: 'newRequest' })}
            onOpen={(id) => push({ name: 'track', id })}
            onFundraiser={() => push({ name: 'fundform' })}
          />
        );
      case 'newRequest':
        return <NewRequest onBack={pop} onDone={() => setStack([{ name: 'requests' }])} />;
      case 'track':
        return <Track id={current.id} onBack={pop} onSign={(id) => push({ name: 'sign', id })} />;
      case 'sign':
        return (
          <ConfirmReceipt
            id={current.id}
            onBack={pop}
            onDone={() => setStack([{ name: 'requests' }])}
          />
        );
      case 'fundform':
        return <Fundraiser onBack={pop} onDone={() => setStack([{ name: 'fundstatus' }])} />;
      case 'fundstatus':
        return <FundraiserStatus onBack={pop} />;
      case 'queue':
        return <Queue onOpen={(id) => push({ name: 'case', id })} />;
      case 'stock':
        return <Stock onOpenBatches={() => push({ name: 'batches' })} onOpenIntake={() => push({ name: 'intake' })} />;
      case 'case':
        return (
          <CaseDetails
            id={current.id}
            onBack={pop}
            onStartVisit={() => push({ name: 'visit', id: current.id })}
          />
        );
      case 'visit':
        return <VisitReport id={current.id} onBack={pop} onDone={() => setStack([{ name: 'queue' }])} />;
      case 'batches':
        return <Batches onBack={pop} onQc={(id) => push({ name: 'qc', id })} />;
      case 'intake':
        return <PledgeIntake onBack={pop} />;
      case 'qc':
        return <QualityCheck id={current.id} onBack={pop} onDone={() => setStack([{ name: 'batches' }])} />;
      case 'drives':
        return <DispatchDrives onBack={pop} onOpen={(id) => push({ name: 'manifest', id })} />;
      case 'manifest':
        return <Manifest id={current.id} onBack={pop} onSign={() => push({ name: 'drivesign', id: current.id })} />;
      case 'drivesign':
        return <DriveSign onBack={pop} onDone={() => setStack([{ name: 'drives' }])} />;
      case 'approvals':
        return (
          <Approvals
            onReview={(id) => {
              const item = approvals.find((a) => a.id === id);
              push({ name: item?.kind === 'Campaign' ? 'reviewfund' : 'review', id });
            }}
            reviewed={reviewed}
          />
        );
      case 'review':
        return (
          <ReviewApplication
            id={current.id}
            onBack={pop}
            onDone={() => {
              if (current.id) setReviewed((prev) => ({ ...prev, [current.id!]: 'approved' }));
              setStack([{ name: 'approvals' }]);
            }}
          />
        );
      case 'reviewfund':
        return <ReviewFund id={current.id} onBack={pop} onDone={() => setStack([{ name: 'live' }])} />;
      case 'live':
        return <CampaignControl onBack={pop} />;
      case 'payout':
        return <Payout onBack={pop} onDone={() => setStack([{ name: 'finance' }])} />;
      case 'ngos':
        return <PartnerNgos onBack={pop} onOpen={(name) => push({ name: 'ngo', id: name })} />;
      case 'ngo':
        return <NgoVetting name={current.id} onBack={pop} onDone={() => setStack([{ name: 'ngos' }])} />;
      case 'audit':
        return <AuditLog onBack={pop} />;
      case 'team':
        return <TeamRoles onBack={pop} />;
      case 'donorlist':
        return <DonorHistory onBack={pop} onOpen={(name) => push({ name: 'donor', id: name })} />;
      case 'donor':
        return <DonorProfile name={current.id} onBack={pop} />;
      case 'contactset':
        return <TeamContactSettings onBack={pop} />;
      case 'finance':
        return (
          <Finance
            onPayout={() => push({ name: 'payout' })}
            onAudit={() => push({ name: 'audit' })}
          />
        );
      case 'profile':
        return (
          <Profile
            name={name}
            role={role}
            language={language}
            phone={phone}
            onNavigate={push}
            onEdit={() => push({ name: 'editprofile' })}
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
