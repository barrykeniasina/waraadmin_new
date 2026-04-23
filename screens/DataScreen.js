import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import axios from 'axios';
import BASE_URL from '../apiConfig';
import { useAppTheme } from '../context/ThemeContext';

const DataScreen = ({ navigation, route }) => {
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const [loading, setLoading] = useState(true);
  const [deletedUsers, setDeletedUsers] = useState([]);
  const [deletedLoans, setDeletedLoans] = useState([]);
  const [deletedSavings, setDeletedSavings] = useState([]);
  const [deletedTransfers, setDeletedTransfers] = useState([]);
  const [deletedLoanRepayments, setDeletedLoanRepayments] = useState([]);
  const [deletedFunds, setDeletedFunds] = useState([]);
  const [deletedContributions, setDeletedContributions] = useState([]);
  const [deletedZones, setDeletedZones] = useState([]);
  const [deletedGroups, setDeletedGroups] = useState([]);
  const [restoring, setRestoring] = useState(false);
  const [activeTab, setActiveTab] = useState("users"); 
  const { token, user } = route.params || {};

  // ===== Fetch Functions =====
  const fetchDeletedUsers = async () => {
    setLoading(true);
    try {
      const url = `${BASE_URL}/api/deleted-users`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (Array.isArray(response.data)) {
        setDeletedUsers(response.data);
      } else if (response.data && Array.isArray(response.data.data)) {
        setDeletedUsers(response.data.data);
      } else {
        setDeletedUsers([]);
      }
    } catch (error) {
      console.error("❌ Error fetching deleted users:", error);
      Alert.alert("Error", "Failed to load deleted users.");
      setDeletedUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedLoans = async () => {
    setLoading(true);
    try {
      const url = `${BASE_URL}/api/deleted-loans`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (Array.isArray(response.data)) {
        setDeletedLoans(response.data);
      } else if (response.data && Array.isArray(response.data.data)) {
        setDeletedLoans(response.data.data);
      } else {
        setDeletedLoans([]);
      }
    } catch (error) {
      console.error("❌ Error fetching deleted loans:", error);
      Alert.alert("Error", "Failed to load deleted loans.");
      setDeletedLoans([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedSavings = async () => {
    setLoading(true);
    try {
      const url = `${BASE_URL}/api/deleted-savings`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (Array.isArray(response.data)) {
        setDeletedSavings(response.data);
      } else if (response.data && Array.isArray(response.data.data)) {
        setDeletedSavings(response.data.data);
      } else {
        setDeletedSavings([]);
      }
    } catch (error) {
      console.error("❌ Error fetching deleted savings:", error);
      Alert.alert("Error", "Failed to load deleted savings.");
      setDeletedSavings([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedTransfers = async () => {
    setLoading(true);
    try {
      const url = `${BASE_URL}/api/deleted-transfers`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (Array.isArray(response.data)) {
        setDeletedTransfers(response.data);
      } else if (response.data && Array.isArray(response.data.data)) {
        setDeletedTransfers(response.data.data);
      } else {
        setDeletedTransfers([]);
      }
    } catch (error) {
      console.error("❌ Error fetching deleted transfers:", error);
      Alert.alert("Error", "Failed to load deleted transfers.");
      setDeletedTransfers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedLoanRepayments = async () => {
    setLoading(true);
    try {
      const url = `${BASE_URL}/api/deleted-loan-repayments`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (Array.isArray(response.data)) {
        setDeletedLoanRepayments(response.data);
      } else if (response.data && Array.isArray(response.data.data)) {
        setDeletedLoanRepayments(response.data.data);
      } else {
        setDeletedLoanRepayments([]);
      }
    } catch (error) {
      console.error("❌ Error fetching deleted loan repayments:", error);
      Alert.alert("Error", "Failed to load deleted loan repayments.");
      setDeletedLoanRepayments([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedFunds = async () => {
    setLoading(true);
    try {
      const url = `${BASE_URL}/api/deleted-funds`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (Array.isArray(response.data)) {
        setDeletedFunds(response.data);
      } else if (response.data && Array.isArray(response.data.data)) {
        setDeletedFunds(response.data.data);
      } else {
        setDeletedFunds([]);
      }
    } catch (error) {
      console.error("❌ Error fetching deleted funds:", error);
      Alert.alert("Error", "Failed to load deleted funds.");
      setDeletedFunds([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedContributions = async () => {
    setLoading(true);
    try {
      const url = `${BASE_URL}/api/deleted-contributions`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (Array.isArray(response.data)) {
        setDeletedContributions(response.data);
      } else if (response.data && Array.isArray(response.data.data)) {
        setDeletedContributions(response.data.data);
      } else {
        setDeletedContributions([]);
      }
    } catch (error) {
      console.error("❌ Error fetching deleted contributions:", error);
      Alert.alert("Error", "Failed to load deleted contributions.");
      setDeletedContributions([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedZones = async () => {
    setLoading(true);
    try {
      const url = `${BASE_URL}/api/deleted-zones`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (Array.isArray(response.data)) {
        setDeletedZones(response.data);
      } else if (response.data && Array.isArray(response.data.data)) {
        setDeletedZones(response.data.data);
      } else {
        setDeletedZones([]);
      }
    } catch (error) {
      console.error("❌ Error fetching deleted zones:", error);
      Alert.alert("Error", "Failed to load deleted zones.");
      setDeletedZones([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedGroups = async () => {
    setLoading(true);
    try {
      const url = `${BASE_URL}/api/deleted-groups`;
      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (Array.isArray(response.data)) {
        setDeletedGroups(response.data);
      } else if (response.data && Array.isArray(response.data.data)) {
        setDeletedGroups(response.data.data);
      } else {
        setDeletedGroups([]);
      }
    } catch (error) {
      console.error("❌ Error fetching deleted groups:", error);
      Alert.alert("Error", "Failed to load deleted groups.");
      setDeletedGroups([]);
    } finally {
      setLoading(false);
    }
  };

  // ===== Restore Functions =====
  const restoreUser = async (userId, userName) => {
    setRestoring(true);
    try {
      const url = `${BASE_URL}/api/restore-user/${userId}`;
      const response = await axios.post(url, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (response.data.success) {
        Alert.alert("Success", `User "${userName}" restored.`);
        setDeletedUsers(prev => prev.filter(user => user.id !== userId));
      } else {
        Alert.alert("Error", response.data.message || "Restore failed.");
      }
    } catch (error) {
      console.error("❌ Error restoring user:", error);
      Alert.alert("Error", "Failed to restore user.");
    } finally {
      setRestoring(false);
    }
  };

  const restoreLoan = async (loanId, borrowerName, amount) => {
    setRestoring(true);
    try {
      const url = `${BASE_URL}/api/restore-loan/${loanId}`;
      const response = await axios.post(url, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (response.data.success) {
        Alert.alert("Success", `Loan for "${borrowerName}" ($${amount}) restored.`);
        setDeletedLoans(prev => prev.filter(loan => loan.id !== loanId));
      } else {
        Alert.alert("Error", response.data.message || "Restore failed.");
      }
    } catch (error) {
      console.error("❌ Error restoring loan:", error);
      Alert.alert("Error", "Failed to restore loan.");
    } finally {
      setRestoring(false);
    }
  };

  const restoreSaving = async (savingId, userName, amount, transactionType) => {
    setRestoring(true);
    try {
      const url = `${BASE_URL}/api/restore-saving/${savingId}`;
      const response = await axios.post(url, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (response.data.success) {
        Alert.alert("Success", `Savings transaction for "${userName}" (${transactionType}: $${amount}) restored.`);
        setDeletedSavings(prev => prev.filter(saving => saving.id !== savingId));
      } else {
        Alert.alert("Error", response.data.message || "Restore failed.");
      }
    } catch (error) {
      console.error("❌ Error restoring saving:", error);
      Alert.alert("Error", "Failed to restore saving.");
    } finally {
      setRestoring(false);
    }
  };

  const restoreTransfer = async (transferId, senderName, receiverName, amount) => {
    setRestoring(true);
    try {
      const url = `${BASE_URL}/api/restore-transfer/${transferId}`;
      const response = await axios.post(url, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (response.data.success) {
        Alert.alert("Success", `Transfer from "${senderName}" to "${receiverName}" ($${amount}) restored.`);
        setDeletedTransfers(prev => prev.filter(transfer => transfer.id !== transferId));
      } else {
        Alert.alert("Error", response.data.message || "Restore failed.");
      }
    } catch (error) {
      console.error("❌ Error restoring transfer:", error);
      Alert.alert("Error", "Failed to restore transfer.");
    } finally {
      setRestoring(false);
    }
  };

  const restoreLoanRepayment = async (repaymentId, borrowerName, amount) => {
    setRestoring(true);
    try {
      const url = `${BASE_URL}/api/restore-loan-repayment/${repaymentId}`;
      const response = await axios.post(url, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (response.data.success) {
        Alert.alert("Success", `Loan repayment for "${borrowerName}" ($${amount}) restored.`);
        setDeletedLoanRepayments(prev => prev.filter(repayment => repayment.id !== repaymentId));
      } else {
        Alert.alert("Error", response.data.message || "Restore failed.");
      }
    } catch (error) {
      console.error("❌ Error restoring loan repayment:", error);
      Alert.alert("Error", "Failed to restore loan repayment.");
    } finally {
      setRestoring(false);
    }
  };

  const restoreFund = async (fundId, fundName, amount) => {
    setRestoring(true);
    try {
      const url = `${BASE_URL}/api/restore-fund/${fundId}`;
      const response = await axios.post(url, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (response.data.success) {
        Alert.alert("Success", `Fund "${fundName}" ($${amount}) restored.`);
        setDeletedFunds(prev => prev.filter(fund => fund.id !== fundId));
      } else {
        Alert.alert("Error", response.data.message || "Restore failed.");
      }
    } catch (error) {
      console.error("❌ Error restoring fund:", error);
      Alert.alert("Error", "Failed to restore fund.");
    } finally {
      setRestoring(false);
    }
  };

  const restoreContribution = async (contributionId, contributorName, amount) => {
    setRestoring(true);
    try {
      const url = `${BASE_URL}/api/restore-contribution/${contributionId}`;
      const response = await axios.post(url, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (response.data.success) {
        Alert.alert("Success", `Contribution from "${contributorName}" ($${amount}) restored.`);
        setDeletedContributions(prev => prev.filter(contribution => contribution.id !== contributionId));
      } else {
        Alert.alert("Error", response.data.message || "Restore failed.");
      }
    } catch (error) {
      console.error("❌ Error restoring contribution:", error);
      Alert.alert("Error", "Failed to restore contribution.");
    } finally {
      setRestoring(false);
    }
  };

  const restoreZone = async (zoneId, zoneName) => {
    setRestoring(true);
    try {
      const url = `${BASE_URL}/api/restore-zone/${zoneId}`;
      const response = await axios.post(url, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (response.data.success) {
        Alert.alert("Success", `Zone "${zoneName}" restored.`);
        setDeletedZones(prev => prev.filter(zone => zone.id !== zoneId));
      } else {
        Alert.alert("Error", response.data.message || "Restore failed.");
      }
    } catch (error) {
      console.error("❌ Error restoring zone:", error);
      Alert.alert("Error", "Failed to restore zone.");
    } finally {
      setRestoring(false);
    }
  };

  const restoreGroup = async (groupId, groupName) => {
    setRestoring(true);
    try {
      const url = `${BASE_URL}/api/restore-group/${groupId}`;
      const response = await axios.post(url, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (response.data.success) {
        Alert.alert("Success", `Group "${groupName}" restored.`);
        setDeletedGroups(prev => prev.filter(group => group.id !== groupId));
      } else {
        Alert.alert("Error", response.data.message || "Restore failed.");
      }
    } catch (error) {
      console.error("❌ Error restoring group:", error);
      Alert.alert("Error", "Failed to restore group.");
    } finally {
      setRestoring(false);
    }
  };

  // ===== Confirmation Dialogs =====
  const confirmRestoreUser = (user) => {
    Alert.alert(
      "Restore User",
      `Restore ${user.name} (${user.email})?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Restore", onPress: () => restoreUser(user.id, user.name) }
      ]
    );
  };

  const confirmRestoreLoan = (loan) => {
    Alert.alert(
      "Restore Loan",
      `Restore loan for ${loan.borrower_name} ($${loan.amount})?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Restore", onPress: () => restoreLoan(loan.id, loan.borrower_name, loan.amount) }
      ]
    );
  };

  const confirmRestoreSaving = (saving) => {
    Alert.alert(
      "Restore Savings",
      `Restore ${saving.transaction_type} for ${saving.user_name} ($${saving.amount})?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Restore", onPress: () => restoreSaving(saving.id, saving.user_name, saving.amount, saving.transaction_type) }
      ]
    );
  };

  const confirmRestoreTransfer = (transfer) => {
    Alert.alert(
      "Restore Transfer",
      `Restore transfer from ${transfer.sender_name} to ${transfer.receiver_name} ($${transfer.amount})?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Restore", onPress: () => restoreTransfer(transfer.id, transfer.sender_name, transfer.receiver_name, transfer.amount) }
      ]
    );
  };

  const confirmRestoreLoanRepayment = (repayment) => {
    Alert.alert(
      "Restore Loan Repayment",
      `Restore loan repayment for ${repayment.borrower_name} ($${repayment.amount_paid})?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Restore", onPress: () => restoreLoanRepayment(repayment.id, repayment.borrower_name, repayment.amount_paid) }
      ]
    );
  };

  const confirmRestoreFund = (fund) => {
    Alert.alert(
      "Restore Fund",
      `Restore fund "${fund.name}" (Balance: $${fund.current_balance})?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Restore", onPress: () => restoreFund(fund.id, fund.name, fund.current_balance) }
      ]
    );
  };

  const confirmRestoreContribution = (contribution) => {
    Alert.alert(
      "Restore Contribution",
      `Restore contribution from "${contribution.name}" ($${contribution.amount})?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Restore", onPress: () => restoreContribution(contribution.id, contribution.name, contribution.amount) }
      ]
    );
  };

  const confirmRestoreZone = (zone) => {
    Alert.alert(
      "Restore Zone",
      `Restore zone "${zone.zone_name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Restore", onPress: () => restoreZone(zone.id, zone.zone_name) }
      ]
    );
  };

  const confirmRestoreGroup = (group) => {
    Alert.alert(
      "Restore Group",
      `Restore group "${group.group_name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Restore", onPress: () => restoreGroup(group.id, group.group_name) }
      ]
    );
  };

  // ===== Fetch data based on active tab =====
  useEffect(() => {
    if (activeTab === "users") {
      fetchDeletedUsers();
    } else if (activeTab === "loans") {
      fetchDeletedLoans();
    } else if (activeTab === "savings") {
      fetchDeletedSavings();
    } else if (activeTab === "transfers") {
      fetchDeletedTransfers();
    } else if (activeTab === "loanRepayments") {
      fetchDeletedLoanRepayments();
    } else if (activeTab === "funds") {
      fetchDeletedFunds();
    } else if (activeTab === "contributions") {
      fetchDeletedContributions();
    } else if (activeTab === "zones") {
      fetchDeletedZones();
    } else if (activeTab === "groups") {
      fetchDeletedGroups();
    }
  }, [activeTab]);

  // ===== Renderers =====
  const renderUserItem = ({ item }) => (
    <View style={styles.itemCard}>
      <Text style={styles.itemTitle}>{item.name}</Text>
      <Text style={styles.itemSubtitle}>{item.email}</Text>
      <Text style={styles.itemSubtitle}>Deleted: {item.deletedDate}</Text>
      <TouchableOpacity 
        style={[styles.restoreButton, restoring && styles.disabledButton]}
        onPress={() => confirmRestoreUser(item)}
        disabled={restoring}
      >
        {restoring ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.restoreButtonText}>Restore User</Text>}
      </TouchableOpacity>
    </View>
  );

  const renderLoanItem = ({ item }) => (
    <View style={styles.itemCard}>
      <Text style={styles.itemTitle}>Borrower: {item.borrower_name}</Text>
      <Text style={styles.itemSubtitle}>Amount: ${item.amount}</Text>
      <Text style={styles.itemSubtitle}>Status: {item.status}</Text>
      <Text style={styles.itemSubtitle}>Deleted: {item.deletedDate}</Text>
      <TouchableOpacity 
        style={[styles.restoreButton, restoring && styles.disabledButton]}
        onPress={() => confirmRestoreLoan(item)}
        disabled={restoring}
      >
        {restoring ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.restoreButtonText}>Restore Loan</Text>}
      </TouchableOpacity>
    </View>
  );

  const renderSavingItem = ({ item }) => (
    <View style={styles.itemCard}>
      <Text style={styles.itemTitle}>User: {item.user_name}</Text>
      <Text style={styles.itemSubtitle}>Amount: ${item.amount}</Text>
      <Text style={styles.itemSubtitle}>Type: {item.transaction_type}</Text>
      {item.purpose && <Text style={styles.itemSubtitle}>Purpose: {item.purpose}</Text>}
      <Text style={styles.itemSubtitle}>Date: {item.transaction_date}</Text>
      <Text style={styles.itemSubtitle}>Deleted: {item.deletedDate}</Text>
      <TouchableOpacity 
        style={[styles.restoreButton, restoring && styles.disabledButton]}
        onPress={() => confirmRestoreSaving(item)}
        disabled={restoring}
      >
        {restoring ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.restoreButtonText}>Restore Saving</Text>}
      </TouchableOpacity>
    </View>
  );

  const renderTransferItem = ({ item }) => (
    <View style={styles.itemCard}>
      <Text style={styles.itemTitle}>From: {item.sender_name}</Text>
      <Text style={styles.itemSubtitle}>To: {item.receiver_name}</Text>
      <Text style={styles.itemSubtitle}>Amount: ${item.amount}</Text>
      <Text style={styles.itemSubtitle}>Status: {item.status}</Text>
      <Text style={styles.itemSubtitle}>Date: {item.transfer_date}</Text>
      <Text style={styles.itemSubtitle}>Deleted: {item.deletedDate}</Text>
      <TouchableOpacity 
        style={[styles.restoreButton, restoring && styles.disabledButton]}
        onPress={() => confirmRestoreTransfer(item)}
        disabled={restoring}
      >
        {restoring ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.restoreButtonText}>Restore Transfer</Text>}
      </TouchableOpacity>
    </View>
  );

  const renderLoanRepaymentItem = ({ item }) => (
    <View style={styles.itemCard}>
      <Text style={styles.itemTitle}>Borrower: {item.borrower_name}</Text>
      <Text style={styles.itemSubtitle}>Amount Paid: ${item.amount_paid}</Text>
      <Text style={styles.itemSubtitle}>Payment Date: {item.payment_date}</Text>
      <Text style={styles.itemSubtitle}>Deleted: {item.deletedDate}</Text>
      <TouchableOpacity 
        style={[styles.restoreButton, restoring && styles.disabledButton]}
        onPress={() => confirmRestoreLoanRepayment(item)}
        disabled={restoring}
      >
        {restoring ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.restoreButtonText}>Restore Repayment</Text>}
      </TouchableOpacity>
    </View>
  );

  const renderFundItem = ({ item }) => (
    <View style={styles.itemCard}>
      <Text style={styles.itemTitle}>Fund: {item.name}</Text>
      <Text style={styles.itemSubtitle}>Group: {item.group_name}</Text>
      <Text style={styles.itemSubtitle}>Starting Amount: ${item.starting_amount}</Text>
      <Text style={styles.itemSubtitle}>Current Balance: ${item.current_balance}</Text>
      {item.notes && <Text style={styles.itemSubtitle}>Notes: {item.notes}</Text>}
      <Text style={styles.itemSubtitle}>Opened: {item.opened_at}</Text>
      <Text style={styles.itemSubtitle}>Deleted: {item.deletedDate}</Text>
      <TouchableOpacity 
        style={[styles.restoreButton, restoring && styles.disabledButton]}
        onPress={() => confirmRestoreFund(item)}
        disabled={restoring}
      >
        {restoring ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.restoreButtonText}>Restore Fund</Text>}
      </TouchableOpacity>
    </View>
  );

  const renderContributionItem = ({ item }) => (
    <View style={styles.itemCard}>
      <Text style={styles.itemTitle}>Contributor: {item.name}</Text>
      <Text style={styles.itemSubtitle}>Fund: {item.fund_name}</Text>
      <Text style={styles.itemSubtitle}>Amount: ${item.amount}</Text>
      {item.details && <Text style={styles.itemSubtitle}>Details: {item.details}</Text>}
      <Text style={styles.itemSubtitle}>Date Given: {item.date_given}</Text>
      <Text style={styles.itemSubtitle}>Deleted: {item.deletedDate}</Text>
      <TouchableOpacity 
        style={[styles.restoreButton, restoring && styles.disabledButton]}
        onPress={() => confirmRestoreContribution(item)}
        disabled={restoring}
      >
        {restoring ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.restoreButtonText}>Restore Contribution</Text>}
      </TouchableOpacity>
    </View>
  );

  const renderZoneItem = ({ item }) => (
    <View style={styles.itemCard}>
      <Text style={styles.itemTitle}>Zone: {item.zone_name}</Text>
      {item.description && <Text style={styles.itemSubtitle}>Description: {item.description}</Text>}
      <Text style={styles.itemSubtitle}>Deleted: {item.deletedDate}</Text>
      <TouchableOpacity 
        style={[styles.restoreButton, restoring && styles.disabledButton]}
        onPress={() => confirmRestoreZone(item)}
        disabled={restoring}
      >
        {restoring ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.restoreButtonText}>Restore Zone</Text>}
      </TouchableOpacity>
    </View>
  );

  const renderGroupItem = ({ item }) => (
    <View style={styles.itemCard}>
      <Text style={styles.itemTitle}>Group: {item.group_name}</Text>
      <Text style={styles.itemSubtitle}>Zone: {item.zone_name}</Text>
      <Text style={styles.itemSubtitle}>Deleted: {item.deletedDate}</Text>
      <TouchableOpacity 
        style={[styles.restoreButton, restoring && styles.disabledButton]}
        onPress={() => confirmRestoreGroup(item)}
        disabled={restoring}
      >
        {restoring ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.restoreButtonText}>Restore Group</Text>}
      </TouchableOpacity>
    </View>
  );

  // ===== Tab Config =====
  const tabs = [
    { key: "users", label: "Users", data: deletedUsers, renderer: renderUserItem },
    { key: "loans", label: "Loans", data: deletedLoans, renderer: renderLoanItem },
    { key: "savings", label: "Savings", data: deletedSavings, renderer: renderSavingItem },
    { key: "transfers", label: "Transfers", data: deletedTransfers, renderer: renderTransferItem },
    { key: "loanRepayments", label: "Loan Repayments", data: deletedLoanRepayments, renderer: renderLoanRepaymentItem },
    { key: "funds", label: "Funds", data: deletedFunds, renderer: renderFundItem },
    { key: "contributions", label: "Contributions", data: deletedContributions, renderer: renderContributionItem },
    { key: "zones", label: "Zones", data: deletedZones, renderer: renderZoneItem },
    { key: "groups", label: "Groups", data: deletedGroups, renderer: renderGroupItem },
  ];

  const activeTabData = tabs.find(t => t.key === activeTab);

  // Helper function to check if current tab needs loading
  const needsLoading = () => {
    const loadingTabs = ["users", "loans", "savings", "transfers", "loanRepayments", "funds", "contributions", "zones", "groups"];
    return loadingTabs.includes(activeTab);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />

      {/* Scrollable Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tabButton, activeTab === tab.key && styles.activeTab]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text style={[styles.tabText, activeTab === tab.key && styles.activeTabText]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Content */}
      <View style={styles.content}>
        {loading && needsLoading() ? (
          <ActivityIndicator size="large" color="#2980b9" style={{ marginTop: 20 }} />
        ) : (
          <FlatList
            data={activeTabData?.data || []}
            renderItem={activeTabData?.renderer}
            keyExtractor={(item, index) => (item.id ? item.id.toString() : index.toString())}
            ListEmptyComponent={<Text style={{ textAlign: "center", marginTop: 20 }}>No {activeTabData?.label} data</Text>}
            contentContainerStyle={{ padding: 16 }}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

// ... styles remain the same
const createStyles = (theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { padding: 16, backgroundColor: theme.colors.surface, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', color: theme.colors.text },
  tabs: { flexGrow: 0, backgroundColor: theme.colors.surface },
  tabButton: { paddingVertical: 10, paddingHorizontal: 16 },
  tabText: { fontSize: 14, color: theme.colors.textSoft },
  activeTab: { borderBottomWidth: 3, borderBottomColor: theme.colors.primary },
  activeTabText: { color: theme.colors.primary, fontWeight: "bold" },
  content: { flex: 1 },
  itemCard: { backgroundColor: theme.colors.surface, padding: 16, borderRadius: 8, marginBottom: 12, elevation: 2 },
  itemTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 4, color: theme.colors.text },
  itemSubtitle: { fontSize: 14, color: theme.colors.textMuted },
  restoreButton: { marginTop: 10, padding: 10, borderRadius: 6, backgroundColor: theme.colors.success, alignItems: "center" },
  restoreButtonText: { color: "#fff", fontWeight: "bold" },
  disabledButton: { backgroundColor: "#aaa" }
});

export default DataScreen;
