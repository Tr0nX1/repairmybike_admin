'use client';

import { useParams, useRouter } from 'next/navigation';
import { useBookingDetail } from '@/hooks/useBookingDetail';
import { useShopInfo } from '@/hooks/useShopInfo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  buildWhatsAppReceiptText,
  buildWhatsAppUrl,
  formatInvoiceNumber,
  getBookingReceiptTotals,
} from '@/lib/invoice-receipt';
import {
  ChevronLeft,
  Printer,
  MessageCircle,
  Copy,
  Loader2,
  CheckCircle2,
  Clock,
  Bike,
  Wrench,
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function BookingInvoicePage() {
  const { id } = useParams();
  const router = useRouter();
  const bookingId = parseInt(id as string, 10);

  const { data: booking, isLoading } = useBookingDetail(bookingId);
  const { shopInfo } = useShopInfo();

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#378ADD]" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-sm font-bold text-muted-foreground">Booking not found</p>
        <Button variant="link" onClick={() => router.push('/dashboard/bookings')}>
          Back to bookings
        </Button>
      </div>
    );
  }

  const invoiceNumber = formatInvoiceNumber(booking.id, booking.created_at);
  const isPaid = booking.payment_status === 'completed';
  const { servicesSubtotal, partsSubtotal, discountAmount, finalTotal, billableParts } =
    getBookingReceiptTotals(booking);

  const receiptText = buildWhatsAppReceiptText(booking, shopInfo);
  const whatsappUrl = buildWhatsAppUrl(booking.customer?.phone, receiptText);

  const handleCopy = () => {
    navigator.clipboard.writeText(receiptText);
    toast.success('Receipt copied to clipboard');
  };

  const handleWhatsApp = () => {
    if (!whatsappUrl) {
      toast.error('Customer phone number is missing');
      return;
    }
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  const shopName = shopInfo?.name || 'RepairMyBike';
  const shopAddress = shopInfo?.address || 'Near Railway Station, Auto Market, Rewari, Haryana';
  const shopPhone = shopInfo?.phone || '';
  const shopEmail = shopInfo?.email || '';

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12 print:max-w-none print:pb-0 print:space-y-0">
      {/* Action Toolbar (Hidden when printing) */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button
          variant="ghost"
          size="sm"
          className="h-9 text-xs gap-1"
          onClick={() => router.push(`/dashboard/bookings/${booking.id}`)}
        >
          <ChevronLeft className="h-4 w-4" /> Back to Booking #{booking.id}
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="h-9 text-xs gap-1.5" onClick={handleCopy}>
            <Copy className="h-3.5 w-3.5" /> Copy Text
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-9 text-xs gap-1.5 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
            onClick={handleWhatsApp}
            disabled={!whatsappUrl}
          >
            <MessageCircle className="h-3.5 w-3.5" /> Send WhatsApp Receipt
          </Button>
          <Button
            size="sm"
            className="h-9 text-xs gap-1.5 bg-[#378ADD] hover:bg-[#2D6FA3]"
            onClick={() => window.print()}
          >
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </Button>
        </div>
      </div>

      {/* Printable Invoice Card */}
      <div className="rounded-xl border bg-white p-6 sm:p-10 shadow-sm print:shadow-none print:border-none print:p-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b pb-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-[#378ADD] text-white flex items-center justify-center">
                <Wrench className="h-4 w-4" />
              </div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900">{shopName}</h1>
            </div>
            <p className="text-xs text-slate-500 mt-2 max-w-sm leading-relaxed">{shopAddress}</p>
            {(shopPhone || shopEmail) && (
              <p className="text-xs text-slate-500 mt-1">
                {[shopPhone, shopEmail].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>

          <div className="sm:text-right space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {isPaid ? 'Cash Payment Receipt' : 'Service Invoice / Estimate'}
            </div>
            <div className="text-lg font-extrabold text-slate-900">{invoiceNumber}</div>
            <div className="text-xs text-slate-500">
              Date:{' '}
              {booking.created_at
                ? format(new Date(booking.created_at), 'dd MMM yyyy, hh:mm a')
                : booking.appointment_date}
            </div>
            <div className="pt-1">
              {isPaid ? (
                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-extrabold uppercase gap-1">
                  <CheckCircle2 className="h-3 w-3" /> PAID IN CASH
                </Badge>
              ) : (
                <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] font-extrabold uppercase gap-1">
                  <Clock className="h-3 w-3" /> PAYMENT PENDING
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Customer & Vehicle Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b text-xs">
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Billed To</div>
            <div className="text-sm font-bold text-slate-900">{booking.customer?.name}</div>
            <div className="text-slate-600">{booking.customer?.phone}</div>
            {booking.customer?.email && <div className="text-slate-600">{booking.customer.email}</div>}
            <div className="text-slate-500 pt-1">
              {booking.address || (booking.service_location === 'shop' ? 'Walk-in / Shop Service' : '—')}
            </div>
          </div>

          <div className="space-y-1.5 sm:text-right">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center sm:justify-end gap-1">
              <Bike className="h-3 w-3" /> Vehicle &amp; Job Details
            </div>
            <div className="text-sm font-bold text-slate-900">
              {booking.vehicle_brand_name} {booking.vehicle_model_name}
            </div>
            <div className="text-slate-600">
              Booking #{booking.id} · {booking.service_location === 'home' ? 'Home Service' : 'Shop Visit'}
            </div>
            {booking.odometer_reading && (
              <div className="text-slate-600">Odometer: {booking.odometer_reading} KM</div>
            )}
            <div className="text-slate-600">
              Technician: <span className="font-semibold">{booking.mechanic_name || 'Assigned Workshop Staff'}</span>
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="py-6">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-2.5">Description</th>
                <th className="py-2.5">Type</th>
                <th className="py-2.5 text-right">Qty</th>
                <th className="py-2.5 text-right">Unit Price</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {booking.booking_services.map((svc) => (
                <tr key={`svc-${svc.id}`}>
                  <td className="py-3 font-semibold text-slate-800">{svc.service_name || `Service #${svc.service}`}</td>
                  <td className="py-3 text-slate-500">{svc.category_name || 'Service'}</td>
                  <td className="py-3 text-right text-slate-600">1</td>
                  <td className="py-3 text-right text-slate-600">
                    ₹{parseFloat(svc.price || '0').toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 text-right font-semibold text-slate-900">
                    ₹{parseFloat(svc.price || '0').toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
              {billableParts.map((part) => {
                const unit = parseFloat(part.unit_price || '0');
                const rowAmt = part.quantity * unit;
                return (
                  <tr key={`part-${part.id}`}>
                    <td className="py-3 font-semibold text-slate-800">
                      {part.part_name}
                      {part.sku ? <span className="ml-1.5 text-[10px] text-slate-400">({part.sku})</span> : null}
                    </td>
                    <td className="py-3 text-slate-500">
                      Spare Part{part.approval_status === 'pending' ? ' (Pending Approval)' : ''}
                    </td>
                    <td className="py-3 text-right text-slate-600">{part.quantity}</td>
                    <td className="py-3 text-right text-slate-600">₹{unit.toLocaleString('en-IN')}</td>
                    <td className="py-3 text-right font-semibold text-slate-900">₹{rowAmt.toLocaleString('en-IN')}</td>
                  </tr>
                );
              })}
              {booking.booking_services.length === 0 && billableParts.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    No billable items recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end border-t pt-6">
          <div className="w-full sm:w-72 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Services Subtotal</span>
              <span>₹{servicesSubtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Spare Parts Subtotal</span>
              <span>₹{partsSubtotal.toLocaleString('en-IN')}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Discount</span>
                <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between text-base font-black text-slate-900 pt-1">
              <span>Grand Total</span>
              <span className="text-[#378ADD]">₹{finalTotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Payment Method</span>
              <span className="uppercase font-semibold">{booking.payment_method || 'CASH'}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 border-t pt-5 text-center text-[11px] text-slate-400 space-y-1">
          <p className="font-semibold text-slate-600">Thank you for choosing {shopName}!</p>
          <p>
            This is a system-generated {isPaid ? 'cash receipt' : 'service estimate'} for Booking #{booking.id}.
          </p>
        </div>
      </div>
    </div>
  );
}
