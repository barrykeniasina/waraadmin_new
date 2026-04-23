import React, { useEffect, useState } from 'react';
import {
  Alert,
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Modal,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import axios from 'axios';
import BASE_URL from '../apiConfig';
import { useAppTheme } from '../context/ThemeContext';

const TransferScreen = ({ route }) => {
  const { token, user } = route.params;
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [receiverAccount, setReceiverAccount] = useState('');
  const [amount, setAmount] = useState('');

  useEffect(() => {
    fetchTransfers();
  }, []);

  const fetchTransfers = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/api/transfers`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setTransfers(response.data.data || []);
    } catch (error) {
      console.error('Error fetching transfers:', error.response?.data || error.message);
      Alert.alert('Error', 'Failed to load transfers');
    } finally {
      setLoading(false);
    }
  };

  const handleTransfer = async () => {
    if (!receiverAccount || !amount) {
      Alert.alert('Validation Error', 'All fields are required');
      return;
    }

    try {
      const response = await axios.post(
        `${BASE_URL}/api/transfers`,
        {
          account_number: receiverAccount,
          amount: parseFloat(amount),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      Alert.alert('Success', response.data.message);
      setModalVisible(false);
      setReceiverAccount('');
      setAmount('');
      fetchTransfers();
    } catch (error) {
      console.log(error.response?.data || error.message);
      Alert.alert('Transfer Failed', error.response?.data?.message || 'An error occurred');
    }
  };

  const confirmTransfer = () => {
    Alert.alert(
      'Confirm Transfer',
      `Are you sure you want to send ${amount} SBD to account ${receiverAccount}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Yes, Send', onPress: handleTransfer },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Transfer Details</Text>
        <Text style={styles.subtitle}>Review recent movement and send funds quickly.</Text>
      </View>

      <TouchableOpacity style={styles.createButton} onPress={() => setModalVisible(true)}>
        <Text style={styles.createButtonText}>Send Money</Text>
      </TouchableOpacity>

      {loading ? (
        <ActivityIndicator size="large" color={theme.colors.primary} />
      ) : transfers.length === 0 ? (
        <Text style={styles.emptyText}>No transfers found.</Text>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {transfers.map((transfer, index) => {
            const isSender = transfer.sender_id === user.id;
            const counterpart = isSender ? transfer.receiver : transfer.sender;

            return (
              <View key={index} style={styles.card}>
                <Text style={styles.cardTitle}>
                  {isSender ? 'Sent to' : 'Received from'}: {counterpart?.name} (
                  {counterpart?.account_number})
                </Text>
                <Text style={styles.cardText}>Amount: {transfer.amount} SBD</Text>
                <Text style={styles.cardText}>Date: {transfer.transfer_date || 'N/A'}</Text>
              </View>
            );
          })}
        </ScrollView>
      )}

      <Modal
        animationType="slide"
        transparent
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>New Transfer</Text>

            <TextInput
              style={styles.input}
              placeholder="Receiver Account Number"
              placeholderTextColor={theme.colors.textSoft}
              value={receiverAccount}
              onChangeText={setReceiverAccount}
              keyboardType="numeric"
            />

            <TextInput
              style={styles.input}
              placeholder="Amount (SBD)"
              placeholderTextColor={theme.colors.textSoft}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalButton} onPress={confirmTransfer}>
                <Text style={styles.modalButtonText}>Send</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default TransferScreen;

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 20,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
    color: theme.colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  createButton: {
    backgroundColor: theme.colors.success,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 14,
  },
  createButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: theme.colors.textMuted,
    textAlign: 'center',
    marginTop: 20,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardTitle: {
    fontSize: 15,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: 8,
  },
  cardText: {
    fontSize: 14,
    marginBottom: 4,
    color: theme.colors.textMuted,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '90%',
    backgroundColor: theme.colors.surface,
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
    textAlign: 'center',
    color: theme.colors.text,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
    backgroundColor: theme.colors.surfaceAlt,
    color: theme.colors.text,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    padding: 12,
    borderRadius: 12,
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  modalButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '700',
  },
});

