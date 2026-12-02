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
  return toPlain(customer);
}

export { PUBLIC_CUSTOMER_SELECT };