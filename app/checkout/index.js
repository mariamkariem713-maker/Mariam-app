import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Ionicons } from '@expo/vector-icons';
import Loading from '../../src/components/Loading';
import { useAuth } from '../../src/context/AuthContext';
import { useCart } from '../../src/context/CartContext';
import { formatPrice } from '../../src/lib/format';
import { placeOrder } from '../../src/lib/orders';
import { fetchProfile } from '../../src/lib/profile';
import {
  formatCardNumber,
  formatExpiry,
  validateAddress,
  validateCardNumber,
  validateCvv,
  validateExpiry,
  validatePhone,
} from '../../src/lib/validation';
import { Text, TextInput } from '../../src/components/Themed';
import { useNetwork } from '../../src/context/NetworkContext';
import { useThemedStyles } from '../../src/theme/ThemeContext';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function CheckoutScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const { user } = useAuth();
  const { items, loading: cartLoading, subtotal, totalItems, refresh } = useCart();
  const [status, setStatus] = useState(''); // text shown on the button while working

  // shouldUnregister: when the card fields disappear (Cash on Delivery), they are
  // removed from the form, so they are not validated and their values are discarded.
  const { control, handleSubmit, watch, getValues, setValue, reset } = useForm({
    shouldUnregister: true,
    defaultValues: { address: '', phone: '', paymentMethod: 'cod', cardNumber: '', expiry: '', cvv: '' },
  });
  const paymentMethod = watch('paymentMethod');

  // Pre-fill address and phone from the profile (feature 3), if the user saved them
  useEffect(() => {
    if (!user) return;
    fetchProfile(user.id)
      .then((p) => {
        if (!getValues('address') && p.address) setValue('address', p.address);
        if (!getValues('phone') && p.phone) setValue('phone', p.phone);
      })
      .catch(() => {});
  }, [user, getValues, setValue]);

  const { isOffline } = useNetwork();

  const onSubmit = async (values) => {
    if (isOffline) return; // no connection: never start a payment / order
    const isCard = values.paymentMethod === 'card';
    try {
      if (isCard) {
        setStatus('Processing payment…');
        await wait(1500); // simulated payment: no real charge happens
      }
      setStatus('Placing order…');
      // Only the method is sent. Card number, expiry and CVV stay in this form and are never stored.
      const orderId = await placeOrder({
        address: values.address.trim(),
        phone: values.phone.trim(),
        paymentMethod: values.paymentMethod,
      });
      reset(); // wipes everything typed, including card details
      router.replace({ pathname: '/orders/[id]', params: { id: orderId, placed: '1' } });
      refresh(); // the cart is empty now
    } catch (e) {
      Alert.alert('Could not place order', e?.message ?? 'Please try again.');
      refresh(); // stock or prices may have changed
    } finally {
      setStatus('');
    }
  };

  if (cartLoading && items.length === 0) return <Loading />;

  if (items.length === 0) {
    return (
      <View style={styles.center}>
        <Ionicons name="cart-outline" size={64} color="#d1d5db" />
        <Text style={styles.emptyTitle}>Your cart is empty</Text>
        <Pressable style={styles.primary} onPress={() => router.navigate('/')}>
          <Text style={styles.primaryText}>Browse products</Text>
        </Pressable>
      </View>
    );
  }

  const busy = status !== '';

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Summary */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Order summary</Text>
          {items.map((i) => (
            <View key={i.product_id} style={styles.summaryRow}>
              <Text style={styles.summaryName} numberOfLines={1}>{i.qty} × {i.product.name}</Text>
              <Text style={styles.summaryPrice}>{formatPrice(i.qty * Number(i.product.price))}</Text>
            </View>
          ))}
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total ({totalItems} {totalItems === 1 ? 'item' : 'items'})</Text>
            <Text style={styles.totalValue}>{formatPrice(subtotal)}</Text>
          </View>
        </View>

        {/* Delivery */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Delivery</Text>
          <Controller
            control={control}
            name="address"
            rules={{ validate: validateAddress }}
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <Field label="Delivery address" error={error?.message}>
                <TextInput
                  style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }, error && styles.inputError]}
                  multiline
                  placeholder="Street, building, city"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  editable={!busy}
                />
              </Field>
            )}
          />
          <Controller
            control={control}
            name="phone"
            rules={{ validate: validatePhone }}
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <Field label="Phone number" error={error?.message}>
                <TextInput
                  style={[styles.input, error && styles.inputError]}
                  keyboardType="phone-pad"
                  placeholder="+20 100 000 0000"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  editable={!busy}
                />
              </Field>
            )}
          />
        </View>

        {/* Payment */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Payment</Text>
          <Controller
            control={control}
            name="paymentMethod"
            render={({ field: { value, onChange } }) => (
              <View style={{ gap: 8 }}>
                <Option selected={value === 'cod'} onPress={() => onChange('cod')} icon="cash-outline" label="Cash on Delivery" note="Pay when your order arrives" disabled={busy} />
                <Option selected={value === 'card'} onPress={() => onChange('card')} icon="card-outline" label="Credit / Debit card" note="Pay now (simulated)" disabled={busy} />
              </View>
            )}
          />

          {paymentMethod === 'card' && (
            <View style={styles.cardForm}>
              <Controller
                control={control}
                name="cardNumber"
                rules={{ validate: validateCardNumber }}
                render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
                  <Field label="Card number" error={error?.message}>
                    <TextInput
                      style={[styles.input, error && styles.inputError]}
                      keyboardType="number-pad"
                      placeholder="1234 5678 9012 3456"
                      value={value}
                      onChangeText={(t) => onChange(formatCardNumber(t))}
                      onBlur={onBlur}
                      maxLength={19}
                      autoComplete="off"
                      editable={!busy}
                    />
                  </Field>
                )}
              />
              <View style={styles.twoCols}>
                <View style={{ flex: 1 }}>
                  <Controller
                    control={control}
                    name="expiry"
                    rules={{ validate: (v) => validateExpiry(v) }}
                    render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
                      <Field label="Expiry (MM/YY)" error={error?.message}>
                        <TextInput
                          style={[styles.input, error && styles.inputError]}
                          keyboardType="number-pad"
                          placeholder="MM/YY"
                          value={value}
                          onChangeText={(t) => onChange(formatExpiry(t))}
                          onBlur={onBlur}
                          maxLength={5}
                          autoComplete="off"
                          editable={!busy}
                        />
                      </Field>
                    )}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Controller
                    control={control}
                    name="cvv"
                    rules={{ validate: validateCvv }}
                    render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
                      <Field label="CVV" error={error?.message}>
                        <TextInput
                          style={[styles.input, error && styles.inputError]}
                          keyboardType="number-pad"
                          placeholder="123"
                          secureTextEntry
                          value={value}
                          onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 3))}
                          onBlur={onBlur}
                          maxLength={3}
                          autoComplete="off"
                          editable={!busy}
                        />
                      </Field>
                    )}
                  />
                </View>
              </View>
              <Text style={styles.note}>
                This is a payment simulation: nothing is charged and your card details are never saved.
                For testing use 4242 4242 4242 4242, a future date and any 3 digits.
              </Text>
            </View>
          )}
        </View>

        <Pressable style={[styles.primary, styles.placeButton, busy && styles.dim, isOffline && !busy && styles.offlineButton]} onPress={handleSubmit(onSubmit)} disabled={busy || isOffline}>
          {busy ? (
            <View style={styles.busyRow}>
              <ActivityIndicator color="#fff" />
              <Text style={styles.primaryText}>{status}</Text>
            </View>
          ) : isOffline ? (
            <Text style={styles.primaryText}>You are offline: connect to place the order</Text>
          ) : (
            <Text style={styles.primaryText}>
              {paymentMethod === 'card' ? `Pay ${formatPrice(subtotal)} and place order` : 'Place order'}
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, error, children }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

function Option({ selected, onPress, icon, label, note, disabled }) {
  const styles = useThemedStyles(baseStyles);
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.option, selected && styles.optionSelected]}>
      <Ionicons name={icon} size={24} color={selected ? '#2563eb' : '#6b7280'} />
      <View style={{ flex: 1 }}>
        <Text style={styles.optionLabel}>{label}</Text>
        <Text style={styles.optionNote}>{note}</Text>
      </View>
      <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? '#2563eb' : '#9ca3af'} />
    </Pressable>
  );
}

