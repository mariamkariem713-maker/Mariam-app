import { supabase } from './supabase';

// Calls the place_order() SQL function. It checks stock, computes the total from the
// products table, saves the order, lowers stock and empties the cart in ONE transaction.
// NOTE: only the payment METHOD is sent. Card details never leave the checkout form.
export async function placeOrder({ address, phone, paymentMethod }) {
  const { data, error } = await supabase.rpc('place_order', {
    p_delivery_address: address,
    p_payment_method: paymentMethod,
    p_phone: phone || null,
  });
  if (error) throw error;
  return data; // the new order id
}

export async function fetchOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('id, total, status, payment_method, payment_status, created_at, order_items(qty)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchOrder(id) {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', id)
    .single();
  if (error) {
    if (error.code === 'PGRST116' || error.code === '22P02') {
      const e = new Error('Order not found.');
      e.notFound = true;
      throw e;
    }
    throw error;
  }
  return data;
}
