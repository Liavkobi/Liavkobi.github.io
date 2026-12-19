import { Heebo_500Medium } from '@expo-google-fonts/heebo/500Medium';
import { Heebo_700Bold } from '@expo-google-fonts/heebo/700Bold';
import { Heebo_800ExtraBold } from '@expo-google-fonts/heebo/800ExtraBold';
import { Heebo_900Black } from '@expo-google-fonts/heebo/900Black';
import { useFonts } from 'expo-font';
import * as SplashScreenNative from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { ToastProvider } from './src/components/Toast';
import { subscribeWebViewport } from './src/services/webViewport';
import { audio } from './src/services/audio';
import { DailyRewardScreen } from './src/screens/DailyRewardScreen';
import { MissionsScreen } from './src/screens/MissionsScreen';
import { OpponentSelectScreen } from './src/screens/OpponentSelectScreen';
import { ShopScreen } from './src/screens/ShopScreen';
import { DuelScreen } from './src/screens/DuelScreen';
import { CeremonyHost } from './src/components/CeremonyHost';
import { HomeScreen } from './src/screens/HomeScreen';
import { MatchSetupScreen } from './src/screens/MatchSetupScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { RankingsScreen } from './src/screens/RankingsScreen';
import { ResultsScreen } from './src/screens/ResultsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { GameProvider, useGame, type Route } from './src/state/GameContext';
import { colors } from './src/theme/theme';

// Loaded only when QA tools are on; production bundles drop this require entirely.
// The condition is written inline (not via QA_TOOLS_ENABLED) so the bundler can fold it to `false` and strip the module.
const QuestionLabScreen: React.ComponentType | null =
  __DEV__ || process.env.EXPO_PUBLIC_QA_TOOLS === '1' ? require('./src/screens/dev/QuestionLabScreen').QuestionLabScreen : null;
const ShareGalleryScreen: React.ComponentType | null =
  __DEV__ || process.env.EXPO_PUBLIC_QA_TOOLS === '1' ? require('./src/screens/dev/ShareGalleryScreen').ShareGalleryScreen : null;
const AudioAuditionScreen: React.ComponentType | null =
  __DEV__ || process.env.EXPO_PUBLIC_QA_TOOLS === '1' ? require('./src/screens/dev/AudioAuditionScreen').AudioAuditionScreen : null;
const AdPreviewHost: React.ComponentType | null =
  Platform.OS === 'web' && process.env.EXPO_PUBLIC_QA_TOOLS === '1' ? require('./src/components/AdPreviewHost').AdPreviewHost : null;
const VoiceReviewScreen: React.ComponentType | null =
  __DEV__ || process.env.EXPO_PUBLIC_QA_TOOLS === '1' ? require('./src/screens/dev/VoiceReviewScreen').VoiceReviewScreen : null;

SplashScreenNative.preventAutoHideAsync().catch(() => undefined);

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  // True RTL on web: the document direction flips flex rows, text alignment and input caret.
  document.documentElement.setAttribute('dir', 'rtl');
  document.documentElement.setAttribute('lang', 'he');
  document.title = 'ראש ישראלי';
}

function screenFor(route: Route, assetsReady: boolean) {
  switch (route.name) {
    case 'splash':
      return <SplashScreen assetsReady={assetsReady} />;
    case 'onboarding':
      return <OnboardingScreen replay={route.replay} />;
    case 'home':
      return <HomeScreen />;
    case 'opponents':
      return <OpponentSelectScreen />;
    case 'duel':
      return <DuelScreen key={route.key} mode={route.mode ?? 'duel'} practice={!!route.practice} />;
    case 'matchSetup':
      return <MatchSetupScreen />;
    case 'results':
      return <ResultsScreen match={route.match} rewards={route.rewards} xpBefore={route.xpBefore} rankFloorBefore={route.rankFloorBefore} brokenRecords={route.brokenRecords} before={route.before} />;
    case 'settings':
      return <SettingsScreen />;
    case 'profile':
      return <ProfileScreen />;
    case 'rankings':
      return <RankingsScreen key={route.tab ?? 'rank'} initialTab={route.tab} />;
    case 'shop':
      return <ShopScreen key={route.tab ?? 'featured'} initialTab={route.tab} />;
    case 'challenges':
      return <MissionsScreen key={route.tab ?? 'daily'} initialTab={route.tab} />;
    case 'dailyReward':
      return <DailyRewardScreen />;
    case 'dailyIntro':
      // The daily challenge now lives in the challenges hub.
      return <MissionsScreen initialTab="daily" />;
    case 'devQuestions':
      return QuestionLabScreen ? <QuestionLabScreen /> : <HomeScreen />;
    case 'devShare':
      return ShareGalleryScreen ? <ShareGalleryScreen /> : <HomeScreen />;
    case 'devVoice':
      return VoiceReviewScreen ? <VoiceReviewScreen /> : <HomeScreen />;
    case 'devAudio':
      return AudioAuditionScreen ? <AudioAuditionScreen /> : <HomeScreen />;
  }
}

/** 200 ms crossfade + small slide between screens (opacity only with reduced motion). */
function Router({ assetsReady }: { assetsReady: boolean }) {
  const { route, profile } = useGame();
  const v = useRef(new Animated.Value(1)).current;
  const key = route.name + ('key' in route ? String(route.key) : '');
  useEffect(() => {
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [key, v]);
  // Music scene: one continuous home theme across every menu screen (no restart between them).
  const scene = route.name === 'splash' ? 'silent' : route.name === 'duel' ? (route.mode === 'daily' ? 'daily' : 'duel') : 'menu';
  useEffect(() => {
    audio.scene(scene);
  }, [scene]);
  const reduced = profile.settings.reducedMotion;
  return (
    <Animated.View key={key} style={{ flex: 1, opacity: v, transform: reduced ? [] : [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
      {screenFor(route, assetsReady)}
    </Animated.View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ Heebo_500Medium, Heebo_700Bold, Heebo_800ExtraBold, Heebo_900Black });
  const assetsReady = fontsLoaded || !!fontError;
  // Web: cancel any visual-viewport pan the browser applies when the keyboard opens (see webViewport.ts).
  const [panTop, setPanTop] = useState(0);
  useEffect(() => (Platform.OS === 'web' ? subscribeWebViewport((s) => setPanTop(s.panTop)) : undefined), []);

  useEffect(() => {
    // Hide the native launch screen as soon as the first in-game frame can render.
    SplashScreenNative.hideAsync().catch(() => undefined);
  }, []);

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <View style={[styles.frame, panTop ? { transform: [{ translateY: panTop }] } : null]}>
          <ErrorBoundary>
            <GameProvider>
              <ToastProvider>
                <StatusBar style="light" />
                {assetsReady ? <Router assetsReady={assetsReady} /> : <View style={{ flex: 1, backgroundColor: colors.night }} />}
                {assetsReady && <CeremonyHost />}
                {AdPreviewHost && <AdPreviewHost />}
              </ToastProvider>
            </GameProvider>
          </ErrorBoundary>
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0626', alignItems: 'center' },
  frame: { flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 520 : undefined, backgroundColor: colors.night, overflow: 'hidden' },
});
