// Card + checkout validation helpers (plain functions, no React).
// IMPORTANT: card details are only checked here, in memory. They are never saved,
// logged or sent to the database. The order only stores payment_method + payment_status.

// Set to true if you also want the Luhn checksum (real cards pass it; random numbers usually do not)
export const REQUIRE_LUHN = false;

export const digitsOnly = (text) => (text ?? '').replace(/\D/g, '');

// "4242424242424242" -> "4242 4242 4242 4242" (as the user types)
export function formatCardNumber(text) {
  return digitsOnly(text).slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}

// "1228" -> "12/28" (as the user types)
export function formatExpiry(text) {
  const d = digitsOnly(text).slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`;
}

function luhn(number) {
  let sum = 0;
  let double = false;
  for (let i = number.length - 1; i >= 0; i--) {
    let n = Number(number[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

// Each validator returns true when OK, or an error message string (the react-hook-form convention)
export function validateCardNumber(value) {
  const d = digitsOnly(value);
  if (d.length !== 16) return 'Card number must be 16 digits.';
  if (REQUIRE_LUHN && !luhn(d)) return 'This card number is not valid.';
  return true;
}

// MM/YY, month 01-12, and not in the past (a card is valid until the END of its expiry month)
export function validateExpiry(value, now = new Date()) {
  const m = /^(\d{2})\/(\d{2})$/.exec(value ?? '');
  if (!m) return 'Use the format MM/YY.';
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return 'Month must be between 01 and 12.';
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear || (year === currentYear && month < currentMonth)) return 'This card has expired.';
  return true;
}

export function validateCvv(value) {
  return /^\d{3}$/.test(value ?? '') ? true : 'CVV must be 3 digits.';
}

export function validateAddress(value) {
  return (value ?? '').trim().length >= 5 ? true : 'Please enter your full delivery address.';
}

export function validatePhone(value) {
  return /^\+?[\d\s\-()]{7,20}$/.test((value ?? '').trim()) ? true : 'Enter a valid phone number.';
}
