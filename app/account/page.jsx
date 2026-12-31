"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import CustomerAuthPanel from "@/components/account/CustomerAuthPanel";
import CustomerAuthLayout from "@/components/account/CustomerAuthLayout";
import { useCustomerSession } from "@/components/account/useCustomerSession";
import OrderHistory from "@/components/account/OrderHistory";
import Button from "@/components/common/Button";
import Spinner from "@/components/common/Spinner";
import BrandMark from "@/components/common/BrandMark";
import { publicUploadUrl } from "@/lib/utils";

export default function AccountPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { customer, loading, logout, refresh } = useCustomerSession();

  const mode = searchParams.get("mode") === "register" ? "register" : "login";
  const next = searchParams.get("next") || "/";

  if (loading) {
    return (
      <section className="auth-ambient min-h-[50vh] flex items-center justify-center">
        <Spinner label="Loading account..." />
      </section>
    );
  }

  if (customer) {
    return (
      <section className="auth-ambient py-6 sm:py-14">
        <div className="container-app max-w-3xl mx-auto">
          <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/90 backdrop-blur-2xl shadow-[0_32px_80px_-20px_rgba(220,38,38,0.2)]">
            <header className="relative bg-gradient-to-br from-red-600 to-red-700 px-5 py-7 sm:px-8 sm:py-10 text-white overflow-hidden">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(500px_220px_at_100%_0%,rgba(255,255,255,0.2),transparent)]" />
              <BrandMark size="md" />
              <p className="relative mt-8 text-[11px] font-bold uppercase tracking-[0.22em] text-white/70">
                Your workspace
              </p>
              <h1 className="relative font-display text-2xl sm:text-3xl font-bold mt-1 break-words">{customer.name}</h1>
              {customer.shopName ? (
                <p className="relative text-white/90 mt-1 text-lg">{customer.shopName}</p>
              ) : null}
              <p className="relative text-white/75 mt-2 text-sm capitalize">
                {customer.role === "DISTRIBUTOR" ? "Distributor account" : "Retail account"}
              </p>
            </header>

            {/* Orders first: it is what people come back to their profile for. */}
            <div className="px-4 sm:px-8 pt-6">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2 className="font-display text-lg font-bold text-slate-900">My orders</h2>
                <Link href="/account/orders" className="text-sm font-semibold text-brand-600 hover:underline py-1">
                  Full history →
                </Link>
              </div>
              <OrderHistory limit={3} />
            </div>

            <div className="p-4 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StatCard label="Email" value={customer.email} />
              <StatCard label="Phone" value={customer.phone} />
              {customer.shopName ? <StatCard label="Shop" value={customer.shopName} /> : null}
              <div className="sm:col-span-2 rounded-2xl border border-red-100 bg-red-50/60 p-5">
                <p className="text-xs font-bold uppercase tracking-wide text-red-700">Delivery address</p>
                <p className="text-sm text-slate-700 mt-2 leading-relaxed">{customer.address}</p>
              </div>
              {customer.shopPic ? (
                <div className="sm:col-span-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Shop photo</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={publicUploadUrl(customer.shopPic)}
                    alt={customer.shopName || "Shop"}
                    className="max-h-40 rounded-xl border border-slate-200 object-cover"
                  />
                </div>
              ) : null}
            </div>

            <div className="px-4 sm:px-8 pb-6 sm:pb-8 flex flex-col sm:flex-row gap-3">
              {customer.role === "DISTRIBUTOR" ? (
                <>
                  <Button as={Link} href="/generate-bill" className="flex-1 rounded-xl">
                    Generate bill
                  </Button>
                  <Button as={Link} href="/account/bills" variant="secondary" className="flex-1 rounded-xl">
                    Bill history
                  </Button>
                </>
              ) : null}
              <Button as={Link} href="/products" variant="secondary" className="flex-1 rounded-xl">
                Shop
              </Button>
              <Button as={Link} href="/checkout" className="flex-1 rounded-xl">
                Checkout
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="sm:w-auto rounded-xl"
                onClick={async () => {
                  await logout();
                  router.refresh();
                }}
              >
                Sign out
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <CustomerAuthLayout>
      <CustomerAuthPanel
        key={mode}
        initialMode={mode}
        loginSubmitLabel="Sign in"
        registerSubmitLabel="Create account"
        onSuccess={async () => {
          await refresh();
          router.push(next);
          router.refresh();
        }}
      />
    </CustomerAuthLayout>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-sm font-semibold text-ink-900 mt-1.5 break-words">{value}</p>
    </div>
  );
}