import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import AboutScreen from './screens/AboutScreen';
import LoansScreen from './screens/LoansScreen';
import TransferScreen from './screens/TransferScreen';
import EditUserScreen from './screens/EditUserScreen';
import AddUserScreen from './screens/AddUserScreen';
import AccountManagementScreen from './screens/AccountManagementScreen';
import ManageScreen from './screens/ManageScreen';
import LoanDetailsScreen from './screens/LoanDetailsScreen';
import AddLoan from './screens/AddLoanScreen';
import EditLoanScreen from './screens/EditLoanScreen';
import FundScreen from './screens/FundScreen';
import AddFundScreen from './screens/AddFundScreen';
import EditFundScreen from './screens/EditFundScreen';
import FundContributionScreen from './screens/FundContributionScreen';
import AddContributionScreen from './screens/AddContributionScreen';
import EditContribution from './screens/EditContributionScreen';
import DataScreen from './screens/DataScreen';
import { SyncProvider, SyncStatusBanner } from './context/SyncContext';
import { ThemeProvider, useAppTheme } from './context/ThemeContext';

const Stack = createNativeStackNavigator();

function AppNavigator() {
  const { theme } = useAppTheme();

  return (
    <SyncProvider>
      <NavigationContainer>
        <SyncStatusBanner />
        <Stack.Navigator initialRouteName="Login" screenOptions={theme.nav}>
          <Stack.Screen
            name="EditContribution"
            component={EditContribution}
            options={{ title: 'Edit Contribution' }}
          />
          <Stack.Screen
            name="DataScreen"
            component={DataScreen}
            options={{ title: 'Data Restore' }}
          />
          <Stack.Screen
            name="AddContribution"
            component={AddContributionScreen}
            options={{ title: 'Add Contribution' }}
          />
          <Stack.Screen
            name="EditFundScreen"
            component={EditFundScreen}
            options={{ title: 'Edit Fund' }}
          />
          <Stack.Screen
            name="FundContributionScreen"
            component={FundContributionScreen}
            options={{ title: 'Fund Contribution' }}
          />
          <Stack.Screen
            name="FundScreen"
            component={FundScreen}
            options={{ title: 'Funds Management' }}
          />
          <Stack.Screen
            name="AddFund"
            component={AddFundScreen}
            options={{ title: 'Add Fund' }}
          />
          <Stack.Screen
            name="AddLoan"
            component={AddLoan}
            options={{ title: 'Add Loan Application' }}
          />
          <Stack.Screen
            name="EditLoan"
            component={EditLoanScreen}
            options={{ title: 'Edit Loan' }}
          />
          <Stack.Screen
            name="LoanDetails"
            component={LoanDetailsScreen}
            options={{ title: 'Loan Repayment' }}
          />
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Balance"
            component={AboutScreen}
            options={{ title: 'User Management' }}
          />
          <Stack.Screen
            name="Manage"
            component={ManageScreen}
            options={{ title: 'Savings' }}
          />
          <Stack.Screen name="Loans" component={LoansScreen} />
          <Stack.Screen name="Transfer" component={TransferScreen} />
          <Stack.Screen
            name="AddUser"
            component={AddUserScreen}
            options={{ title: 'Add User' }}
          />
          <Stack.Screen
            name="EditUser"
            component={EditUserScreen}
            options={{ title: 'Edit User' }}
          />
          <Stack.Screen
            name="AccountManagement"
            component={AccountManagementScreen}
            options={{ title: 'Savings Management' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SyncProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppNavigator />
    </ThemeProvider>
  );
}
