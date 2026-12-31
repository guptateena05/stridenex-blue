import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator, NativeStackScreenProps } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Briefcase, House, Search, User } from 'lucide-react-native';
import {
  AuthStackParamList,
  MainStackParamList,
  MainTabParamList,
  OnboardingStackParamList,
} from './types';
import { useApp } from '@/context/AppContext';
import { colors, typography } from '@/theme';
import { LanguageSelectScreen } from '@/screens/LanguageSelectScreen';
import { RegisterScreen } from '@/screens/RegisterScreen';
import { LoginScreen } from '@/screens/LoginScreen';
import { ForgotPasswordScreen } from '@/screens/ForgotPasswordScreen';
import { OnboardingScreen } from '@/screens/OnboardingScreen';
import { HomeScreen } from '@/screens/HomeScreen';
import { FindJobsScreen } from '@/screens/FindJobsScreen';
import { MyWorkScreen } from '@/screens/MyWorkScreen';
import { ProfileScreen } from '@/screens/ProfileScreen';
import { JobCategoriesScreen } from '@/screens/JobCategoriesScreen';
import { JobDetailsScreen } from '@/screens/JobDetailsScreen';
import { ApplyJobScreen } from '@/screens/ApplyJobScreen';
import { ApplicationSuccessScreen } from '@/screens/ApplicationSuccessScreen';
import { SavedJobsScreen } from '@/screens/SavedJobsScreen';
import { MyApplicationsScreen } from '@/screens/MyApplicationsScreen';
import { NotificationsScreen } from '@/screens/NotificationsScreen';
import { EditProfileScreen } from '@/screens/EditProfileScreen';
import { HelpSupportScreen } from '@/screens/HelpSupportScreen';
import { SettingsScreen } from '@/screens/SettingsScreen';
import { DeleteAccountScreen } from '@/screens/DeleteAccountScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const OnboardingStack =
  createNativeStackNavigator<OnboardingStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const TabIconWrap: React.FC<{
  focused: boolean;
  children: React.ReactNode;
}> = ({ focused, children }) => (
  <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
    {children}
  </View>
);

const renderHomeIcon = ({
  color,
  size,
  focused,
}: {
  color: string;
  size: number;
  focused: boolean;
}) => (
  <TabIconWrap focused={focused}>
    <House size={size - 1} color={color} />
  </TabIconWrap>
);
const renderSearchIcon = ({
  color,
  size,
  focused,
}: {
  color: string;
  size: number;
  focused: boolean;
}) => (
  <TabIconWrap focused={focused}>
    <Search size={size - 1} color={color} />
  </TabIconWrap>
);
const renderWorkIcon = ({
  color,
  size,
  focused,
}: {
  color: string;
  size: number;
  focused: boolean;
}) => (
  <TabIconWrap focused={focused}>
    <Briefcase size={size - 1} color={color} />
  </TabIconWrap>
);
const renderProfileIcon = ({
  color,
  size,
  focused,
}: {
  color: string;
  size: number;
  focused: boolean;
}) => (
  <TabIconWrap focused={focused}>
    <User size={size - 1} color={color} />
  </TabIconWrap>
);

const MainTabNavigator: React.FC = () => {
  const { t } = useTranslation('common');
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary.DEFAULT,
        tabBarInactiveTintColor: colors.text.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 62 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(8, insets.bottom),
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: typography.fontWeight.bold,
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: t('tabs.home'),
          tabBarIcon: renderHomeIcon,
        }}
      />
      <Tab.Screen
        name="FindJobsTab"
        component={FindJobsScreen}
        options={{
          title: t('tabs.jobs'),
          tabBarIcon: renderSearchIcon,
        }}
      />
      <Tab.Screen
        name="WorkTab"
        component={MyWorkScreen}
        options={{
          title: t('tabs.work'),
          tabBarIcon: renderWorkIcon,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: t('tabs.profile'),
          tabBarIcon: renderProfileIcon,
        }}
      />
    </Tab.Navigator>
  );
};

const RegisterLanguageStep: React.FC<
  NativeStackScreenProps<AuthStackParamList, 'RegisterLanguage'>
> = ({ navigation }) => (
  <LanguageSelectScreen
    onBack={() => navigation.goBack()}
    onContinue={() => navigation.navigate('Register')}
  />
);

const RootNavigator: React.FC = () => {
  const {
    hydrated,
    hasSelectedLanguage,
    isAuthenticated,
    needsOnboarding,
  } = useApp();

  if (!hydrated) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
      </View>
    );
  }

  // First let user select language before registration/login
  if (!hasSelectedLanguage) {
    return <LanguageSelectScreen />;
  }

  return (
    <NavigationContainer>
      {!isAuthenticated ? (
        <AuthStack.Navigator
          initialRouteName="Login"
          screenOptions={{ headerShown: false }}
        >
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen
            name="RegisterLanguage"
            component={RegisterLanguageStep}
          />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
          <AuthStack.Screen
            name="ForgotPassword"
            component={ForgotPasswordScreen}
          />
        </AuthStack.Navigator>
      ) : needsOnboarding ? (
        <OnboardingStack.Navigator screenOptions={{ headerShown: false }}>
          <OnboardingStack.Screen
            name="Onboarding"
            component={OnboardingScreen}
          />
        </OnboardingStack.Navigator>
      ) : (
        <MainStack.Navigator screenOptions={{ headerShown: false }}>
          <MainStack.Screen name="MainTabs" component={MainTabNavigator} />
          <MainStack.Screen
            name="JobCategories"
            component={JobCategoriesScreen}
          />
          <MainStack.Screen name="JobDetails" component={JobDetailsScreen} />
          <MainStack.Screen name="ApplyJob" component={ApplyJobScreen} />
          <MainStack.Screen
            name="ApplicationSuccess"
            component={ApplicationSuccessScreen}
          />
          <MainStack.Screen name="SavedJobs" component={SavedJobsScreen} />
          <MainStack.Screen
            name="MyApplications"
            component={MyApplicationsScreen}
          />
          <MainStack.Screen
            name="Notifications"
            component={NotificationsScreen}
          />
          <MainStack.Screen name="EditProfile" component={EditProfileScreen} />
          <MainStack.Screen name="HelpSupport" component={HelpSupportScreen} />
          <MainStack.Screen name="Settings" component={SettingsScreen} />
          <MainStack.Screen
            name="DeleteAccount"
            component={DeleteAccountScreen}
          />
        </MainStack.Navigator>
      )}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.light,
  },
  tabIconPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconPillActive: {
    backgroundColor: colors.primary.light,
  },
});

export default RootNavigator;
