import React from 'react';
import { LogBox, StatusBar, StyleSheet, View } from 'react-native';
import { I18nextProvider } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '@/context/AppContext';
import { CustomAlertHost } from '@/components/CustomAlertHost';
import RootNavigator from '@/navigation/RootNavigator';
import i18n from '@/localization/i18n';

LogBox.ignoreLogs(['viewIsDescendantOf() noop']);

const AppContent = () => {
  const { isRTL } = useApp();
  return (
    <View style={[styles.root, isRTL ? styles.rootRtl : styles.rootLtr]}>
      <RootNavigator />
      <CustomAlertHost />
    </View>
  );
};

const App = () => {
  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
        translucent={false}
      />
      <I18nextProvider i18n={i18n}>
        <AppProvider>
          <AppContent />
        </AppProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  rootLtr: {
    direction: 'ltr',
  },
  rootRtl: {
    direction: 'rtl',
  },
});

export default App;
