import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Switch, TextInput, Modal } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LogOut, User, Bell, Shield, Info, Trash2, Globe, Lock } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { theme } from '@/constants/theme';

export function SettingsScreen() {
  const { logout, userType, username, changePassword, isChangingPassword } = useAuth();
  const { clearAllData, isClearingData, notificationsEnabled, setNotificationsEnabled } = useApp();
  const { language, setLanguage, t } = useLanguage();
  const [localNotifications, setLocalNotifications] = useState(notificationsEnabled);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const router = useRouter();

  const handleLogout = () => {
    const logoutMessage = language === 'zh' ? '您确定要登出吗？' : 'Are you sure you want to logout?';
    Alert.alert(t.common.logout, logoutMessage, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.logout,
        style: 'destructive',
        onPress: () => {
          logout();
          setTimeout(() => {
            router.replace('/login');
          }, 100);
        },
      },
    ]);
  };

  const handleChangePassword = () => {
    setShowPasswordModal(true);
  };

  const handlePasswordSubmit = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert(t.common.error, language === 'zh' ? '请填写所有字段' : 'Please fill in all fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert(t.common.error, t.common.passwordsDoNotMatch);
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert(t.common.error, language === 'zh' ? '新密码必须至少6个字符' : 'New password must be at least 6 characters');
      return;
    }

    changePassword(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          Alert.alert(t.common.success, t.common.passwordChanged);
          setShowPasswordModal(false);
          setCurrentPassword('');
          setNewPassword('');
          setConfirmPassword('');
        },
        onError: (error: Error) => {
          if (error.message === 'Current password is incorrect') {
            Alert.alert(t.common.error, t.common.incorrectPassword);
          } else {
            Alert.alert(t.common.error, t.common.passwordChangeError);
          }
        },
      }
    );
  };

  const handleClearData = () => {
    const title = language === 'zh' ? '清除所有数据' : 'Clear All Data';
    const message = language === 'zh' 
      ? '您确定要清除所有数据吗？这将删除所有请求、物流记录和存储信息。此操作无法撤销。'
      : 'Are you sure you want to clear all data? This will delete all requests, logistics entries, and storage information. This action cannot be undone.';
    const cancelText = language === 'zh' ? '取消' : 'Cancel';
    const confirmText = language === 'zh' ? '清除数据' : 'Clear Data';
    const successTitle = language === 'zh' ? '成功' : 'Success';
    const successMessage = language === 'zh' ? '所有数据已成功清除。' : 'All data has been cleared successfully.';
    
    Alert.alert(
      title,
      message,
      [
        { text: cancelText, style: 'cancel' },
        {
          text: confirmText,
          style: 'destructive',
          onPress: () => {
            clearAllData();
            Alert.alert(successTitle, successMessage);
          },
        },
      ]
    );
  };

  const getUserTypeLabel = () => {
    if (language === 'zh') {
      switch (userType) {
        case 'admin':
          return 'Gernise Global 管理员';
        case 'hotel':
          return '酒店员工';
        case 'logistics':
          return '物流合作伙伴';
        default:
          return '用户';
      }
    }
    switch (userType) {
      case 'admin':
        return 'Gernise Global Admin';
      case 'hotel':
        return 'Hotel Staff';
      case 'logistics':
        return 'Logistics Partner';
      default:
        return 'User';
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: t.common.settings,
          headerStyle: {
            backgroundColor: theme.colors.card,
          },
          headerTitleStyle: {
            fontWeight: '600' as const,
            fontSize: 17,
            color: theme.colors.text,
          },
        }}
      />
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={styles.profileSection}>
            <View style={styles.avatarContainer}>
              <User size={48} color={theme.colors.primary} />
            </View>
            <Text style={styles.username}>{username}</Text>
            <Text style={styles.userType}>{getUserTypeLabel()}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{language === 'zh' ? '账户' : 'Account'}</Text>
            
            <View style={styles.menuItem}>
              <View style={styles.menuIcon}>
                <Globe size={20} color={theme.colors.primary} />
              </View>
              <Text style={styles.menuText}>{t.common.language}</Text>
              <View style={styles.languageSelector}>
                <TouchableOpacity
                  style={[
                    styles.languageButton,
                    language === 'en' && styles.languageButtonActive,
                  ]}
                  onPress={() => setLanguage('en')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.languageButtonText,
                      language === 'en' && styles.languageButtonTextActive,
                    ]}
                  >
                    {t.common.english}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.languageButton,
                    language === 'zh' && styles.languageButtonActive,
                  ]}
                  onPress={() => setLanguage('zh')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.languageButtonText,
                      language === 'zh' && styles.languageButtonTextActive,
                    ]}
                  >
                    {t.common.chinese}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.menuItem}>
              <View style={styles.menuIcon}>
                <Bell size={20} color={theme.colors.primary} />
              </View>
              <Text style={styles.menuText}>{language === 'zh' ? '通知' : 'Notifications'}</Text>
              <Switch
                value={localNotifications}
                onValueChange={(value) => {
                  setLocalNotifications(value);
                  setNotificationsEnabled(value);
                }}
                trackColor={{ false: theme.colors.borderLight, true: theme.colors.primary }}
                thumbColor={localNotifications ? theme.colors.card : theme.colors.surface}
              />
            </View>

            <TouchableOpacity style={styles.menuItem} onPress={handleChangePassword}>
              <View style={styles.menuIcon}>
                <Lock size={20} color={theme.colors.primary} />
              </View>
              <Text style={styles.menuText}>{t.common.changePassword}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIcon}>
                <Shield size={20} color={theme.colors.primary} />
              </View>
              <Text style={styles.menuText}>{language === 'zh' ? '隐私与安全' : 'Privacy & Security'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{language === 'zh' ? '关于' : 'About'}</Text>
            
            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIcon}>
                <Info size={20} color={theme.colors.primary} />
              </View>
              <Text style={styles.menuText}>{language === 'zh' ? '关于 BeanBack' : 'About BeanBack'}</Text>
            </TouchableOpacity>
          </View>

          {userType === 'admin' && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{language === 'zh' ? '管理员工具' : 'Admin Tools'}</Text>
              
              <TouchableOpacity 
                style={styles.clearDataButton} 
                onPress={handleClearData}
                disabled={isClearingData}
              >
                <Trash2 size={20} color="#FFFFFF" />
                <Text style={styles.clearDataButtonText}>
                  {isClearingData 
                    ? (language === 'zh' ? '清除中...' : 'Clearing...') 
                    : (language === 'zh' ? '清除所有数据' : 'Clear All Data')}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.section}>
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <LogOut size={20} color="#FFFFFF" />
              <Text style={styles.logoutButtonText}>{t.common.logout}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.version}>Version 1.0.0</Text>
        </ScrollView>

        <Modal
          visible={showPasswordModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPasswordModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>{t.common.changePassword}</Text>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>{t.common.currentPassword}</Text>
                <TextInput
                  style={styles.input}
                  secureTextEntry
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  placeholder={t.common.enterCurrentPassword}
                  placeholderTextColor={theme.colors.textTertiary}
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>{t.common.newPassword}</Text>
                <TextInput
                  style={styles.input}
                  secureTextEntry
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder={t.common.enterNewPassword}
                  placeholderTextColor={theme.colors.textTertiary}
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>{t.common.confirmNewPassword}</Text>
                <TextInput
                  style={styles.input}
                  secureTextEntry
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder={t.common.enterConfirmPassword}
                  placeholderTextColor={theme.colors.textTertiary}
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonCancel]}
                  onPress={() => {
                    setShowPasswordModal(false);
                    setCurrentPassword('');
                    setNewPassword('');
                    setConfirmPassword('');
                  }}
                  disabled={isChangingPassword}
                >
                  <Text style={styles.modalButtonTextCancel}>{t.common.cancel}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonConfirm]}
                  onPress={handlePasswordSubmit}
                  disabled={isChangingPassword}
                >
                  <Text style={styles.modalButtonTextConfirm}>
                    {isChangingPassword ? (language === 'zh' ? '更改中...' : 'Changing...') : t.common.confirm}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: theme.spacing.lg,
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    backgroundColor: theme.colors.surface,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    borderWidth: 3,
    borderColor: theme.colors.primary,
  },
  username: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  userType: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase' as const,
    marginBottom: theme.spacing.md,
    letterSpacing: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  menuIcon: {
    width: 32,
    height: 32,
    backgroundColor: theme.colors.surface,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  menuText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.medium,
  },
  clearDataButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B35',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  clearDataButtonText: {
    fontSize: theme.fontSize.md,
    color: '#FFFFFF',
    fontWeight: theme.fontWeight.bold,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.error,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  logoutButtonText: {
    fontSize: theme.fontSize.md,
    color: '#FFFFFF',
    fontWeight: theme.fontWeight.bold,
  },
  version: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textTertiary,
    textAlign: 'center',
    marginTop: theme.spacing.md,
  },
  languageSelector: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  languageButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  languageButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  languageButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.text,
  },
  languageButtonTextActive: {
    color: theme.colors.card,
    fontWeight: theme.fontWeight.bold,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  modalContent: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: theme.spacing.lg,
  },
  inputLabel: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  modalButton: {
    flex: 1,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  modalButtonConfirm: {
    backgroundColor: theme.colors.primary,
  },
  modalButtonTextCancel: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
  },
  modalButtonTextConfirm: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.card,
  },
});
