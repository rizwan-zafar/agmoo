"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import CustomerAuthPanel from "@/components/account/CustomerAuthPanel";
import CustomerAuthLayout from "@/components/account/CustomerAuthLayout";
import { useCustomerSession } from "@/components/account/useCustomerSession";
import OrderHistory from "@/components/account/OrderHistory";
import Button from "@/components/common/Button";
import Spinner from "@/components/common/Spinner";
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
      <AccountView
        customer={customer}
        onSignOut={async () => {
          await logout();
          router.refresh();
        }}
      />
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

const ICONS = {
  orders: "M9 5h6M9 3h6v4H9V3zm-2 2H5v16h14V5h-2M9 12h6M9 16h4",
  shop: "M5 8h14l-1 13H6L5 8zm4 0V6a3 3 0 016 0v2",
  cart: "M3 4h2l2.5 11h10l2.5-8H6M9 20h.01M17 20h.01",
  bill: "M6 3h12v18l-3-2-3 2-3-2-3 2V3zm3 5h6M9 12h6",
  history: "M12 7v5l3 2M4 12a8 8 0 108-8 8 8 0 00-6 3M4 4v4h4",
  help: "M12 21a9 9 0 100-18 9 9 0 000 18zm-2.5-11.5a2.5 2.5 0 114 2c-1 .7-1.5 1.200-1.5 2.500M12 17h.01",
};

function AccountView({ customer, onSignOut }) {
  const isDistributor = customer.role === "DISTRIBUTOR";
  const initials = customer.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

  const actions = [
    ...(isDistributor
      ? [
          { href: "/generate-bill", label: "Generate bill", icon: "bill" },
          { href: "/account/bills", label: "Bill history", icon: "history" },
        ]
      : []),
    { href: "/account/orders", label: "My orders", icon: "orders" },
    { href: "/products", label: "Shop", icon: "shop" },
    { href: "/cart", label: "Cart", icon: "cart" },
  ];
  if (!isDistributor) actions.push({ href: "/contact", label: "Help", icon: "help" });

  return (
    <section className="auth-ambient py-5 sm:py-10">
      <div className="container-app">
        <div className="mx-auto max-w-5xl">
          <header className="flex items-center gap-4 rounded-3xl bg-gradient-to-br from-red-600 to-red-700 p-5 sm:p-8 text-white shadow-lg">
            <span
              aria-hidden="true"
              className="flex h-14 w-14 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-full bg-white/15 ring-2 ring-white/30 font-display text-xl sm:text-2xl font-bold"
            >
              {initials}
            </span>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-3xl font-bold break-words">{customer.name}</h1>
              <p className="text-sm text-white/80 break-all">{customer.email}</p>
              <span className="mt-2 inline-block rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold">
                {isDistributor ? "Distributor account" : "Retail account"}
              </span>
            </div>
          </header>

          {/* Mobile: actions, orders, details. Desktop: orders on the left, the rest in a sidebar. */}
          <div className="mt-4 sm:mt-6 grid gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr] lg:items-start">
            <nav aria-label="Account shortcuts" className="lg:col-start-2 lg:row-start-1">
              <ul className="grid grid-cols-2 gap-3">
                {actions.map((action) => (
                  <li key={action.href}>
                    <Link
                      href={action.href}
                      className="flex h-full min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-center text-sm font-semibold text-slate-800 transition-colors hover:border-red-300 hover:text-red-700"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-6 w-6 text-red-600"
                      >
                        <path d={ICONS[action.icon]} />
                      </svg>
                      {action.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="min-w-0 lg:col-start-1 lg:row-start-1 lg:row-span-2">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2 className="font-display text-lg font-bold text-slate-900">Recent orders</h2>
                <Link href="/account/orders" className="py-1 text-sm font-semibold text-brand-600 hover:underline">
                  See all →
                </Link>
              </div>
              <OrderHistory limit={5} />
            </div>

            <div className="flex flex-col gap-3 lg:col-start-2 lg:row-start-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="font-display text-lg font-bold text-slate-900">My details</h2>
                <dl className="mt-3 flex flex-col gap-3 text-sm">
                  <Detail label="Phone" value={customer.phone} />
                  {customer.shopName ? <Detail label="Shop" value={customer.shopName} /> : null}
                  <Detail label="Delivery address" value={customer.address} />
                </dl>
                {customer.shopPic ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={publicUploadUrl(customer.shopPic)}
                    alt={customer.shopName || "Shop"}
                    className="mt-4 h-36 w-full rounded-xl border border-slate-200 object-cover"
                  />
                ) : null}
              </div>
              <Button type="button" variant="secondary" className="w-full" onClick={onSignOut}>
                Sign out
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-800 break-words">{value}</dd>
    </div>
  );
}
