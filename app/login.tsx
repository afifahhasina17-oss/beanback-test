import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ImageBackground,
  Image,
} from 'react-native';
import { Stack } from 'expo-router';
import { Lock, User, Building2, Truck, Shield } from 'lucide-react-native';
import { useAuth, UserType } from '@/contexts/AuthContext';
import { theme } from '@/constants/theme';

export default function LoginScreen() {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [selectedUserType, setSelectedUserType] = useState<UserType | null>(null);
  const { login, isLoggingIn } = useAuth();
  
  const buttonText = isLoggingIn ? 'Logging in...' : 'Login';
  console.log('isLoggingIn:', isLoggingIn, 'type:', typeof isLoggingIn);

  const handleLogin = () => {
    if (!selectedUserType) {
      Alert.alert('Error', 'Please select your user type');
      return;
    }
    
    if (!username.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter username and password');
      return;
    }

    login(
      { username, password, userType: selectedUserType },
      {
        onSuccess: () => {
        },
        onError: () => {
          Alert.alert('Login Failed', 'Invalid username or password for selected user type');
        },
      }
    );
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ImageBackground
        source={{ uri: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=800' }}
        style={styles.background}
        imageStyle={styles.backgroundImage}
      >
        <View style={styles.overlay}>
          <ScrollView
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <Image
                source={{ uri: 'https://pub-e001eb4506b145aa938b5d3badbff6a5.r2.dev/attachments/he50lgetb9t2v63i9fc8n' }}
                style={styles.logo}
                resizeMode="contain"
              />
              <Text style={styles.tagline}>Sustainable Coffee Ground Management</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Welcome Back</Text>

              <View style={styles.userTypeContainer}>
                <Text style={styles.userTypeLabel}>Select User Type:</Text>
                <TouchableOpacity
                  style={[
                    styles.userTypeButton,
                    selectedUserType === 'admin' && styles.userTypeButtonActive,
                  ]}
                  onPress={() => setSelectedUserType('admin')}
                  activeOpacity={0.7}
                >
                  <View style={styles.userTypeContent}>
                    <Shield
                      size={24}
                      color={selectedUserType === 'admin' ? theme.colors.card : theme.colors.primary}
                    />
                    <View style={styles.userTypeTextContainer}>
                      <Text
                        style={[
                          styles.userTypeTitle,
                          selectedUserType === 'admin' && styles.userTypeTitleActive,
                        ]}
                      >
                        Admin
                      </Text>
                      <Text
                        style={[
                          styles.userTypeDescription,
                          selectedUserType === 'admin' && styles.userTypeDescriptionActive,
                        ]}
                      >
                        Gernise Global
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.userTypeButton,
                    selectedUserType === 'hotel' && styles.userTypeButtonActive,
                  ]}
                  onPress={() => setSelectedUserType('hotel')}
                  activeOpacity={0.7}
                >
                  <View style={styles.userTypeContent}>
                    <Building2
                      size={24}
                      color={selectedUserType === 'hotel' ? theme.colors.card : theme.colors.primary}
                    />
                    <View style={styles.userTypeTextContainer}>
                      <Text
                        style={[
                          styles.userTypeTitle,
                          selectedUserType === 'hotel' && styles.userTypeTitleActive,
                        ]}
                      >
                        Hotel
                      </Text>
                      <Text
                        style={[
                          styles.userTypeDescription,
                          selectedUserType === 'hotel' && styles.userTypeDescriptionActive,
                        ]}
                      >
                        Hotel Partners
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.userTypeButton,
                    selectedUserType === 'logistics' && styles.userTypeButtonActive,
                  ]}
                  onPress={() => setSelectedUserType('logistics')}
                  activeOpacity={0.7}
                >
                  <View style={styles.userTypeContent}>
                    <Truck
                      size={24}
                      color={selectedUserType === 'logistics' ? theme.colors.card : theme.colors.primary}
                    />
                    <View style={styles.userTypeTextContainer}>
                      <Text
                        style={[
                          styles.userTypeTitle,
                          selectedUserType === 'logistics' && styles.userTypeTitleActive,
                        ]}
                      >
                        Logistics
                      </Text>
                      <Text
                        style={[
                          styles.userTypeDescription,
                          selectedUserType === 'logistics' && styles.userTypeDescriptionActive,
                        ]}
                      >
                        Delivery Partners
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                  <User size={20} color={theme.colors.textSecondary} />
                  <TextInput
                    style={styles.input}
                    placeholder="Username"
                    placeholderTextColor={theme.colors.textTertiary}
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Lock size={20} color={theme.colors.textSecondary} />
                  <TextInput
                    style={styles.input}
                    placeholder="Password"
                    placeholderTextColor={theme.colors.textTertiary}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              </View>

              <TouchableOpacity
                style={[styles.loginButton, isLoggingIn && styles.loginButtonDisabled]}
                onPress={handleLogin}
                disabled={!!isLoggingIn}
                activeOpacity={0.8}
              >
                <Text style={styles.loginButtonText}>
                  {buttonText}
                </Text>
              </TouchableOpacity>

              <View style={styles.credentialsInfo}>
                <Text style={styles.credentialsTitle}>User Accounts:</Text>
                <Text style={styles.credentialsText}>• VanessaGerniseGlobal (Gernise Global Admin)</Text>
                <Text style={styles.credentialsText}>• JingxuanMandarinOriental (Mandarin Oriental Hotel)</Text>
                <Text style={styles.credentialsText}>• IsaacMarinaBaySands (Marina Bay Sands Hotel)</Text>
                <Text style={styles.credentialsText}>• NickSingTaiPlastics (Sing Tai Plastics Logistics)</Text>
                <Text style={styles.credentialsText}>• LloydTFS (TFS Logistics)</Text>
              </View>
            </View>
          </ScrollView>
        </View>
      </ImageBackground>
    </>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  backgroundImage: {
    opacity: 0.4,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(193, 154, 107, 0.75)',
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
    minHeight: 600,
  },
  header: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  logo: {
    width: 280,
    height: 220,
    marginBottom: theme.spacing.lg,
  },
  logoContainer: {
    width: 100,
    height: 100,
    backgroundColor: theme.colors.card,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  appName: {
    fontSize: 48,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.card,
    marginBottom: theme.spacing.xs,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  tagline: {
    fontSize: theme.fontSize.md,
    color: theme.colors.accent,
    textAlign: 'center',
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  cardTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
    textAlign: 'center',
  },
  userTypeContainer: {
    marginBottom: theme.spacing.lg,
  },
  userTypeLabel: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  userTypeButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 2,
    borderColor: theme.colors.borderLight,
  },
  userTypeButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primaryDark,
  },
  userTypeContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userTypeTextContainer: {
    marginLeft: theme.spacing.md,
    flex: 1,
  },
  userTypeTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs / 2,
  },
  userTypeTitleActive: {
    color: theme.colors.card,
  },
  userTypeDescription: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  userTypeDescriptionActive: {
    color: theme.colors.accent,
  },
  inputContainer: {
    marginBottom: theme.spacing.lg,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  input: {
    flex: 1,
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    marginLeft: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  loginButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  loginButtonDisabled: {
    opacity: 0.6,
  },
  loginButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.card,
  },
  credentialsInfo: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surfaceLight,
    borderRadius: theme.borderRadius.sm,
  },
  credentialsTitle: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  credentialsText: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
});
