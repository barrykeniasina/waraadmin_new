import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform
} from "react-native";
import axios from "axios";
import BASE_URL from "../apiConfig";
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useAppTheme } from '../context/ThemeContext';

export default function AddContributionScreen({ route, navigation }) {
  const { token, fundId, fundName, user, groupId } = route.params || {};
  const { theme } = useAppTheme();
  const styles = createStyles(theme);

  // Form state
  const [form, setForm] = useState({
    name: "",
    amount: "",
    details: "",
    date_given: new Date().toISOString().slice(0, 10), // Default to today
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!form.name.trim()) {
      newErrors.name = "Contributor name is required";
    }
    
    if (!form.amount.trim()) {
      newErrors.amount = "Amount is required";
    } else if (isNaN(parseFloat(form.amount)) || parseFloat(form.amount) <= 0) {
      newErrors.amount = "Please enter a valid amount";
    }
    
    if (form.date_given && !/^\d{4}-\d{2}-\d{2}$/.test(form.date_given)) {
      newErrors.date_given = "Date must be in YYYY-MM-DD format";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post(
        `${BASE_URL}/api/contribution/`,
        {
          ...form,
          amount: parseFloat(form.amount),
          fund_id: fundId,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      Alert.alert(
        "Success", 
        "Contribution added successfully!",
        [
          {
            text: "OK",
            onPress: () => navigation.goBack()
          }
        ]
      );
    } catch (error) {
      console.error("Error saving contribution:", error.response?.data || error);
      Alert.alert(
        "Error",
        error.response?.data?.message || "Failed to add contribution. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.wrapper}
    >
      <ScrollView contentContainerStyle={styles.container}>
 

        <View style={styles.card}>
          <Text style={styles.fundLabel}>Fund:</Text>
          <Text style={styles.fundName}>{fundName}</Text>
          
          <View style={styles.divider} />

          {/* Contributor Name */}
          <Text style={styles.label}>Contributor Name</Text>
          <View style={[styles.inputContainer, errors.name && styles.inputError]}>
            <Icon name="person" size={20} color="#7f8c8d" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter contributor's name"
              placeholderTextColor="#95a5a6"
              value={form.name}
              onChangeText={(text) => handleChange("name", text)}
            />
          </View>
          {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}

          {/* Amount */}
          <Text style={styles.label}>Amount</Text>
          <View style={[styles.inputContainer, errors.amount && styles.inputError]}>
            <Icon name="attach-money" size={20} color="#7f8c8d" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor="#95a5a6"
              keyboardType="decimal-pad"
              value={form.amount}
              onChangeText={(text) => handleChange("amount", text)}
            />
          </View>
          {errors.amount ? <Text style={styles.errorText}>{errors.amount}</Text> : null}

          {/* Details */}
          <Text style={styles.label}>Details (Optional)</Text>
          <View style={styles.inputContainer}>
            <Icon name="description" size={20} color="#7f8c8d" style={styles.inputIcon} />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Additional details about this contribution"
              placeholderTextColor="#95a5a6"
              value={form.details}
              onChangeText={(text) => handleChange("details", text)}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Date Given */}
          <Text style={styles.label}>Date Given</Text>
          <View style={[styles.inputContainer, errors.date_given && styles.inputError]}>
            <Icon name="event" size={20} color="#7f8c8d" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#95a5a6"
              value={form.date_given}
              onChangeText={(text) => handleChange("date_given", text)}
            />
          </View>
          {errors.date_given ? <Text style={styles.errorText}>{errors.date_given}</Text> : null}
          <Text style={styles.dateHint}>Format: YYYY-MM-DD (e.g., {new Date().toISOString().slice(0, 10)})</Text>

          {/* Action Buttons */}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={() => navigation.goBack()}
              disabled={loading}
            >
              <Icon name="cancel" size={20} color="#fff" style={styles.buttonIcon} />
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.saveButton, loading && styles.buttonDisabled]}
              onPress={handleSave}
              disabled={loading}
            >
              {loading ? (
                <Text style={styles.buttonText}>Processing...</Text>
              ) : (
                <>
                  <Icon name="save" size={20} color="#fff" style={styles.buttonIcon} />
                  <Text style={styles.buttonText}>Save Contribution</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Info Section */}
        <View style={styles.infoCard}>
          <Icon name="info" size={20} color="#3498db" />
          <Text style={styles.infoText}>
            Contributions will be recorded against the selected fund and will be visible to authorized users.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme) => StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    padding: 20,
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  card: {
    backgroundColor: theme.colors.surface,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
    marginBottom: 20,
  },
  fundLabel: {
    fontSize: 14,
    color: theme.colors.textMuted,
    fontWeight: '500',
    marginBottom: 4,
  },
  fundName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 16,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 8,
    marginTop: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  inputError: {
    borderColor: '#e74c3c',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: theme.colors.text,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 12,
    marginBottom: 8,
  },
  dateHint: {
    fontSize: 12,
    color: theme.colors.textSoft,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  cancelButton: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  saveButton: {
    backgroundColor: theme.colors.success,
  },
  buttonDisabled: {
    backgroundColor: '#bdc3c7',
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: theme.colors.surfaceAlt,
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#3498db',
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20,
  },
});
