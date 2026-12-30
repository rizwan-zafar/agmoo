"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageBanner from "@/components/common/PageBanner";
import Button from "@/components/common/Button";
import Spinner from "@/components/common/Spinner";
import { useCustomerSession } from "@/components/account/useCustomerSession";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function DistributorBillsPage() {
  const { customer, loading } = useCustomerSession();
  const [bills, setBills] = useState([]);
  const [fetching, setFetching] = useState(true);

  const isDistributor = customer?.role === "DISTRIBUTOR" && customer?.status === "ACTIVE";

  useEffect(() => {
    if (loading || !isDistributor) {
      setFetching(false);
      return;
    }
    (async () => {
      try {
        const res = await fetch("/api/distributor-bills");
        const data = await res.json();
        if (res.ok) setBills(data.bills || []);
      } finally {
        setFetching(false);
      }
    })();
  }, [loading, isDistributor]);

  if (loading || fetching) {
    return (
      <div className="container-app py-16">
        <Spinner label="Loading bills..." />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="container-app py-16 max-w-lg">
        <p className="text-stone-600">Sign in to view your bill history.</p>
        <Button as={Link} href="/account?next=/account/bills" className="mt-4">
          Sign in
        </Button>
      </div>
    );
  }

  if (!isDistributor) {
    return (
      <div className="container-app py-16 max-w-lg">
        <p className="text-stone-600">Bill history is only available for approved distributors.</p>
        <Button as={Link} href="/account" className="mt-4">
          Account
        </Button>
      </div>
    );
  }

  return (
    <div>
      <PageBanner title="Your bill history" subtitle="Warranty bills you have generated for customers." />
      <div className="container-app pb-12">
        <div className="flex flex-wrap gap-3 mb-6">
          <Button as={Link} href="/generate-bill">
            Generate new bill
          </Button>
          <Button as={Link} href="/account" variant="secondary">
            Account
          </Button>
        </div>

        {bills.length === 0 ? (
          <p className="text-stone-600 rounded-2xl border border-stone-200 bg-white p-8 text-center">
            No bills yet.{" "}
            <Link href="/generate-bill" className="text-brand-700 font-semibold hover:underline">
              Create your first bill
            </Link>
            .
          </p>
        ) : (
          <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Bill #</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Products</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Warranty expires</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((bill) => (
                    <tr key={bill.id} className="border-t border-stone-100">
                      <td className="px-4 py-3 font-medium text-stone-800">{bill.billNumber}</td>
                      <td className="px-4 py-3 text-stone-600">{formatDate(bill.billDate)}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-stone-800">{bill.customerName}</div>
                        <div className="text-xs text-stone-500">{bill.customerEmail}</div>
                      </td>
                      <td className="px-4 py-3 text-stone-700">{bill.productName}</td>
                      <td className="px-4 py-3 text-right text-stone-700 whitespace-nowrap">
                        {formatCurrency(bill.productPrice)}
                      </td>
                      <td className="px-4 py-3 text-stone-600">{formatDate(bill.warrantyEndDate)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <a
                          href={`/api/distributor-bills/${bill.id}/preview`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-brand-700 font-semibold hover:underline mr-3"
                        >
                          View
                        </a>
                        <a
                          href={`/api/distributor-bills/${bill.id}/pdf`}
                          className="text-brand-700 font-semibold hover:underline"
                        >
                          PDF
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}