import React from 'react';
import { LogBox, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from '@/context/AppContext';
import { CustomAlertHost } from '@/components/CustomAlertHost';
import RootNavigator from '@/navigation/RootNavigator';

LogBox.ignoreLogs(['viewIsDescendantOf() noop']);

const App = () => {
  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
        translucent={false}
      />
      <AppProvider>
        <RootNavigator />
        <CustomAlertHost />
      </AppProvider>
    </SafeAreaProvider>
  );
};

export default App;
