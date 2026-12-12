import { router, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useLiveHousehold } from '@/api/live';
import { Icon, type IconName } from '@/ui/Icon';
import { InTabs, TabBar } from '@/ui/TabBar';
import { useI18n } from '@/i18n';

function tabIcon(name: IconName) {
  return function TabIcon({ color: tint }: { color: ColorValue }) {
    return <Icon name={name} color={tint} size={22} />;
  };
}

export default function TabsLayout() {
  const { m } = useI18n();
  useLiveHousehold();
  return (
    <InTabs.Provider value>
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: m.tabs.home, tabBarIcon: tabIcon('house') }} />
      <Tabs.Screen name="activity" options={{ title: m.tabs.activity, tabBarIcon: tabIcon('list') }} />
      <Tabs.Screen
        name="add"
        options={{
          title: '',
          // TabBar draws this one as the raised "+" circle.
          tabBarAccessibilityLabel: m.tabs.add,
        }}
        listeners={{
          // The centre button opens the full form instead of a tab.
          tabPress: (e) => {
            e.preventDefault();
            router.push('/expense/new');
          },
        }}
      />
      <Tabs.Screen name="summary" options={{ title: m.tabs.summary, tabBarIcon: tabIcon('chart') }} />
      <Tabs.Screen name="settings" options={{ title: m.tabs.settings, tabBarIcon: tabIcon('settings') }} />
    </Tabs>
    </InTabs.Provider>
  );
}
