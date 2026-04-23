import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  Alert,
  FlatList,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import BASE_URL from '../apiConfig';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  cachedGet,
  performRequestOrQueue,
  updateCachedData,
} from '../services/offlineSync';
import { useAppTheme } from '../context/ThemeContext';

export default function UserListScreen({ navigation, route }) {
  const { token, currUser } = route.params || {};
  const { theme } = useAppTheme();
  const styles = createStyles(theme);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalUsers, setTotalUsers] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const normalizeUsersResponse = (response) => {
    if (Array.isArray(response.data)) return response.data;
    if (response.data && Array.isArray(response.data.data)) return response.data.data;
    if (response.data && Array.isArray(response.data.users)) return response.data.users;
    return [];
  };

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

      const endpoint = query ? '/api/users/search' : '/api/users';
      const { data: cachedUsers, offline } = await cachedGet({
        cacheKey: 'users:list',
        url: `${BASE_URL}${endpoint}?${params.toString()}`,
        token,
        fallbackData: [],
        transformResponse: normalizeUsersResponse,
      });

      let data = cachedUsers;
      if (offline) {
        const searchTerm = query.trim().toLowerCase();
        data = cachedUsers.filter((user) => {
          const matchesSearch =
            !searchTerm ||
            user.name?.toLowerCase().includes(searchTerm) ||
            user.email?.toLowerCase().includes(searchTerm) ||
            String(user.account_number || '').includes(searchTerm);
          const matchesGroup =
            groupId === 'all' || String(user.member?.group_id || '') === String(groupId);
          return matchesSearch && matchesGroup;
        });
      }

      const startIndex = (page - 1) * itemsPerPage;
      const pageData = offline ? data.slice(startIndex, startIndex + itemsPerPage) : data;

      if (isLoadMore) {
        setUsers((prev) => [...prev, ...pageData]);
      } else {
        setUsers(pageData);
      }

      setTotalUsers(offline ? data.length : pageData.length);
      setHasMore(pageData.length === itemsPerPage);
    } catch (error) {
      console.error('Error fetching users:', error?.response?.data || error.message);
      Alert.alert('Error', 'Failed to load users.');
      setUsers([]);
      setTotalUsers(0);
      setHasMore(false);
    } finally {
      setLoading(false);
      setIsLoadingMore(false);
    }
  };

  const loadMoreUsers = () => {
    if (!isLoadingMore && hasMore) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      fetchUsers(search, selectedGroup, nextPage, true);
    }
  };

  const handleRefresh = () => {
    setCurrentPage(1);
    fetchUsers(search, selectedGroup, 1, false);
  };

  const handleSearch = () => {
    setCurrentPage(1);
    fetchUsers(search, selectedGroup, 1, false);
  };

  const handleGroupChange = (groupId) => {
    setSelectedGroup(groupId);
    setCurrentPage(1);
    fetchUsers(search, groupId, 1, false);
  };

  const fetchGroups = async () => {
    try {
      const { data } = await cachedGet({
        cacheKey: 'groups:list',
        url: `${BASE_URL}/api/groups`,
        token,
        fallbackData: [],
        transformResponse: (response) =>
          Array.isArray(response.data) ? response.data : [],
      });
      setGroups(data);
    } catch (error) {
      console.error('Error fetching groups:', error?.response?.data || error.message);
      Alert.alert('Error', 'Failed to load groups');
    }
  };

  const handleDelete = async (id) => {
    Alert.alert('Confirm Delete', 'Are you sure you want to delete this user?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const result = await performRequestOrQueue({
              method: 'DELETE',
              path: `/api/users/${id}`,
              token,
              description: `Delete user ${id}`,
            });

            await updateCachedData(
              'users:list',
              (current = []) => current.filter((user) => String(user.id) !== String(id)),
              []
            );

            setUsers((current) => current.filter((user) => String(user.id) !== String(id)));
            setTotalUsers((current) => Math.max(0, current - 1));

            Alert.alert(
              result.queued ? 'Offline Saved' : 'Success',
              result.queued
                ? 'Delete queued offline and will sync automatically.'
                : 'User deleted successfully.'
            );
          } catch (error) {
            console.error('Delete error:', error?.response?.data || error.message);
            Alert.alert('Error', 'Failed to delete user');
          }
        },
      },
    ]);
  };

  useEffect(() => {
    fetchUsers('', 'all', 1, false);
    fetchGroups();
  }, []);

  const renderUserItem = ({ item: user }) => {
    const isActive = String(user.status) === '1';

    return (
      <TouchableOpacity
        style={styles.userCard}
        onPress={() => navigation.navigate('EditUser', { token, user, currUser })}
        onLongPress={() => handleDelete(user.id)}
        delayLongPress={600}
      >
        <View style={styles.cardHeader}>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user.name}</Text>
            <View style={[styles.statusBadge, isActive ? styles.statusActive : styles.statusInactive]}>
              <Icon name={isActive ? 'circle' : 'circle-outline'} size={12} color="#fff" />
              <Text style={styles.statusText}>{isActive ? 'Active' : 'Inactive'}</Text>
            </View>
          </View>
          <Text style={styles.userAccount}>#{user.account_number}</Text>
        </View>

        <View style={styles.userDetails}>
          <View style={styles.detailRow}>
            <Icon name="people" size={16} color="#666" />
            <Text style={styles.detailText}>Group: {user.member?.group?.group_name || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Icon name="badge" size={16} color="#666" />
            <Text style={styles.detailText}>Role: {user.role || 'N/A'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Icon name="code" size={16} color="#666" />
            <Text style={styles.detailText}>Code: {user.code || 'N/A'}</Text>
          </View>
        </View>

        <Text style={styles.editHint}>Tap to edit • Long press to delete</Text>
      </TouchableOpacity>
    );
  };

  const renderFooter = () => {
    if (isLoadingMore) {
      return <ActivityIndicator style={styles.footerLoader} size="small" color="#007bff" />;
    }
    if (!hasMore && users.length > 0) {
      return <Text style={styles.endMessage}>No more users to load</Text>;
    }
    return null;
  };

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <Icon name="people" size={48} color="#6c757d" />
      <Text style={styles.emptyText}>No users found</Text>
      <Text style={styles.emptySubtext}>Try adjusting your search criteria</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh}>
          <Icon name="refresh" size={20} color="#fff" />
          <Text style={styles.refreshButtonText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {currUser?.role === 'admin' && (
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('AddUser', { token, user: null })}
        >
          <Icon name="person-add" size={20} color="#fff" />
          <Text style={styles.addButtonText}>Add New User</Text>
        </TouchableOpacity>
      )}

      <View style={styles.filterSection}>
        <View style={styles.searchContainer}>
          <Icon name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholderTextColor="#666"
            placeholder="Search users by name, account, or email..."
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
            <Text style={styles.searchButtonText}>Search</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.pickerContainer}>
          <Text style={styles.pickerLabel}>Filter by Group:</Text>
          <View style={styles.pickerWrapper}>
            <Picker selectedValue={selectedGroup} onValueChange={handleGroupChange} style={styles.picker}>
              <Picker.Item label="All Groups" value="all" />
              {groups.map((group) => (
                <Picker.Item key={group.id} label={group.group_name} value={group.id.toString()} />
              ))}
            </Picker>
          </View>
        </View>
      </View>

      <View style={styles.resultsContainer}>
        <Text style={styles.resultsText}>
          Showing {users.length} of {totalUsers} users
        </Text>
      </View>

      <FlatList
        data={users}
        renderItem={renderUserItem}
        keyExtractor={(user) => String(user.id)}
        contentContainerStyle={styles.listContent}
        onEndReached={loadMoreUsers}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={!loading ? renderEmpty : null}
        refreshing={loading}
        onRefresh={handleRefresh}
      />

      {loading && !isLoadingMore && (
        <ActivityIndicator size="large" color="#007bff" style={styles.mainLoader} />
      )}
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    padding: 8,
    borderRadius: 20,
    gap: 6,
  },
  refreshButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.success,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  filterSection: {
    backgroundColor: theme.colors.surface,
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 8,
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    color: theme.colors.text,
  },
  searchButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  searchButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  pickerContainer: {
    marginBottom: 8,
  },
  pickerLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 8,
  },
  pickerWrapper: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  picker: {
    height: 50,
    color: '#111827',
  },
  resultsContainer: {
    backgroundColor: theme.colors.surface,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  resultsText: {
    fontSize: 14,
    color: theme.colors.textMuted,
    fontWeight: '500',
  },
  listContent: {
    paddingBottom: 20,
  },
  userCard: {
    backgroundColor: theme.colors.surface,
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 6,
  },
  userAccount: {
    fontSize: 14,
    color: theme.colors.textMuted,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
    alignSelf: 'flex-start',
  },
  statusActive: {
    backgroundColor: '#28a745',
  },
  statusInactive: {
    backgroundColor: '#dc3545',
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  userDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  editHint: {
    fontSize: 12,
    color: theme.colors.textSoft,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 8,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    margin: 20,
  },
  emptyText: {
    fontSize: 18,
    color: '#6c757d',
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: theme.colors.textSoft,
    marginTop: 4,
    textAlign: 'center',
  },
  footerLoader: {
    marginVertical: 20,
  },
  endMessage: {
    textAlign: 'center',
    color: theme.colors.textMuted,
    marginVertical: 20,
    fontStyle: 'italic',
  },
  mainLoader: {
    marginTop: 40,
  },
});
