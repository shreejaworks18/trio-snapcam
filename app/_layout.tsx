import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.fill}>
      <StatusBar style='light' />
      <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: styles.screen }} />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  screen: {
    backgroundColor: '#050505',
  },
});
