import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../context/ThemeContext';

const modules = [
  { name: 'Users', icon: 'account-group', screen: 'Users' },
  { name: 'Savings', icon: 'cash', screen: 'Savings' },
  { name: 'Loans', icon: 'bank', screen: 'Loans' },
  { name: 'Funds', icon: 'wallet', screen: 'Funds' },
  { name: 'Reports', icon: 'file-chart', screen: 'Reports' },
  { name: 'Zones', icon: 'map-marker', screen: 'Zones' },
  { name: 'Groups', icon: 'account-multiple', screen: 'Groups' },
];

const HomeScreen = ({ route, navigation }) => {
  const { user } = route.params;
  const { theme } = useAppTheme();
  const styles = createStyles(theme);

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate(item.screen)}
    >
      <Icon name={item.icon} size={36} color="#fff" />
      <Text style={styles.cardText}>{item.name}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.welcome}>👋 Welcome, {user?.name || 'User'}!</Text>

      <FlatList
        data={modules}
        renderItem={renderItem}
        keyExtractor={(item) => item.name}
        numColumns={2}
        columnWrapperStyle={styles.row}
      />
    </View>
  );
};

export default HomeScreen;

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: theme.background,
  },
  welcome: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
    color: theme.text,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  card: {
    flex: 1,
    backgroundColor: theme.primary,
    margin: 8,
    paddingVertical: 24,
    alignItems: 'center',
    borderRadius: 12,
    elevation: 3,
  },
  cardText: {
    marginTop: 8,
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
});

