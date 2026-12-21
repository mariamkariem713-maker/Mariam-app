# my-app: Shopping App (React Native + Expo + Supabase)

A mobile shopping app built with **React Native (Expo)** and **Supabase** (Postgres, Auth, Storage, Realtime).
Customers can browse products, search and sort, add to cart, check out, follow their orders live, review products,
scan QR codes in store, find the nearest branch, and switch between light and dark mode.

## Features

| # | Feature | Main tech |
|---|---------|-----------|
| 1 | Sign up / log in (email + password), session saved on the phone | Supabase Auth, AsyncStorage |
| 2 | Navigation with tabs and protected screens | expo-router |
| 3 | User profile (name, phone, address) | Supabase table + RLS |
| 4 | Product catalog (2-column grid) | FlatList |
| 5 | Categories filter | Supabase foreign keys |
| 6 | Search (debounced) and sort | `ilike`, `order` |
| 7 | Infinite scroll | `range()` paging |
| 8 | Product details with image gallery and stock | dynamic route |
| 9 | Shopping cart saved per user | Context + useReducer, Supabase |
| 10 | Checkout form with validation, COD or card (simulated) | react-hook-form |
| 11 | Place order (server calculates totals, stock is reduced) | Postgres function (RPC) |
| 12 | Order history and status (pending / shipped / delivered / cancelled) | Postgres enum |
| 13 | Live order updates | Supabase Realtime |
| 14 | Wishlist (optimistic heart button) | Supabase table + RLS |
| 15 | Ratings and reviews with average rating | Postgres view |
| 16 | Avatar upload from gallery or camera | expo-image-picker, Supabase Storage |
| 17 | Push notification when an order is shipped | expo-notifications, pg_net |
| 18 | QR code scanner opens the product | expo-camera |
| 19 | Store locator: map, distance, nearest first | expo-location, react-native-maps |
| 20 | Dark mode and offline notice | Context, AsyncStorage, NetInfo |

## Requirements

- [Node.js](https://nodejs.org) (LTS version)
- A free [Supabase](https://supabase.com) account
- The **Expo Go** app on your phone (same Wi-Fi as your computer)

## Setup

### 1. Get the code and install packages

```bash
git clone https://github.com/mariamkariem713-maker/Mariam-app.git
cd Mariam-app
npm install
```

### 2. Create the Supabase project

1. In Supabase click **New project** and wait until it is ready.
2. Open **Project Settings > API** and copy the **Project URL** and the **anon / publishable** key.
   (Never use the `service_role` / secret key in the app.)
3. Copy `.env.example` to a new file called `.env` and paste your values:

```
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR-ANON-PUBLIC-KEY
```

The URL must end at `.supabase.co` (no extra path). The `.env` file is private and is not uploaded to GitHub.

### 3. Create the database tables

In Supabase open **SQL Editor > New query**, paste the content of each file from the `supabase/` folder and click **Run**.
**Run them in this order** (every file is safe to run twice):

1. `profiles.sql`
2. `catalog.sql`
3. `product_details.sql`
4. `cart.sql`
5. `orders.sql`
6. `order_status.sql`
7. `realtime.sql`
8. `wishlist.sql`
9. `reviews.sql`
10. `push_notifications.sql` (turns on the `pg_net` extension; if it complains, enable **pg_net** under Database > Extensions)
11. `qr_codes.sql`
12. `branches.sql`

(Authentication: in Supabase **Authentication > Providers > Email** you can switch off "Confirm email" to log in right after signing up.)

### 4. Start the app

```bash
npx expo start
```

Scan the QR code with **Expo Go** (Android) or the Camera app (iOS).
If you change `.env` or install packages, restart with `npx expo start -c`.

## How to try it

1. Sign up, then browse, search, sort and scroll the catalog.
2. Open a product, add it to the cart, then **Checkout** and place an order.
3. Open **Profile > My orders**. In Supabase **Table Editor > orders**, change an order's `status` to `shipped`:
   the app updates live and shows a notification.
4. Home screen: tap the QR button and scan a product's QR code (the text saved in `products.qr_code`, for example
   `my-app:product:smart-watch`).
5. **Profile > Find a store** shows the branches on a map, nearest first.
6. **Profile > Appearance**: Light, Dark or Auto. Turn on airplane mode to see the offline banner.

## Notes

- **Push notifications:** real background pushes need a development build on Android (Expo Go on Android cannot receive
  remote pushes since SDK 53). In Expo Go the app shows the same notification itself while it is open.
- **Card payment is simulated.** No card number is stored or sent anywhere; only the payment method and status are saved.
- **Security:** every table uses Row Level Security, so users can only read and change their own data. Order totals and stock
  are calculated on the server, never trusted from the app.
- The 12 sample products use placeholder images; edit them in Supabase **Table Editor > products**.

## Project structure

```
app/            screens and routes (expo-router)
  (auth)/       login and sign up
  (tabs)/       Home, Cart, Wishlist, Profile
  product/ checkout/ orders/ scanner/ stores/
src/
  components/   reusable UI pieces
  context/      Auth, Cart, Wishlist, order updates, push, network
  lib/          Supabase queries and helpers
  theme/        light / dark theme
supabase/       SQL files for the database
```

## Tech stack

Expo SDK 58, React Native, expo-router, Supabase (`@supabase/supabase-js`), react-hook-form,
expo-notifications, expo-camera, expo-location, react-native-maps, `@react-native-community/netinfo`.
