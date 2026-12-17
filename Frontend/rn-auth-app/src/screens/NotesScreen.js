import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { notesApi } from '../api/client';

const SERIF_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, "Times New Roman", serif',
});

export default function NotesScreen({ navigation }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState(null);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const fetchNotes = useCallback(async (isPullRefresh = false) => {
    setError('');
    if (isPullRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await notesApi.getAll();
      setNotes(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotes(false);
  }, [fetchNotes]);

  const handleSubmit = async (method = 'PATCH') => {
    setError('');
    setMessage('');

    if (!title.trim()) {
      setError('Title is required.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await notesApi.update(
          editingId,
          { title: title.trim(), content: content.trim() },
          method
        );
        setMessage(`Updated note #${editingId} via ${method}.`);
        setEditingId(null);
      } else {
        await notesApi.create({
          title: title.trim(),
          content: content.trim(),
        });
        setMessage('Created note via POST.');
      }

      setTitle('');
      setContent('');
      await fetchNotes(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSelect = (item) => {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content || '');
    setMessage(`Editing note #${item.id} — choose PATCH or PUT.`);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setMessage('');
  };

  const handleDelete = async (id) => {
    setError('');
    setMessage('');
    try {
      await notesApi.remove(id);
      if (editingId === id) {
        handleCancelEdit();
      }
      setMessage(`Deleted note #${id} via DELETE.`);
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.innerColumn}>
        <View style={styles.formCard}>
          <Text style={styles.sectionLabel}>Notes Journal</Text>
          <Text style={styles.heading}>
            {editingId ? `Edit Note #${editingId}` : 'Create Note (POST)'}
          </Text>

          {error ? <Text style={styles.errorBox}>{error}</Text> : null}
          {message ? <Text style={styles.successBox}>{message}</Text> : null}

          <TextInput
            style={styles.input}
            placeholder="Title (required, e.g. John 3:16 Reflection)"
            placeholderTextColor="#9ca3af"
            value={title}
            onChangeText={setTitle}
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Content (optional scripture or study note)"
            placeholderTextColor="#9ca3af"
            multiline
            value={content}
            onChangeText={setContent}
          />

          {editingId ? (
            <View style={styles.row}>
              <TouchableOpacity
                style={[styles.btn, styles.patchBtn]}
                onPress={() => handleSubmit('PATCH')}
                disabled={submitting}
              >
                <Text style={styles.btnText}>PATCH</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.putBtn]}
                onPress={() => handleSubmit('PUT')}
                disabled={submitting}
              >
                <Text style={styles.btnText}>PUT</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={handleCancelEdit}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.btn, styles.postBtn]}
              onPress={() => handleSubmit('POST')}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.btnText}>Add Note</Text>
              )}
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#1e3a8a" style={{ marginTop: 20 }} />
        ) : (
          <FlatList
            data={notes}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{ paddingBottom: 24 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchNotes(true)}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  No notes yet. Create one above or save a verse from Scripture.
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.noteCard}>
                <TouchableOpacity
                  style={{ flex: 1 }}
                  onPress={() =>
                    navigation.navigate('NoteDetail', {
                      noteId: item.id,
                      initialNote: item,
                    })
                  }
                >
                  <View style={styles.noteMetaRow}>
                    <Text style={styles.noteBadge}>NOTE #{item.id}</Text>
                  </View>
                  <Text style={styles.noteTitle}>{item.title}</Text>
                  {item.content ? (
                    <Text style={styles.noteBody} numberOfLines={3}>
                      {item.content}
                    </Text>
                  ) : null}
                  <Text style={styles.detailHint}>Tap to view detail →</Text>
                </TouchableOpacity>

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.miniBtn}
                    onPress={() => handleEditSelect(item)}
                  >
                    <Text style={styles.miniBtnText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.miniBtn, styles.delBtn]}
                    onPress={() => handleDelete(item.id)}
                  >
                    <Text style={styles.delText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f4f0',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  innerColumn: {
    flex: 1,
    width: '100%',
    maxWidth: 740,
    alignSelf: 'center',
  },
  formCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e7e5e0',
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: '#78716c',
    marginBottom: 4,
  },
  heading: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    color: '#1c1917',
    marginBottom: 12,
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    color: '#b91c1c',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    fontSize: 13,
  },
  successBox: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    color: '#166534',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    fontSize: 13,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d6d3d1',
    borderRadius: 8,
    padding: 11,
    fontSize: 14,
    color: '#1c1917',
    backgroundColor: '#fafaf9',
    marginBottom: 10,
  },
  textArea: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  row: { flexDirection: 'row', gap: 8 },
  btn: { padding: 12, borderRadius: 8, alignItems: 'center', flex: 1 },
  postBtn: { backgroundColor: '#1e3a8a' },
  patchBtn: { backgroundColor: '#059669' },
  putBtn: { backgroundColor: '#d97706' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  cancelBtn: {
    backgroundColor: '#f5f5f4',
    borderWidth: 1,
    borderColor: '#d6d3d1',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  cancelText: { color: '#44403c', fontWeight: '600', fontSize: 13 },
  emptyCard: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e7e5e0',
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    color: '#78716c',
    fontSize: 14,
  },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#ffffff',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e7e5e0',
    borderLeftWidth: 4,
    borderLeftColor: '#d97706',
    marginBottom: 10,
    gap: 12,
  },
  noteMetaRow: {
    flexDirection: 'row',
    marginBottom: 5,
  },
  noteBadge: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    color: '#1e3a8a',
  },
  noteBody: {
    fontSize: 14,
    fontFamily: SERIF_FONT,
    color: '#44403c',
    marginTop: 5,
    lineHeight: 22,
  },
  detailHint: {
    fontSize: 12,
    color: '#b45309',
    marginTop: 8,
    fontWeight: '600',
  },
  actions: { gap: 6 },
  miniBtn: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  miniBtnText: { fontSize: 12, fontWeight: '700', color: '#1e3a8a' },
  delBtn: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },
  delText: { fontSize: 12, fontWeight: '700', color: '#b91c1c' },
});