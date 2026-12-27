import { Booking } from '@/types/booking';
import { Order } from '@/types/parts';
import { ShopInfo } from '@/hooks/useShopInfo';

export function formatInvoiceNumber(bookingId: number, createdAt?: string): string {
  const year = createdAt ? new Date(createdAt).getFullYear() : new Date().getFullYear();
  return `RMB-${year}-${String(bookingId).padStart(4, '0')}`;
}

export function getBillableParts(booking: Booking) {
  return (booking.booking_parts || []).filter((p) => p.approval_status !== 'rejected');
}

export function getBookingReceiptTotals(booking: Booking) {
  const servicesSubtotal = (booking.booking_services || []).reduce(
    (sum, s) => sum + parseFloat(s.price || '0'),
    0
  );
  const billableParts = getBillableParts(booking);
  const partsSubtotal = billableParts.reduce(
    (sum, p) => sum + p.quantity * parseFloat(p.unit_price || '0'),
    0
  );
  const discountAmount = parseFloat(booking.discount_amount || '0');
  const computedTotal = Math.max(0, servicesSubtotal + partsSubtotal - discountAmount);
  const apiTotal = parseFloat(booking.total_amount || '0');
  const finalTotal = Number.isFinite(apiTotal) && apiTotal > 0 ? apiTotal : computedTotal;

  return {
    servicesSubtotal,
    partsSubtotal,
    discountAmount,
    finalTotal,
    billableParts,
  };
}

export function buildWhatsAppReceiptText(booking: Booking, shopInfo: ShopInfo | null): string {
  const shopName = shopInfo?.name || 'RepairMyBike';
  const shopPhone = shopInfo?.phone || '';
  const invoiceNo = formatInvoiceNumber(booking.id, booking.created_at);
  const { billableParts, discountAmount, finalTotal } = getBookingReceiptTotals(booking);
  const isPaid = booking.payment_status === 'completed';

  const lines: string[] = [
    `*${shopName} — ${isPaid ? 'Payment Receipt' : 'Service Estimate'}*`,
    `Receipt No: ${invoiceNo} (Booking #${booking.id})`,
    `Customer: ${booking.customer?.name || 'Customer'}`,
    `Vehicle: ${[booking.vehicle_brand_name, booking.vehicle_model_name].filter(Boolean).join(' ') || 'Two-Wheeler'}`,
    '',
    '*Services:*',
  ];

  if (booking.booking_services?.length) {
    for (const s of booking.booking_services) {
      lines.push(`• ${s.service_name || 'Service'} — ₹${parseFloat(s.price || '0').toLocaleString('en-IN')}`);
    }
  } else {
    lines.push('• None');
  }

  if (billableParts.length > 0) {
    lines.push('', '*Spare Parts:*');
    for (const p of billableParts) {
      const rowTotal = p.quantity * parseFloat(p.unit_price || '0');
      lines.push(`• ${p.part_name} × ${p.quantity} — ₹${rowTotal.toLocaleString('en-IN')}`);
    }
  }

  if (discountAmount > 0) {
    lines.push('', `Discount: -₹${discountAmount.toLocaleString('en-IN')}`);
  }

  lines.push(
    '',
    `*Total Amount: ₹${finalTotal.toLocaleString('en-IN')}*`,
    `Payment Status: ${isPaid ? 'PAID IN CASH ✅' : 'PENDING'}`,
  );

  if (booking.mechanic_name) {
    lines.push(`Technician: ${booking.mechanic_name}`);
  }

  lines.push('', `Thank you for choosing ${shopName}!`);
  if (shopPhone) {
    lines.push(`Support: ${shopPhone}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(phone: string | null | undefined, text: string): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

// ============================================================================
// SUBSCRIPTION CONFIRMATIONS
// ============================================================================

export function formatSubscriptionConfirmationNumber(subId: number, createdAt?: string): string {
  const year = createdAt ? new Date(createdAt).getFullYear() : new Date().getFullYear();
  return `RMB-SUB-${year}-${String(subId).padStart(4, '0')}`;
}

export function getSubscriptionVisitStats(sub: any) {
  const total = Number(sub?.plan_visit_limit ?? sub?.plan_details?.included_visits ?? 0);
  const used = Number(sub?.visits_used ?? sub?.visits_consumed ?? 0);
  const remaining =
    sub?.visits_remaining !== undefined
      ? Number(sub.visits_remaining)
      : sub?.remaining_visits !== undefined
      ? Number(sub.remaining_visits)
      : Math.max(0, total - used);

  return { total, used, remaining };
}

export function getSubscriptionIncludedItems(
  sub: any,
  serviceNameById?: Record<number, string>
): { benefits: string[]; services: string[] } {
  const pd = sub?.plan_details || {};
  const benefits: string[] = [];
  const services: string[] = [];

  if (Array.isArray(pd.benefits_list)) {
    for (const b of pd.benefits_list) {
      if (b?.is_active !== false && b?.text) {
        benefits.push(String(b.text));
      }
    }
  }
  if (benefits.length === 0 && pd.benefits && typeof pd.benefits === 'object') {
    for (const val of Object.values(pd.benefits)) {
      if (typeof val === 'string' && val.trim()) benefits.push(val.trim());
    }
  }

  if (Array.isArray(pd.included_services)) {
    for (const s of pd.included_services) {
      if (typeof s === 'string') {
        services.push(s);
      } else if (typeof s === 'number') {
        services.push(serviceNameById?.[s] || `Service #${s}`);
      } else if (s?.name) {
        services.push(String(s.name));
      }
    }
  }
  if (services.length === 0 && Array.isArray(pd.services)) {
    for (const s of pd.services) {
      if (typeof s === 'string' && s.trim()) services.push(s.trim());
    }
  }

  return { benefits, services };
}

