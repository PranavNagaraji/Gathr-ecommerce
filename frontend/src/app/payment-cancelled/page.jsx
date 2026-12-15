'use client'
import { XCircle, ArrowLeft, ShoppingBag } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function PaymentCancelled() {
  const router = useRouter();

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4 py-10">
      <div className="w-full max-w-md mx-auto">
        <div className="card rounded-2xl shadow-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--warning-soft)]">
            <XCircle className="h-8 w-8 text-[var(--warning-soft-foreground)]" aria-hidden="true" />
          </div>
          
          <h1 className="font-display text-[1.75rem] leading-tight font-semibold text-[var(--foreground)] mb-2">
            Payment Cancelled
          </h1>
          
          <p className="text-[var(--muted-foreground)] mb-6">
            Your payment was cancelled. No charges have been made to your account.
          </p>

          <div className="bg-[var(--warning-soft)] border border-[var(--warning)]/40 rounded-[var(--radius-md)] p-4 mb-6 text-left">
            <h3 className="font-semibold text-[var(--warning-soft-foreground)] mb-1.5">What happened?</h3>
            <p className="text-[var(--warning-soft-foreground)] text-sm">
              You either cancelled the payment process or there was an issue processing your payment. 
              Your order has been saved and you can try again anytime.
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => router.push("/customer/getShops")}
              className="btn btn-lg btn-primary btn-block"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Continue Shopping
            </button>
            
            <button
              onClick={() => window.history.back()}
              className="btn btn-lg btn-outline btn-block"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Go Back
            </button>
          </div>

          <div className="mt-6 p-4 rounded-[var(--radius-md)] bg-[var(--info-soft)] text-left">
            <h4 className="font-semibold text-[var(--info-soft-foreground)] mb-1.5">Need Help?</h4>
            <p className="text-[var(--info-soft-foreground)] text-sm">
              If you're experiencing issues with payments, please contact our support team.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
