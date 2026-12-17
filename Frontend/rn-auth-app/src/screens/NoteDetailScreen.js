import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { notesApi } from '../api/client';

export default function NoteDetailScreen({ route, navigation }) {
  const { noteId, initialNote } = route.params;
  const [note, setNote] = useState(initialNote || null);
  const [loading, setLoading] = useState(!initialNote);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDetail = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await notesApi.getById(noteId);
        if (active && res.data) {
          setNote(res.data);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDetail();
    return () => {
      active = false;
    };
  }, [noteId]);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        {loading ? (
          <ActivityIndicator size="large" color="#2563eb" />
        ) : error ? (
          <Text style={styles.errorBox}>{error}</Text>
        ) : note ? (
          <>
            <Text style={styles.badge}>RECORD #{note.id}</Text>
            <Text style={styles.title}>{note.title}</Text>
            <Text style={styles.label}>Content</Text>
            <Text style={styles.content}>{note.content || '(No content)'}</Text>
            <Text style={styles.meta}>
              Updated:{' '}
              {note.updated_at ? new Date(note.updated_at).toLocaleString() : 'N/A'}
            </Text>
          </>
        ) : null}

        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>Back to Notes</Text>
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
    backgroundColor: '#f3f4f6',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#fff',
    padding: 22,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#eff6ff',
    color: '#2563eb',
    fontWeight: '700',
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
  },
  title: { fontSize: 20, fontWeight: 'bold', color: '#111827', marginBottom: 14 },
  label: { fontSize: 12, fontWeight: '700', color: '#6b7280', marginBottom: 4 },
  content: { fontSize: 15, color: '#1f2937', lineHeight: 22, marginBottom: 14 },
  meta: { fontSize: 12, color: '#6b7280', marginBottom: 18 },
  errorBox: {
    backgroundColor: '#fee2e2',
    color: '#b91c1c',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  backBtn: {
    backgroundColor: '#2563eb',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  backBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
});