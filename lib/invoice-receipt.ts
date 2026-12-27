import { Booking } from '@/types/booking';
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
