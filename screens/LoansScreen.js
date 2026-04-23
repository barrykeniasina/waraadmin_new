import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  Button,
  Alert,
  FlatList // ✅ Replace ScrollView with FlatList for pagination
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Picker } from '@react-native-picker/picker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BASE_URL from '../apiConfig';
import { useAppTheme } from '../context/ThemeContext';
//import { navigation } from "@react-navigation/native";


export default function UserListScreen({ navigation, route }) {
  const { token } = route.params || {};
  const { theme } = useAppTheme();
  const styles = createStyles(theme);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('all');
  
  // ✅ Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10); // Users per page
  const [totalUsers, setTotalUsers] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
// Status badge styling
const getStatusBadgeStyle = (status) => {
  switch (status?.toLowerCase()) {
    case 'approved':
      return styles.statusBadgeApproved;
    case 'pending':
      return styles.statusBadgePending;
    case 'rejected':
      return styles.statusBadgeRejected;
    case 'completed':
      return styles.statusBadgeCompleted;
    default:
      return styles.statusBadgeDefault;
  }
};

// Repayment status styling
const getRepaymentBadgeStyle = (status) => {
  switch (status?.toLowerCase()) {
    case 'paid':
    case 'completed':
      return styles.repaymentBadgePaid;
    case 'pending':
    case 'due':
      return styles.repaymentBadgePending;
    case 'overdue':
      return styles.repaymentBadgeOverdue;
    case 'partial':
      return styles.repaymentBadgePartial;
    default:
      return styles.repaymentBadgeDefault;
  }
};

// Status icon
const getStatusIcon = (status) => {
  switch (status?.toLowerCase()) {
    case 'approved':
      return 'check-circle';
    case 'pending':
      return 'pending';
    case 'rejected':
      return 'cancel';
    case 'completed':
      return 'done-all';
    default:
      return 'help';
  }
};

// Repayment status icon
const getRepaymentIcon = (status) => {
  switch (status?.toLowerCase()) {
    case 'paid':
    case 'completed':
      return 'paid';
    case 'pending':
    case 'due':
      return 'schedule';
    case 'overdue':
      return 'warning';
    case 'partial':
      return 'partially-paid';
    default:
      return 'attach-money';
  }
};

const renderUserItem = ({ item }) => {
  const userName = item.name || item.username || "Unknown User";

  const handleDelete = async () => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this user?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await axios.delete(`${BASE_URL}/api/loans/${item.loanId}`, {
                headers: {
                  Authorization: `Bearer ${token}`,
                  Accept: 'application/json',
                },
              });
               Alert.alert("Deleted", "Loan has been deleted successfully.");
              // Refresh and reset pagination
              setCurrentPage(1);
              fetchUsers(search, selectedGroup, 1, false);
            } catch (error) {
              console.error('Delete error:', error.response?.data || error.message);
              Alert.alert("Offline", "You can't delete users while offline.");
            }
          }
        }
      ]
    );
  };

  return (
<TouchableOpacity
  style={styles.loanCard}
  onPress={() =>
    navigation.navigate("EditLoan", {
      loan: item,
      token: token,
      user: item,
    })
  }
  onLongPress={handleDelete}
  delayLongPress={600}
>
  {/* Header with name and status badges */}
  <View style={styles.cardHeader}>
    <Text style={styles.userName}>{userName}</Text>
    <View style={styles.statusContainer}>
      <View style={[styles.statusBadge, getStatusBadgeStyle(item.approval)]}>
        <Icon name={getStatusIcon(item.approval)} size={14} color="#fff" />
        <Text style={styles.badgeText}>{item.approval || 'Unknown'}</Text>
      </View>

    </View>
  </View>

  {/* Loan Details */}
  <View style={styles.detailsContainer}>
    <View style={styles.detailRow}>
      <Icon name="receipt" size={16} color={theme.mutedText} />
      <Text style={styles.detailText}>Loan ID: #{item.loanId}</Text>
    </View>
    
    <View style={styles.detailRow}>
      <Icon name="attach-money" size={16} color={theme.mutedText} />
      <Text style={styles.detailText}>Amount: ${item.loanAmount}</Text>
    </View>
    
    <View style={styles.detailRow}>
      <Icon name="trending-up" size={16} color={theme.mutedText} />
      <Text style={styles.detailText}>Interest: ${item.loanInterestEarned}</Text>
    </View>
    
    <View style={styles.detailRow}>
      <Icon name="calendar-today" size={16} color={theme.mutedText} />
      <Text style={styles.detailText}>
        {item.loanStartDate} → {item.loanEndDate}
      </Text>
    </View>
  </View>

  <Text style={styles.editHint}>Tap to edit • Long press to delete</Text>
</TouchableOpacity>
  );
};

  // ✅ Save to local storage
  const saveToStorage = async (key, data) => {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(data));
    } catch (err) {
      console.error("Storage save error:", err);
    }
  };

  // ✅ Load from local storage
  const loadFromStorage = async (key) => {
    try {
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (err) {
      console.error("Storage load error:", err);
      return [];
    }
  };

  // ✅ Enhanced fetchUsers with pagination support
const fetchUsers = async (query = '', groupId = 'all', page = 1, isLoadMore = false) => {
  if (isLoadMore) {
    setIsLoadingMore(true);
  } else {
    setLoading(true);
  }

  try {
    const params = new URLSearchParams();
    params.append('page', page);
    params.append('limit', itemsPerPage);

    if (query) params.append('search', query);
    if (groupId !== 'all') params.append('group_id', groupId);

    const endpoint = query ? '/api/loanusers/search' : '/api/loanusers';
    const url = `${BASE_URL}${endpoint}?${params.toString()}`;
    console.log('📡 API Request:', url);

    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });

    let data = [];
    let total = 0;

    if (response.data.loans && Array.isArray(response.data.loans)) {
      data = response.data.loans.map(loan => {
        // Ensure we get a single user object
        const user = Array.isArray(loan.user) ? loan.user[0] : loan.user;

 return {
    ...user,
    loanId: loan.id,
    loanAmount: loan.loan_amount,
    loanStatus: loan.repayment_status,
    loanInterestEarned: loan.interest_earned,
    loanStartDate: loan.start_date,
    loanEndDate: loan.end_date,
    loanTerm: loan.loan_terms,       // <- add this
    interestRate: loan.interest_rate, // <- add this
    fundId: loan.fund_id,           // <- add this if needed
    fund: loan.fund || {},          // optional
    guarantor: loan.guarantor,
    purpose: loan.purpose,
    approval:loan.approval,
  };
      });

      total = data.length;
    } else if (response.data.users) {
      data = response.data.users;
      total = response.data.total || data.length;
    } else {
      console.warn("⚠️ Unknown response format:", response.data);
    }

    // Merge or set users
    if (isLoadMore) {
      setUsers(prev => [...prev, ...data]);
    } else {
      setUsers(data);
    }

    setTotalUsers(total);
    setHasMore(data.length === itemsPerPage);

    // Save first page locally for offline use
    if (page === 1 && !query && groupId === 'all') {
      await saveToStorage('users', data);
    }
  } catch (error) {
    console.warn('⚠️ Offline mode: using cached users');

    try {
      const cachedUsers = await loadFromStorage('users');

      if (cachedUsers && cachedUsers.length > 0) {
        let filteredUsers = [...cachedUsers];

        // Search filter
        if (query) {
          const searchTerm = query.toLowerCase();
          filteredUsers = filteredUsers.filter(user =>
            (user.name && user.name.toLowerCase().includes(searchTerm)) ||
            (user.username && user.username.toLowerCase().includes(searchTerm)) ||
            (user.email && user.email.toLowerCase().includes(searchTerm)) ||
            (user.account_number && user.account_number.includes(searchTerm))
          );
        }

        // Group filter
        if (groupId !== 'all') {
          filteredUsers = filteredUsers.filter(user =>
            user.member && user.member.group_id === parseInt(groupId)
          );
        }

        // Pagination
        const startIndex = (page - 1) * itemsPerPage;
        const paginatedUsers = filteredUsers.slice(startIndex, startIndex + itemsPerPage);

        if (isLoadMore) {
          setUsers(prev => [...prev, ...paginatedUsers]);
        } else {
          setUsers(paginatedUsers);
        }

        setTotalUsers(filteredUsers.length);
        setHasMore(startIndex + itemsPerPage < filteredUsers.length);
        console.log(`📊 Offline search: ${filteredUsers.length} users match filters`);
      } else {
        setUsers([]);
        setTotalUsers(0);
        setHasMore(false);
        console.warn('No cached users available');
      }
    } catch (cacheError) {
      console.error('Error loading cached users:', cacheError);
      setUsers([]);
      setTotalUsers(0);
      setHasMore(false);
    }
  } finally {
    setLoading(false);
    setIsLoadingMore(false);
  }
};




  // ✅ Load more data for infinite scroll
  const loadMoreUsers = () => {
    if (!isLoadingMore && hasMore) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      fetchUsers(search, selectedGroup, nextPage, true);
    }
  };

  // ✅ Refresh function for pull-to-refresh
  const handleRefresh = () => {
    setCurrentPage(1);
    fetchUsers(search, selectedGroup, 1, false);
  };

  // ✅ Handle search and filter changes
  const handleSearch = () => {
    setCurrentPage(1);
    fetchUsers(search, selectedGroup, 1, false);
  };

  // ✅ Handle group change
  const handleGroupChange = (groupId) => {
    setSelectedGroup(groupId);
    setCurrentPage(1);
    fetchUsers(search, groupId, 1, false);
  };

  // ✅ Cache all user details for offline access


  // ✅ Fetch groups
  const fetchGroups = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/api/groups`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      const data = Array.isArray(response.data) ? response.data : [];
      setGroups(data);
      await saveToStorage('groups', data);
    } catch (error) {
      console.warn('⚠️ Offline mode: showing cached groups');
      const cachedGroups = await loadFromStorage('groups');
      setGroups(cachedGroups);
    }
  };


  // ✅ Initial load
  useEffect(() => {
    fetchUsers('', 'all', 1, false);
    fetchGroups();
  }, []);

  // ✅ Render user item component


  // ✅ Render footer with loading indicator or end message
  const renderFooter = () => {
    if (isLoadingMore) {
      return <ActivityIndicator style={styles.footerLoader} size="small" color={theme.primary} />;
    }
    
    if (!hasMore && users.length > 0) {
      return <Text style={styles.endMessage}>No more users to load</Text>;
    }
    
    return null;
  };

  // ✅ Render empty state
  const renderEmpty = () => (
    <Text style={styles.noData}>📭 No users found.</Text>
  );

  return (
    <View style={styles.container}>

<Button
  style={[styles.addButton, { marginBottom: 15 }]} // 👈 added marginBottom
        title="➕ Add Loan Application"
        onPress={() => navigation.navigate('AddLoan', { token, user: null })}
      />
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search users..."
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={handleSearch}
        >
          <Text style={styles.searchButtonText}>🔍</Text>
        </TouchableOpacity>
      </View>

      {/* Group Dropdown */}
      <View style={styles.pickerWrapper}>
        <Picker
          selectedValue={selectedGroup}
          style={styles.picker}
          onValueChange={handleGroupChange}
        >
          <Picker.Item label="All Groups" value="all" />
{groups.map((group) => (
  <Picker.Item
    key={`group-${group.id}`}   // unique even if another list also uses IDs
    label={group.group_name}
    value={group.id.toString()}
  />
))}

        </Picker>
      </View>

      {/* User Count */}
      <Text style={styles.userCount}>
        Showing {users.length} of {totalUsers} users
      </Text>

      {/* Users List with FlatList */}
<FlatList
  data={users} // this is actually the list of loans
  renderItem={renderUserItem}
 keyExtractor={(item, index) => {
  const key = `loan-${item.loanId}-${index}`;
  console.log("Key generated:", key);
  return key;
}}
  contentContainerStyle={styles.listContent}
  onEndReached={loadMoreUsers}
  onEndReachedThreshold={0.5}
  ListFooterComponent={renderFooter}
  ListEmptyComponent={!loading ? renderEmpty : null}
  refreshing={loading}
  onRefresh={handleRefresh}
/>



      {loading && !isLoadingMore && (
        <ActivityIndicator size="large" color={theme.primary} style={styles.mainLoader} />
      )}
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  loanCard: {
  backgroundColor: theme.card,
  padding: 16,
  marginVertical: 8,
  borderRadius: 12,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.1,
  shadowRadius: 4,
  elevation: 3,
},
cardHeader: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: 12,
},
userName: {
  fontSize: 18,
  fontWeight: 'bold',
  color: theme.text,
  flex: 1,
},
statusContainer: {
  flexDirection: 'column',
  alignItems: 'flex-end',
  gap: 4,
},
statusBadge: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingHorizontal: 8,
  paddingVertical: 4,
  borderRadius: 12,
  gap: 4,
},
statusBadgeApproved: {
  backgroundColor: '#28a745',
},
statusBadgePending: {
  backgroundColor: '#ffc107',
},
statusBadgeRejected: {
  backgroundColor: '#dc3545',
},
statusBadgeCompleted: {
  backgroundColor: '#17a2b8',
},
statusBadgeDefault: {
  backgroundColor: '#6c757d',
},
repaymentBadgePaid: {
  backgroundColor: '#28a745',
},
repaymentBadgePending: {
  backgroundColor: '#ffc107',
},
repaymentBadgeOverdue: {
  backgroundColor: '#dc3545',
},
repaymentBadgePartial: {
  backgroundColor: '#fd7e14',
},
repaymentBadgeDefault: {
  backgroundColor: '#6c757d',
},
badgeText: {
  color: '#fff',
  fontSize: 12,
  fontWeight: '600',
},
detailsContainer: {
  gap: 8,
},
detailRow: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 8,
},
detailText: {
  fontSize: 14,
  color: theme.mutedText,
},
editHint: {
  fontSize: 11,
  color: theme.mutedText,
  marginTop: 12,
  fontStyle: 'italic',
},
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: theme.background,
  },
  listContent: {
    paddingBottom: 20,
  },
  pickerWrapper: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: theme.border,
  },
  picker: {
    height: 50,
    width: '100%',
    color:'#111827',
    backgroundColor: '#ffffff'
  },
  addButton: {
    marginBottom: 15,
  },
  searchContainer: {
    flexDirection: 'row',
    marginBottom: 15,
    backgroundColor: theme.card,
    borderRadius: 8,
    overflow: 'hidden',
    marginTop:15,
  },
      manageButton: {
    backgroundColor: '#28a745',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: 12,
    height: 40,
    color: theme.text
  },
  searchButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  userCount: {
    textAlign: 'center',
    color: theme.mutedText,
    marginBottom: 10,
    fontSize: 12,
  },
  noData: {
    textAlign: 'center',
    color: theme.mutedText,
    marginTop: 20,
    fontSize: 16,
  },
  userCard: {
    backgroundColor: theme.card,
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 2,
    elevation: 2,
  },
  userName: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 5,
    color: theme.text,
  },
  userInfo: {
    fontSize: 14,
    color: theme.mutedText,
    marginBottom: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 10,
  },
  actionButton: {
    flex: 1,
    padding: 8,
    marginHorizontal: 5,
    borderRadius: 5,
    alignItems: 'center',
  },
  editButton: {
    backgroundColor: '#ffc107',
  },
  deleteButton: {
    backgroundColor: '#dc3545',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  footerLoader: {
    marginVertical: 20,
  },
  endMessage: {
    textAlign: 'center',
    color: theme.mutedText,
    marginVertical: 20,
    fontStyle: 'italic',
  },
  mainLoader: {
    marginTop: 20,
  },
    actionButton: {
    flex: 1,
    padding: 10,
    marginHorizontal: 5,
    borderRadius: 5,
    alignItems: 'center',
  },
    loanCard: {
    backgroundColor: theme.card,
    padding: 12,
    marginVertical: 6,
    marginHorizontal: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
    color: theme.text,
  },
    addButton: {
    marginBottom: 15,
  },
   editHint: { fontSize: 10, color: "#ccc", marginTop: 4 },
});
