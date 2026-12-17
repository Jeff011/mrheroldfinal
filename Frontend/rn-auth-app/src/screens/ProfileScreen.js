import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';

const SERIF_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, "Times New Roman", serif',
});

export default function ProfileScreen() {
  const { user, logout, checkUserSession } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');

  const handleRefresh = async () => {
    setRefreshing(true);
    setMessage('');
    try {
      await checkUserSession();
      setMessage('Session verified with Laravel API.');
    } catch {
      setMessage('Could not refresh session.');
    } finally {
      setRefreshing(false);
    }
  };

  const initial = (user?.name || 'U').trim().charAt(0).toUpperCase();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.headerBlock}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <Text style={styles.kicker}>READER ACCOUNT</Text>
          <Text style={styles.title}>User Profile</Text>
        </View>

        {message ? <Text style={styles.successBox}>{message}</Text> : null}

        <View style={styles.infoBox}>
          <View style={styles.rowItem}>
            <Text style={styles.label}>ID</Text>
            <Text style={styles.value}>#{user?.id}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rowItem}>
            <Text style={styles.label}>Name</Text>
            <Text style={styles.value}>{user?.name}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rowItem}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{user?.email}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rowItem}>
            <Text style={styles.label}>Joined</Text>
            <Text style={styles.value}>
              {user?.created_at
                ? new Date(user.created_at).toLocaleDateString()
                : 'N/A'}
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f4f0',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e7e5e0',
    borderTopWidth: 4,
    borderTopColor: '#1e3a8a',
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#fef3c7',
    borderWidth: 2,
    borderColor: '#d97706',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatarText: {
    fontSize: 21,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    color: '#92400e',
  },
  kicker: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#78716c',
    marginBottom: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    color: '#1c1917',
    textAlign: 'center',
  },
  successBox: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    color: '#166534',
    padding: 10,
    borderRadius: 8,
    marginBottom: 14,
    fontSize: 13,
    textAlign: 'center',
  },
  infoBox: {
    backgroundColor: '#fafaf9',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e7e5e0',
    marginBottom: 16,
  },
  rowItem: {
    paddingVertical: 10,
  },
  divider: {
    height: 1,
    backgroundColor: '#ebe8e2',
  },
  label: {
    fontSize: 11,
    color: '#78716c',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1c1917',
    marginTop: 2,
  },
  refreshBtn: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  refreshText: { color: '#1e3a8a', fontWeight: '700', fontSize: 14 },
  logoutBtn: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutText: { color: '#b91c1c', fontWeight: '700', fontSize: 14 },
});