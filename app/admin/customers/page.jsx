"use client";

import { useEffect, useState } from "react";
import Spinner from "@/components/common/Spinner";
import EmptyState from "@/components/common/EmptyState";
import Modal from "@/components/common/Modal";
import Button from "@/components/common/Button";
import { useToast } from "@/components/common/ToastContext";
import { formatDateTime, publicUploadUrl } from "@/lib/utils";

const STATUS_LABEL = {
  PENDING: "Pending",
  ACTIVE: "Active",
  DECLINED: "Declined",
  BLOCKED: "Blocked",
};

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [acting, setActing] = useState(false);
  // { customer, related: counts | null, deleteRelated } while the delete dialog is open.
  const [deleting, setDeleting] = useState(null);
  const { showToast } = useToast();

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      const qs = params.toString() ? `?${params}` : "";
      const res = await fetch(`/api/customers${qs}`);
      const data = await res.json();
      setCustomers(data.customers || []);
    } catch {
      showToast("Failed to load customers", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter, statusFilter]);

  const runAction = async (customerId, action) => {
    setActing(true);
    try {
      const res = await fetch(`/api/customers/${customerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Action failed", "error");
        return;
      }
      showToast(`Customer ${action}d`);
      setSelected((prev) => (prev?.id === customerId ? data.customer : prev));
      loadCustomers();
    } catch {
      showToast("Network error", "error");
    } finally {
      setActing(false);
    }
  };

  const openDelete = async (customer) => {
    setSelected(null);
    setDeleting({ customer, related: null, deleteRelated: false });
    try {
      const res = await fetch(`/api/customers/${customer.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDeleting((prev) => (prev?.customer.id === customer.id ? { ...prev, related: data.related } : prev));
    } catch {
      showToast("Could not load this customer's records", "error");
      setDeleting(null);
    }
  };

  const confirmDelete = async () => {
    const { customer, deleteRelated } = deleting;
    setActing(true);
    try {
      const res = await fetch(`/api/customers/${customer.id}?related=${deleteRelated}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Could not delete customer", "error");
        return;
      }
      showToast(deleteRelated ? "Customer and related records deleted" : "Customer deleted");
      setDeleting(null);
      loadCustomers();
    } catch {
      showToast("Network error", "error");
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="admin-desk">
      <div className="admin-toolbar">
        <p className="admin-muted">Retail buyers and distributor applications.</p>
        <div className="flex flex-wrap gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="admin-field-sm"
          >
            <option value="all">All roles</option>
            <option value="RETAIL">Retail</option>
            <option value="DISTRIBUTOR">Distributor</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="admin-field-sm"
          >
            <option value="all">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="ACTIVE">Active</option>
            <option value="DECLINED">Declined</option>
            <option value="BLOCKED">Blocked</option>
          </select>
        </div>
      </div>

      <section className="admin-panel">
        {loading ? (
          <Spinner />
        ) : customers.length === 0 ? (
          <div className="admin-empty">
            <EmptyState icon="👤" title="No customers" description="Sign-ups will appear here." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                  <th className="py-3 pr-3 font-semibold w-14">Shop</th>
                  <th className="py-3 pr-4 font-semibold">Name</th>
                  <th className="py-3 pr-4 font-semibold">Email</th>
                  <th className="py-3 pr-4 font-semibold">Role</th>
                  <th className="py-3 pr-4 font-semibold">Status</th>
                  <th className="py-3 pr-4 font-semibold">Joined</th>
                  <th className="py-3 font-semibold" />
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50/80">
                    <td className="py-3 pr-3">
                      <ShopPhotoThumb storedPath={c.shopPic} alt={c.shopName || c.name} />
                    </td>
                    <td className="py-3 pr-4 font-medium text-ink-900">{c.name}</td>
                    <td className="py-3 pr-4 text-slate-600">{c.email}</td>
                    <td className="py-3 pr-4 capitalize text-slate-600">{c.role?.toLowerCase()}</td>
                    <td className="py-3 pr-4">
                      <StatusPill status={c.status} />
                    </td>
                    <td className="py-3 pr-4 text-slate-500 whitespace-nowrap">{formatDateTime(c.createdAt)}</td>
                    <td className="py-3 text-right">
                      <button type="button" onClick={() => setSelected(c)} className="admin-link">
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Customer details">
        {selected && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <Detail label="Name" value={selected.name} />
              <Detail label="Email" value={selected.email} />
              <Detail label="Phone" value={selected.phone} />
              <Detail label="Role" value={selected.role} />
              <Detail label="Status" value={STATUS_LABEL[selected.status] || selected.status} />
              {selected.shopName ? <Detail label="Shop" value={selected.shopName} /> : null}
              <Detail label="Joined" value={formatDateTime(selected.createdAt)} />
            </div>
            <div>
              <p className="text-stone-400 text-xs mb-1">Address</p>
              <p className="text-stone-700 whitespace-pre-line">{selected.address}</p>
            </div>
            {selected.shopPic ? (
              <ShopPhotoBlock storedPath={selected.shopPic} alt={selected.shopName || "Shop"} />
            ) : null}

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100">
              {selected.status === "PENDING" && selected.role === "DISTRIBUTOR" ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    loading={acting}
                    onClick={() => runAction(selected.id, "approve")}
                  >
                    Approve
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={acting}
                    onClick={() => runAction(selected.id, "decline")}
                  >
                    Decline
                  </Button>
                </>
              ) : null}
              {selected.status === "ACTIVE" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  loading={acting}
                  onClick={() => runAction(selected.id, "block")}
                >
                  Block
                </Button>
              ) : null}
              {selected.status === "BLOCKED" ? (
                <Button type="button" size="sm" loading={acting} onClick={() => runAction(selected.id, "unblock")}>
                  Unblock
                </Button>
              ) : null}
              <Button type="button" size="sm" variant="danger" disabled={acting} onClick={() => openDelete(selected)}>
                Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(deleting)} onClose={() => (acting ? null : setDeleting(null))} title="Delete customer">
        {deleting && (
          <div className="flex flex-col gap-4 text-sm">
            <p className="text-stone-700">
              Delete <strong>{deleting.customer.name}</strong> ({deleting.customer.email})? This cannot be undone.
            </p>
            {deleting.related ? (
              <>
                <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4"
                    checked={deleting.deleteRelated}
                    disabled={acting}
                    onChange={(e) => setDeleting((prev) => ({ ...prev, deleteRelated: e.target.checked }))}
                  />
                  <span>
                    <span className="font-medium text-stone-800">Also delete everything related to this customer</span>
                    <span className="block text-stone-500 mt-1">
                      Orders: {deleting.related.orders} · Warranty bills: {deleting.related.bills}
                    </span>
                  </span>
                </label>
                <p className={deleting.deleteRelated ? "text-red-700" : "text-stone-500"}>
                  {deleting.deleteRelated
                    ? "The account, its orders and its warranty bills will be permanently deleted."
                    : "Only the account will be deleted. Orders and warranty bills stay in the database."}
                </p>
              </>
            ) : (
              <Spinner />
            )}
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" size="sm" variant="secondary" disabled={acting} onClick={() => setDeleting(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="danger"
                loading={acting}
                disabled={!deleting.related}
                onClick={confirmDelete}
              >
                {deleting.deleteRelated ? "Delete everything" : "Delete customer"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <p className="text-stone-400 text-xs">{label}</p>
      <p className="text-stone-700 font-medium">{value}</p>
    </div>
  );
}

function StatusPill({ status }) {
  const tones = {
    PENDING: "bg-amber-100 text-amber-800",
    ACTIVE: "bg-emerald-100 text-emerald-800",
    DECLINED: "bg-slate-200 text-slate-700",
    BLOCKED: "bg-red-100 text-red-800",
  };
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[status] || "bg-slate-100"}`}>
      {STATUS_LABEL[status] || status}
    </span>
  );
}

function ShopPhotoThumb({ storedPath, alt }) {
  if (!storedPath) {
    return <span className="text-slate-300 text-xs">—</span>;
  }
  return (
    <div className="h-10 w-10 rounded-md overflow-hidden border border-slate-200 bg-slate-50">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={publicUploadUrl(storedPath)}
        alt={alt}
        className="h-full w-full object-cover"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    </div>
  );
}

function ShopPhotoBlock({ storedPath, alt }) {
  const src = publicUploadUrl(storedPath);
  const [failed, setFailed] = useState(false);

  return (
    <div>
      <p className="text-stone-400 text-xs mb-2">Shop photo</p>
      {failed ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium">Image missing on server</p>
          <p className="text-xs mt-1 break-all text-amber-800">Stored path: {storedPath}</p>
          <a href={src} target="_blank" rel="noopener noreferrer" className="admin-link text-xs mt-2 inline-block">
            Open image URL
          </a>
        </div>
      ) : (
        <div className="relative w-full max-w-xs aspect-[4/3] rounded-lg overflow-hidden border border-slate-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="object-cover w-full h-full"
            onError={() => setFailed(true)}
          />
        </div>
      )}
      {!failed ? (
        <a href={src} target="_blank" rel="noopener noreferrer" className="admin-link text-xs mt-2 inline-block">
          Open full image
        </a>
      ) : null}
    </div>
  );
}