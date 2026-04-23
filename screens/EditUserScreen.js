import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Modal,
} from 'react-native';
import axios from 'axios';
import BASE_URL from '../apiConfig';
import { Picker } from '@react-native-picker/picker';
import {
  cachedGet,
  performRequestOrQueue,
  updateCachedData,
} from '../services/offlineSync';
import { useAppTheme } from '../context/ThemeContext';

export default function EditUserScreen({ navigation, route }) {
  const { token, user, currUser } = route.params;
  const userId = user?.id;
  const { theme } = useAppTheme();
  const styles = createStyles(theme);

  const [accountNumber, setAccountNumber] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [details, setDetails] = useState('');
  const [role, setRole] = useState('member');
  const [groupId, setGroupId] = useState('');
  const [status, setStatus] = useState(1);
  const [groupRole, setGroupRole] = useState('member');
  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [loadingUser, setLoadingUser] = useState(true);
  const [errors, setErrors] = useState({});
  const [isPasswordModalVisible, setPasswordModalVisible] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleChangePassword = async () => {
    if (!newPassword.trim() || !confirmPassword.trim()) {
      return Alert.alert('Validation', 'Please fill in all fields');
    }
    if (newPassword !== confirmPassword) {
      return Alert.alert('Validation', 'Passwords do not match');
    }

    try {
      await axios.put(
        `${BASE_URL}/api/users/${userId}/password`,
        { password: newPassword },
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
      );
      Alert.alert('Success', 'Password updated successfully');
      setPasswordModalVisible(false);
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      console.error('Password update error:', error.response?.data || error.message);
      Alert.alert('Error', 'Failed to update password. This action requires an online connection.');
    }
  };

  useEffect(() => {
    let cancel = false;

    const loadGroups = async () => {
      try {
        const { data } = await cachedGet({
          cacheKey: 'groups:list',
          url: `${BASE_URL}/api/groups`,
          token,
          fallbackData: [],
          transformResponse: (response) =>
            Array.isArray(response.data) ? response.data : [],
        });
        if (!cancel) setGroups(data);
      } catch (error) {
        console.error('Groups fetch error:', error?.response?.data || error.message);
        Alert.alert('Error', 'Failed to load groups.');
      } finally {
        if (!cancel) setLoadingGroups(false);
      }
    };

    loadGroups();
    return () => {
      cancel = true;
    };
  }, [token]);

  useEffect(() => {
    let cancel = false;

    const loadUser = async () => {
      if (!userId) {
        setLoadingUser(false);
        return;
      }

      try {
        const { data } = await cachedGet({
          cacheKey: `users:detail:${userId}`,
          url: `${BASE_URL}/api/users/${userId}`,
          token,
          fallbackData: user || {},
          transformResponse: (response) => response.data?.user || response.data || {},
        });

        if (cancel) return;

        setAccountNumber(data.account_number ?? user?.account_number ?? '');
        setName(data.name ?? user?.name ?? '');
        setUsername(data.username ?? user?.username ?? '');
        setEmail(data.email ?? user?.email ?? '');
        setPhone(data.phone ?? user?.phone ?? '');
        setDetails(data.details ?? user?.details ?? '');
        setRole(data.role ?? user?.role ?? 'member');
        setStatus(data.status !== undefined ? Number(data.status) : Number(user?.status ?? 1));
        setGroupId(data.member?.group_id ? String(data.member.group_id) : String(user?.member?.group_id || ''));
        setGroupRole(
          data.member?.role && ['member', 'leader', 'donor'].includes(data.member.role)
            ? data.member.role
            : 'member'
        );
      } catch (error) {
        console.error('User fetch error:', error?.response?.data || error.message);
        Alert.alert('Error', 'Failed to load user details.');
      } finally {
        if (!cancel) setLoadingUser(false);
      }
    };

    loadUser();
    return () => {
      cancel = true;
    };
  }, [token, userId]);

  const handleUpdateUser = () => {
    const newErrors = {};
    if (!accountNumber.trim()) newErrors.accountNumber = 'Account number is required';
    if (!name.trim()) newErrors.name = 'Full name is required';
    if (!username.trim()) newErrors.username = 'Username is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Valid email is required';
    if (!phone.trim()) newErrors.phone = 'Phone is required';
    if (!details.trim()) newErrors.details = 'Description is required';
    if (!groupId) newErrors.groupId = 'Group is required';

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    Alert.alert('Confirm Update', 'Do you want to update this user?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Update',
        onPress: async () => {
          const payload = {
            account_number: accountNumber,
            name,
            username,
            email,
            phone,
            details,
            role,
            group_id: groupId ? Number(groupId) : null,
            group_role: groupRole,
            status: Number(status),
          };

          try {
            const result = await performRequestOrQueue({
              method: 'PUT',
              path: `/api/users/${userId}`,
              data: payload,
              token,
              description: `Update user ${userId}`,
              headers: { 'Content-Type': 'application/json' },
            });

            const selectedGroup = groups.find((group) => Number(group.id) === Number(payload.group_id));

            await updateCachedData(
              'users:list',
              (current = []) =>
                current.map((entry) =>
                  String(entry.id) === String(userId)
                    ? {
                        ...entry,
                        ...payload,
                        status: String(payload.status),
                        member: {
                          ...(entry.member || {}),
                          group_id: payload.group_id,
                          role: payload.group_role,
                          group: selectedGroup || entry.member?.group,
                        },
                      }
                    : entry
                ),
              []
            );

            Alert.alert(
              result.queued ? 'Offline Saved' : 'Success',
              result.queued
                ? 'User update saved offline and will sync automatically.'
                : 'User updated successfully'
            );
            navigation.goBack();
          } catch (error) {
            if (error.response?.status === 422) {
              Alert.alert('Validation failed', 'Please check your input.');
            } else {
              console.error('Update error:', error?.response?.data || error.message);
              Alert.alert('Error', 'Unable to update user.');
            }
          }
        },
      },
    ]);
  };

  const isLoading = loadingGroups || loadingUser;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <TouchableOpacity style={styles.submitButton} onPress={handleUpdateUser}>
        <Text style={styles.submitButtonText}>Update User</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.submitButton, { backgroundColor: 'orange' }]}
        onPress={() => setPasswordModalVisible(true)}
      >
        <Text style={styles.submitButtonText}>Change Password</Text>
      </TouchableOpacity>

      {isLoading ? (
        <ActivityIndicator size="large" />
      ) : (
        <>
          <Text style={styles.label}>Account Number</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter account number"
            placeholderTextColor={theme.colors.textSoft}
            value={accountNumber}
            onChangeText={setAccountNumber}
          />
          {errors.accountNumber && <Text style={styles.error}>{errors.accountNumber}</Text>}

          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter full name"
            placeholderTextColor={theme.colors.textSoft}
            value={name}
            onChangeText={setName}
          />
          {errors.name && <Text style={styles.error}>{errors.name}</Text>}

          <Text style={styles.label}>Username</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter username"
            placeholderTextColor={theme.colors.textSoft}
            value={username}
            onChangeText={setUsername}
          />
          {errors.username && <Text style={styles.error}>{errors.username}</Text>}

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter email address"
            placeholderTextColor={theme.colors.textSoft}
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          {errors.email && <Text style={styles.error}>{errors.email}</Text>}

          <Text style={styles.label}>Phone</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter phone number"
            placeholderTextColor={theme.colors.textSoft}
            value={phone}
            onChangeText={setPhone}
          />
          {errors.phone && <Text style={styles.error}>{errors.phone}</Text>}

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Enter description"
            placeholderTextColor={theme.colors.textSoft}
            value={details}
            onChangeText={setDetails}
            multiline
          />
          {errors.details && <Text style={styles.error}>{errors.details}</Text>}

          <Text style={styles.label}>System Role</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={role}
              onValueChange={setRole}
              enabled={currUser.role !== 'groupleader'}
              style={styles.picker}
            >
              <Picker.Item label="Member" value="member" style={styles.pickerItem} />
              <Picker.Item label="Group Leader" value="groupleader" style={styles.pickerItem} />
              <Picker.Item label="Admin" value="admin" style={styles.pickerItem} />
              <Picker.Item label="Staff" value="staff" style={styles.pickerItem} />
              <Picker.Item label="Donor" value="donor" style={styles.pickerItem} />
            </Picker>
          </View>

          <Text style={styles.label}>Assign to Group</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={groupId}
              onValueChange={setGroupId}
              enabled={currUser.role !== 'groupleader'}
              style={styles.picker}
            >
              <Picker.Item label="Select Group" value="" style={styles.pickerItem} />
              {groups.map((group) => (
                <Picker.Item
                  key={group.id}
                  label={`${group.group_name} - (${group.zone?.zone_name}, ${group.zone?.region})`}
                  value={String(group.id)}
                  style={styles.pickerItem}
                />
              ))}
            </Picker>
          </View>

          <Text style={styles.label}>Status</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={parseInt(status, 10)}
              onValueChange={(itemValue) => setStatus(Number(itemValue))}
              enabled={currUser.role !== 'groupleader'}
              style={styles.picker}
            >
              <Picker.Item label="Active" value={1} style={styles.pickerItem} />
              <Picker.Item label="Inactive" value={0} style={styles.pickerItem} />
            </Picker>
          </View>

          <Text style={styles.userName}>Current Status: {status}</Text>
          <View style={styles.statusRow}>
            <Text
              style={[
                styles.userInfo,
                status === 1 ? styles.statusOnlineText : styles.statusOfflineText,
              ]}
            >
              {status === 1 ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </>
      )}

      <Modal visible={isPasswordModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Change Password</Text>

            <TextInput
              style={styles.input}
              placeholder="New Password"
              placeholderTextColor={theme.colors.textSoft}
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <TextInput
              style={styles.input}
              placeholder="Confirm Password"
              placeholderTextColor={theme.colors.textSoft}
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: 'red', flex: 1, marginRight: 5 }]}
                onPress={() => setPasswordModalVisible(false)}
              >
                <Text style={styles.submitButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitButton, { flex: 1, marginLeft: 5 }]}
                onPress={handleChangePassword}
              >
                <Text style={styles.submitButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const createStyles = (theme) => StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: theme.colors.background,
    flexGrow: 1,
  },
  label: {
    marginTop: 10,
    marginBottom: 5,
    fontWeight: 'bold',
    color: theme.colors.text,
    fontSize: 16,
  },
  input: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    fontSize: 16,
    color: theme.colors.text,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    backgroundColor: theme.colors.pickerBackground,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: theme.colors.pickerBorder,
    overflow: 'hidden',
  },
  picker: {
    color: theme.colors.pickerText,
    backgroundColor: theme.colors.pickerBackground,
  },
  pickerItem: {
    color: theme.colors.pickerText,
    fontSize: 16,
  },
  error: {
    color: '#fca5a5',
    fontSize: 13,
    marginBottom: 8,
    marginTop: -5,
  },
  submitButton: {
    marginBottom: 15,
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 10,
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 16,
  },
  userName: {
    fontSize: 16,
    marginTop: 10,
    color: theme.colors.text,
  },
  statusRow: {
    marginTop: 5,
  },
  userInfo: {
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  statusOnlineText: {
    color: 'green',
    fontWeight: 'bold',
  },
  statusOfflineText: {
    color: 'red',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    width: '85%',
    backgroundColor: theme.colors.surface,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    color: theme.colors.text,
  },
  modalActions: {
    flexDirection: 'row',
    marginTop: 20,
  },
});
