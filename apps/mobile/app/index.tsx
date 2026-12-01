import Constants from 'expo-constants';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

function getMockupUrl() {
  const host = Constants.expoConfig?.hostUri;
  const base = host ? `http://${host}/mockup/index.html` : 'http://localhost:8081/mockup/index.html';
  return `${base}?v=62`;
}

export default function Index() {
  return (
    <SafeAreaView style={styles.container}>
      <WebView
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
