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

export default function EditFundScreen({ navigation, route }) {
  const { token, fundId, group_id, currbalance, currUser } = route.params || {};
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const [fund, setFund] = useState(null);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    group_id: '',
    starting_amount: '',
    notes: '',
  });

  useEffect(() => {
    const fetchFund = async () => {
      try {
        const { data } = await cachedGet({
          cacheKey: `funds:detail:${fundId}`,
          url: `${BASE_URL}/api/funds/${fundId}/edit`,
          token,
          fallbackData: null,
          transformResponse: (response) =>
            response.data?.success
              ? { fund: response.data.fund, groups: response.data.groups || [] }
              : null,
        });

        if (data?.fund) {
          setFund(data.fund);
          setGroups(data.groups || []);
          setForm({
            name: data.fund.name || '',
            group_id: data.fund.group_id || '',
            starting_amount: String(data.fund.starting_amount || 0),
            notes: data.fund.notes || '',
          });
        }
      } catch (error) {
        console.error('Error loading fund:', error?.response?.data || error.message);
        Alert.alert('Error', 'Failed to load fund details.');
      } finally {
        setLoading(false);
      }
    };

    fetchFund();
  }, [fundId, token]);

  const handleSave = async () => {
    if (!form.name || !form.group_id || !form.starting_amount) {
      Alert.alert('Validation Error', 'Please fill in all required fields.');
      return;
    }

    setSaving(true);
    try {
      const result = await performRequestOrQueue({
        method: 'PUT',
        path: `/api/funds/${fundId}`,
        data: form,
        token,
        description: `Update fund ${fundId}`,
      });

      const selectedGroup = groups.find((group) => String(group.id) === String(form.group_id));
      await updateCachedData(
        'funds:list',
        (current = []) =>
          current.map((entry) =>
            String(entry.id) === String(fundId)
              ? {
                  ...entry,
                  ...form,
                  group: selectedGroup || entry.group,
                }
              : entry
          ),
        []
      );

      Alert.alert(
        result.queued ? 'Offline Saved' : 'Success',
        result.queued
          ? 'Fund update saved offline and will sync automatically.'
          : result.response?.data?.message || 'Fund updated successfully.'
      );
      navigation.goBack();
    } catch (error) {
      console.error('Error updating fund:', error?.response?.data || error.message);
      Alert.alert('Error', 'Failed to update fund.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#007bff" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Fund Name *</Text>
      <TextInput
        style={styles.input}
        value={form.name}
        onChangeText={(text) => setForm({ ...form, name: text })}
      />

      <Text style={styles.label}>Group *</Text>
      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={form.group_id}
          onValueChange={(value) => setForm({ ...form, group_id: value })}
          style={styles.picker}
          enabled={currUser.role !== 'groupleader'}
        >
          {groups.map((group) => (
            <Picker.Item key={group.id} label={group.group_name} value={group.id} />
          ))}
        </Picker>
      </View>

      <Text style={styles.label}>Starting Amount *</Text>
      <TextInput
        style={styles.input}
        value={form.starting_amount}
        onChangeText={(text) => setForm({ ...form, starting_amount: text })}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Notes</Text>
      <TextInput
        style={[styles.input, { height: 100 }]}
        value={form.notes}
        onChangeText={(text) => setForm({ ...form, notes: text })}
        multiline
      />

      <Text style={styles.label}>Current Balance (cannot Edit)</Text>
      <TextInput
        style={styles.input}
        value={fund?.current_balance ? `$${currbalance}` : 'Loading...'}
        editable={false}
        selectTextOnFocus={false}
        keyboardType="numeric"
      />

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
          <Icon name="close" size={20} color="#fff" />
          <Text style={styles.buttonText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Icon name="save" size={20} color="#fff" />
              <Text style={styles.buttonText}>Save</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.actionButton}
        onPress={() =>
          navigation.navigate('FundContributionScreen', {
            token,
            fundId: fund.id,
            fundName: fund.name,
            groupId: group_id,
          })
        }
      >
        <Icon name="list" size={20} color="#fff" />
        <Text style={styles.actionButtonText}>Contributions</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const createStyles = (theme) => StyleSheet.create({
  picker: {
    color: '#111827',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    padding: 12,
    borderRadius: 12,
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
    marginTop: 20,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  container: {
    padding: 16,
    backgroundColor: theme.colors.background,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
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
    backgroundColor: theme.colors.primary,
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
