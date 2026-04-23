import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ScrollView
} from "react-native";
import axios from "axios";
import BASE_URL from "../apiConfig";
import { Picker } from "@react-native-picker/picker";
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useAppTheme } from '../context/ThemeContext';

export default function LoanDetailsScreen({ route }) {
  const { loan, token, user } = route.params;
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const [loanData, setLoanData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [selectedRepayment, setSelectedRepayment] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isAddMode, setIsAddMode] = useState(false);
  const [errors, setErrors] = useState({});

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };

  useEffect(() => {
    fetchLoanDetails();
  }, [loan.id, token]);

  const fetchLoanDetails = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/api/manageLoan/${loan.id}`, {
        headers: authHeaders,
      });
      setLoanData(response.data.data);
    } catch (error) {
      console.error("Error fetching loan details:", error.response?.data || error.message);
      Alert.alert("Error", "Failed to load loan details");
    } finally {
      setLoading(false);
    }
  };

  const validateField = (field, value) => {
    const newErrors = { ...errors };
    
    switch (field) {
      case 'payment_date':
        if (!value) {
          newErrors.payment_date = 'Payment date is required';
        } else if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
          newErrors.payment_date = 'Must be YYYY-MM-DD format';
        } else {
          delete newErrors.payment_date;
        }
        break;
        
      case 'repayment_type':
        if (!value) {
          newErrors.repayment_type = 'Repayment type is required';
        } else {
          delete newErrors.repayment_type;
        }
        break;
        
      case 'amount_paid':
        if (!value) {
          newErrors.amount_paid = 'Amount is required';
        } else if (isNaN(value) || parseFloat(value) <= 0) {
          newErrors.amount_paid = 'Must be a valid number';
        } else {
          delete newErrors.amount_paid;
        }
        break;
        
      default:
        break;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFieldChange = (field, value) => {
    setSelectedRepayment({ ...selectedRepayment, [field]: value });
    validateField(field, value);
  };

  const openEditModal = (repayment) => {
    setIsAddMode(false);
    setSelectedRepayment({ ...repayment });
    setModalVisible(true);
    setErrors({});
  };

  const openAddModal = () => {
    setIsAddMode(true);
    setSelectedRepayment({
      payment_date: "",
      repayment_type: "cash",
      amount_paid: "",
    });
    setModalVisible(true);
    setErrors({});
  };

  const handleSave = async () => {
    if (!selectedRepayment) return;

    // Validate all fields
    const isDateValid = validateField('payment_date', selectedRepayment.payment_date);
    const isTypeValid = validateField('repayment_type', selectedRepayment.repayment_type);
    const isAmountValid = validateField('amount_paid', selectedRepayment.amount_paid);

    if (!isDateValid || !isTypeValid || !isAmountValid) {
      return;
    }

    // Show confirmation dialog
    Alert.alert(
      "Confirm Save",
      `Are you sure you want to ${isAddMode ? 'add' : 'update'} this repayment?\n\n` +
      `Date: ${selectedRepayment.payment_date}\n` +
      `Amount: ${selectedRepayment.amount_paid}\n` +
      `Type: ${selectedRepayment.repayment_type}`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Confirm",
          onPress: async () => {
            try {
              if (isAddMode) {
                const response = await axios.post(
                  `${BASE_URL}/api/loan-repayments`,
                  {
                    loan_id: loanInfo.id,
                    payment_date: selectedRepayment.payment_date,
                    repayment_type: selectedRepayment.repayment_type,
                    amount_paid: selectedRepayment.amount_paid,
                  },
                  { headers: authHeaders }
                );
                Alert.alert("✅ Success", response.data.message || "Repayment added successfully");
              } else {
                const response = await axios.put(
                  `${BASE_URL}/api/loan-repayments/${selectedRepayment.id}`,
                  {
                    repayment_loan_id: loanInfo.id,
                    payment_date: selectedRepayment.payment_date,
                    repayment_type: selectedRepayment.repayment_type,
                    amount_paid: selectedRepayment.amount_paid,
                  },
                  { headers: authHeaders }
                );
                Alert.alert("✅ Success", response.data.message || "Repayment updated successfully");
              }

              setModalVisible(false);
              fetchLoanDetails();
            } catch (error) {
              console.error("Save failed:", error.response?.data || error.message);
              Alert.alert("❌ Error", "Failed to save repayment. Please try again.");
            }
          }
        }
      ]
    );
  };

  const handleDelete = async (transactionId) => {
    Alert.alert("Confirm Delete", "Are you sure you want to delete this repayment?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await axios.delete(`${BASE_URL}/api/loan-repayments/${transactionId}`, {
              headers: authHeaders,
            });
            Alert.alert("✅ Success", "Repayment deleted successfully");
            fetchLoanDetails();
          } catch (err) {
            console.error("Delete error:", err?.response?.data || err.message);
            Alert.alert("❌ Error", "Failed to delete repayment");
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007bff" />
      </View>
    );
  }

  if (!loanData) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Failed to load loan details</Text>
      </View>
    );
  }

  const { loan: loanInfo, repayments, calculations } = loanData;

  const RepaymentItem = ({ item }) => (
    <TouchableOpacity
      style={styles.repaymentCard}
      onLongPress={() => handleDelete(item.id)}
      onPress={() => openEditModal(item)}
    >
      <View style={styles.repaymentHeader}>
        <Icon name="payment" size={20} color="#007bff" />
        <View style={styles.repaymentInfo}>
          <Text style={styles.repaymentDate}>{item.payment_date}</Text>
          <Text style={styles.repaymentType}>{item.repayment_type}</Text>
        </View>
        <Text style={styles.repaymentAmount}>${item.amount_paid}</Text>
      </View>
      <Text style={styles.editHint}>Tap to edit • Long press to delete</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScrollView>
        {/* Loan Summary Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Loan #{loanInfo.id}</Text>
          <Text style={styles.userName}>{user?.name}</Text>
          
          <View style={styles.detailGrid}>
            <View style={styles.detailItem}>
              <Icon name="attach-money" size={16} color="#666" />
              <Text style={styles.detailLabel}>Loan Amount</Text>
              <Text style={styles.detailValue}>${loanInfo.loan_amount}</Text>
            </View>
            <View style={styles.detailItem}>
              <Icon name="trending-up" size={16} color="#666" />
              <Text style={styles.detailLabel}>Interest Rate</Text>
              <Text style={styles.detailValue}>{loanInfo.interest_rate}%</Text>
            </View>
            <View style={styles.detailItem}>
              <Icon name="info" size={16} color="#666" />
              <Text style={styles.detailLabel}>Status</Text>
              <Text style={[styles.detailValue, styles.statusText]}>{loanInfo.repayment_status}</Text>
            </View>
          </View>

          <View style={styles.summarySection}>
            <Text style={styles.sectionTitle}>Financial Summary</Text>
            <View style={styles.summaryRow}>
              <Text>Total Loan + Interest:</Text>
              <Text style={styles.summaryValue}>${calculations.totalLoanWithInterest}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>Interest Amount:</Text>
              <Text style={styles.summaryValue}>${calculations.interestAmount}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>Total Paid:</Text>
              <Text style={styles.summaryValue}>${calculations.totalPaid}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>Outstanding Balance:</Text>
              <Text style={[styles.summaryValue, styles.balanceText]}>${calculations.amountLeft}</Text>
            </View>
          </View>

          {loanInfo.purpose && (
            <View style={styles.purposeSection}>
              <Icon name="description" size={16} color="#666" />
              <Text style={styles.purposeText}>{loanInfo.purpose}</Text>
            </View>
          )}
        </View>

        {/* Repayments Section */}
        <TouchableOpacity 
          style={styles.toggleCard}
          onPress={() => setExpanded(!expanded)}
        >
          <View style={styles.toggleHeader}>
            <Icon 
              name={expanded ? 'keyboard-arrow-up' : 'keyboard-arrow-down'} 
              size={24} 
              color="#007bff" 
            />
            <Text style={styles.toggleTitle}>
              Repayment History ({repayments.length})
            </Text>
          </View>
        </TouchableOpacity>

        {expanded && (
          <View style={styles.repaymentsSection}>
            {repayments.length > 0 ? (
              repayments.map((item) => (
                <RepaymentItem key={item.id} item={item} />
              ))
            ) : (
              <View style={styles.emptyState}>
                <Icon name="receipt" size={40} color="#6c757d" />
                <Text style={styles.emptyText}>No repayments yet</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Add Repayment Button */}
      <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
        <Icon name="add" size={24} color="#fff" />
        <Text style={styles.addButtonText}>Add Repayment</Text>
      </TouchableOpacity>

      {/* Edit/Add Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isAddMode ? "Add Repayment" : "Edit Repayment"}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Payment Date *</Text>
              <TextInput
                style={[styles.input, errors.payment_date && styles.inputError]}
                placeholder="YYYY-MM-DD"
                value={selectedRepayment?.payment_date}
                onChangeText={(text) => handleFieldChange('payment_date', text)}
              />
              {errors.payment_date && <Text style={styles.errorText}>{errors.payment_date}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Repayment Type *</Text>
              <View style={[styles.pickerContainer, errors.repayment_type && styles.inputError]}>
                <Picker
                  selectedValue={selectedRepayment?.repayment_type}
                  onValueChange={(value) => handleFieldChange('repayment_type', value)}
                  style={styles.picker}
                >
                  <Picker.Item label="Select Type" value="" />
                  <Picker.Item label="Cash" value="cash" />
                  <Picker.Item label="Account" value="account" />
                  <Picker.Item label="Default" value="default" />
                </Picker>
              </View>
              {errors.repayment_type && <Text style={styles.errorText}>{errors.repayment_type}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Amount Paid *</Text>
              <TextInput
                style={[styles.input, errors.amount_paid && styles.inputError]}
                placeholder="0.00"
                value={String(selectedRepayment?.amount_paid || "")}
                keyboardType="numeric"
                onChangeText={(text) => handleFieldChange('amount_paid', text)}
              />
              {errors.amount_paid && <Text style={styles.errorText}>{errors.amount_paid}</Text>}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSave}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#dc3545',
    fontSize: 16,
    textAlign: 'center',
  },
  card: {
    backgroundColor: theme.colors.surface,
    padding: 20,
    margin: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 8,
  },
  userName: {
    fontSize: 16,
    color: theme.colors.textMuted,
    marginBottom: 16,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  detailItem: {
    width: '48%',
    backgroundColor: theme.colors.surfaceAlt,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: '#6c757d',
    marginTop: 4,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  statusText: {
    color: '#28a745',
  },
  summarySection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryValue: {
    fontWeight: '600',
    color: theme.colors.text,
  },
  balanceText: {
    color: '#dc3545',
  },
  purposeSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    gap: 8,
  },
  purposeText: {
    color: theme.colors.textMuted,
    fontSize: 14,
  },
  toggleCard: {
    backgroundColor: theme.colors.surface,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  toggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f8fafc',
  },
  repaymentsSection: {
    paddingHorizontal: 16,
    marginBottom: 80,
  },
  repaymentCard: {
    backgroundColor: '#0f172a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  repaymentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 12,
  },
  repaymentInfo: {
    flex: 1,
  },
  repaymentDate: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f8fafc',
  },
  repaymentType: {
    fontSize: 12,
    color: '#94a3b8',
  },
  repaymentAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#28a745',
  },
  editHint: {
    fontSize: 11,
    color: '#64748b',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#0f172a',
    borderRadius: 16,
  },
  emptyText: {
    color: '#6c757d',
    marginTop: 8,
    fontSize: 16,
  },
  addButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#28a745',
    padding: 16,
    borderRadius: 30,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#0f172a',
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f8fafc',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f8fafc',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#22324a',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#0f172a',
  },
  pickerContainer: {
      borderWidth: 1,
      borderColor: '#d1d5db',
      borderRadius: 8,
      backgroundColor: '#ffffff',
    },
    picker: {
      height: 60,
      color:'#111827',
    },
  inputError: {
    borderColor: '#dc3545',
  },
  errorText: {
    color: '#dc3545',
    fontSize: 12,
    marginTop: 4,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#6c757d',
  },
  saveButton: {
    backgroundColor: '#007bff',
  },
  cancelButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});
