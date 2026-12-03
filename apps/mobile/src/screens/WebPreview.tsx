import Constants from 'expo-constants';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Screen, TopBar } from '../components';
import { C, font } from '../theme';

function getUrl() {
  const host = Constants.expoConfig?.hostUri;
  if (host) return `http://${host}/mockup/index.html?v=63`;
  return 'https://lohws-frontend.onrender.com/';
}

export function WebPreview({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <TopBar title="Web demo" subtitle="Full HTML prototype" onBack={onBack} />
      <WebView
        source={{ uri: getUrl() }}
        style={styles.web}
        javaScriptEnabled
        domStorageEnabled
        cacheMode="LOAD_NO_CACHE"
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={font.small}>Loading prototype…</Text>
          </View>
        )}
        renderError={() => (
          <View style={styles.loading}>
            <Text style={font.h3}>Could not load the web demo</Text>
            <Text style={[font.small, { textAlign: 'center' }]}>
              Check your internet connection, or open https://lohws-frontend.onrender.com in a browser.
            </Text>
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: C.bg },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
});
