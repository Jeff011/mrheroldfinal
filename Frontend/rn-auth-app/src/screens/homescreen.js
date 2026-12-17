import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { notesApi } from '../api/client';

const QUICK_PASSAGES = [
  { label: 'John 3:16', query: 'john 3:16' },
  { label: 'John 3:16-18', query: 'john 3:16-18' },
  { label: 'Psalm 23:1-3', query: 'psalm 23:1-3' },
  { label: 'Proverbs 3:5-6', query: 'proverbs 3:5-6' },
];

export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [query, setQuery] = useState('john 3:16');
  const [reference, setReference] = useState('');
  const [translation, setTranslation] = useState('WEB');
  const [verses, setVerses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Book & Chapter Browser state
  const [books, setBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [showBrowser, setShowBrowser] = useState(false);

  const fetchBiblePassage = async (rawInput) => {
    const cleaned = rawInput.trim();
    if (!cleaned) {
      setError('Please enter a reference like "john 3:16" or "john 3:16-18".');
      return;
    }

    setError('');
    setStatusMsg('');
    setLoading(true);

    try {
      const formattedRef = encodeURIComponent(cleaned.replace(/\s+/g, '+'));
      const response = await fetch(`https://bible-api.com/${formattedRef}`);
      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Could not retrieve passage.');
      }

      setReference(data.reference || cleaned);
      setTranslation(data.translation_id ? data.translation_id.toUpperCase() : 'WEB');
      setVerses(Array.isArray(data.verses) ? data.verses : []);
    } catch (err) {
      setVerses([]);
      setReference('');
      setError(err.message || 'Network error while fetching Bible API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBiblePassage('john 3:16');

    const loadBooks = async () => {
      setBooksLoading(true);
      try {
        const res = await fetch('https://bible-api.com/data/web');
        const data = await res.json();
        if (Array.isArray(data.books)) {
          setBooks(data.books);
        }
      } catch {
        // Non-blocking: search bar still works even if book list fails
      } finally {
        setBooksLoading(false);
      }
    };
    loadBooks();
  }, []);

  const handleSelectBook = async (book) => {
    setSelectedBook(book);
    setSelectedChapter(null);

    const hasDirectCount =
      typeof book?.chapters === 'number' ||
      Array.isArray(book?.chapters) ||
      typeof book?.nrOfChapters === 'number';

    if (!hasDirectCount && book?.url) {
      try {
        const res = await fetch(book.url);
        const detail = await res.json();
        if (Array.isArray(detail.chapters)) {
          setSelectedBook({ ...book, chapterList: detail.chapters });
        }
      } catch {
        // Ignore secondary fetch failure
      }
    }
  };

  const handleSelectChapter = (book, chapterNum) => {
    const refQuery = `${book.name} ${chapterNum}`;
    setSelectedChapter(chapterNum);
    setQuery(refQuery);
    fetchBiblePassage(refQuery);
  };

  const handleViewAllVerses = async () => {
    setError('');
    setStatusMsg('');
    setLoading(true);

    try {
      const results = await Promise.all(
        QUICK_PASSAGES.map(async (item) => {
          const formattedRef = encodeURIComponent(item.query.replace(/\s+/g, '+'));
          const response = await fetch(`https://bible-api.com/${formattedRef}`);
          const data = await response.json();

          if (!response.ok || data.error) {
            throw new Error(data.error || `Could not retrieve ${item.label}.`);
          }

          return data;
        })
      );

      const allVerses = results.flatMap((data, passageIdx) =>
        (Array.isArray(data.verses) ? data.verses : []).map((verseItem, verseIdx) => ({
          ...verseItem,
          _allKey: `all-${passageIdx}-${verseItem.book_id || verseItem.book_name || 'v'}-${verseItem.chapter}-${verseItem.verse}-${verseIdx}`,
        }))
      );

      setReference(QUICK_PASSAGES.map((p) => p.label).join(', '));
      setTranslation(
        results[0]?.translation_id ? results[0].translation_id.toUpperCase() : 'WEB'
      );
      setVerses(allVerses);
    } catch (err) {
      setVerses([]);
      setReference('');
      setError(err.message || 'Network error while fetching all passages.');
    } finally {
      setLoading(false);
    }
  };

  const handleExtractToNotes = async () => {
    if (!verses.length) {
      setError('Fetch a verse first before extracting to Laravel.');
      return;
    }

    setError('');
    setStatusMsg('');
    setSaving(true);
    try {
      const refLabel =
        reference || `${verses[0].book_name} ${verses[0].chapter}:${verses[0].verse}`;
      const combinedText = verses
        .map((v) => `${v.book_name} ${v.chapter}:${v.verse} - ${v.text.trim()}`)
        .join(' ');

      await notesApi.create({
        title: `Verse: ${refLabel}`,
        content: combinedText,
      });
      setStatusMsg(`Extracted "${refLabel}" and saved to Laravel notes!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const singleVerse = verses.length === 1 ? verses[0] : null;
  const chapterCount = Array.isArray(selectedBook?.chapters)
    ? selectedBook.chapters.length
    : Number(
        selectedBook?.chapters ||
          selectedBook?.nrOfChapters ||
          selectedBook?.chapterList?.length ||
          0
      );
  const chapterNumbers = Array.from({ length: chapterCount }, (_, i) => i + 1);

  const renderHeader = () => (
    <View>
      {/* Top Header */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.welcome}>Welcome, {user?.name || 'Student'}</Text>
          <Text style={styles.sub}>Bible API Explorer</Text>
        </View>
        <View style={styles.topActions}>
          <TouchableOpacity
            style={styles.secBtn}
            onPress={() => navigation.navigate('NotesTab')}
          >
            <Text style={styles.secBtnText}>Notes</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.dangerBtn} onPress={logout}>
            <Text style={styles.dangerBtnText}>Log Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Card */}
      <View style={styles.card}>
        <Text style={styles.label}>SCRIPTURE REFERENCE (BOOK+CHAPTER:VERSE)</Text>
        <View style={styles.searchRow}>
          <TextInput
            style={styles.input}
            placeholder="e.g. john 3:16 or john 3:16-18"
            placeholderTextColor="#9ca3af"
            autoCapitalize="none"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => fetchBiblePassage(query)}
          />
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => fetchBiblePassage(query)}
            disabled={loading}
          >
            <Text style={styles.primaryBtnText}>
              {loading ? 'Fetching...' : 'Fetch Verse(s)'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.presetRow}>
          {QUICK_PASSAGES.map((item) => {
            const isSelected = query.trim().toLowerCase() === item.query;
            return (
              <TouchableOpacity
                key={item.query}
                style={[styles.presetBtn, isSelected && styles.presetBtnActive]}
                onPress={() => {
                  setQuery(item.query);
                  fetchBiblePassage(item.query);
                }}
              >
                <Text
                  style={[styles.presetText, isSelected && styles.presetTextActive]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            style={styles.presetBtn}
            onPress={handleViewAllVerses}
            disabled={loading}
          >
            <Text style={styles.presetText}>View All Verses</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.presetBtn, showBrowser && styles.browserToggleActive]}
            onPress={() => setShowBrowser((prev) => !prev)}
          >
            <Text
              style={[
                styles.presetText,
                showBrowser && styles.browserToggleTextActive,
              ]}
            >
              {showBrowser ? 'Hide Books' : 'Browse All Books'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Book & Chapter Browser */}
        {showBrowser ? (
          <View style={styles.browserBox}>
            <Text style={styles.browserLabel}>
              {selectedBook
                ? `BOOK: ${selectedBook.name.toUpperCase()}`
                : 'SELECT A BOOK (66 BOOKS)'}
            </Text>

            {booksLoading ? (
              <ActivityIndicator size="small" color="#1e3a8a" style={{ marginVertical: 10 }} />
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipScroll}
              >
                {books.map((book) => {
                  const active = selectedBook?.id === book.id;
                  return (
                    <TouchableOpacity
                      key={book.id}
                      style={[styles.bookChip, active && styles.bookChipActive]}
                      onPress={() => handleSelectBook(book)}
                    >
                      <Text
                        style={[
                          styles.bookChipText,
                          active && styles.bookChipTextActive,
                        ]}
                      >
                        {book.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {selectedBook && chapterNumbers.length > 0 ? (
              <View style={styles.chapterSection}>
                <Text style={styles.browserLabel}>
                  SELECT CHAPTER ({chapterNumbers.length})
                </Text>
                <View style={styles.chapterGrid}>
                  {chapterNumbers.map((num) => {
                    const active = selectedChapter === num;
                    return (
                      <TouchableOpacity
                        key={`${selectedBook.id}-${num}`}
                        style={[styles.chapterChip, active && styles.chapterChipActive]}
                        onPress={() => handleSelectChapter(selectedBook, num)}
                      >
                        <Text
                          style={[
                            styles.chapterChipText,
                            active && styles.chapterChipTextActive,
                          ]}
                        >
                          {num}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      {error ? <Text style={styles.errorBox}>{error}</Text> : null}
      {statusMsg ? <Text style={styles.successBox}>{statusMsg}</Text> : null}

      {loading ? (
        <ActivityIndicator size="large" color="#1e3a8a" style={{ marginVertical: 16 }} />
      ) : null}

      {!loading && singleVerse ? (
        <View style={styles.singleCard}>
          <View style={styles.singleTopRow}>
            <Text style={styles.badge}>SINGLE VERSE</Text>
            <Text style={styles.translationTag}>{translation}</Text>
          </View>
          <Text style={styles.refTitle}>
            {singleVerse.book_name} {singleVerse.chapter}:{singleVerse.verse}
          </Text>
          <Text style={styles.singleVerseText}>{singleVerse.text.trim()}</Text>
        </View>
      ) : null}

      {!loading && verses.length > 0 ? (
        <View style={styles.listHeaderBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.listTitle}>{reference || 'Passage Verses'}</Text>
            <Text style={styles.listSubtitle}>
              {verses.length} {verses.length === 1 ? 'verse' : 'verses'} · {translation}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.extractBtn}
            onPress={handleExtractToNotes}
            disabled={saving}
          >
            <Text style={styles.extractBtnText}>
              {saving ? 'Saving...' : 'Save to Notes'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.innerColumn}>
        <FlatList
          data={loading ? [] : verses}
          keyExtractor={(item, index) =>
            item._allKey ||
            `${item.book_id || 'v'}-${item.chapter}-${item.verse}-${index}`
          }
          ListHeaderComponent={renderHeader}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <View style={styles.verseItem}>
              <Text style={styles.verseContent}>
                <Text style={styles.verseNum}>{item.verse} </Text>
                <Text style={styles.verseText}>{item.text.trim()}</Text>
              </Text>
              <Text style={styles.verseRef}>
                {item.book_name} {item.chapter}:{item.verse}
              </Text>
            </View>
          )}
        />
      </View>
    </View>
  );
}

const SERIF_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, "Times New Roman", serif',
});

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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e7e5e0',
    marginBottom: 12,
  },
  welcome: { fontSize: 16, fontWeight: '700', color: '#1c1917' },
  sub: { fontSize: 12, color: '#78716c', marginTop: 2 },
  topActions: { flexDirection: 'row', gap: 8 },
  secBtn: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  secBtnText: { color: '#1e3a8a', fontWeight: '600', fontSize: 13 },
  dangerBtn: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  dangerBtnText: { color: '#b91c1c', fontWeight: '600', fontSize: 13 },
  card: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e7e5e0',
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: '#78716c',
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d6d3d1',
    borderRadius: 8,
    padding: 11,
    fontSize: 14,
    color: '#1c1917',
    backgroundColor: '#fafaf9',
  },
  primaryBtn: {
    backgroundColor: '#1e3a8a',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  presetBtn: {
    backgroundColor: '#fafaf9',
    borderWidth: 1,
    borderColor: '#e7e5e0',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  presetBtnActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#93c5fd',
  },
  presetText: { fontSize: 12, fontWeight: '600', color: '#57534e' },
  presetTextActive: { color: '#1e3a8a' },
  browserToggleActive: {
    backgroundColor: '#fef3c7',
    borderColor: '#d97706',
  },
  browserToggleTextActive: {
    color: '#92400e',
  },
  browserBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e7e5e0',
  },
  browserLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: '#78716c',
    marginBottom: 8,
  },
  chipScroll: {
    gap: 6,
    paddingBottom: 4,
  },
  bookChip: {
    backgroundColor: '#fafaf9',
    borderWidth: 1,
    borderColor: '#e7e5e0',
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 8,
  },
  bookChipActive: {
    backgroundColor: '#1e3a8a',
    borderColor: '#1e3a8a',
  },
  bookChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#44403c',
  },
  bookChipTextActive: {
    color: '#ffffff',
  },
  chapterSection: {
    marginTop: 12,
  },
  chapterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chapterChip: {
    minWidth: 38,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#fafaf9',
    borderWidth: 1,
    borderColor: '#e7e5e0',
    alignItems: 'center',
  },
  chapterChipActive: {
    backgroundColor: '#d97706',
    borderColor: '#d97706',
  },
  chapterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#44403c',
  },
  chapterChipTextActive: {
    color: '#ffffff',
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
  singleCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e7e5e0',
    borderLeftWidth: 4,
    borderLeftColor: '#d97706',
    marginBottom: 12,
  },
  singleTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  badge: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  translationTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#78716c',
    letterSpacing: 0.5,
  },
  refTitle: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    color: '#1e3a8a',
    marginBottom: 6,
  },
  singleVerseText: {
    fontSize: 16,
    fontFamily: SERIF_FONT,
    color: '#1c1917',
    lineHeight: 26,
  },
  listHeaderBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1e3a8a',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomWidth: 3,
    borderBottomColor: '#d97706',
    gap: 10,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    color: '#ffffff',
  },
  listSubtitle: {
    fontSize: 12,
    color: '#fde68a',
    marginTop: 2,
  },
  extractBtn: {
    backgroundColor: '#d97706',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  extractBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  verseItem: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e7e5e0',
  },
  verseContent: {
    fontSize: 15,
    fontFamily: SERIF_FONT,
    lineHeight: 25,
    color: '#1c1917',
  },
  verseNum: {
    fontSize: 12,
    fontWeight: '700',
    color: '#b45309',
  },
  verseText: {
    fontSize: 15,
    fontFamily: SERIF_FONT,
    color: '#1c1917',
  },
  verseRef: {
    fontSize: 11,
    fontWeight: '600',
    color: '#78716c',
    marginTop: 6,
    textAlign: 'right',
  },
});