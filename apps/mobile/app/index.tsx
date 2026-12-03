import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppRoot } from '../src/AppRoot';

export default function Index() {
  return (
    <SafeAreaProvider>
      <AppRoot />
    </SafeAreaProvider>
  );
}
