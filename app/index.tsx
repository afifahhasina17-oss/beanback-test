import { Redirect } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';


export default function Index() {
  const { userType, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#2E7D32" />
      </View>
    );
  }

  if (userType === 'admin') {
    return <Redirect href="/(admin)/dashboard" />;
  }

  if (userType === 'hotel') {
    return <Redirect href="/(hotel)/requests" />;
  }

  if (userType === 'logistics') {
    return <Redirect href="/(logistics)/requests" />;
  }

  return <Redirect href="/login" />;
}