export function buildSubscriptionWhatsAppText(
  sub: any,
  shopInfo: ShopInfo | null,
  serviceNameById?: Record<number, string>
): string {
  const shopName = shopInfo?.name || 'RepairMyBike';
  const shopPhone = shopInfo?.phone || '';
  const confNo = formatSubscriptionConfirmationNumber(sub.id, sub.created_at);
  const planName = sub.plan_name || sub.plan_details?.name || 'Membership Plan';
  const price = sub.plan_details?.price ? `₹${parseFloat(sub.plan_details.price).toLocaleString('en-IN')}` : '';
  const period = sub.plan_details?.billing_period ? String(sub.plan_details.billing_period).replace('_', ' ') : '';
  const { total, used, remaining } = getSubscriptionVisitStats(sub);
  const { benefits, services } = getSubscriptionIncludedItems(sub, serviceNameById);
  const statusLabel = sub.status === 'active' ? 'APPROVED & ACTIVE ✅' : String(sub.status || 'PENDING').toUpperCase();

  const lines: string[] = [
    `*${shopName} — Subscription Confirmation*`,
    `Confirmation No: ${confNo}`,
    `Subscriber: ${sub.user_name || `User #${sub.user}`}`,
    `Plan: *${planName}*${price ? ` (${price}${period ? ` / ${period}` : ''})` : ''}`,
    `Status: ${statusLabel}`,
  ];

  if (sub.start_date || sub.end_date) {
    const startStr = sub.start_date ? new Date(sub.start_date).toLocaleDateString('en-IN') : '—';
    const endStr = sub.end_date ? new Date(sub.end_date).toLocaleDateString('en-IN') : '—';
    lines.push(`Validity: ${startStr} to ${endStr}`);
  }

  lines.push(
    '',
    `*Services Left: ${remaining} of ${total} visits remaining* (${used} used)`
  );

  if (services.length > 0) {
    lines.push('', '*Included Services:*');
    for (const s of services) lines.push(`• ${s}`);
  }

  if (benefits.length > 0) {
    lines.push('', '*Included Benefits:*');
    for (const b of benefits) lines.push(`✅ ${b}`);
  }

  lines.push('', `Thank you for subscribing to ${shopName}!`);
  if (shopPhone) lines.push(`Support: ${shopPhone}`);

  return lines.join('\n');
}

// ============================================================================
// SPARE PART ORDER CONFIRMATIONS
// ============================================================================

export function formatOrderConfirmationNumber(orderId: number, createdAt?: string): string {
  const year = createdAt ? new Date(createdAt).getFullYear() : new Date().getFullYear();
  return `RMB-ORD-${year}-${String(orderId).padStart(4, '0')}`;
}

export function buildOrderWhatsAppText(order: Order, shopInfo: ShopInfo | null): string {
  const shopName = shopInfo?.name || 'RepairMyBike';
  const shopPhone = shopInfo?.phone || '';
  const confNo = formatOrderConfirmationNumber(order.id, order.created_at);
  const isPaid = order.payment_status === 'cash_paid';
  const statusLabel = String(order.status || 'created').toUpperCase();

  const lines: string[] = [
    `*${shopName} — Spare Parts Order Confirmation*`,
    `Order No: ${confNo} (Order #${order.id})`,
    `Customer: ${order.customer_name}`,
    `Delivery Address: ${order.address}`,
    `Order Status: ${statusLabel}`,
    '',
    '*Items:*',
  ];

  if (order.items?.length) {
    for (const item of order.items) {
      const lineTotal = Number(item.total_price || Number(item.unit_price) * item.quantity);
      lines.push(`• ${item.part_name} × ${item.quantity} — ₹${lineTotal.toLocaleString('en-IN')}`);
    }
  } else {
    lines.push('• None');
  }

  lines.push(
    '',
    `*Total Amount: ₹${Number(order.amount_total || 0).toLocaleString('en-IN')}*`,
    `Payment Status: ${isPaid ? 'PAID IN CASH ✅' : 'CASH ON DELIVERY'}`
  );

  if (order.courier_name || order.tracking_number) {
    lines.push(
      `Dispatch: ${[order.courier_name, order.tracking_number ? `Tracking #${order.tracking_number}` : '']
        .filter(Boolean)
        .join(' · ')}`
    );
  }

  lines.push('', `Thank you for ordering from ${shopName}!`);
  if (shopPhone) lines.push(`Support: ${shopPhone}`);

  return lines.join('\n');
}
