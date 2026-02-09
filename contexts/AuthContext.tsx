import createContextHook from '@nkzw/create-context-hook';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

export type UserType = 'admin' | 'hotel' | 'logistics';

interface AuthState {
  isAuthenticated: boolean;
  userType: UserType | null;
  username: string | null;
  displayName: string | null;
  hotelName?: string | null;
}

export const [AuthProvider, useAuth] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [isInitialized, setIsInitialized] = useState(false);

  const authQuery = useQuery({
    queryKey: ['auth'],
    queryFn: async () => {
      try {
        const stored = await AsyncStorage.getItem('auth');
        return stored ? JSON.parse(stored) : { isAuthenticated: false, userType: null, username: null, displayName: null, hotelName: null };
      } catch (error) {
        console.error('Error loading auth:', error);
        return { isAuthenticated: false, userType: null, username: null, displayName: null, hotelName: null };
      }
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

  useEffect(() => {
    if (authQuery.status !== 'pending' && !isInitialized) {
      setIsInitialized(true);
    }
  }, [authQuery.status, isInitialized]);

  const loginMutation = useMutation({
    mutationFn: async ({ username, password, userType }: { username: string; password: string; userType?: UserType }) => {
      const userCredentials = [
        { username: 'VanessaGerniseGlobal', password: '2NDI)H(qc', userType: 'admin' as UserType, displayName: 'Gernise Global', hotelName: null },
        { username: 'JingxuanMandarinOriental', password: 'Fa[krL;Zy', userType: 'hotel' as UserType, displayName: 'Mandarin Oriental', hotelName: 'Mandarin Oriental Hotel' },
        { username: 'IsaacMarinaBaySands', password: '$K4rY!TOn', userType: 'hotel' as UserType, displayName: 'Marina Bay Sands', hotelName: 'Marina Bay Sands Hotel' },
        { username: 'NickSingTaiPlastics', password: 'D_tG-eQ(s', userType: 'logistics' as UserType, displayName: 'Sing Tai Plastics', hotelName: null },
        { username: 'MelanieTFS', password: 'F78$yL)', userType: 'logistics' as UserType, displayName: 'TFS', hotelName: null },
        { username: 'admin', password: 'admin123', userType: 'admin' as UserType, displayName: 'Admin', hotelName: null },
        { username: 'hotel', password: 'hotel123', userType: 'hotel' as UserType, displayName: 'Hotel', hotelName: 'Demo Hotel' },
        { username: 'logistics', password: 'logistics123', userType: 'logistics' as UserType, displayName: 'Logistics', hotelName: null },
      ];

      const customPasswordsStr = await AsyncStorage.getItem('customPasswords');
      const customPasswords = customPasswordsStr ? JSON.parse(customPasswordsStr) : {};

      const user = userCredentials.find(
        (u) => {
          const actualPassword = customPasswords[u.username] || u.password;
          return u.username === username && actualPassword === password && (userType ? u.userType === userType : true);
        }
      );

      if (user) {
        const authState: AuthState = {
          isAuthenticated: true,
          userType: user.userType,
          username: user.username,
          displayName: user.displayName,
          hotelName: user.hotelName,
        };
        await AsyncStorage.setItem('auth', JSON.stringify(authState));
        return authState;
      }
      throw new Error('Invalid credentials');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth'] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await AsyncStorage.removeItem('auth');
      return { isAuthenticated: false, userType: null, username: null, displayName: null, hotelName: null };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth'] });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) => {
      const authState = authQuery.data;
      if (!authState || !authState.username) {
        throw new Error('Not authenticated');
      }

      const userCredentials = [
        { username: 'VanessaGerniseGlobal', password: '2NDI)H(qc', userType: 'admin' as UserType, displayName: 'Gernise Global', hotelName: null },
        { username: 'JingxuanMandarinOriental', password: 'Fa[krL;Zy', userType: 'hotel' as UserType, displayName: 'Mandarin Oriental', hotelName: 'Mandarin Oriental Hotel' },
        { username: 'IsaacMarinaBaySands', password: '$K4rY!TOn', userType: 'hotel' as UserType, displayName: 'Marina Bay Sands', hotelName: 'Marina Bay Sands Hotel' },
        { username: 'NickSingTaiPlastics', password: 'D_tG-eQ(s', userType: 'logistics' as UserType, displayName: 'Sing Tai Plastics', hotelName: null },
        { username: 'MelanieTFS', password: 'F78$yL)', userType: 'logistics' as UserType, displayName: 'TFS', hotelName: null },
        { username: 'admin', password: 'admin123', userType: 'admin' as UserType, displayName: 'Admin', hotelName: null },
        { username: 'hotel', password: 'hotel123', userType: 'hotel' as UserType, displayName: 'Hotel', hotelName: 'Demo Hotel' },
        { username: 'logistics', password: 'logistics123', userType: 'logistics' as UserType, displayName: 'Logistics', hotelName: null },
      ];

      const customPasswordsStr = await AsyncStorage.getItem('customPasswords');
      const customPasswords = customPasswordsStr ? JSON.parse(customPasswordsStr) : {};

      const user = userCredentials.find(u => u.username === authState.username);
      if (!user) {
        throw new Error('User not found');
      }

      const actualPassword = customPasswords[authState.username] || user.password;

      if (currentPassword !== actualPassword) {
        throw new Error('Current password is incorrect');
      }

      customPasswords[authState.username] = newPassword;
      await AsyncStorage.setItem('customPasswords', JSON.stringify(customPasswords));

      return true;
    },
  });

  const authState = authQuery.data || { isAuthenticated: false, userType: null, username: null, displayName: null, hotelName: null };

  return {
    ...authState,
    login: loginMutation.mutate,
    logout: logoutMutation.mutate,
    changePassword: changePasswordMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    isChangingPassword: changePasswordMutation.isPending,
    isLoading: !isInitialized,
    loginError: loginMutation.error,
    changePasswordError: changePasswordMutation.error,
  };
});
