import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useAppTheme } from '../context/ThemeContext';

export default function HomeScreen({ navigation }) {
  const nav = useNavigation();
  const route = useRoute();
  const { token, user } = route.params || {};
  const { theme, themeMode, toggleTheme } = useAppTheme();
  const styles = createStyles(theme);

  const modules = [
    {
      key: 'users',
      label: 'User Management',
      description: 'Customer account administration',
      icon: 'people',
      accent: theme.colors.primary,
      tone: 'rgba(14, 165, 233, 0.14)',
      screen: 'Balance',
      extraParams: (currentToken, currentUser) => ({ token: currentToken, user: currentUser, currUser: currentUser }),
    },
    {
      key: 'savings',
      label: 'Savings Accounts',
      description: 'Deposit and withdrawal management',
      icon: 'account-balance',
      accent: theme.colors.success,
      tone: 'rgba(34, 197, 94, 0.14)',
      screen: 'AccountManagement',
      extraParams: (currentToken, currentUser) => ({ token: currentToken, user: currentUser }),
    },
    {
      key: 'loans',
      label: 'Loan Portfolio',
      description: 'Credit application processing',
      icon: 'credit-card',
      accent: theme.colors.warning,
      tone: 'rgba(245, 158, 11, 0.14)',
      screen: 'Loans',
      extraParams: (currentToken, currentUser) => ({ token: currentToken, user: currentUser }),
    },
    {
      key: 'funds',
      label: 'Funds Administration',
      description: 'Group fund management',
      icon: 'analytics',
      accent: theme.colors.info,
      tone: 'rgba(56, 189, 248, 0.14)',
      screen: 'FundScreen',
      extraParams: (currentToken, currentUser) => ({ token: currentToken, user: currentUser, currUser: currentUser }),
    },
  ];

  const handleLogout = () => {
    nav.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  const visibleModules = [
    ...modules,
    ...(user?.role !== 'groupleader'
      ? [
          {
            key: 'restore',
            label: 'Data Restore',
            description: 'Recover archived records',
            icon: 'restore-page',
            accent: '#a78bfa',
            tone: 'rgba(167, 139, 250, 0.14)',
            screen: 'DataScreen',
            extraParams: (currentToken, currentUser) => ({
              token: currentToken,
              user: currentUser,
              currUser: currentUser,
            }),
          },
        ]
      : []),
  ];

  return (
    <View style={styles.container}>
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerBadge}>
            <Text style={styles.headerBadgeText}>ADMIN DASHBOARD</Text>
          </View>

          <TouchableOpacity onPress={toggleTheme} style={styles.themeButton}>
            <Icon
              name={themeMode === 'dark' ? 'light-mode' : 'dark-mode'}
              size={18}
              color={theme.colors.text}
            />
            <Text style={styles.themeButtonText}>
              {themeMode === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.userInfo}>
          <View style={styles.iconContainer}>
            <Icon name="admin-panel-settings" size={30} color={theme.colors.info} />
          </View>

          <View style={styles.userDetails}>
            <Text style={styles.userName}>{user?.name || 'System Administrator'}</Text>
            <Text style={styles.userRole}>
              Access Level: {user?.role || 'Administrative Privileges'}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEyebrow}>Modules</Text>
          <Text style={styles.sectionTitle}>Control Center</Text>
          <Text style={styles.sectionCopy}>
            Choose a workspace to manage users, loans, savings, funds, and recovery tools.
          </Text>
        </View>

        <View style={styles.buttonGrid}>
          {visibleModules.map((item) => (
            <TouchableOpacity
              key={item.key}
              onPress={() => navigation.navigate(item.screen, item.extraParams(token, user))}
              style={styles.actionButton}
            >
              <View style={[styles.buttonIcon, { backgroundColor: item.tone, borderColor: item.tone }]}>
                <Icon name={item.icon} size={26} color={item.accent} />
              </View>
              <Text style={styles.buttonText}>{item.label}</Text>
              <Text style={styles.buttonSubtext}>{item.description}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.footerInfo}>
          <Text style={styles.footerText}>Secure Banking System v2.4.1</Text>
          <Text style={styles.footerMeta}>(c) 2024 Financial Institution</Text>
        </View>

        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Icon name="logout" size={18} color={theme.colors.danger} />
          <Text style={styles.logoutText}>Secure Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    glowTop: {
      position: 'absolute',
      top: 12,
      right: -30,
      width: 180,
      height: 180,
      borderRadius: 90,
      backgroundColor: 'rgba(14, 165, 233, 0.10)',
    },
    glowBottom: {
      position: 'absolute',
      bottom: 40,
      left: -40,
      width: 220,
      height: 220,
      borderRadius: 110,
      backgroundColor: 'rgba(34, 197, 94, 0.07)',
    },
    header: {
      backgroundColor: theme.colors.backgroundAlt,
      paddingHorizontal: 20,
      paddingTop: 24,
      paddingBottom: 20,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTopRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },
    headerBadge: {
      alignSelf: 'flex-start',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: 'rgba(56, 189, 248, 0.24)',
      backgroundColor: 'rgba(56, 189, 248, 0.10)',
    },
    headerBadgeText: {
      color: theme.colors.info,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 1.1,
    },
    themeButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    themeButtonText: {
      color: theme.colors.text,
      fontSize: 12,
      fontWeight: '600',
      marginLeft: 6,
    },
    userInfo: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    iconContainer: {
      width: 58,
      height: 58,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.borderStrong,
      marginRight: 14,
    },
    userDetails: {
      flex: 1,
    },
    userName: {
      fontSize: 21,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: 4,
    },
    userRole: {
      fontSize: 14,
      color: theme.colors.textMuted,
      fontWeight: '500',
    },
    content: {
      flex: 1,
    },
    contentInner: {
      padding: 20,
      paddingBottom: 28,
    },
    sectionHeader: {
      marginBottom: 20,
    },
    sectionEyebrow: {
      color: theme.colors.primary,
      textTransform: 'uppercase',
      letterSpacing: 1,
      fontSize: 12,
      fontWeight: '700',
      marginBottom: 4,
    },
    sectionTitle: {
      color: theme.colors.text,
      fontSize: 24,
      fontWeight: '700',
      marginBottom: 6,
    },
    sectionCopy: {
      color: theme.colors.textMuted,
      fontSize: 13,
      lineHeight: 20,
      maxWidth: 360,
    },
    buttonGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
    },
    actionButton: {
      width: '48%',
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 18,
      padding: 18,
      marginBottom: 14,
      minHeight: 160,
    },
    buttonIcon: {
      width: 52,
      height: 52,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      marginBottom: 14,
    },
    buttonText: {
      color: theme.colors.text,
      fontSize: 15,
      fontWeight: '700',
      marginBottom: 8,
    },
    buttonSubtext: {
      color: theme.colors.textMuted,
      fontSize: 12,
      lineHeight: 18,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.colors.backgroundAlt,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      paddingHorizontal: 20,
      paddingVertical: 16,
      marginBottom: 50,
    },
    footerInfo: {
      flex: 1,
      paddingRight: 12,
    },
    footerText: {
      color: theme.colors.textMuted,
      fontSize: 12,
      marginBottom: 3,
    },
    footerMeta: {
      color: theme.colors.textSoft,
      fontSize: 11,
    },
    logoutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 11,
    },
    logoutText: {
      color: theme.colors.text,
      fontSize: 12,
      fontWeight: '600',
      marginLeft: 6,
    },
  });
