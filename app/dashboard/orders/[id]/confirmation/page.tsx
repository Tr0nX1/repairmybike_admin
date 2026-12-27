'use client';

import { useParams, useRouter } from 'next/navigation';
import { useOrderDetail } from '@/hooks/useOrderDetail';
import { useShopInfo } from '@/hooks/useShopInfo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  buildOrderWhatsAppText,
  buildWhatsAppUrl,
  formatOrderConfirmationNumber,
} from '@/lib/invoice-receipt';
import {
  ChevronLeft,
  Printer,
  MessageCircle,
  Copy,
  Loader2,
  CheckCircle2,
  Clock,
  Package,
  Wrench,
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const router = useRouter();
  const orderId = parseInt(id as string, 10);

  const { data: order, isLoading } = useOrderDetail(orderId);
  const { shopInfo } = useShopInfo();

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#378ADD]" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-sm font-bold text-muted-foreground">Order not found</p>
        <Button variant="link" onClick={() => router.push('/dashboard/orders')}>
          Back to orders
        </Button>
      </div>
    );
  }

  const confNo = formatOrderConfirmationNumber(order.id, order.created_at);
  const isPaid = order.payment_status === 'cash_paid';
  const items = order.items || [];
  const receiptText = buildOrderWhatsAppText(order, shopInfo);
  const whatsappUrl = buildWhatsAppUrl(order.phone, receiptText);

  const handleCopy = () => {
    navigator.clipboard.writeText(receiptText);
    toast.success('Order confirmation copied to clipboard');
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
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button
          variant="ghost"
          size="sm"
          className="h-9 text-xs gap-1"
          onClick={() => router.push(`/dashboard/orders/${order.id}`)}
        >
          <ChevronLeft className="h-4 w-4" /> Back to Order #{order.id}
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
            <MessageCircle className="h-3.5 w-3.5" /> Send WhatsApp Confirmation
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

      {/* Printable Order Confirmation Card */}
      <div className="rounded-xl border bg-white p-6 sm:p-10 shadow-sm print:shadow-none print:border-none print:p-4">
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
              {isPaid ? 'Spare Parts Cash Receipt' : 'Spare Parts Order Confirmation'}
            </div>
            <div className="text-lg font-extrabold text-slate-900">{confNo}</div>
            <div className="text-xs text-slate-500">
              Date: {format(new Date(order.created_at), 'dd MMM yyyy, hh:mm a')}
            </div>
            <div className="pt-1 flex sm:justify-end gap-2">
              <Badge variant="outline" className="text-[10px] font-extrabold uppercase">
                {order.status}
              </Badge>
              {isPaid ? (
                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-extrabold uppercase gap-1">
                  <CheckCircle2 className="h-3 w-3" /> PAID IN CASH
                </Badge>
              ) : (
                <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] font-extrabold uppercase gap-1">
                  <Clock className="h-3 w-3" /> CASH ON DELIVERY
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Customer & Dispatch Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b text-xs">
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Deliver To</div>
            <div className="text-sm font-bold text-slate-900">{order.customer_name}</div>
            <div className="text-slate-600">{order.phone}</div>
            <div className="text-slate-500 pt-1">{order.address}</div>
          </div>

          <div className="space-y-1.5 sm:text-right">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center sm:justify-end gap-1">
              <Package className="h-3 w-3" /> Order &amp; Dispatch
            </div>
            <div className="text-sm font-bold text-slate-900">Order #{order.id}</div>
            <div className="text-slate-600">Courier: {order.courier_name || 'Local Delivery / Pickup'}</div>
            {order.tracking_number && (
              <div className="text-slate-600">Tracking: {order.tracking_number}</div>
            )}
          </div>
        </div>

        {/* Items Table */}
        <div className="py-6">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-2.5">Part Name</th>
                <th className="py-2.5">SKU</th>
                <th className="py-2.5 text-right">Qty</th>
                <th className="py-2.5 text-right">Unit Price</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => {
                const unit = Number(item.unit_price || 0);
                const lineTotal = Number(item.total_price || unit * item.quantity);
                return (
                  <tr key={item.id}>
                    <td className="py-3 font-semibold text-slate-800">{item.part_name}</td>
                    <td className="py-3 text-slate-500">{item.sku || '—'}</td>
                    <td className="py-3 text-right text-slate-600">{item.quantity}</td>
                    <td className="py-3 text-right text-slate-600">₹{unit.toLocaleString('en-IN')}</td>
                    <td className="py-3 text-right font-semibold text-slate-900">
                      ₹{lineTotal.toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    No spare part items found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end border-t pt-6">
          <div className="w-full sm:w-72 space-y-2 text-xs">
            <Separator />
            <div className="flex justify-between text-base font-black text-slate-900 pt-1">
              <span>Grand Total</span>
              <span className="text-[#378ADD]">₹{Number(order.amount_total || 0).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Payment Method</span>
              <span className="uppercase font-semibold">{order.payment_method || 'CASH'}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 border-t pt-5 text-center text-[11px] text-slate-400 space-y-1">
          <p className="font-semibold text-slate-600">Thank you for ordering from {shopName}!</p>
          <p>
            This is a system-generated {isPaid ? 'cash receipt' : 'order confirmation'} for Order #{order.id}.
          </p>
        </div>
      </div>
    </div>
  );
}
