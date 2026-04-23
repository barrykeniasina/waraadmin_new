import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  TouchableOpacity,
} from "react-native";
import Autocomplete from "react-native-autocomplete-input";
import axios from "axios";
import BASE_URL from "../apiConfig";
import { Picker } from "@react-native-picker/picker";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useAppTheme } from '../context/ThemeContext';

export default function EditLoanScreen({ navigation, route }) {
  const { token, loan, user } = route.params || {};
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  console.log(loan);
  // ✅ Initialize form states with current values
const [approval, setApproval] = useState(
  loan?.approval?.toLowerCase()?.trim() || "pending"
);

  
  // ✅ Initialize form states with current values
  const [userId, setUserId] = useState(loan?.user_id || "");
  const [userName, setUserName] = useState(user?.name || loan?.user?.name || "");
  const [fundId, setFundId] = useState(loan?.fund_id || "");
  const [loanAmount, setLoanAmount] = useState(
    String(loan?.loanAmount || loan?.loan_amount || "")
  );
  const [interestRate, setInterestRate] = useState(
    loan?.interestRate || loan?.interest_rate
  );
  const [loanTerm, setLoanTerm] = useState(
    loan?.loanTerm || loan?.loan_terms || ""
  );
  const [startDate, setStartDate] = useState(
    loan?.loanStartDate || loan?.start_date || ""
  );
  const [endDate, setEndDate] = useState(
    loan?.loanEndDate || loan?.end_date || ""
  );
  const [guarantor, setGuarantor] = useState(loan?.guarantor || "");
  const [purpose, setPurpose] = useState(loan?.purpose || "");
 

  // Autocomplete & fund states
  const [users, setUsers] = useState([]);
  const [userQuery, setUserQuery] = useState(userName);
  const [selectedUser, setSelectedUser] = useState(user || loan?.user || null);
  const [funds, setFunds] = useState([]);
  const [errors, setErrors] = useState({});

  // ✅ Fetch users for autocomplete
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await axios.get(`${BASE_URL}/api/users`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUsers(res.data);
      } catch (err) {
        console.error("Failed to fetch users", err);
      }
    };
    fetchUsers();
  }, []);

  // ✅ Fetch funds when user is selected
  const handleUserSelect = async (user) => {
    setUserId(user.id);
    setUserQuery(user.name);
    setSelectedUser(user);

    try {
      const res = await axios.get(`${BASE_URL}/api/user/${user.id}/funds`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFunds(res.data.funds || []);

      if (res.data.funds?.length === 1) {
        setFundId(res.data.funds[0].id); // auto-select
      } else {
        setFundId(loan?.fund_id || "");
      }
    } catch (err) {
      console.error("Failed to fetch funds", err);
      setFunds([]);
    }
  };

  // ✅ Pre-select user's funds when opening the screen
  useEffect(() => {
    if (selectedUser) {
      handleUserSelect(selectedUser);
    }
  }, [selectedUser]);

  // ✅ Update loan
  const handleUpdateLoan = () => {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/; // matches YYYY-MM-DD
    const newErrors = {};

    if (!userId) newErrors.userId = "User is required";
    if (!fundId) newErrors.fundId = "Fund is required";
    if (!loanAmount || isNaN(loanAmount))
      newErrors.loanAmount = "Valid loan amount is required";
    if (!interestRate || isNaN(interestRate))
      newErrors.interestRate = "Valid interest rate is required";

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

    if (!purpose?.trim()) newErrors.purpose = "Purpose is required";
    if (!guarantor?.trim()) newErrors.guarantor = "Guarantor is required";

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    Alert.alert("Confirm Update", "Do you want to update this loan?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Update",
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
            approval: approval,
          };
          console.log('LOAN ID:'+loan.loanId);
          
          try {
            const response = await axios.put(
              `${BASE_URL}/api/loans/${loan.loanId}`,
              payload,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json",
                },
              }
            );

            Alert.alert(
              "✅ Success",
              response.data?.message || "Loan updated successfully",
              [{ text: "OK", onPress: () => navigation.goBack() }]
            );
          } catch (apiErr) {
            console.error(
              "❌ Loan update failed:",
              apiErr?.response?.data || apiErr.message
            );
            Alert.alert("Error", "Unable to update loan. Please try again.");
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, padding: 20 }}>
      {/* Update Button */}
      <TouchableOpacity style={styles.submitButton} onPress={handleUpdateLoan}>
        <Text style={styles.submitButtonText}>Update Loan</Text>
      </TouchableOpacity>

      {/* User Autocomplete */}
      <Text style={styles.label}>User</Text>
      <Autocomplete
        containerStyle={{ flex: 0 }}
        inputContainerStyle={{ borderWidth: 0 }}
        listContainerStyle={{ borderWidth: 1, borderColor: "#ccc", maxHeight: 200 }}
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
          renderItem: ({ item }) => (
            <TouchableOpacity
              style={styles.item}
              onPress={() => handleUserSelect(item)}
            >
              <Text style={styles.itemText}>
                {item.name} ({item.username})
              </Text>
            </TouchableOpacity>
          ),
        }}
      />
      {errors.userId && <Text style={styles.error}>{errors.userId}</Text>}

      {/* Scrollable form fields */}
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
            {funds.map((fund) => (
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
        {errors.loanAmount && (
          <Text style={styles.error}>{errors.loanAmount}</Text>
        )}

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
        {errors.interestRate && (
          <Text style={styles.error}>{errors.interestRate}</Text>
        )}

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
        {errors.startDate && (
          <Text style={styles.error}>{errors.startDate}</Text>
        )}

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
        {errors.guarantor && (
          <Text style={styles.error}>{errors.guarantor}</Text>
        )}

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

        {/* Approval Status */}
        <Text style={styles.label}>Approval Status</Text>
        <View style={styles.pickerContainer}>
<Picker
  selectedValue={approval}
  onValueChange={setApproval}
  style={styles.picker}
>
  <Picker.Item label="Select Approval" value="" style={styles.pickerItem} />
  <Picker.Item label="Pending" value="pending" style={styles.pickerItem} />
  <Picker.Item label="Approved" value="approved" style={styles.pickerItem} />
  <Picker.Item label="Rejected" value="rejected" style={styles.pickerItem} />
</Picker>

        </View>
        {errors.approval && <Text style={styles.error}>{errors.approval}</Text>}
      </KeyboardAwareScrollView>
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  label: { 
    marginTop: 10, 
    marginBottom: 5, 
    fontWeight: "bold", 
    color: theme.colors.text,
    fontSize: 16,
  },
  itemText: { 
    padding: 10 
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
    textAlignVertical: "top",
  },
  pickerContainer: {
      backgroundColor: "#ffffff",
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
      borderColor: "#d1d5db",
    overflow: "hidden",
  },
  picker: {
    color: "#000", // Ensure picker text is dark
  },
  pickerItem: {
    color: "#000", // Ensure all picker items have dark text
    fontSize: 16,
  },
  error: {
    color: "red",
    fontSize: 13,
    marginBottom: 8,
    marginTop: -5,
  },
  submitButton: {
    backgroundColor: theme.colors.success,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  submitButtonText: {
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
    fontSize: 16,
  },
});
