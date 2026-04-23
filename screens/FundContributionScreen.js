import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  RefreshControl,
  ScrollView
} from 'react-native';
import axios from 'axios';
import BASE_URL from '../apiConfig';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useAppTheme } from '../context/ThemeContext';

export default function FundContributionScreen({ navigation, route }) {
  const { token, fundId, fundName, user, groupId } = route.params || {};
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const [contributions, setContributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [totalAmount, setTotalAmount] = useState(0);

  const fetchContributions = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/api/funds/${fundId}/contributions`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      
      const contributionsData = response.data.contributions || [];
      setContributions(contributionsData);
      
      // Calculate total amount
      const total = contributionsData.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
      setTotalAmount(total);
    } catch (error) {
      console.error('❌ Error loading contributions:', error.response?.data || error.message);
      Alert.alert('Error', 'Failed to load contributions. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchContributions();
  };

  useEffect(() => {
    fetchContributions();
  }, []);

const renderContributionItem = ({ item, index }) => (
  <TouchableOpacity
    activeOpacity={0.8}
    onPress={() =>
      navigation.navigate('EditContribution', {
        token,
        fundId,
        contributionId: item.id,
        fundName,
        groupId,
        user,
      })
    }
    onLongPress={() => {
      Alert.alert(
        'Delete Contribution',
        'Are you sure you want to delete this contribution?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await axios.delete(`${BASE_URL}/api/contribution/${item.id}`, {
                  headers: { Authorization: `Bearer ${token}` },
                });
                Alert.alert('Deleted', 'Contribution deleted successfully.');
                fetchContributions(); // refresh list
              } catch (error) {
                console.error('❌ Error deleting contribution:', error.response?.data || error.message);
                Alert.alert('Error', 'Failed to delete contribution.');
              }
            },
          },
        ],
        { cancelable: true }
      );
    }}
  >
    <View style={styles.contributionCard}>
      <View style={styles.cardHeader}>
        <View style={styles.contributorInfo}>
          <Icon name="person" size={16} color="#3498db" />
          <Text style={styles.contributorName}>{item.name || 'Unknown Contributor'}</Text>
        </View>
        <Text style={styles.contributionAmount}>
          ${parseFloat(item.amount || 0).toFixed(2)}
        </Text>
      </View>

      {item.details && (
        <Text style={styles.contributionDetails}>{item.details}</Text>
      )}

      <View style={styles.cardFooter}>
        <View style={styles.dateContainer}>
          <Icon name="event" size={14} color="#7f8c8d" />
          <Text style={styles.contributionDate}>
            {item.date_given ? new Date(item.date_given).toLocaleDateString() : 'No date'}
          </Text>
        </View>
        <Text style={styles.contributionNumber}>#{index + 1}</Text>
      </View>
    </View>
  </TouchableOpacity>
);


  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3498db" />
        <Text style={styles.loadingText}>Loading contributions...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}


      {/* Fund Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <Icon name="account-balance" size={24} color="#2c3e50" />
          <Text style={styles.fundName}>{fundName}</Text>
        </View>
        
        <View style={styles.summaryStats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Total Contributions</Text>
            <Text style={styles.statValue}>{contributions.length}</Text>
          </View>

        </View>
      </View>

      {/* Action Button */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() =>
          navigation.navigate('AddContribution', {
            token,
            fundId,
            fundName,
            groupId
          })
        }
      >
        <Icon name="add" size={20} color="#fff" />
        <Text style={styles.addButtonText}>Add New Contribution</Text>
      </TouchableOpacity>

      {/* Contributions List */}
      <View style={styles.listContainer}>
        <Text style={styles.listTitle}>Contributions History</Text>
        
        {contributions.length === 0 ? (
          <View style={styles.emptyState}>
            <Icon name="account-balance-wallet" size={48} color="#bdc3c7" />
            <Text style={styles.emptyTitle}>No Contributions Yet</Text>
            <Text style={styles.emptyText}>
              Start by adding the first contribution to this fund
            </Text>
          </View>
        ) : (
          <FlatList
            data={contributions}
            renderItem={renderContributionItem}
            keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#3498db']}
                tintColor="#3498db"
              />
            }
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  loadingText: {
    marginTop: 16,
    color: theme.colors.textMuted,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  backButton: {
    padding: 4,
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  summaryCard: {
    backgroundColor: theme.colors.surface,
    margin: 20,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  fundName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginLeft: 12,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginBottom: 4,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  totalAmount: {
    color: '#27ae60',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 20,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  listContainer: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 16,
  },
  listContent: {
    paddingBottom: 20,
  },
  contributionCard: {
    backgroundColor: theme.colors.surfaceAlt,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  contributorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  contributorName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginLeft: 6,
  },
  contributionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60',
  },
  contributionDetails: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginBottom: 12,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contributionDate: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginLeft: 4,
  },
  contributionNumber: {
    fontSize: 12,
    color: '#bdc3c7',
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
