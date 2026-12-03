import Constants from 'expo-constants';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, BackHandler, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

// In development the mockup comes from the local Expo server. In a standalone
// APK/IPA there is no dev server, so it loads the deployed website instead.
const MOCKUP_VERSION = '63';
const PRODUCTION_MOCKUP_URL =
  (Constants.expoConfig?.extra as { mockupUrl?: string } | undefined)?.mockupUrl ??
  'https://lohws-frontend.onrender.com/';

function getMockupUrl() {
  const host = Constants.expoConfig?.hostUri;
  if (host) {
    return `http://${host}/mockup/index.html?v=${MOCKUP_VERSION}`;
  }
  return PRODUCTION_MOCKUP_URL;
}

// The mockup owns its own screen stack. Sending Android's back press into its
// `back()` function keeps the app open and navigates one screen back instead.
const BACK_SCRIPT = `
  (function () {
    try {
      if (typeof back === 'function') {
        back();
        return;
      }
    } catch (error) {}

    try {
      if (window.history && window.history.length > 1) {
        window.history.back();
      }
    } catch (error) {}
  })();
  true;
`;

export default function Index() {
  const webViewRef = useRef<WebView>(null);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      const webView = webViewRef.current;
      if (!webView) return false;

      webView.injectJavaScript(BACK_SCRIPT);
      return true;
    });

    return () => subscription.remove();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ uri: getMockupUrl() }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        cacheMode="LOAD_NO_CACHE"
        allowsFullscreenVideo
        originWhitelist={['*']}
        renderLoading={() => (
          <ActivityIndicator style={styles.loading} size="large" color="#2F2C27" />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  webview: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loading: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
  },
});
