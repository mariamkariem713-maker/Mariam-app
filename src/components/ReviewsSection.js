import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { formatShortDate } from '../lib/format';
import { deleteReview, fetchMyReview, fetchProductRating, fetchReviews, saveReview } from '../lib/reviews';
import StarPicker from './StarPicker';
import StarRating from './StarRating';
import { Text, TextInput } from './Themed';
import { useThemedStyles } from '../theme/ThemeContext';

const MAX_COMMENT = 500;

// Average rating, the list of reviews, and the form to write / change your own review
export default function ReviewsSection({ productId }) {
  const styles = useThemedStyles(baseStyles);
  const { user } = useAuth();
  const userId = user?.id;

  const [summary, setSummary] = useState(null); // { avg, count } or null when there are no reviews
  const [reviews, setReviews] = useState([]);
  const [mine, setMine] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [s, list, my] = await Promise.all([
        fetchProductRating(productId),
        fetchReviews(productId),
        userId ? fetchMyReview(productId, userId) : Promise.resolve(null),
      ]);
      setSummary(s);
      setReviews(list);
      setMine(my);
    } catch (e) {
      setError(e?.message ?? 'Could not load reviews.');
    } finally {
      setLoading(false);
    }
  }, [productId, userId]);

  useEffect(() => {
    load();
  }, [load]);

  const startEditing = () => {
    setRating(mine?.rating ?? 0);
    setComment(mine?.comment ?? '');
    setEditing(true);
  };

  const submit = async () => {
    if (rating < 1) return Alert.alert('Choose a rating', 'Tap the stars to give 1 to 5 stars.');
    setSaving(true);
    try {
      await saveReview({ userId, productId, rating, comment });
      setEditing(false);
      await load();
    } catch (e) {
      Alert.alert('Could not save your review', e?.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () =>
    Alert.alert('Delete your review?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteReview(userId, productId);
            setEditing(false);
            await load();
          } catch (e) {
            Alert.alert('Could not delete', e?.message ?? 'Please try again.');
          }
        },
      },
    ]);

  return (
    <View style={styles.section}>
      <Text style={styles.title}>Ratings & reviews</Text>

      {loading ? (
        <ActivityIndicator style={{ marginVertical: 16 }} />
      ) : error ? (
        <View style={{ gap: 8 }}>
          <Text style={styles.error}>{error}</Text>
          <Pressable onPress={() => { setLoading(true); load(); }}>
            <Text style={styles.link}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {/* Summary */}
          {summary ? (
            <View style={styles.summary}>
              <Text style={styles.avg}>{summary.avg.toFixed(1)}</Text>
              <View style={{ gap: 2 }}>
                <StarRating rating={summary.avg} size={20} />
                <Text style={styles.count}>
                  Based on {summary.count} {summary.count === 1 ? 'review' : 'reviews'}
                </Text>
              </View>
            </View>
          ) : (
            <Text style={styles.muted}>No reviews yet. Be the first to review this product!</Text>
          )}

          {/* My review: form or button */}
          {editing ? (
            <View style={styles.form}>
              <Text style={styles.formTitle}>{mine ? 'Edit your review' : 'Your rating'}</Text>
              <StarPicker value={rating} onChange={setRating} disabled={saving} />
              <TextInput
                style={styles.input}
                placeholder="Write a comment (optional)"
                multiline
                maxLength={MAX_COMMENT}
                value={comment}
                onChangeText={setComment}
                editable={!saving}
              />
              <Text style={styles.counter}>{comment.length}/{MAX_COMMENT}</Text>
              <View style={styles.formButtons}>
                <Pressable style={[styles.secondary, { flex: 1 }]} onPress={() => setEditing(false)} disabled={saving}>
                  <Text style={styles.secondaryText}>Cancel</Text>
                </Pressable>
                <Pressable style={[styles.primary, { flex: 1 }, saving && { opacity: 0.7 }]} onPress={submit} disabled={saving}>
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{mine ? 'Update review' : 'Submit review'}</Text>}
                </Pressable>
              </View>
              {mine && (
                <Pressable onPress={remove} disabled={saving}>
                  <Text style={styles.delete}>Delete my review</Text>
                </Pressable>
              )}
            </View>
          ) : (
            <Pressable style={styles.writeButton} onPress={startEditing}>
              <Text style={styles.writeText}>{mine ? 'Edit your review' : 'Write a review'}</Text>
            </Pressable>
          )}

          {/* All reviews */}
          {reviews.map((r) => (
            <View key={r.id} style={styles.review}>
              <View style={styles.reviewTop}>
                <Text style={styles.name}>{r.reviewer_name}{r.user_id === userId ? ' (you)' : ''}</Text>
                <Text style={styles.date}>{formatShortDate(r.created_at)}</Text>
              </View>
              <StarRating rating={r.rating} size={15} />
              {!!r.comment && <Text style={styles.comment}>{r.comment}</Text>}
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  section: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, gap: 12 },
  title: { fontSize: 18, fontWeight: '700', color: '#111827', marginTop: 8 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avg: { fontSize: 44, fontWeight: '800', color: '#111827' },
  count: { color: '#6b7280', fontSize: 13 },
  muted: { color: '#6b7280' },
  error: { color: '#dc2626' },
  link: { color: '#2563eb', fontWeight: '600' },
  writeButton: { borderWidth: 1, borderColor: '#2563eb', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  writeText: { color: '#2563eb', fontWeight: '700' },
  form: { backgroundColor: '#f9fafb', borderRadius: 12, padding: 14, gap: 10 },
  formTitle: { fontWeight: '700', color: '#111827' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, padding: 10, minHeight: 80, textAlignVertical: 'top', fontSize: 15 },
  counter: { alignSelf: 'flex-end', color: '#9ca3af', fontSize: 12 },
  formButtons: { flexDirection: 'row', gap: 10 },
  primary: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '700' },
  secondary: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingVertical: 12, alignItems: 'center', backgroundColor: '#fff' },
  secondaryText: { color: '#374151', fontWeight: '600' },
  delete: { color: '#dc2626', fontWeight: '600', textAlign: 'center', marginTop: 2 },
  review: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#e5e7eb', paddingTop: 12, gap: 4 },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { fontWeight: '700', color: '#111827' },
  date: { color: '#9ca3af', fontSize: 12 },
  comment: { color: '#374151', lineHeight: 20, marginTop: 2 },
});
