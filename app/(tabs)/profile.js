import { useCallback, useEffect, useState } from 'react';
import { Linking, ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { usePush } from '../../src/context/PushContext';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { fetchProfile, updateProfile, uploadAvatar } from '../../src/lib/profile';
import Loading from '../../src/components/Loading';
import { Text, TextInput } from '../../src/components/Themed';
import { useTheme, useThemedStyles } from '../../src/theme/ThemeContext';

export default function ProfileScreen() {
  const styles = useThemedStyles(baseStyles);
  const { user, signOut } = useAuth();
  const push = usePush();
  const { preference, setPreference } = useTheme();
  const router = useRouter();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ full_name: '', phone: '', address: '' });

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError('');
    try {
      setProfile(await fetchProfile(user.id));
    } catch (e) {
      setLoadError(e?.message ?? 'Could not load your profile.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const startEditing = () => {
    setForm({
      full_name: profile?.full_name ?? '',
      phone: profile?.phone ?? '',
      address: profile?.address ?? '',
    });
    setEditing(true);
  };

  const save = async () => {
    const phone = form.phone.trim();
    if (phone && !/^[+\d][\d\s\-()]{5,19}$/.test(phone)) {
      return Alert.alert('Invalid phone number', 'Use digits only (you may start with +), 6 to 20 characters.');
    }
    setSaving(true);
    try {
      const updated = await updateProfile(user.id, {
        full_name: form.full_name.trim() || null,
        phone: phone || null,
        address: form.address.trim() || null,
      });
      setProfile(updated);
      setEditing(false);
    } catch (e) {
      Alert.alert('Could not save', e?.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Upload the picked/taken photo and save its public link in profiles.avatar_url
  const handlePicked = async (result) => {
    if (result.canceled || !result.assets?.length) return;
    setUploading(true);
    try {
      const url = await uploadAvatar(user.id, result.assets[0]);
      setProfile(await updateProfile(user.id, { avatar_url: url }));
    } catch (e) {
      Alert.alert('Upload failed', e?.message ?? 'Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const pickOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 };

  const chooseFromGallery = async () => {
    handlePicked(await ImagePicker.launchImageLibraryAsync(pickOptions));
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return Alert.alert('Camera permission needed', 'Allow camera access in your phone settings to take a photo.');
    }
    handlePicked(await ImagePicker.launchCameraAsync(pickOptions));
  };

  // Tapping the picture asks: camera or gallery?
  const pickAvatar = () => {
    Alert.alert('Profile photo', 'Where do you want to get your photo from?', [
      { text: 'Take a photo', onPress: takePhoto },
      { text: 'Choose from gallery', onPress: chooseFromGallery },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  if (loading && !profile) return <Loading />;

  if (loadError && !profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{loadError}</Text>
        <Pressable style={styles.primaryButton} onPress={load}>
          <Text style={styles.primaryText}>Try again</Text>
        </Pressable>
        <Pressable onPress={signOut}>
          <Text style={styles.logoutLink}>Log out</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Avatar */}
        <Pressable onPress={pickAvatar} disabled={uploading} style={styles.avatarWrap}>
          {profile?.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarEmpty]}>
              <Ionicons name="person" size={48} color="#9ca3af" />
            </View>
          )}
          {uploading && (
            <View style={styles.avatarOverlay}>
              <ActivityIndicator color="#fff" />
            </View>
          )}
        </Pressable>
        <Pressable onPress={pickAvatar} disabled={uploading}>
          <Text style={styles.changePhoto}>{uploading ? 'Uploading…' : 'Change photo'}</Text>
        </Pressable>

        {/* Details */}
        <View style={styles.card}>
          <Field label="Email" value={user?.email} readOnly />

          {editing ? (
            <>
              <EditField label="Full name" value={form.full_name} onChangeText={(v) => setForm({ ...form, full_name: v })} placeholder="Your name" autoCapitalize="words" />
              <EditField label="Phone" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} placeholder="+20 100 000 0000" keyboardType="phone-pad" />
              <EditField label="Address" value={form.address} onChangeText={(v) => setForm({ ...form, address: v })} placeholder="Street, city" multiline />

              <View style={styles.row}>
                <Pressable style={[styles.secondaryButton, { flex: 1 }]} onPress={() => setEditing(false)} disabled={saving}>
                  <Text style={styles.secondaryText}>Cancel</Text>
                </Pressable>
                <Pressable style={[styles.primaryButton, { flex: 1 }, saving && styles.dim]} onPress={save} disabled={saving}>
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Save</Text>}
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Field label="Full name" value={profile?.full_name} />
              <Field label="Phone" value={profile?.phone} />
              <Field label="Address" value={profile?.address} />

              <Pressable style={styles.primaryButton} onPress={startEditing}>
                <Text style={styles.primaryText}>Edit profile</Text>
              </Pressable>
            </>
          )}
        </View>

        <Pressable style={styles.ordersButton} onPress={() => router.push('/orders')}>
          <Ionicons name="receipt-outline" size={20} color="#2563eb" />
          <Text style={styles.ordersText}>My orders</Text>
        </Pressable>

        <Pressable style={styles.ordersButton} onPress={() => router.push('/stores')}>
          <Ionicons name="location-outline" size={20} color="#2563eb" />
          <Text style={styles.ordersText}>Find a store</Text>
        </Pressable>

        <View style={styles.themeCard}>
          <View style={styles.themeHeader}>
            <Ionicons name="moon-outline" size={20} color="#2563eb" />
            <Text style={styles.pushTitle}>Appearance</Text>
          </View>
          <View style={styles.themeOptions}>
            {[['light', 'Light'], ['dark', 'Dark'], ['system', 'Auto']].map(([value, label]) => (
              <Pressable
                key={value}
                style={[styles.themeOption, preference === value && styles.themeOptionOn]}
                onPress={() => setPreference(value)}
                accessibilityRole="button"
                accessibilityState={{ selected: preference === value }}
              >
                <Text style={[styles.themeOptionText, preference === value && styles.themeOptionTextOn]}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.pushText}>Auto follows your phone's setting. Your choice is remembered.</Text>
        </View>

        <View style={styles.pushCard}>
          <Ionicons name={push.status === 'denied' ? 'notifications-off-outline' : 'notifications-outline'} size={20} color="#2563eb" />
          <View style={{ flex: 1 }}>
            <Text style={styles.pushTitle}>Order notifications</Text>
            <Text style={styles.pushText}>
              {push.status === 'on' && 'On: you will get a notification when an order ships.'}
              {push.status === 'local-only' && 'On while the app is open (this phone cannot receive background pushes in Expo Go).'}
              {push.status === 'denied' && 'Off: notifications are blocked for this app.'}
              {push.status === 'error' && 'Could not finish setting up notifications.'}
              {push.status === 'idle' && 'Setting up...'}
            </Text>
          </View>
          {push.status === 'denied' && (
            <Pressable onPress={() => Linking.openSettings()}>
              <Text style={styles.pushLink}>Settings</Text>
            </Pressable>
          )}
          {push.status === 'error' && (
            <Pressable onPress={push.retry}>
              <Text style={styles.pushLink}>Retry</Text>
            </Pressable>
          )}
        </View>

        <Pressable style={styles.logoutButton} onPress={signOut}>
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, value, readOnly }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, !value && styles.empty, readOnly && styles.readOnly]}>
        {value || 'Not set'}
      </Text>
    </View>
  );
}

function EditField({ label, multiline, ...props }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && { minHeight: 70, textAlignVertical: 'top' }]}
        multiline={multiline}
        autoCorrect={false}
        {...props}
      />
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: { alignItems: 'center', padding: 24, gap: 8, backgroundColor: '#f3f4f6', flexGrow: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#fff' },
  pushCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#f3f4f6', borderRadius: 12, padding: 14, alignSelf: 'stretch' },
  themeCard: { gap: 10, backgroundColor: '#f3f4f6', borderRadius: 12, padding: 14, alignSelf: 'stretch' },
  themeHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  themeOptions: { flexDirection: 'row', gap: 8 },
  themeOption: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#fff' },
  themeOptionOn: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  themeOptionText: { fontWeight: '600', color: '#374151' },
  themeOptionTextOn: { color: '#fff' },
  pushTitle: { fontWeight: '700', color: '#111827' },
  pushText: { color: '#6b7280', fontSize: 13, marginTop: 2 },
  pushLink: { color: '#2563eb', fontWeight: '700' },
  avatarWrap: { marginTop: 8 },
  avatar: { width: 112, height: 112, borderRadius: 56, backgroundColor: '#e5e7eb' },
  avatarEmpty: { alignItems: 'center', justifyContent: 'center' },
  avatarOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 56,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhoto: { color: '#2563eb', fontWeight: '600', marginBottom: 12 },
  card: { width: '100%', backgroundColor: '#fff', borderRadius: 16, padding: 20, gap: 14, elevation: 2 },
  field: { gap: 4 },
  label: { fontSize: 12, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5 },
  value: { fontSize: 16, color: '#111827' },
  readOnly: { color: '#4b5563' },
  empty: { color: '#9ca3af', fontStyle: 'italic' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  row: { flexDirection: 'row', gap: 12 },
  primaryButton: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 13, alignItems: 'center', paddingHorizontal: 20 },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  secondaryButton: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  secondaryText: { color: '#374151', fontSize: 16, fontWeight: '600' },
  dim: { opacity: 0.7 },
  ordersButton: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 14, marginTop: 6 },
  ordersText: { color: '#2563eb', fontSize: 16, fontWeight: '600' },
  logoutButton: { marginTop: 16, paddingVertical: 12, paddingHorizontal: 28 },
  logoutText: { color: '#dc2626', fontSize: 16, fontWeight: '600' },
  logoutLink: { color: '#dc2626', fontWeight: '600', marginTop: 8 },
  error: { color: '#dc2626', textAlign: 'center' },
});
