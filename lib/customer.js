import { toPlain } from "@/lib/utils";

const PUBLIC_CUSTOMER_SELECT = {
  id: true,
  name: true,
  email: true,
  shopName: true,
  shopPic: true,
  address: true,
  phone: true,
  role: true,
  status: true,
};

export function toPublicCustomer(customer) {
  if (!customer) return null;
  const picked = {};
  for (const key of Object.keys(PUBLIC_CUSTOMER_SELECT)) {
    if (Object.prototype.hasOwnProperty.call(customer, key)) {
      picked[key] = customer[key];
    }
  }
  return toPlain(picked);
}

export { PUBLIC_CUSTOMER_SELECT };