const baseStyles = StyleSheet.create({
  container: { padding: 16, gap: 14, backgroundColor: '#f3f4f6', flexGrow: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#f3f4f6' },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#374151' },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  summaryName: { flex: 1, color: '#374151' },
  summaryPrice: { color: '#374151', fontWeight: '600' },
  totalRow: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#e5e7eb', paddingTop: 10, marginTop: 4 },
  totalLabel: { fontWeight: '700', fontSize: 16 },
  totalValue: { fontWeight: '800', fontSize: 18, color: '#2563eb' },
  label: { fontSize: 12, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  inputError: { borderColor: '#dc2626' },
  error: { color: '#dc2626', fontSize: 13 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 12, padding: 12 },
  optionSelected: { borderColor: '#2563eb', backgroundColor: '#eff6ff' },
  optionLabel: { fontSize: 16, fontWeight: '600', color: '#111827' },
  optionNote: { fontSize: 13, color: '#6b7280' },
  cardForm: { gap: 12, marginTop: 4 },
  twoCols: { flexDirection: 'row', gap: 12 },
  note: { fontSize: 12, color: '#6b7280', lineHeight: 17 },
  primary: { backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 24, alignItems: 'center' },
  placeButton: { marginTop: 4, marginBottom: 24 },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  busyRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  dim: { opacity: 0.8 },
  offlineButton: { backgroundColor: '#9ca3af' },
});
