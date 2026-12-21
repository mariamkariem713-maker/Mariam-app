import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import Loading from '../../src/components/Loading';
import { fetchProductByQr } from '../../src/lib/catalog';
import { Text } from '../../src/components/Themed';
import { useThemedStyles } from '../../src/theme/ThemeContext';

const SAME_CODE_PAUSE_MS = 2500; // after an alert, ignore the same code for a moment

export default function ScannerScreen() {
  const styles = useThemedStyles(baseStyles);
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [looking, setLooking] = useState(false);

  // A ref (not state) so a second scan that arrives in the same instant is ignored immediately
  const busy = useRef(false);
  const lastIgnored = useRef({ code: '', until: 0 });
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const unlock = (code) => {
    lastIgnored.current = { code, until: Date.now() + SAME_CODE_PAUSE_MS };
    busy.current = false;
    if (mounted.current) setLooking(false);
  };

  const onQrScanned = async ({ data }) => {
    if (busy.current) return; // one scan is already being handled
    const code = String(data ?? '').trim();
    if (!code) return;
    if (code === lastIgnored.current.code && Date.now() < lastIgnored.current.until) return;

    busy.current = true;
    setLooking(true);

    try {
      const product = await fetchProductByQr(code);
      if (!mounted.current) return;

      if (product) {
        // replace: pressing Back on the product goes to the app, not back to the camera
        router.replace(`/product/${product.id}`);
        return; // stays locked: this screen is closing
      }

      Alert.alert('Product not found', `No product in the store has this QR code:\n${code}`, [
        { text: 'Scan again', onPress: () => unlock(code) },
        { text: 'Close', style: 'cancel', onPress: () => router.back() },
      ], { cancelable: false });
    } catch (e) {
      if (!mounted.current) return;
      Alert.alert('Could not look up the product', e?.message ?? 'Please try again.', [
        { text: 'Try again', onPress: () => unlock(code) },
        { text: 'Close', style: 'cancel', onPress: () => router.back() },
      ], { cancelable: false });
    }
  };

  // 1) Permission status is still loading
  if (!permission) return <Loading />;

  // 2) No permission yet
  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Camera access needed</Text>
        <Text style={styles.text}>
          Allow the camera so the app can scan a product QR code.
        </Text>
        {permission.canAskAgain ? (
          <Pressable style={styles.button} onPress={requestPermission}>
            <Text style={styles.buttonText}>Allow camera</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.button} onPress={() => Linking.openSettings()}>
            <Text style={styles.buttonText}>Open settings</Text>
          </Pressable>
        )}
      </View>
    );
  }

  // 3) Camera
  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={onQrScanned}
      />

      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.frame} />
        <Text style={styles.hint}>Point the camera at a product QR code</Text>
      </View>

      {looking && (
        <View style={styles.looking}>
          <ActivityIndicator color="#fff" />
          <Text style={styles.lookingText}>Looking up product...</Text>
        </View>
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#fff' },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  text: { textAlign: 'center', color: '#4b5563' },
  button: { backgroundColor: '#2563eb', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24, marginTop: 4 },
  buttonText: { color: '#fff', fontWeight: '700' },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 20 },
  frame: { width: 250, height: 250, borderRadius: 20, borderWidth: 3, borderColor: '#fff' },
  hint: { color: '#fff', fontWeight: '600', backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, overflow: 'hidden' },
  looking: { position: 'absolute', bottom: 60, alignSelf: 'center', flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  lookingText: { color: '#fff', fontWeight: '600' },
});
