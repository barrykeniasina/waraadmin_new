import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import axios from 'axios';
import BASE_URL from '../apiConfig';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { loadSession, saveSession } from '../services/offlineSync';
import { useAppTheme } from '../context/ThemeContext';

const LoginScreen = ({ navigation }) => {
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const [account_number, setAccountNumber] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [debugMessage, setDebugMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    const normalizedAccountNumber = account_number.trim();

    if (!normalizedAccountNumber) {
      setErrorMessage('Account number is required');
      return;
    }

    if (!password.trim()) {
      setErrorMessage('Password is required');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setDebugMessage('');

    try {
      const response = await axios.post(`${BASE_URL}/api/loginadmin`, {
        account_number: normalizedAccountNumber,
        password,
      });

      const { token, user } = response.data;
      setDebugMessage(`Online login succeeded for ${normalizedAccountNumber}`);
      await saveSession({
        token,
        user,
        account_number: normalizedAccountNumber,
        password,
        savedAt: new Date().toISOString(),
      });
      navigation.navigate('Home', { user, token });
    } catch (error) {
      setDebugMessage(
        JSON.stringify({
          status: error.response?.status ?? null,
          message: error.message ?? null,
          data: error.response?.data ?? null,
        })
      );

      if (error.response?.status === 403) {
        setErrorMessage(error.response?.data?.error || 'Access denied');
      } else if (!error.response) {
        try {
          const savedSession = await loadSession();
          const savedAccountNumber = String(
            savedSession?.credentials?.account_number ?? savedSession?.account_number ?? ''
          ).trim();
          const canLoginOffline =
            savedSession &&
            savedAccountNumber === normalizedAccountNumber &&
            savedSession.credentials?.password === password &&
            savedSession.user &&
            savedSession.token;

          setDebugMessage(
            JSON.stringify({
              offlineAttempt: true,
              enteredAccount: normalizedAccountNumber,
              savedAccountNumber,
              hasCredentials: Boolean(savedSession?.credentials),
              hasUser: Boolean(savedSession?.user),
              hasToken: Boolean(savedSession?.token),
              passwordMatch: savedSession?.credentials?.password === password,
            })
          );

          if (canLoginOffline) {
            setDebugMessage(`Offline login succeeded for ${normalizedAccountNumber}`);
            navigation.navigate('Home', {
              user: savedSession.user,
              token: savedSession.token,
            });
            return;
          }

          setErrorMessage('No saved offline session for these credentials');
        } catch (storageError) {
          setDebugMessage(`Offline storage error: ${storageError?.message || String(storageError)}`);
          setErrorMessage('Offline login is unavailable right now');
        }
      } else {
        setErrorMessage('Invalid credentials or network error');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.wrapper}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.glowTop} />
        <View style={styles.glowBottom} />

        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.brandBadge}>
              <Text style={styles.brandBadgeText}>ADMIN</Text>
            </View>

            <Image
              source={require('../assets/adaptive-icon.png')}
              style={styles.icon}
              resizeMode="contain"
            />

            <Text style={styles.title}>WARA</Text>
            <Text style={styles.subtitle}>
              Secure administrator access for daily operations
            </Text>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.formHeader}>
              <Text style={styles.formEyebrow}>Sign in</Text>
              <Text style={styles.formTitle}>Control panel access</Text>
              <Text style={styles.formDescription}>
                Enter your admin account details to continue.
              </Text>
            </View>

            <Text style={styles.fieldLabel}>Account Number</Text>
            <View style={styles.inputContainer}>
              <Icon name="badge" size={18} color={theme.colors.info} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Account Number"
                placeholderTextColor={theme.colors.textSoft}
                value={account_number}
                onChangeText={setAccountNumber}
                keyboardType="numeric"
                autoCapitalize="none"
              />
            </View>

            <Text style={styles.fieldLabel}>Password</Text>
            <View style={styles.inputContainer}>
              <Icon name="lock" size={18} color={theme.colors.info} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={theme.colors.textSoft}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
              />
            </View>

            {errorMessage ? (
              <View style={styles.errorContainer}>
                <Icon name="error-outline" size={18} color="#fca5a5" />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {debugMessage ? (
              <View style={styles.debugContainer}>
                <Text style={styles.debugTitle}>Debug</Text>
                <Text style={styles.debugText}>{debugMessage}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <Text style={styles.buttonText}>Authenticating...</Text>
              ) : (
                <>
                  <Icon name="login" size={20} color="#fff" style={styles.buttonIcon} />
                  <Text style={styles.buttonText}>Sign In</Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.securityNote}>
              <Icon name="security" size={14} color={theme.colors.info} />
              {' '}Protected internal access
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>(c) 2025 WARA</Text>
            <Text style={styles.footerMeta}>v2.4.1 - Secure Access</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const createStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scrollContainer: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingVertical: 32,
    },
    container: {
      flex: 1,
      width: '100%',
      maxWidth: 460,
      alignSelf: 'center',
      justifyContent: 'center',
      paddingHorizontal: 20,
    },
    glowTop: {
      position: 'absolute',
      top: 28,
      right: -34,
      width: 180,
      height: 180,
      borderRadius: 90,
      backgroundColor: 'rgba(34, 211, 238, 0.10)',
    },
    glowBottom: {
      position: 'absolute',
      bottom: 54,
      left: -50,
      width: 220,
      height: 220,
      borderRadius: 110,
      backgroundColor: 'rgba(56, 189, 248, 0.08)',
    },
    header: {
      alignItems: 'center',
      marginBottom: 22,
    },
    brandBadge: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: 'rgba(125, 211, 252, 0.12)',
      borderWidth: 1,
      borderColor: 'rgba(125, 211, 252, 0.24)',
      marginBottom: 14,
    },
    brandBadgeText: {
      color: theme.colors.info,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 1.2,
    },
    icon: {
      width: 72,
      height: 72,
      borderRadius: 18,
      marginBottom: 14,
    },
    title: {
      color: theme.colors.text,
      fontSize: 30,
      fontWeight: 'bold',
      letterSpacing: 0.6,
      marginBottom: 6,
    },
    subtitle: {
      color: theme.colors.textMuted,
      fontSize: 14,
      fontWeight: '500',
      textAlign: 'center',
      lineHeight: 20,
      maxWidth: 280,
    },
    formContainer: {
      backgroundColor: theme.colors.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: 20,
      marginBottom: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.18,
      shadowRadius: 24,
      elevation: 10,
    },
    formHeader: {
      marginBottom: 18,
    },
    formEyebrow: {
      color: theme.colors.primary,
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 1.1,
      marginBottom: 6,
    },
    formTitle: {
      color: theme.colors.text,
      fontSize: 24,
      fontWeight: 'bold',
      marginBottom: 6,
    },
    formDescription: {
      color: theme.colors.textMuted,
      fontSize: 13,
      lineHeight: 19,
    },
    fieldLabel: {
      color: theme.colors.text,
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.4,
      marginBottom: 8,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 54,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surfaceAlt,
      paddingHorizontal: 14,
      marginBottom: 14,
    },
    inputIcon: {
      marginRight: 10,
    },
    input: {
      flex: 1,
      color: theme.colors.text,
      fontSize: 15,
      paddingVertical: 12,
    },
    errorContainer: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: 'rgba(127, 29, 29, 0.34)',
      borderWidth: 1,
      borderColor: 'rgba(252, 165, 165, 0.2)',
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 11,
      marginBottom: 14,
    },
    errorText: {
      flex: 1,
      color: '#fecaca',
      fontSize: 13,
      fontWeight: '500',
      marginLeft: 8,
    },
    debugContainer: {
      backgroundColor: theme.colors.surfaceAlt,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 11,
      marginBottom: 14,
    },
    debugTitle: {
      color: theme.colors.info,
      fontSize: 12,
      fontWeight: '700',
      marginBottom: 6,
    },
    debugText: {
      color: theme.colors.text,
      fontSize: 12,
      lineHeight: 18,
    },
    loginButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 14,
      backgroundColor: theme.colors.primary,
      paddingVertical: 15,
      marginTop: 4,
      marginBottom: 14,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.25,
      shadowRadius: 16,
      elevation: 8,
    },
    loginButtonDisabled: {
      backgroundColor: '#475569',
    },
    buttonIcon: {
      marginRight: 8,
    },
    buttonText: {
      color: '#fff',
      fontSize: 15,
      fontWeight: '700',
    },
    securityNote: {
      color: theme.colors.textMuted,
      textAlign: 'center',
      fontSize: 12,
      fontWeight: '600',
    },
    footer: {
      alignItems: 'center',
    },
    footerText: {
      color: theme.colors.text,
      fontSize: 12,
      marginBottom: 4,
    },
    footerMeta: {
      color: theme.colors.textSoft,
      fontSize: 12,
    },
  });

export default LoginScreen;
