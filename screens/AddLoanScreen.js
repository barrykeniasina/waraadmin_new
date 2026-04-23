import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  TouchableOpacity,
  ScrollView
} from 'react-native';
import Autocomplete from 'react-native-autocomplete-input';
import axios from 'axios';
import BASE_URL from '../apiConfig';
import { Picker } from '@react-native-picker/picker';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useAppTheme } from '../context/ThemeContext';

export default function AddLoanScreen({ navigation, route }) {
  const { token } = route.params || {};
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userQuery, setUserQuery] = useState(''); // text shown in box

  // Form state
  const [userId, setUserId] = useState('');
  const [fundId, setFundId] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [loanTerm, setLoanTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [guarantor, setGuarantor] = useState('');
  const [purpose, setPurpose] = useState('');
  const [errors, setErrors] = useState({});
  const [funds, setFunds] = useState([]);

  // Fetch users from API
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await axios.get(`${BASE_URL}/api/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUsers(res.data); // Make sure res.data is an array of users [{id, name}]
        console.log(res.data);
      } catch (err) {
        console.error('Failed to fetch users', err);
      }
    };
    fetchUsers();
  }, []);

  const clearForm = () => {
    setUserId('');
    setFundId('');
    setLoanAmount('');
    setInterestRate('');
    setLoanTerm('');
    setStartDate('');
    setEndDate('');
    setGuarantor('');
    setPurpose('');
    setErrors({});
  };

  const handleUserSelect = async (user) => {
    setUserId(user.id);
    setUserQuery(user.name);
    setFilteredUsers([]); // hide dropdown

    try {
      const res = await axios.get(`${BASE_URL}/api/user/${user.id}/funds`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`${BASE_URL}/api/user/${user.id}/funds`);
      setFunds(res.data.funds || []);
      if (res.data.funds?.length === 1) {
        setFundId(res.data.funds[0].id); // auto-select if only one fund
      } else {
        setFundId(''); // reset if multiple funds
      }
    } catch (err) {
      console.error('Failed to fetch funds', err);
      setFunds([]);
      setFundId('');
    }
  };

  const handleAddLoan = () => {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/; // matches YYYY-MM-DD

    const newErrors = {};
    if (!userId) newErrors.userId = 'User is required';
    if (!fundId) newErrors.fundId = 'Fund is required';
    if (!loanAmount || isNaN(loanAmount)) newErrors.loanAmount = 'Valid loan amount is required';
    if (!interestRate || isNaN(interestRate)) newErrors.interestRate = 'Valid interest rate is required';
    if (!loanTerm) newErrors.loanTerm = 'Loan term is required';

    if (!startDate) {
      newErrors.startDate = 'Start date is required';
    } else if (!dateRegex.test(startDate)) {
      newErrors.startDate = 'Start date must be in YYYY-MM-DD format';
    }
    if (!endDate) {
      newErrors.endDate = 'End date is required';
    } else if (!dateRegex.test(endDate)) {
      newErrors.endDate = 'End date must be in YYYY-MM-DD format';
    }

    if (!purpose?.trim()) newErrors.purpose = 'Purpose is required';
    if (!guarantor?.trim()) newErrors.guarantor = 'Guarantor is required';

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    Alert.alert('Confirm Loan Application', 'Do you want to submit this loan application?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Submit',
        onPress: async () => {
          const payload = {
            user_id: userId,
            fund_id: fundId,
            loan_amount: Number(loanAmount),
            interest_rate: Number(interestRate),
            loan_term: loanTerm,
            start_date: startDate,
            end_date: endDate,
            guarantor,
            purpose,
          };

          try {
            const response = await axios.post(
              `${BASE_URL}/api/loans`,
              payload,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              }
            );

            Alert.alert(
              '✅ Success',
              response.data?.message || 'Loan submitted successfully',
              [
                {
                  text: 'OK',
                  onPress: () => {
                    clearForm();
                    navigation.goBack();
                  },
                },
              ]
            );
          } catch (apiErr) {
            console.error('❌ Loan create failed:', apiErr?.response?.data || apiErr.message);
            Alert.alert('Error', 'Unable to submit loan. Please try again.');
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, padding: 20 }}>
      {/* Submit Button */}
      <TouchableOpacity style={styles.submitButton} onPress={handleAddLoan}>
        <Text style={styles.submitButtonText}>Save Loan</Text>
      </TouchableOpacity>

      {/* User Autocomplete */}
      <Text style={styles.label}>User</Text>
      <Autocomplete
        containerStyle={{ flex: 0 }} // prevents it from expanding inside ScrollView
        inputContainerStyle={{ borderWidth: 0 }}
        listContainerStyle={{ borderWidth: 1, borderColor: '#22324a', maxHeight: 200 }}
        data={users.filter(
          (u) =>
            u.name.toLowerCase().includes(userQuery.toLowerCase()) ||
            u.username.toLowerCase().includes(userQuery.toLowerCase())
        )}
        value={userQuery}
        onChangeText={setUserQuery}
        placeholder="Type name or username"
        placeholderTextColor="#666" // Added for better visibility
        flatListProps={{
          keyExtractor: (item) => String(item.id),
          nestedScrollEnabled: true,
          keyboardShouldPersistTaps: 'handled',
          renderItem: ({ item }) => (
            <TouchableOpacity
              style={styles.item}
              onPress={() => {
                setUserId(item.id);       // store selected ID
                setUserQuery(item.name);  // show name in input
                setUsers([]);             // hide dropdown
                handleUserSelect(item);
              }}
            >
              <Text style={styles.itemText}>{item.name} ({item.username}) </Text>
            </TouchableOpacity>
          ),
        }}
      />
      {errors.userId && <Text style={styles.error}>{errors.userId}</Text>}

      {/* Scrollable form fields below */}
      <KeyboardAwareScrollView
        contentContainerStyle={{ paddingBottom: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Fund */}
        <Text style={styles.label}>Fund</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={fundId}
            onValueChange={setFundId}
            style={styles.picker}
          >
            <Picker.Item label="Select Fund" value="" style={styles.pickerItem} />
            {funds.map(fund => (
              <Picker.Item
                key={fund.id}
                label={`${fund.name} (Balance: ${fund.current_balance})`}
                value={fund.id}
                style={styles.pickerItem}
              />
            ))}
          </Picker>
        </View>
        {errors.fundId && <Text style={styles.error}>{errors.fundId}</Text>}

        {/* Loan Amount */}
        <Text style={styles.label}>Loan Amount</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter loan amount"
          placeholderTextColor="#666"
          keyboardType="numeric"
          value={loanAmount}
          onChangeText={setLoanAmount}
        />
        {errors.loanAmount && <Text style={styles.error}>{errors.loanAmount}</Text>}

        {/* Interest Rate */}
        <Text style={styles.label}>Interest Rate (%)</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter interest rate percentage"
          placeholderTextColor="#666"
          keyboardType="numeric"
          value={interestRate}
          onChangeText={setInterestRate}
        />
        {errors.interestRate && <Text style={styles.error}>{errors.interestRate}</Text>}

        {/* Loan Term */}
        <Text style={styles.label}>Loan Term</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter loan term (e.g., 12 months)"
          placeholderTextColor="#666"
          value={loanTerm}
          onChangeText={setLoanTerm}
        />
        {errors.loanTerm && <Text style={styles.error}>{errors.loanTerm}</Text>}

        {/* Start Date */}
        <Text style={styles.label}>Start Date</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter start date (YYYY-MM-DD)"
          placeholderTextColor="#666"
          value={startDate}
          onChangeText={setStartDate}
        />
        {errors.startDate && <Text style={styles.error}>{errors.startDate}</Text>}

        {/* End Date */}
        <Text style={styles.label}>End Date</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter end date (YYYY-MM-DD)"
          placeholderTextColor="#666"
          value={endDate}
          onChangeText={setEndDate}
        />
        {errors.endDate && <Text style={styles.error}>{errors.endDate}</Text>}

        {/* Guarantor */}
        <Text style={styles.label}>Guarantor</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Enter guarantor name"
          placeholderTextColor="#666"
          value={guarantor}
          onChangeText={setGuarantor}
        />
        {errors.guarantor && <Text style={styles.error}>{errors.guarantor}</Text>}

        {/* Purpose */}
        <Text style={styles.label}>Purpose</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Enter loan purpose"
          placeholderTextColor="#666"
          value={purpose}
          onChangeText={setPurpose}
          multiline
        />
        {errors.purpose && <Text style={styles.error}>{errors.purpose}</Text>}
      </KeyboardAwareScrollView>
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  container: { 
    marginBottom: 10 
  },
  label: { 
    fontWeight: 'bold', 
    marginBottom: 5,
    marginTop: 10,
    color: theme.colors.text,
    fontSize: 16,
  },
  autocompleteContainer: { 
    flex: 1 
  },
  inputContainer: { 
    borderWidth: 1, 
    borderColor: theme.colors.border, 
    borderRadius: 5 
  },
  listContainer: { 
    borderWidth: 1, 
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  itemText: { 
    padding: 10 
  },
  selectedText: { 
    marginTop: 5, 
    fontStyle: 'italic', 
    color: 'green' 
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: theme.colors.text,
  },
  input: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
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
      backgroundColor: '#ffffff',
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
      borderColor: '#d1d5db',
    overflow: 'hidden',
  },
  picker: {
      color: '#111827',
  },
  pickerItem: {
      color: '#111827',
    fontSize: 16,
  },
  error: {
    color: 'red',
    fontSize: 13,
    marginBottom: 8,
    marginTop: -5,
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 5,
    marginBottom: 15
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 16,
  },
});
