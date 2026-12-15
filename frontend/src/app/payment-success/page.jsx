'use client'
import { useAuth, useUser } from "@clerk/nextjs";
import axios from "axios";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle, ShoppingBag, Package, AlertTriangle } from 'lucide-react';

export default function PaymentSuccess() {
  const { user } = useUser();
  const { getToken } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [orderDetails, setOrderDetails] = useState(null);
  const [error, setError] = useState(null);
  const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    if (!sessionId || !user) return;

    const verifyPayment = async () => {
      try {
        const token = await getToken();
        const response = await axios.post(
          `${API_URL}/razorpay/payment-status`,
          { sessionId, clerkId: user.id },
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setPaymentStatus(response.data.paymentStatus);
        setOrderDetails({
          orderId: response.data.orderId,
          amountPaid: response.data.amountPaid,
          razorpayOrderId: response.data.razorpayOrderId
        });
      } catch (error) {
        console.error("Error verifying payment:", error);
        setError("Failed to verify payment status");
      } finally {
        setLoading(false);
      }
    };

    verifyPayment();
  }, [sessionId, user, getToken]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4 py-10">
        <div className="text-center" role="status" aria-live="polite">
          <span className="spinner spinner-lg text-[var(--primary)] mx-auto mb-4 block" aria-hidden="true"></span>
          <p className="text-[var(--muted-foreground)]">Verifying your payment...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4 py-10">
        <div className="w-full max-w-md mx-auto">
          <div className="card rounded-2xl shadow-md p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--destructive-soft)]">
              <AlertTriangle className="h-7 w-7 text-[var(--destructive-soft-foreground)]" aria-hidden="true" />
            </div>
            <h1 className="font-display text-[1.75rem] leading-tight font-semibold text-[var(--foreground)] mb-2">
              Verification Error
            </h1>
            <p className="text-[var(--muted-foreground)] mb-6">{error}</p>
            <button
              onClick={() => router.push("/customer/getShops")}
              className="btn btn-lg btn-primary btn-block"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4 py-10">
      <div className="w-full max-w-md mx-auto">
        <div className="card rounded-2xl shadow-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--success-soft)]">
            <CheckCircle className="h-8 w-8 text-[var(--success)]" aria-hidden="true" />
          </div>
          
          <h1 className="font-display text-[1.75rem] leading-tight font-semibold text-[var(--foreground)] mb-2">
            Payment Successful!
          </h1>
          
          <p className="text-[var(--muted-foreground)] mb-6">
            Thank you for your purchase. Your payment has been processed successfully.
          </p>

          <div className="bg-[var(--success-soft)] border border-[var(--success)]/30 rounded-[var(--radius-md)] p-4 mb-6 text-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[var(--success-soft-foreground)] font-medium">Order ID:</span>
              <span className="text-[var(--foreground)] font-mono tabular-nums">#{orderDetails?.orderId}</span>
            </div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[var(--success-soft-foreground)] font-medium">Amount Paid:</span>
              <span className="text-[var(--foreground)] font-semibold tabular-nums">₹{orderDetails?.amountPaid?.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--success-soft-foreground)] font-medium">Status:</span>
              <span className="badge badge-success capitalize">{paymentStatus}</span>
            </div>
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
              onClick={() => router.push("/customer/orders")}
              className="btn btn-lg btn-outline btn-block"
            >
              <Package className="h-4 w-4" aria-hidden="true" />
              View Orders
            </button>
          </div>

          <div className="mt-6 p-4 rounded-[var(--radius-md)] bg-[var(--info-soft)] text-left">
            <h4 className="font-semibold text-[var(--info-soft-foreground)] mb-1.5">What's Next?</h4>
            <p className="text-[var(--info-soft-foreground)] text-sm">
              Your order has been confirmed and will be processed by the merchant. 
              You'll receive updates on your order status.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
