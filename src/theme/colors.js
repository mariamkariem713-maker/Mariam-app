// The app's screens are written with light colours. In dark mode every colour is swapped
// for its dark twin below, so one table controls the look of the whole app.
// Keys are the light colours, values the dark ones.

const BACKGROUNDS = {
  '#ffffff': '#1f2937', // cards, inputs, screens
  '#f9fafb': '#111827', // page behind the cards
  '#f3f4f6': '#374151', // search box, chips, soft panels
  '#e5e7eb': '#4b5563', // placeholders, tracks
  '#9ca3af': '#4b5563',
  '#111827': '#374151', // toast
  '#fef3c7': '#78350f', // warning
  '#fee2e2': '#7f1d1d', // error
  '#f0fdf4': '#14532d', // success
  '#dcfce7': '#14532d',
  '#eff6ff': '#1e3a8a', // info
  '#dbeafe': '#1e3a8a',
};

const TEXT = {
  '#111827': '#f9fafb',
  '#374151': '#e5e7eb',
  '#4b5563': '#d1d5db',
  '#6b7280': '#9ca3af',
  '#9ca3af': '#9ca3af',
  '#d1d5db': '#6b7280',
  '#2563eb': '#60a5fa',
  '#1d4ed8': '#93c5fd',
  '#1e40af': '#bfdbfe',
  '#dc2626': '#f87171',
  '#991b1b': '#fecaca',
  '#92400e': '#fde68a',
  '#166534': '#bbf7d0',
  '#15803d': '#4ade80',
  '#16a34a': '#4ade80',
};

const BORDERS = {
  '#ffffff': '#1f2937',
  '#e5e7eb': '#374151',
  '#d1d5db': '#4b5563',
  '#dc2626': '#f87171',
};

const norm = (v) => (typeof v === 'string' ? (v.length === 4 && v[0] === '#' ? '#' + [...v.slice(1)].map((c) => c + c).join('') : v).toLowerCase() : v);

function mapColor(table, value) {
  const key = norm(value);
  return table[key] ?? value;
}

// Returns a copy of a style object with its colours swapped for dark mode
export function toDarkStyle(style) {
  const out = {};
  for (const [prop, value] of Object.entries(style)) {
    if (typeof value !== 'string') {
      out[prop] = value;
    } else if (prop === 'backgroundColor') {
      out[prop] = mapColor(BACKGROUNDS, value);
    } else if (prop === 'color') {
      out[prop] = mapColor(TEXT, value);
    } else if (/^border.*Color$/.test(prop)) {
      out[prop] = mapColor(BORDERS, value);
    } else {
      out[prop] = value;
    }
  }
  return out;
}

export function toDarkStyles(styles) {
  const out = {};
  for (const [name, style] of Object.entries(styles)) out[name] = toDarkStyle(style);
  return out;
}

// Colours for the parts that are not in a StyleSheet (header, tab bar, status badges ...)
export const palette = {
  light: { text: '#111827', muted: '#6b7280', background: '#f9fafb', surface: '#ffffff', border: '#e5e7eb', primary: '#2563eb', placeholder: '#9ca3af' },
  dark: { text: '#f9fafb', muted: '#9ca3af', background: '#111827', surface: '#1f2937', border: '#374151', primary: '#60a5fa', placeholder: '#6b7280' },
};
