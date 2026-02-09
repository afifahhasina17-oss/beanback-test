import { Tabs } from "expo-router";
import { LayoutDashboard, Package, TrendingDown, Settings, Truck } from "lucide-react-native";
import React from "react";
import { theme } from "@/constants/theme";

export default function AdminTabLayout() {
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
        name="dashboard"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color }) => <LayoutDashboard size={24} color={color} />,
          tabBarLabelStyle: ({ focused }: { focused: boolean }) => ({
            fontWeight: focused ? '700' as const : '400' as const,
          }),
        }}
      />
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
        name="delivery-updates"
        options={{
          title: "Delivery Updates",
          tabBarIcon: ({ color }) => <Truck size={24} color={color} />,
          tabBarLabelStyle: ({ focused }: { focused: boolean }) => ({
            fontWeight: focused ? '700' as const : '400' as const,
          }),
        }}
      />
      <Tabs.Screen
        name="carbon"
        options={{
          title: "Carbon",
          tabBarIcon: ({ color }) => <TrendingDown size={24} color={color} />,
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
