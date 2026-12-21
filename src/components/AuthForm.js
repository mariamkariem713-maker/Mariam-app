import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { Text, TextInput } from './Themed';
import { useThemedStyles } from '../theme/ThemeContext';

// Shared form used by the login and signup screens
export default function AuthForm({ mode }) {
  const styles = useThemedStyles(baseStyles);
  const { signIn, signUp } = useAuth();
  const isSignUp = mode === 'signup';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const submit = async () => {
    setError('');
    setInfo('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) return setError('Please enter your email and password.');
    if (isSignUp && password.length < 6) return setError('Password must be at least 6 characters.');

    setBusy(true);
    try {
      const { data, error: err } = isSignUp
        ? await signUp(cleanEmail, password)
        : await signIn(cleanEmail, password);

      if (err) {
        setError(err.message);
      } else if (isSignUp && !data.session) {
        // "Confirm email" is on in Supabase: no session until the link is clicked
        setInfo('Account created! Check your email to confirm it, then log in.');
        setPassword('');
      }
      // When a session exists, AuthContext updates and the route guards
      // move the user into the tabs automatically.
    } catch (e) {
      setError(e?.message ?? 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.card}>
        <Text style={styles.title}>{isSignUp ? 'Create account' : 'Welcome back'}</Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          value={email}
          onChangeText={setEmail}
          editable={!busy}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          secureTextEntry
          autoCapitalize="none"
          textContentType={isSignUp ? 'newPassword' : 'password'}
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={submit}
          editable={!busy}
        />

        {!!error && <Text style={styles.error}>{error}</Text>}
        {!!info && <Text style={styles.info}>{info}</Text>}

        <Pressable
          style={({ pressed }) => [styles.button, (pressed || busy) && styles.buttonDim]}
          onPress={submit}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>{isSignUp ? 'Sign up' : 'Log in'}</Text>
          )}
        </Pressable>

        {isSignUp ? (
          <Link href="/(auth)/login" replace style={styles.link}>
            Already have an account? Log in
          </Link>
        ) : (
          <Link href="/(auth)/signup" replace style={styles.link}>
            Don't have an account? Sign up
          </Link>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 24, gap: 12, elevation: 3 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  button: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  buttonDim: { opacity: 0.7 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  link: { color: '#2563eb', textAlign: 'center', marginTop: 4 },
  error: { color: '#dc2626' },
  info: { color: '#15803d' },
});
