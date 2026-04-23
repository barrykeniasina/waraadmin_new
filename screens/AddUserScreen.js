import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import BASE_URL from '../apiConfig';
import { Picker } from '@react-native-picker/picker';
import {
  cachedGet,
  performRequestOrQueue,
  updateCachedData,
} from '../services/offlineSync';
import { useAppTheme } from '../context/ThemeContext';

export default function AddUserScreen({ navigation, route }) {
  const { token } = route.params || {};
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
  const [groupRole, setGroupRole] = useState('member');
  const [status, setStatus] = useState('1');
  const [groups, setGroups] = useState([]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let cancel = false;

    const fetchGroups = async () => {
      try {
        const { data } = await cachedGet({
          cacheKey: 'groups:list',
          url: `${BASE_URL}/api/groups`,
          token,
          fallbackData: [],
          transformResponse: (response) =>
            Array.isArray(response.data) ? response.data : [],
        });

        if (!cancel) {
          setGroups(data);
        }
      } catch (error) {
        console.error('Groups fetch error:', error?.response?.data || error.message);
        Alert.alert('Error', 'Failed to load groups.');
      }
    };

    fetchGroups();
    return () => {
      cancel = true;
    };
  }, [token]);

  const clearForm = () => {
    setAccountNumber('');
    setName('');
    setUsername('');
    setEmail('');
    setPhone('');
    setDetails('');
    setRole('member');
    setGroupId('');
    setGroupRole('member');
    setStatus('1');
    setErrors({});
  };

  const handleAddUser = () => {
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

    Alert.alert('Confirm Add User', 'Do you want to add this user?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Add',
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
            status,
            updated_at: new Date().toISOString(),
          };

          try {
            const result = await performRequestOrQueue({
              method: 'POST',
              path: '/api/users',
              data: payload,
              token,
              description: `Create user ${name}`,
              headers: { 'Content-Type': 'application/json' },
            });

            if (result.queued) {
              await updateCachedData(
                'users:list',
                (current = []) => [
                  {
                    id: `offline-user-${Date.now()}`,
                    ...payload,
                    member: {
                      group_id: payload.group_id,
                      role: payload.group_role,
                      group: groups.find((group) => Number(group.id) === Number(payload.group_id)),
                    },
                  },
                  ...current,
                ],
                []
              );
              Alert.alert('Offline Saved', 'User saved offline and will sync automatically when the phone is online.');
            } else {
              Alert.alert('Success', 'User added successfully');
            }

            clearForm();
            navigation.goBack();
          } catch (error) {
            console.error('API create failed:', error?.response?.data || error.message);
            Alert.alert('Error', 'Failed to add user. Please try again.');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <TouchableOpacity style={styles.submitButton} onPress={handleAddUser}>
        <Text style={styles.submitButtonText}>Save</Text>
      </TouchableOpacity>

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
        <Picker selectedValue={role} onValueChange={setRole} style={styles.picker}>
          <Picker.Item label="Member" value="member" style={styles.pickerItem} />
          <Picker.Item label="Group Leader" value="groupleader" style={styles.pickerItem} />
          <Picker.Item label="Admin" value="admin" style={styles.pickerItem} />
          <Picker.Item label="Staff" value="staff" style={styles.pickerItem} />
          <Picker.Item label="Donor" value="donor" style={styles.pickerItem} />
        </Picker>
      </View>

      <Text style={styles.label}>Assign to Group</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={groupId} onValueChange={setGroupId} style={styles.picker}>
          <Picker.Item label="Select Group" value="" style={styles.pickerItem} />
          {groups.map((group) => (
            <Picker.Item
              key={group.id}
              label={`${group.group_name} - (${group.zone?.zone_name}, ${group.zone?.region})`}
              value={group.id}
              style={styles.pickerItem}
            />
          ))}
        </Picker>
      </View>
      {errors.groupId && <Text style={styles.error}>{errors.groupId}</Text>}

      <Text style={styles.label}>Group Role</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={groupRole} onValueChange={setGroupRole} style={styles.picker}>
          <Picker.Item label="Member" value="member" style={styles.pickerItem} />
          <Picker.Item label="Leader" value="leader" style={styles.pickerItem} />
          <Picker.Item label="Donor" value="donor" style={styles.pickerItem} />
        </Picker>
      </View>

      <Text style={styles.label}>Status</Text>
      <View style={styles.pickerContainer}>
        <Picker selectedValue={status} onValueChange={setStatus} style={styles.picker}>
          <Picker.Item label="Active" value="1" style={styles.pickerItem} />
          <Picker.Item label="Inactive" value="0" style={styles.pickerItem} />
        </Picker>
      </View>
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
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 5,
    marginBottom: 15,
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 16,
  },
});
