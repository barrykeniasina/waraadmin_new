import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  FlatList,
  Alert,
} from 'react-native';
import BASE_URL from '../apiConfig';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  cachedGet,
  performRequestOrQueue,
  updateCachedData,
} from '../services/offlineSync';
import { useAppTheme } from '../context/ThemeContext';

export default function FundsScreen({ navigation, route }) {
  const { token, user, currUser } = route.params || {};
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const [funds, setFunds] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFunds = async () => {
    setLoading(true);
    try {
      const { data } = await cachedGet({
        cacheKey: 'funds:list',
        url: `${BASE_URL}/api/funds`,
        token,
        fallbackData: [],
        transformResponse: (response) =>
          response.data && Array.isArray(response.data.funds) ? response.data.funds : [],
      });
      setFunds(data);
    } catch (error) {
      console.error('Error fetching funds:', error?.response?.data || error.message);
      Alert.alert('Error', 'Failed to load funds.');
      setFunds([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFund = (fundId) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this fund? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await performRequestOrQueue({
                method: 'DELETE',
                path: `/api/fund/${fundId}`,
                token,
                description: `Delete fund ${fundId}`,
              });

              await updateCachedData(
                'funds:list',
                (current = []) => current.filter((fund) => String(fund.id) !== String(fundId)),
                []
              );
              setFunds((current) => current.filter((fund) => String(fund.id) !== String(fundId)));

              Alert.alert(
                result.queued ? 'Offline Saved' : 'Deleted',
                result.queued
                  ? 'Fund delete queued offline and will sync automatically.'
                  : 'Fund deleted successfully.'
              );
            } catch (error) {
              console.error('Error deleting fund:', error?.response?.data || error.message);
              Alert.alert('Error', 'Failed to delete fund.');
            }
          },
        },
      ]
    );
  };

  useEffect(() => {
    fetchFunds();
  }, []);

  const renderFundItem = ({ item }) => (
    <TouchableOpacity
      style={styles.fundCard}
      onPress={() =>
        navigation.navigate('EditFundScreen', {
          token,
          currUser,
          fundId: item.id,
          group_id: item.group?.id,
          currbalance: item.current_balance,
        })
      }
      onLongPress={() => handleDeleteFund(item.id)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.fundName}>{item.name || 'Unnamed Fund'}</Text>
        <Text style={styles.groupName}>Group: {item.group?.group_name || 'N/A'}</Text>
      </View>

      <View style={styles.cardFooter}>
        <Icon name="attach-money" size={16} color="#28a745" />
        <Text style={styles.amountText}>
          {item.current_balance !== null && item.current_balance !== undefined
            ? parseFloat(item.current_balance).toFixed(2)
            : '0.00'}
        </Text>
        <Text style={styles.editHint}>Tap to edit • Long press to delete</Text>
      </View>
    </TouchableOpacity>
  );

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Icon name="account-balance-wallet" size={48} color={theme.colors.textSoft} />
      <Text style={styles.emptyText}>No funds found</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('AddFund', { token, user })}
        >
          <Icon name="add-circle" size={20} color="#fff" />
          <Text style={styles.addButtonText}>Add Fund</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.refreshButton} onPress={fetchFunds}>
          <Icon name="refresh" size={20} color="#fff" />
          <Text style={styles.refreshButtonText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={funds}
        renderItem={renderFundItem}
        keyExtractor={(fund) => String(fund.id)}
        ListEmptyComponent={!loading ? renderEmpty : null}
        refreshing={loading}
        onRefresh={fetchFunds}
        contentContainerStyle={funds.length === 0 ? styles.emptyContainer : styles.listContent}
      />

      {loading && <ActivityIndicator size="large" color="#007bff" style={styles.mainLoader} />}
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  editHint: {
    fontSize: 12,
    color: theme.colors.textSoft,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 12,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#28a745',
    padding: 8,
    borderRadius: 20,
    marginRight: 10,
    gap: 6,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 20,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007bff',
    padding: 8,
    borderRadius: 20,
    gap: 6,
  },
  refreshButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  fundCard: {
    backgroundColor: theme.colors.surface,
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    marginBottom: 12,
  },
  fundName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 6,
  },
  groupName: {
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  amountText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#28a745',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    marginTop: 40,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  emptyText: {
    fontSize: 18,
    color: theme.colors.textMuted,
    fontWeight: '600',
    marginTop: 16,
  },
  mainLoader: {
    marginTop: 40,
  },
  listContent: {
    paddingBottom: 20,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
});
