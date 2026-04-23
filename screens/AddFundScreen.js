import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import BASE_URL from '../apiConfig';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Picker } from '@react-native-picker/picker';
import {
  cachedGet,
  performRequestOrQueue,
  updateCachedData,
} from '../services/offlineSync';
import { useAppTheme } from '../context/ThemeContext';

export default function AddFundScreen({ navigation, route }) {
  const { token } = route.params || {};
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    group_id: '',
    starting_amount: '',
    notes: '',
  });

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const { data } = await cachedGet({
          cacheKey: 'funds:available-groups',
          url: `${BASE_URL}/api/funds/available-groups`,
          token,
          fallbackData: [],
          transformResponse: (response) =>
            response.data && Array.isArray(response.data.groups) ? response.data.groups : [],
        });
        setGroups(data);
      } catch (error) {
        console.error('Error fetching groups:', error?.response?.data || error.message);
        Alert.alert('Error', 'Failed to load groups. Please try again.');
      }
    };

    fetchGroups();
  }, [token]);

  const handleSubmit = async () => {
    if (!form.name || !form.group_id || !form.starting_amount) {
      Alert.alert('Validation Error', 'Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      const result = await performRequestOrQueue({
        method: 'POST',
        path: '/api/funds',
        data: form,
        token,
        description: `Create fund ${form.name}`,
      });

      if (result.queued) {
        const group = groups.find((entry) => String(entry.id) === String(form.group_id));
        await updateCachedData(
          'funds:list',
          (current = []) => [
            {
              id: `offline-fund-${Date.now()}`,
              ...form,
              current_balance: form.starting_amount,
              group,
            },
            ...current,
          ],
          []
        );
        Alert.alert('Offline Saved', 'Fund saved offline and will sync automatically when the phone is online.');
      } else {
        Alert.alert('Success', result.response?.data?.message || 'Fund created successfully.');
      }

      navigation.goBack();
    } catch (error) {
      console.error('Error creating fund:', error?.response?.data || error.message);
      Alert.alert('Error', 'Failed to create fund.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Fund Name *</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter fund name"
        placeholderTextColor={theme.colors.textSoft}
        value={form.name}
        onChangeText={(text) => setForm({ ...form, name: text })}
      />

      <Text style={styles.label}>Group *</Text>
      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={form.group_id}
          onValueChange={(value) => setForm({ ...form, group_id: value })}
          style={styles.picker}
        >
          <Picker.Item label="Select Group" value="" />
          {groups.map((group) => (
            <Picker.Item key={group.id} label={group.group_name} value={group.id} />
          ))}
        </Picker>
      </View>

      <Text style={styles.label}>Starting Amount *</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter starting amount"
        placeholderTextColor={theme.colors.textSoft}
        value={form.starting_amount}
        onChangeText={(text) => setForm({ ...form, starting_amount: text })}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Notes</Text>
      <TextInput
        style={[styles.input, { height: 100 }]}
        placeholder="Enter notes (optional)"
        placeholderTextColor={theme.colors.textSoft}
        value={form.notes}
        onChangeText={(text) => setForm({ ...form, notes: text })}
        multiline
      />

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
          <Icon name="close" size={20} color="#fff" />
          <Text style={styles.buttonText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.saveButton} onPress={handleSubmit} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Icon name="save" size={20} color="#fff" />
              <Text style={styles.buttonText}>Save</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const createStyles = (theme) => StyleSheet.create({
  picker: {
    color: theme.colors.pickerText,
    backgroundColor: theme.colors.pickerBackground,
  },
  container: {
    padding: 16,
    backgroundColor: theme.colors.background,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    color: theme.colors.text,
  },
  pickerContainer: {
    backgroundColor: theme.colors.pickerBackground,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.pickerBorder,
    marginBottom: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceMuted,
    padding: 12,
    borderRadius: 12,
    flex: 0.45,
    justifyContent: 'center',
    gap: 6,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#28a745',
    padding: 12,
    borderRadius: 12,
    flex: 0.45,
    justifyContent: 'center',
    gap: 6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 6,
  },
});
