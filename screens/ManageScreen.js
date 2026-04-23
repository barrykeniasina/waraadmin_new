import React, { useEffect, useState } from 'react';
import {
  TextInput,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Modal,
  TouchableOpacity,
  FlatList,
  Alert,
  ScrollView
} from 'react-native';
import axios from 'axios';
import BASE_URL from '../apiConfig';
import { Picker } from '@react-native-picker/picker';
import { useNavigation } from "@react-navigation/native";
import Autocomplete from 'react-native-autocomplete-input';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { cachedGet, performRequestOrQueue, setCachedData } from '../services/offlineSync';
import { useAppTheme } from '../context/ThemeContext';

const ManageScreen = ({ route }) => {
  const { token, user } = route.params;
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const dashboardCacheKey = `savings:dashboard:${user.id}`;
  const transfersCacheKey = `transfers:manage:${user.id}`;
  const usersCacheKey = 'users:list';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showTransactions, setShowTransactions] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  const navigation = useNavigation();
  const [transactionType, setTransactionType] = useState('deposit');
  const [amount, setAmount] = useState('');
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [purpose, setPurpose] = useState('');
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  // Transfer form states
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [editingTransfer, setEditingTransfer] = useState(null);
  const [transferDate, setTransferDate] = useState("");
  const [errors, setErrors] = useState({});
  const [query, setQuery] = useState("");
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [funds, setFunds] = useState([]);
  const [fundId, setFundId] = useState("");
  const [showEditTransferModal, setShowEditTransferModal] = useState(false);
  const [showTransfers, setShowTransfers] = useState(false);
  const [transfers, setTransfers] = useState([]);
  const [loans, setLoans] = useState(null);
  const [showLoansModal, setShowLoansModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const setTransfersState = (updater) => {
    setTransfers((current) => {
      const next = typeof updater === 'function' ? updater(current) : updater;
      setCachedData(transfersCacheKey, next).catch((error) => {
        console.error('Failed to cache transfers:', error);
      });
      return next;
    });
  };

  useEffect(() => {
    const fetchTransfers = async () => {
      try {
        const { data: transferData } = await cachedGet({
          cacheKey: transfersCacheKey,
          url: `${BASE_URL}/api/transfers/manage/${user.id}`,
          token,
          fallbackData: [],
          transformResponse: (response) => response.data?.data || [],
        });
        setTransfers(transferData);
      } catch (err) {
        console.error("Failed to fetch transfers", err);
      }
    };
    fetchTransfers();
  }, [token, transfersCacheKey, user.id]);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data: userData } = await cachedGet({
          cacheKey: usersCacheKey,
          url: `${BASE_URL}/api/users`,
          token,
          fallbackData: [],
          transformResponse: (response) =>
            Array.isArray(response.data) ? response.data : response.data?.data || [],
        });
        setUsers(userData);
      } catch (err) {
        console.error("Failed to fetch users", err);
      }
    };
    fetchUsers();
  }, [token]);

  useEffect(() => {
    if (query === "") {
      setFilteredUsers([]);
    } else {
      const filtered = users.filter((u) =>
        u.name.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
  }, [query, users]);

  const handleSelect = async (user) => {
    setSelectedUser(user);
    setQuery(user.name);
    setFilteredUsers([]);

    try {
      const { data: fundData } = await cachedGet({
        cacheKey: `user:${user.id}:funds`,
        url: `${BASE_URL}/api/user/${user.id}/funds`,
        token,
        fallbackData: [],
        transformResponse: (response) => response.data?.funds || [],
      });
      setFunds(fundData);
      if (fundData?.length === 1) {
        setFundId(fundData[0].id);
      } else {
        setFundId("");
      }
    } catch (err) {
      console.error("Failed to fetch funds", err);
      setFunds([]);
      setFundId("");
    }
  };

  const handleUpdateTransfer = async () => {
    let newErrors = {};

    if (!selectedUser) newErrors.userId = "Receiver is required";
    if (!fundId) newErrors.fundId = "Fund is required";
    if (!transferDate) {
      newErrors.transferDate = "Date is required";
    } else {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(transferDate)) {
        newErrors.transferDate = "Date must be in YYYY-MM-DD format";
      }
    }
    if (!amount) {
      newErrors.amount = "Amount is required";
    } else if (isNaN(amount)) {
      newErrors.amount = "Amount must be numeric";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const payload = {
      sender_id: user.id,
      receiver_id: selectedUser.id,
      amount: Number(amount),
      transfer_date: transferDate,
    };

    Alert.alert(
      "Confirm Update",
      `Do you want to update the transfer of $${amount} to ${selectedUser.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Update",
          onPress: async () => {
            try {
              const result = await performRequestOrQueue({
                method: 'PUT',
                path: `/api/transfers/${editingTransfer.id}`,
                data: payload,
                token,
                description: `Update transfer ${editingTransfer.id}`,
              });
              setTransfersState((current = []) =>
                current.map((item) =>
                  String(item.id) === String(editingTransfer.id)
                    ? createLocalTransfer(payload, editingTransfer.id)
                    : item
                )
              );
              Alert.alert(
                result.queued ? 'Offline Saved' : 'Success',
                result.queued
                  ? 'Transfer update saved offline and will sync automatically.'
                  : 'Transfer updated successfully'
              );
              resetTransferForm();
              setShowEditTransferModal(false);
            } catch (err) {
              if (err.response) {
                Alert.alert("Error", JSON.stringify(err.response.data));
              } else {
                Alert.alert("Error", err.message);
              }
            }
          },
        },
      ]
    );
  };

  const handleSaveTransfer = async () => {
    let newErrors = {};

    if (!selectedUser) newErrors.userId = "Receiver is required";
    if (!fundId) newErrors.fundId = "Fund is required";
    if (!transferDate) {
      newErrors.transferDate = "Date is required";
    } else {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(transferDate)) {
        newErrors.transferDate = "Date must be in YYYY-MM-DD format";
      }
    }
    if (!amount) {
      newErrors.amount = "Amount is required";
    } else if (isNaN(amount)) {
      newErrors.amount = "Amount must be numeric";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const payload = {
      sender_id: user.id,
      receiver_id: selectedUser.id,
      fund_id: fundId,
      amount: Number(amount),
      transfer_date: transferDate,
    };

    Alert.alert(
      "Confirm Transfer",
      `Do you want to transfer $${amount} to ${selectedUser.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, Confirm",
          onPress: async () => {
            if (isSaving) return;
            setIsSaving(true);
            setShowTransferModal(false);

            try {
              const result = await performRequestOrQueue({
                method: 'POST',
                path: '/api/transfers',
                data: payload,
                token,
                description: `Create transfer from ${user.id} to ${selectedUser.id}`,
              });
              setTransfersState((current = []) => [
                createLocalTransfer(payload),
                ...current,
              ]);
              Alert.alert(
                result.queued ? 'Offline Saved' : 'Success',
                result.queued
                  ? 'Transfer saved offline and will sync automatically.'
                  : 'Transfer saved successfully'
              );
              resetTransferForm();
            } catch (err) {
              if (err.response) {
                Alert.alert("Error", JSON.stringify(err.response.data));
              } else {
                Alert.alert("Error", err.message);
              }
            } finally {
              setIsSaving(false);
            }
          },
        },
      ]
    );
  };

  const resetTransferForm = () => {
    setQuery("");
    setSelectedUser(null);
    setAmount("");
    setTransferDate("");
    setErrors({});
  };

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
  };

  const updateDashboardState = (updater) => {
    setData((current) => {
      const base = current || {
        balance: 0,
        totalDeposits: 0,
        totalWithdrawals: 0,
        outstandingLoan: null,
        transactions: [],
      };
      const next = updater(base);
      setCachedData(dashboardCacheKey, next).catch((error) => {
        console.error('Failed to cache savings dashboard:', error);
      });
      return next;
    });
  };

  const createLocalTransaction = (payload, transactionId = null) => {
    const signedValue =
      payload.transaction_type === 'withdrawal'
        ? -Math.abs(Number(payload.amount))
        : Math.abs(Number(payload.amount));

    return {
      id: transactionId ?? `offline-savings-${Date.now()}`,
      type: payload.transaction_type,
      value: signedValue,
      date: payload.transaction_date,
      purpose: payload.purpose || '',
    };
  };

  const createLocalTransfer = (payload, transferId = null) => ({
    id: transferId ?? `offline-transfer-${Date.now()}`,
    amount: Number(payload.amount),
    transfer_date: payload.transfer_date,
    receiver_id: payload.receiver_id,
    sender_id: payload.sender_id,
    receiver: selectedUser || editingTransfer?.receiver || null,
    sender: { id: user.id, name: user.name },
    fund_id: payload.fund_id ?? fundId,
  });

  const applyTransactionToDashboard = (transaction) => {
    updateDashboardState((current) => ({
      ...current,
      balance: (Number(current.balance) || 0) + (Number(transaction.value) || 0),
      totalDeposits:
        transaction.type === 'deposit'
          ? (Number(current.totalDeposits) || 0) + Math.abs(Number(transaction.value) || 0)
          : Number(current.totalDeposits) || 0,
      totalWithdrawals:
        transaction.type === 'withdrawal'
          ? (Number(current.totalWithdrawals) || 0) + Math.abs(Number(transaction.value) || 0)
          : Number(current.totalWithdrawals) || 0,
      transactions: [transaction, ...(current.transactions || [])],
    }));
  };

  const replaceTransactionInDashboard = (transactionId, nextTransaction) => {
    updateDashboardState((current) => {
      const transactions = current.transactions || [];
      const existing = transactions.find((item) => String(item.id) === String(transactionId));
      const existingValue = Number(existing?.value) || 0;
      const nextValue = Number(nextTransaction.value) || 0;

      let totalDeposits = Number(current.totalDeposits) || 0;
      let totalWithdrawals = Number(current.totalWithdrawals) || 0;

      if (existing?.type === 'deposit') totalDeposits -= Math.abs(existingValue);
      if (existing?.type === 'withdrawal') totalWithdrawals -= Math.abs(existingValue);
      if (nextTransaction.type === 'deposit') totalDeposits += Math.abs(nextValue);
      if (nextTransaction.type === 'withdrawal') totalWithdrawals += Math.abs(nextValue);

      return {
        ...current,
        balance: (Number(current.balance) || 0) - existingValue + nextValue,
        totalDeposits,
        totalWithdrawals,
        transactions: transactions.map((item) =>
          String(item.id) === String(transactionId) ? nextTransaction : item
        ),
      };
    });
  };

  const removeTransactionFromDashboard = (transactionId) => {
    updateDashboardState((current) => {
      const transactions = current.transactions || [];
      const existing = transactions.find((item) => String(item.id) === String(transactionId));
      if (!existing) {
        return current;
      }

      const existingValue = Number(existing.value) || 0;
      return {
        ...current,
        balance: (Number(current.balance) || 0) - existingValue,
        totalDeposits:
          existing.type === 'deposit'
            ? (Number(current.totalDeposits) || 0) - Math.abs(existingValue)
            : Number(current.totalDeposits) || 0,
        totalWithdrawals:
          existing.type === 'withdrawal'
            ? (Number(current.totalWithdrawals) || 0) - Math.abs(existingValue)
            : Number(current.totalWithdrawals) || 0,
        transactions: transactions.filter((item) => String(item.id) !== String(transactionId)),
      };
    });
  };

  const fetchDashboard = async () => {
    try {
      const { data: dashboardData } = await cachedGet({
        cacheKey: dashboardCacheKey,
        url: `${BASE_URL}/api/dashboard-data/${user.id}?limit=50`,
        token,
        fallbackData: null,
        transformResponse: (response) => response.data,
      });
      setData(dashboardData);
    } catch (err) {
      console.error(err?.response?.data || err.message);
      Alert.alert('Error', 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };
// Add this function in your ManageScreen component
const handleDeleteTransfer = async (transferId) => {
  Alert.alert(
    'Confirm Delete',
    'Are you sure you want to delete this transfer? ',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const result = await performRequestOrQueue({
              method: 'DELETE',
              path: `/api/transfers/${transferId}`,
              token,
              description: `Delete transfer ${transferId}`,
            });
            setTransfersState((current = []) =>
              current.filter((item) => String(item.id) !== String(transferId))
            );
            return Alert.alert(
              result.queued ? 'Offline Saved' : 'Success',
              result.queued
                ? 'Transfer delete saved offline and will sync automatically.'
                : 'Transfer deleted successfully.'
            );
            Alert.alert('✅ Success', 'Transfer deleted successfully.');
            
          } catch (err) {
            console.error('Delete error:', err?.response?.data || err.message);
            Alert.alert('Error', 'Failed to delete transfer.');
          }
        }
      }
    ]
  );
};
  const fetchLoans = async (userId, token) => {
    try {
      const response = await axios.get(`${BASE_URL}/api/loans/${userId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
      setLoans(response.data.data);
      setShowLoansModal(true);
    } catch (error) {
      console.error("Error fetching loans:", error.response?.data || error.message);
      Alert.alert("Error", "Failed to load loans.");
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleSave = async () => {
    if (!transactionType) {
      return Alert.alert('Validation', 'Please select a transaction type.');
    }
    if (!amount || isNaN(Number(amount))) {
      return Alert.alert('Validation', 'Please enter a valid amount.');
    }
    if (!transactionDate || !/^\d{4}-\d{2}-\d{2}$/.test(transactionDate)) {
      return Alert.alert('Validation', 'Date must be in YYYY-MM-DD format.');
    }

    const payload = {
      transaction_date: transactionDate,
      transaction_type: transactionType,
      amount: Number(amount),
      purpose: purpose || null,
      user_id: user.id,
    };

    try {
      const result = await performRequestOrQueue({
        method: 'POST',
        path: '/api/savings',
        data: payload,
        token,
        description: `Create ${transactionType} savings transaction for user ${user.id}`,
        headers: { 'Content-Type': 'application/json' },
      });
      applyTransactionToDashboard(createLocalTransaction(payload));
      Alert.alert('✅ Success', 'Transaction created successfully.');
      resetForm();
      setShowCreateModal(false);
      if (!result.queued) {
        await fetchDashboard();
      }
    } catch (err) {
      console.error('Save error:', err?.response?.data || err.message);
      const msg = err?.response?.data?.message || err?.message || 'Failed to save transaction.';
      Alert.alert('Error', msg);
    }
  };

  const handleEdit = async () => {
    if (!editingTransaction) return;

    if (!transactionType) {
      return Alert.alert('Validation', 'Please select a transaction type.');
    }
    if (!amount || isNaN(Number(amount))) {
      return Alert.alert('Validation', 'Please enter a valid amount.');
    }
    if (!transactionDate || !/^\d{4}-\d{2}-\d{2}$/.test(transactionDate)) {
      return Alert.alert('Validation', 'Date must be in YYYY-MM-DD format.');
    }

    const payload = {
      transaction_date: transactionDate,
      transaction_type: transactionType,
      amount: Number(amount),
      purpose: purpose || null,
    };

    try {
      const result = await performRequestOrQueue({
        method: 'PUT',
        path: `/api/savings/${editingTransaction.id}`,
        data: payload,
        token,
        description: `Update savings transaction ${editingTransaction.id}`,
        headers: { 'Content-Type': 'application/json' },
      });
      replaceTransactionInDashboard(
        editingTransaction.id,
        createLocalTransaction(payload, editingTransaction.id)
      );
      Alert.alert('✅ Success', 'Transaction updated successfully.');
      resetForm();
      setShowEditModal(false);
      if (!result.queued) {
        await fetchDashboard();
      }
    } catch (err) {
      console.error('Edit error:', err?.response?.data || err.message);
      const msg = err?.response?.data?.message || err?.message || 'Failed to update transaction.';
      Alert.alert('Error', msg);
    }
  };

  const handleDelete = async (transactionId) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await performRequestOrQueue({
                method: 'DELETE',
                path: `/api/savings/${transactionId}`,
                token,
                description: `Delete savings transaction ${transactionId}`,
              });
              removeTransactionFromDashboard(transactionId);
              Alert.alert('✅ Success', 'Transaction deleted successfully.');
              if (!result.queued) {
                await fetchDashboard();
              }
            } catch (err) {
              console.error('Delete error:', err?.response?.data || err.message);
              Alert.alert('Error', 'Failed to delete transaction.');
            }
          }
        }
      ]
    );
  };

  const openEditModal = (transaction) => {
    setEditingTransaction(transaction);
    setTransactionType(transaction.type);
    setAmount(Math.abs(transaction.value).toString());
    setTransactionDate(transaction.date);
    setPurpose(transaction.purpose || '');
    setShowEditModal(true);
  };

  const resetForm = () => {
    setTransactionType('deposit');
    setAmount('');
    setTransactionDate(new Date().toISOString().slice(0, 10));
    setPurpose('');
    setEditingTransaction(null);
  };

  const openEditTransferModal = (transfer) => {
    setEditingTransfer(transfer);
    setAmount(String(transfer.amount));
    setTransferDate(transfer.transfer_date);
    setSelectedUser(transfer.receiver);
    setQuery(transfer.receiver?.name || "");
    setShowEditTransferModal(true);
  };

  if (loading) return <ActivityIndicator size="small" color="#3498db" style={{ flex: 1 }} />;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Compact Dashboard Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icon name="account-balance" size={20} color="#2c3e50" />
            <Text style={styles.header}>Account: {user.name}</Text>
          </View>
          
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Icon name="account-balance-wallet" size={16} color="#27ae60" />
              <Text style={styles.statLabel}>Balance</Text>
              <Text style={styles.statValue}>${data?.balance || 0}</Text>
            </View>
            
            <View style={styles.statItem}>
              <Icon name="arrow-downward" size={16} color="#27ae60" />
              <Text style={styles.statLabel}>Deposits</Text>
              <Text style={styles.statValue}>${data?.totalDeposits || 0}</Text>
            </View>
            
            <View style={styles.statItem}>
              <Icon name="arrow-upward" size={16} color="#e74c3c" />
              <Text style={styles.statLabel}>Withdrawals</Text>
              <Text style={styles.statValue}>${data?.totalWithdrawals || 0}</Text>
            </View>
            
            <View style={styles.statItem}>
              <Icon name="credit-card" size={16} color="#f39c12" />
              <Text style={styles.statLabel}>Loans</Text>
              <Text style={styles.statValue}>${data?.outstandingLoan?.outstanding_balance || 0}</Text>
            </View>
          </View>

          <TouchableOpacity 
            style={styles.loanButton}  
            onPress={() => fetchLoans(user.id, token)}
          >
            <Icon name="list-alt" size={16} color="#fff" />
            <Text style={styles.loanButtonText}>View Loan Details</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity style={styles.quickActionButton} onPress={() => setShowCreateModal(true)}>
            <Icon name="add" size={20} color="#fff" />
            <Text style={styles.quickActionText}>New Transaction</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.quickActionButton, styles.transferButton]} onPress={() => setShowTransferModal(true)}>
            <Icon name="swap-horiz" size={20} color="#fff" />
            <Text style={styles.quickActionText}>New Transfer</Text>
          </TouchableOpacity>
        </View>

        {/* Transactions Section */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.sectionHeader} onPress={() => setShowTransactions(!showTransactions)}>
            <Icon name={showTransactions ? "expand-less" : "expand-more"} size={20} color="#2c3e50" />
            <Text style={styles.sectionTitle}>Recent Transactions</Text>
            <Text style={styles.countBadge}>{data?.transactions?.length || 0}</Text>
          </TouchableOpacity>

          {showTransactions && data?.transactions && data.transactions.length > 0 ? (
            <FlatList
              data={data.transactions.slice(0, 5)}
              scrollEnabled={false}
              renderItem={({ item }) => {
                const isEditable = item.type === 'deposit' || item.type === 'withdrawal';
                return (
                  <TouchableOpacity
                    style={styles.transactionItem}
                    onPress={() => isEditable && openEditModal(item)}
                    onLongPress={() => isEditable && handleDelete(item.id)}
                  >
                    <View style={styles.transactionIcon}>
                      <Icon 
                        name={item.type === 'deposit' ? "arrow-downward" : "arrow-upward"} 
                        size={16} 
                        color={item.type === 'deposit' ? "#27ae60" : "#e74c3c"} 
                      />
                    </View>
                    <View style={styles.transactionDetails}>
                      <Text style={styles.txType}>
                        {item.type === 'deposit' ? 'Deposit' : item.type === 'withdrawal' ? 'Withdrawal' : item.type}
                      </Text>
                      <Text style={styles.txDate}>{item.date}</Text>
                      {item.purpose && <Text style={styles.txPurpose}>{item.purpose}</Text>}
                    </View>
                    <Text style={[styles.txAmount, {color: item.type === 'deposit' ? '#27ae60' : '#e74c3c'}]}>
                      ${item.value}
                    </Text>
                  </TouchableOpacity>
                );
              }}
              keyExtractor={(item, index) => index.toString()}
            />
          ) : showTransactions ? (
            <Text style={styles.emptyText}>No transactions found</Text>
          ) : null}
        </View>

        {/* Transfers Section */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.sectionHeader} onPress={() => setShowTransfers(!showTransfers)}>
            <Icon name={showTransfers ? "expand-less" : "expand-more"} size={20} color="#2c3e50" />
            <Text style={styles.sectionTitle}>Recent Transfers</Text>
            <Text style={styles.countBadge}>{transfers.length}</Text>
          </TouchableOpacity>

          {showTransfers && transfers.length > 0 ? (
            <FlatList
              data={transfers.slice(0, 5)}
              scrollEnabled={false}
              // In the Transfers Section FlatList
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.transactionItem}
                  onPress={() => openEditTransferModal(item)}
                  onLongPress={() => handleDeleteTransfer(item.id)}
                >
                  <View style={styles.transactionIcon}>
                    <Icon name="swap-horiz" size={16} color="#3498db" />
                  </View>
                  <View style={styles.transactionDetails}>
                    <Text style={styles.txType}>Transfer</Text>
                    <Text style={styles.txDate}>{item.transfer_date}</Text>
                    <Text style={styles.txPurpose}>
                      To: {item.receiver?.name || item.receiver_id}
                    </Text>
                    {item.sender && (
                      <Text style={styles.txPurpose}>
                        From: {item.sender?.name || item.sender_id}
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.txAmount, {color: '#3498db'}]}>
                    ${item.amount}
                  </Text>
                </TouchableOpacity>
              )}
              keyExtractor={(item, index) => index.toString()}
            />
          ) : showTransfers ? (
            <Text style={styles.emptyText}>No transfers found</Text>
          ) : null}
        </View>
      </ScrollView>

      {/* Edit Transfer Modal */}
      <Modal visible={showEditTransferModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.compactModal}>
            <Text style={styles.modalHeader}>Edit Transfer</Text>

            <Text style={styles.label}>Receiver</Text>
            <Autocomplete
              containerStyle={styles.autoCompleteContainer}
              inputContainerStyle={styles.autoCompleteInput}
              listContainerStyle={styles.autoCompleteList}
              data={filteredUsers}
              value={query}
              onChangeText={setQuery}
              placeholder="Type receiver's name"
              flatListProps={{
                keyExtractor: (item) => String(item.id),
                keyboardShouldPersistTaps: 'handled',
                renderItem: ({ item }) => (
                  <TouchableOpacity
                    style={styles.item}
                    onPress={() => handleSelect(item)}
                  >
                    <Text style={styles.itemText}>
                      {item.name} ({item.username})
                    </Text>
                  </TouchableOpacity>
                ),
              }}
            />
            {errors.userId && <Text style={styles.error}>{errors.userId}</Text>}

            <Text style={styles.label}>Amount</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter amount"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />
            {errors.amount && <Text style={styles.error}>{errors.amount}</Text>}

            <Text style={styles.label}>Transfer Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              value={transferDate}
              onChangeText={setTransferDate}
            />
            {errors.transferDate && <Text style={styles.error}>{errors.transferDate}</Text>}

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  resetTransferForm();
                  setShowEditTransferModal(false);
                }}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleUpdateTransfer}
              >
                <Text style={styles.modalButtonText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
  
      {/* Create Transfer Modal */}
      <Modal visible={showTransferModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.compactModal}>
            <Text style={styles.modalHeader}>New Transfer</Text>

            <Text style={styles.label}>Sender</Text>
            <TextInput
              style={[styles.input, styles.disabledInput]}
              value={user?.name || "Current User"}
              editable={false}
            />

            <Text style={styles.label}>Receiver</Text>
            <Autocomplete
              containerStyle={styles.autoCompleteContainer}
              inputContainerStyle={styles.autoCompleteInput}
              listContainerStyle={styles.autoCompleteList}
              data={filteredUsers}
              value={query}
              onChangeText={setQuery}
              placeholder="Type receiver's name"
              flatListProps={{
                keyExtractor: (item) => String(item.id),
                keyboardShouldPersistTaps: 'handled',
                renderItem: ({ item }) => (
                  <TouchableOpacity
                    style={styles.item}
                    onPress={() => handleSelect(item)}
                  >
                    <Text style={styles.itemText}>
                      {item.name} ({item.username})
                    </Text>
                  </TouchableOpacity>
                ),
              }}
            />
            {errors.userId && <Text style={styles.error}>{errors.userId}</Text>}

            <Text style={styles.label}>Amount</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter amount"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />
            {errors.amount && <Text style={styles.error}>{errors.amount}</Text>}

            <Text style={styles.label}>Transfer Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              value={transferDate}
              onChangeText={setTransferDate}
            />
            {errors.transferDate && (
              <Text style={styles.error}>{errors.transferDate}</Text>
            )}

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  resetTransferForm();
                  setShowTransferModal(false);
                }}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveTransfer}
              >
                <Text style={styles.modalButtonText}>Transfer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Loans Modal */}
      <Modal visible={showLoansModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.compactModal, { maxHeight: "70%" }]}>
            <Text style={styles.modalHeader}>Loan Portfolio</Text>

            <FlatList
              data={loans ? Object.keys(loans) : []}
              keyExtractor={(item) => item}
              renderItem={({ item: category }) => (
                <View style={{ marginBottom: 12 }}>
                  <Text style={styles.label}>{category}</Text>
                  {loans[category]?.data?.length > 0 ? (
                    loans[category].data.map((loan) => (
                      <TouchableOpacity
                        key={loan.id}
                        style={styles.loanCard}
                        onPress={() => {
                          setShowLoansModal(false);
                          navigation.navigate("LoanDetails", { loan, token, user });
                        }}
                      >
                        <Text style={styles.loanTitle}>Loan #{loan.id}</Text>
                        <Text style={styles.loanDetail}>Amount: ${loan.loan_amount}</Text>
                        <Text style={styles.loanDetail}>Interest: {loan.interest_rate}%</Text>
                        <Text style={styles.loanDetail}>Balance: ${loan.outstanding_balance}</Text>
                      </TouchableOpacity>
                    ))
                  ) : (
                    <Text style={styles.emptyText}>No loans in this category</Text>
                  )}
                </View>
              )}
            />

            <TouchableOpacity
              style={[styles.modalButton, styles.closeButton]}
              onPress={() => setShowLoansModal(false)}
            >
              <Text style={styles.modalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Create Transaction Modal */}
      <Modal visible={showCreateModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.compactModal}>
            <Text style={styles.modalHeader}>New Transaction</Text>

            <Text style={styles.label}>Type</Text>
            <View style={styles.pickerWrapper}>
              <Picker
                selectedValue={transactionType}
                onValueChange={setTransactionType}
                style={styles.picker}
              >
                <Picker.Item label="Deposit" value="deposit" />
                <Picker.Item label="Withdrawal" value="withdrawal" />
              </Picker>
            </View>

            <Text style={styles.label}>Amount</Text>
            <TextInput
              placeholder="e.g. 50.00"
              style={styles.input}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />

            <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
            <TextInput
              placeholder="YYYY-MM-DD"
              style={styles.input}
              value={transactionDate}
              onChangeText={setTransactionDate}
            />

            <Text style={styles.label}>Purpose (optional)</Text>
            <TextInput
              placeholder="e.g. Weekly savings"
              style={[styles.input, styles.textArea]}
              value={purpose}
              onChangeText={setPurpose}
              multiline
            />

            <View style={styles.modalButtonRow}>
              <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={() => {
                resetForm();
                setShowCreateModal(false);
              }}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.modalButton, styles.saveButton]} onPress={handleSave}>
                <Text style={styles.modalButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Transaction Modal */}
      <Modal visible={showEditModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.compactModal}>
            <Text style={styles.modalHeader}>Edit Transaction</Text>

            <Text style={styles.label}>Type</Text>
            <View style={styles.pickerWrapper}>
              <Picker
                selectedValue={transactionType}
                onValueChange={setTransactionType}
                style={styles.picker}
              >
                <Picker.Item label="Deposit" value="deposit" />
                <Picker.Item label="Withdrawal" value="withdrawal" />
              </Picker>
            </View>

            <Text style={styles.label}>Amount</Text>
            <TextInput
              placeholder="e.g. 50.00"
              style={styles.input}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />

            <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
            <TextInput
              placeholder="YYYY-MM-DD"
              style={styles.input}
              value={transactionDate}
              onChangeText={setTransactionDate}
            />

            <Text style={styles.label}>Purpose (optional)</Text>
            <TextInput
              placeholder="e.g. Weekly savings"
              style={[styles.input, styles.textArea]}
              value={purpose}
              onChangeText={setPurpose}
              multiline
            />

            <View style={styles.modalButtonRow}>
              <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={() => {
                resetForm();
                setShowEditModal(false);
              }}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.modalButton, styles.saveButton]} onPress={handleEdit}>
                <Text style={styles.modalButtonText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const createStyles = (theme) => StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: theme.colors.background, 
    padding: 12 
  },
  scrollContent: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  header: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginLeft: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statItem: {
    width: '48%',
    alignItems: 'center',
    padding: 8,
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 2,
  },
  loanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    padding: 10,
    borderRadius: 6,
    marginTop: 4,
  },
  loanButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  quickActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.success,
    padding: 12,
    borderRadius: 8,
    gap: 6,
  },
  transferButton: {
    backgroundColor: theme.colors.primary,
  },
  quickActionText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  section: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginLeft: 8,
    flex: 1,
  },
  countBadge: {
    backgroundColor: theme.colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    fontSize: 12,
    color: theme.colors.textMuted,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  transactionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.backgroundAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionDetails: {
    flex: 1,
  },
  txType: {
    fontSize: 14,
    fontWeight: '500',
    color: theme.colors.text,
    textTransform: 'capitalize',
  },
  txDate: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  txPurpose: {
    fontSize: 12,
    color: theme.colors.textSoft,
    fontStyle: 'italic',
    marginTop: 2,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.textSoft,
    fontStyle: 'italic',
    padding: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  compactModal: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 6,
    padding: 12,
    fontSize: 14,
    color: theme.colors.text,
    backgroundColor: theme.colors.surfaceAlt,
  },
  disabledInput: {
    backgroundColor: theme.colors.surfaceMuted,
    color: theme.colors.textMuted,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  pickerWrapper: {
      borderWidth: 1,
      borderColor: '#d1d5db',
      borderRadius: 6,
      backgroundColor: '#ffffff',
    overflow: 'hidden',
    marginBottom: 6,
  },
  picker: {
      height: 60,
      color:'#111827',
    },
  error: {
    color: '#e74c3cff',
    fontSize: 12,
    marginTop: 4,
  },
  modalButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#94a3b8',
  },
  saveButton: {
    backgroundColor: theme.colors.primary,
  },
  closeButton: {
    backgroundColor: theme.colors.danger,
    marginTop: 12,
  },
  modalButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  autoCompleteContainer: {
    flex: 0,
  },
  autoCompleteInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 6,
    padding: 12,
    backgroundColor: theme.colors.surfaceAlt,
  },
  autoCompleteList: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    maxHeight: 150,
  },
  item: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  itemText: {
    fontSize: 14,
    color: theme.colors.text,
  },
  loanCard: {
    padding: 12,
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  loanTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  loanDetail: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginBottom: 2,
  },
});

export default ManageScreen;
