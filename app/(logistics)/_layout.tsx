import { Tabs } from "expo-router";
import { Truck, Clock, Settings, Package } from "lucide-react-native";
import React from "react";
import { theme } from "@/constants/theme";

export default function LogisticsTabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.card,
          borderTopColor: theme.colors.borderLight,
          borderTopWidth: 1,
        },
        headerStyle: {
          backgroundColor: theme.colors.card,
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: theme.colors.borderLight,
        },
        headerTitleStyle: {
          fontWeight: '600' as const,
          fontSize: 17,
        },
      }}
    >
      <Tabs.Screen
        name="requests"
        options={{
          title: "Requests",
          tabBarIcon: ({ color }) => <Package size={24} color={color} />,
          tabBarLabelStyle: ({ focused }: { focused: boolean }) => ({
            fontWeight: focused ? '700' as const : '400' as const,
          }),
        }}
      />
      <Tabs.Screen
        name="log"
        options={{
          title: "Log Delivery",
          tabBarIcon: ({ color }) => <Truck size={24} color={color} />,
          tabBarLabelStyle: ({ focused }: { focused: boolean }) => ({
            fontWeight: focused ? '700' as const : '400' as const,
          }),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "History",
          tabBarIcon: ({ color }) => <Clock size={24} color={color} />,
          tabBarLabelStyle: ({ focused }: { focused: boolean }) => ({
            fontWeight: focused ? '700' as const : '400' as const,
          }),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color }) => <Settings size={24} color={color} />,
          tabBarLabelStyle: ({ focused }: { focused: boolean }) => ({
            fontWeight: focused ? '700' as const : '400' as const,
          }),
        }}
      />
    </Tabs>
  );
}
