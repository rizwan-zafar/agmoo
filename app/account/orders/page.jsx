"use client";

import Link from "next/link";
import OrderHistory from "@/components/account/OrderHistory";
import { useCustomerSession } from "@/components/account/useCustomerSession";
import Button from "@/components/common/Button";
import Spinner from "@/components/common/Spinner";

export default function MyOrdersPage() {
  const { customer, loading } = useCustomerSession();

  if (loading) {
    return (
      <div className="container-app py-16">
        <Spinner label="Loading..." />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="container-app py-16 max-w-lg text-center">
        <p className="text-slate-600">Sign in to view your orders.</p>
        <Button as={Link} href="/account?next=/account/orders" className="mt-4">
          Sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="container-app py-8 sm:py-12">
      <div className="max-w-3xl mx-auto">
        <Link href="/account" className="text-sm font-semibold text-brand-600 hover:underline">
          ← My account
        </Link>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-2 mb-5">My orders</h1>
        <OrderHistory />
      </div>
    </div>
  );
}
