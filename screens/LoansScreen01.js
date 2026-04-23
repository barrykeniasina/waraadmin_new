import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import BASE_URL from '../apiConfig'; // adjust the path as needed
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Modal,
  TouchableOpacity,
  Button,
} from 'react-native';
import axios from 'axios';
import { useAppTheme } from '../context/ThemeContext';

export default function LoansScreen({ route }) {
  const { token, user } = route.params || {};
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

const [editModalVisible, setEditModalVisible] = useState(false);
const [selectedLoan, setSelectedLoan] = useState(null);

const [repaymentsModalVisible, setRepaymentsModalVisible] = useState(false);
const [repayments, setRepayments] = useState([]);
const [loadingRepayments, setLoadingRepayments] = useState(false);
const [repaymentInfo, setRepaymentInfo] = useState(null);


const [editFields, setEditFields] = useState({
  amount: '',
  purpose: '',
  term: '',
  guarantor: '',
  start_payment: '',
  end_payment: ''
});

const openEditModal = (loan) => {
  setSelectedLoan(loan);
  setEditFields({
    amount: loan.loan_amount.toString(),
    purpose: loan.purpose,
    term: loan.months.toString(),
    guarantor: loan.guarantor ?? '',
    start_payment: loan.start_date,
    end_payment: loan.end_date,
  });
  setEditModalVisible(true);
};

const handleEditSubmit = async () => {
  try {
    const response = await axios.put(`${BASE_URL}/api/loans/${selectedLoan.id}`, {
      ...editFields
    }, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    alert("✅ Loan updated!");
    setEditModalVisible(false);
    fetchLoans(); // Refresh list
  } catch (error) {
    console.error('Error updating loan:', error.response?.data || error.message);
    alert('❌ Failed to update loan');
  }
};

const handleViewDetails = async (loan) => {
  try {
    setLoadingRepayments(true);
    const response = await axios.get(
      `${BASE_URL}/api/loans/${loan.id}/repayments`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    setRepaymentInfo(response.data);  // full object with amount_left, loan_amount etc.
    setRepayments(response.data.data);
    setRepaymentsModalVisible(true);
  } catch (error) {
    console.error('Error fetching repayments:', error.response?.data || error.message);
    alert('❌ Failed to fetch repayments');
  } finally {
    setLoadingRepayments(false);
  }
};


  // Loan form fields
  const [loanAmount, setLoanAmount] = useState('');
  const [loanPurpose, setLoanPurpose] = useState('');
  const [loanTerm, setLoanTerm] = useState('');
  const [guarantorDetails, setGuarantorDetails] = useState('');
  const [startPayment, setStartPayment] = useState('');
  const [endPayment, setEndPayment] = useState('');
  const [errors, setErrors] = useState({});

const clearForm = () => {
  setLoanAmount('');
  setLoanPurpose('');
  setLoanTerm('');
  setGuarantorDetails('');
  setStartPayment('');
  setEndPayment('');
  setErrors({});
};

  const fetchLoans = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/api/loans`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLoans(response.data.data);
    } catch (error) {
      console.error('Error fetching loans:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLoans();
  }, []);

const handleSubmitLoan = async () => {
  const newErrors = {};

  if (!loanAmount || isNaN(parseFloat(loanAmount)) || parseFloat(loanAmount) <= 0) {
    newErrors.loanAmount = 'Enter a valid positive amount';
  }

  if (!loanPurpose) {
    newErrors.loanPurpose = 'Purpose is required';
  }

  if (!loanTerm || isNaN(parseInt(loanTerm)) || parseInt(loanTerm) <= 0) {
    newErrors.loanTerm = 'Enter a valid number of months';
  }

  if (!guarantorDetails) {
    newErrors.guarantorDetails = 'Guarantor details are required';
  }

  if (!startPayment.match(/^\d{4}-\d{2}-\d{2}$/)) {
    newErrors.startPayment = 'Start date must be YYYY-MM-DD';
  }

  if (!endPayment.match(/^\d{4}-\d{2}-\d{2}$/)) {
    newErrors.endPayment = 'End date must be YYYY-MM-DD';
  }

  if (startPayment && endPayment && new Date(startPayment) > new Date(endPayment)) {
    newErrors.endPayment = 'End date cannot be before start date';
  }

  setErrors(newErrors);
  if (Object.keys(newErrors).length > 0) return;

  // 🟨 Show confirmation alert
  Alert.alert(
    'Confirm Loan Application',
    'Once submitted, the loan can only be edited not deleted. Do you want to continue?',
    [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Submit',
        onPress: async () => {
          try {
            await axios.post(
              `${BASE_URL}/api/loans`,
              {
                amount: parseFloat(loanAmount),
                purpose: loanPurpose,
                term: loanTerm,
                guarantor: guarantorDetails,
                start_payment: startPayment,
                end_payment: endPayment,
              },
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              }
            );

            alert('✅ Loan application submitted successfully');
            setModalVisible(false);
            clearForm();
            fetchLoans();

          } catch (error) {
            if (error.response) {
              if (error.response.status === 422) {
                console.log('Validation errors:', error.response.data.errors);
                alert('Validation failed. Please check your input.');
              } else {
                console.log('Server error:', error.response.data);
                alert('Something went wrong. Please try again.');
              }
            } else {
              console.error('Network or unknown error:', error);
              alert('Unable to connect to server.');
            }
          }
        },
      },
    ]
  );
};

const hasIncompleteLoan = loans.some(loan => loan.repayment_status !== 'complete');


  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>📄Loan details</Text>

{!loading && (
  hasIncompleteLoan ? (
    <Text style={styles.noticeText}>
      ⚠️ You can only apply for one loan at a time. Please complete your existing loan first.
    </Text>
  ) : (
    <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
      <Text style={styles.addButtonText}>➕ Create New Loan Application</Text>
    </TouchableOpacity>
  )
)}



      {/* 📄 Loan List */}
      {loading ? (
        <ActivityIndicator size="large" color={theme.primary} />
      ) : loans.length === 0 ? (
        <Text style={styles.noLoans}>📭 No loans found.</Text>
      ) : (
        loans.map((loan, index) => (
          <View key={index} style={styles.card}>
            <Text style={styles.label}>💰 Amount:</Text>
            <Text style={styles.value}>{loan.loan_amount} SBD</Text>

            <Text style={styles.label}>🕒 Term:</Text>
            <Text style={styles.value}>{loan.months} months</Text>

            <Text style={styles.label}>📌 Purpose:</Text>
            <Text style={styles.value}>{loan.purpose}</Text>

            <Text style={styles.label}>📌 Guarantor:</Text>
            <Text style={styles.value}>{loan.guarantor}</Text>

            <Text style={styles.label}>📅 Start:</Text>
            <Text style={styles.value}>{loan.start_date}</Text>

            <Text style={styles.label}>📅 End:</Text>
            <Text style={styles.value}>{loan.end_date}</Text>

            <Text style={styles.label}>✅ Status:</Text>
            <Text
              style={[
                styles.value,
                loan.approval === 'approved' ? styles.approved : styles.pending,
              ]}
            >
              {loan.approval}
            </Text>

            {loan.approval === 'pending' && (
            <TouchableOpacity onPress={() => openEditModal(loan)} style={styles.editButton}>
                <Text style={styles.editButtonText}>✏️ Edit</Text>
            </TouchableOpacity>
            )}
{loan.approval === 'approved' && (
  <View style={styles.approvedSection}>
    <Text style={styles.label}>💼 Repayment Status:</Text>
    <Text style={styles.value}>{loan.repayment_status}</Text>

    {loan.repayment_status !== 'complete' && (
      <TouchableOpacity
        style={styles.detailsButton}
        onPress={() => handleViewDetails(loan)}
      >
        <Text style={styles.detailsButtonText}>📄 View Details</Text>
      </TouchableOpacity>
    )}
  </View>
)}
          </View>
        ))
      )}

      {/* 📋 Loan Application Modal */}
<Modal visible={modalVisible} animationType="slide" transparent>
  <View style={styles.modalOverlay}>
    <View style={styles.modalContainer}>
      <Text style={styles.modalTitle}>📝 New Loan Application</Text>

      <TextInput
        placeholder="Loan Amount"
        placeholderTextColor="#888"
        value={loanAmount}
        onChangeText={setLoanAmount}
        keyboardType="decimal-pad"
        style={[styles.input, styles.darkInput]}
      />
      {errors.loanAmount && <Text style={styles.errorText}>{errors.loanAmount}</Text>}

      <TextInput
        placeholder="Loan Purpose"
        placeholderTextColor="#888"
        value={loanPurpose}
        onChangeText={setLoanPurpose}
        style={[styles.input, styles.darkInput]}
      />
      {errors.loanPurpose && <Text style={styles.errorText}>{errors.loanPurpose}</Text>}

      <TextInput
        placeholder="Loan Term (months)"
        placeholderTextColor="#888"
        value={loanTerm}
        onChangeText={setLoanTerm}
        keyboardType="numeric"
        style={[styles.input, styles.darkInput]}
      />
      {errors.loanTerm && <Text style={styles.errorText}>{errors.loanTerm}</Text>}

<TextInput
  placeholder="Guarantor Details: Fullname, account #, Zone, Village, etc."
  placeholderTextColor="#888"
  value={guarantorDetails}
  onChangeText={setGuarantorDetails}
  multiline={true}  // Allows multiple lines
  numberOfLines={4} // Optional: Suggests a default visible height
  style={[
    styles.input,
    {
      ...styles.darkInput,
      height: 100,
      textAlignVertical: 'top'
    }
  ]}
/>
{errors.guarantorDetails && (
  <Text style={styles.errorText}>{errors.guarantorDetails}</Text>
)}

      <TextInput
        placeholder="Start Payment (YYYY-MM-DD)"
        placeholderTextColor="#888"
        value={startPayment}
        onChangeText={setStartPayment}
        style={[styles.input, styles.darkInput]}
      />
      {errors.startPayment && <Text style={styles.errorText}>{errors.startPayment}</Text>}

      <TextInput
        placeholder="End Payment (YYYY-MM-DD)"
        placeholderTextColor="#888"
        value={endPayment}
        onChangeText={setEndPayment}
        style={[styles.input, styles.darkInput]}
      />
      {errors.endPayment && <Text style={styles.errorText}>{errors.endPayment}</Text>}

      <View style={styles.modalButtons}>
        <Button title="Submit" onPress={handleSubmitLoan} />
        <Button title="Cancel" color="red" onPress={() => setModalVisible(false)} />
      </View>
    </View>
  </View>
</Modal>

      <Modal visible={editModalVisible} animationType="slide" transparent>
  <View style={styles.modalOverlay}>
    <View style={styles.modalContainer}>
      <Text style={styles.modalTitle}>✏️ Edit Loan</Text>

      <TextInput
        placeholder="Amount"
        value={editFields.amount}
        keyboardType="numeric"
        onChangeText={(text) => setEditFields({ ...editFields, amount: text })}
        style={styles.modalInput}
      />
      <TextInput
        placeholder="Purpose"
        value={editFields.purpose}
        onChangeText={(text) => setEditFields({ ...editFields, purpose: text })}
        style={styles.modalInput}
      />
      <TextInput
        placeholder="Term (Months)"
        value={editFields.term}
        keyboardType="numeric"
        onChangeText={(text) => setEditFields({ ...editFields, term: text })}
        style={styles.modalInput}
      />
      <TextInput
        placeholder="Guarantor"
        value={editFields.guarantor}
        onChangeText={(text) => setEditFields({ ...editFields, guarantor: text })}
        style={styles.modalInput}
      />
      <TextInput
        placeholder="Start Payment Date (YYYY-MM-DD)"
        value={editFields.start_payment}
        onChangeText={(text) => setEditFields({ ...editFields, start_payment: text })}
        style={styles.modalInput}
      />
      <TextInput
        placeholder="End Payment Date (YYYY-MM-DD)"
        value={editFields.end_payment}
        onChangeText={(text) => setEditFields({ ...editFields, end_payment: text })}
        style={styles.modalInput}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <TouchableOpacity style={styles.modalButton} onPress={handleEditSubmit}>
          <Text style={styles.modalButtonText}>💾 Save</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={() => setEditModalVisible(false)}>
          <Text style={styles.modalButtonText}>❌ Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
</Modal>
<Modal
  visible={repaymentsModalVisible}
  animationType="slide"
  onRequestClose={() => setRepaymentsModalVisible(false)}
>
<View style={styles.modalContainer}>
  <Text style={styles.modalTitle}>📄 Repayment Details</Text>

  {loadingRepayments ? (
    <ActivityIndicator size="large" color={theme.primary} />
  ) : (
    <>
      {repaymentInfo && (
<View style={styles.amountCard}>
  <Text style={styles.cardTitle}>💼 Loan Summary</Text>
  <Text style={styles.cardText}>Loan Amount: {parseFloat(repaymentInfo.loan_amount).toFixed(2)} SBD</Text>
  <Text style={styles.cardText}>Total Paid: {parseFloat(repaymentInfo.total_paid).toFixed(2)} SBD</Text>
  <Text style={[styles.cardText, styles.amountLeftText]}>
    Amount Left: {parseFloat(repaymentInfo.amount_left).toFixed(2)} SBD
  </Text>
</View>

      )}

      {repayments.length === 0 ? (
        <Text style={styles.noDataText}>No repayments found.</Text>
      ) : (
        <ScrollView>
          {repayments.map((repayment, index) => (
            <View key={index} style={styles.repaymentCard}>
              <Text style={styles.repaymentText}>💰 Type: {repayment.repayment_type}</Text>
              <Text style={styles.repaymentText}>💵 Amount: {repayment.amount_paid}</Text>
              <Text style={styles.repaymentText}>📅 Date: {repayment.payment_date}</Text>
            </View>
          ))}
        </ScrollView>
      )}
    </>
  )}

  <TouchableOpacity
    style={styles.closeButton}
    onPress={() => setRepaymentsModalVisible(false)}
  >
    <Text style={styles.closeButtonText}>❌ Close</Text>
  </TouchableOpacity>
</View>

</Modal>

    </ScrollView>
  );
}

const createStyles = (theme) => StyleSheet.create({
    noticeText: {
  marginVertical: 10,
  padding: 10,
  backgroundColor: theme.mode === 'dark' ? '#3b2f05' : '#fff3cd',
  borderRadius: 8,
  color: theme.mode === 'dark' ? '#facc15' : '#856404',
  borderColor: theme.mode === 'dark' ? '#ca8a04' : '#ffeeba',
  borderWidth: 1,
  textAlign: 'center',
  fontSize: 14,
}
,
  container: {
    padding: 20,
    backgroundColor: theme.background,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
    color: theme.text,
  },
  addButton: {
    backgroundColor: '#007bff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: theme.card,
    padding: 15,
    marginBottom: 15,
    borderRadius: 10,
    elevation: 3,
  },
  label: {
    fontWeight: 'bold',
    color: theme.text,
    marginTop: 5,
  },
  value: {
    fontSize: 16,
    color: theme.mutedText,
  },
  approved: {
    color: 'green',
    fontWeight: 'bold',
  },
  pending: {
    color: 'orange',
    fontWeight: 'bold',
  },
  noLoans: {
    textAlign: 'center',
    fontSize: 16,
    color: theme.mutedText,
    marginTop: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },

  
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    color: theme.text,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 6,
    padding: 10,
    marginVertical: 6,
  },
  modalButtons: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  errorText: {
  color: 'red',
  fontSize: 12,
  marginBottom: 5,
  marginTop: -5,
},
editButton: {
  marginTop: 8,
  backgroundColor: '#4caf50',
  paddingVertical: 6,
  paddingHorizontal: 14,
  borderRadius: 6,
  alignSelf: 'flex-start',
},
editButtonText: {
  color: '#fff',
  fontWeight: 'bold',
},

modalOverlay: {
  flex: 1,
  backgroundColor: 'rgba(0,0,0,0.5)',
  justifyContent: 'center',
  alignItems: 'center',
},
  modalContainer: {
  backgroundColor: theme.card,
  padding: 20,
  borderRadius: 10,
  width: '90%',
  maxHeight: '80%',
},

modalTitle: {
  fontSize: 20,
  fontWeight: 'bold',
  marginBottom: 15,
  color: theme.text,
},
modalInput: {
  borderWidth: 1,
  borderColor: theme.border,
  borderRadius: 8,
  padding: 10,
  marginBottom: 10,
  color: theme.text,
  backgroundColor: theme.inputBackground,
},
modalButton: {
  backgroundColor: theme.primary,
  padding: 10,
  borderRadius: 6,
  marginTop: 10,
  flex: 1,
  marginHorizontal: 5,
},
modalButtonText: {
  color: '#fff',
  fontWeight: 'bold',
  textAlign: 'center',
},
detailsButton: {
  backgroundColor: '#007bff',
  paddingVertical: 8,
  paddingHorizontal: 16,
  borderRadius: 6,
  marginTop: 10,
  alignSelf: 'flex-start',
},
detailsButtonText: {
  color: '#fff',
  fontWeight: 'bold',
  fontSize: 14,
},

modalTitle: {
  fontSize: 20,
  fontWeight: 'bold',
  marginBottom: 20,
  textAlign: 'center',
},
repaymentCard: {
  backgroundColor: theme.mode === 'dark' ? '#111827' : '#f2f2f2',
  padding: 15,
  marginBottom: 10,
  borderRadius: 8,
},
repaymentText: {
  fontSize: 16,
  marginBottom: 5,
  color: theme.text,
},
noDataText: {
  textAlign: 'center',
  fontSize: 16,
  color: theme.mutedText,
},
closeButton: {
  backgroundColor: '#ff3333',
  padding: 12,
  borderRadius: 8,
  marginTop: 20,
  alignItems: 'center',
},
closeButtonText: {
  color: '#fff',
  fontWeight: 'bold',
  fontSize: 16,
},
amountCard: {
  backgroundColor: theme.inputBackground,
  padding: 16,
  borderRadius: 12,
  marginBottom: 20,
  shadowColor: '#000',
  shadowOpacity: 0.1,
  shadowOffset: { width: 0, height: 2 },
  shadowRadius: 6,
  elevation: 4,
  borderWidth: 1,
  borderColor: theme.border,
},

cardTitle: {
  fontSize: 18,
  fontWeight: 'bold',
  marginBottom: 10,
  color: theme.text,
  textAlign: 'center',
},

cardText: {
  fontSize: 16,
  color: theme.mutedText,
  marginBottom: 6,
},
darkInput: {
  color: theme.text,
  backgroundColor: theme.inputBackground,
},
cancelButton: {
  backgroundColor: theme.mode === 'dark' ? '#4b5563' : '#9ca3af',
},
amountLeftText: {
  color: '#d9534f',
},
});

