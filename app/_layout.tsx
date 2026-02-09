import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { View, ActivityIndicator } from "react-native";
import { AppProvider } from "@/contexts/AppContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5000,
    },
  },
});

function RootLayoutNav() {
  const { isAuthenticated, isLoading, userType } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const timeout = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, 3000);

    if (!isLoading) {
      clearTimeout(timeout);
      SplashScreen.hideAsync().catch(() => {});

      const inAuthGroup = segments[0] === '(admin)' || segments[0] === '(hotel)' || segments[0] === '(logistics)';
      const inLoginPage = segments[0] === 'login' || !segments[0];

      if (!isAuthenticated && inAuthGroup) {
        router.replace('/login');
      } else if (isAuthenticated && inLoginPage) {
        if (userType === 'admin') {
          router.replace('/(admin)/dashboard');
        } else if (userType === 'hotel') {
          router.replace('/(hotel)/requests');
        } else if (userType === 'logistics') {
          router.replace('/(logistics)/requests');
        }
      }
    }

    return () => clearTimeout(timeout);
  }, [isAuthenticated, isLoading, segments, userType, router]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#2E7D32' }}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerBackTitle: "Back" }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="(admin)" options={{ headerShown: false }} />
      <Stack.Screen name="(hotel)" options={{ headerShown: false }} />
      <Stack.Screen name="(logistics)" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <AppProvider>
            <GestureHandlerRootView style={{ flex: 1 }}>
              <RootLayoutNav />
            </GestureHandlerRootView>
          </AppProvider>
        </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
