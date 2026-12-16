export const PRODUCT_MAX_IMAGES = 5;

export const productListInclude = {
  category: { select: { id: true, name: true, slug: true } },
  variants: { orderBy: { id: "asc" } },
};

export const productDetailInclude = {
  category: { select: { id: true, name: true, slug: true } },
  variants: { orderBy: { id: "asc" } },
};

export function normalizeDistributorPriceTiers(input) {
  if (!Array.isArray(input)) return [];
  return input
    .map((tier) => {
      const minQty = Number(tier?.minQty);
      const maxRaw = tier?.maxQty;
      const maxQty =
        maxRaw === undefined || maxRaw === null || maxRaw === ""
          ? null
          : Number(maxRaw);
      const price = Number(tier?.price);
      if (!Number.isInteger(minQty) || minQty < 1) return null;
      if (maxQty !== null && (!Number.isInteger(maxQty) || maxQty < minQty)) return null;
      if (Number.isNaN(price) || price < 0) return null;
      return { minQty, maxQty, price };
    })
    .filter(Boolean)
    .sort((a, b) => a.minQty - b.minQty);
}

export function formatDistributorTierRange(tier) {
  if (!tier) return "";
  if (tier.maxQty == null) return `${tier.minQty}+ units`;
  if (tier.minQty === tier.maxQty) return `${tier.minQty} unit${tier.minQty === 1 ? "" : "s"}`;
  return `${tier.minQty}–${tier.maxQty} units`;
}

/** Retail or tier unit price for cart / display when the buyer is an approved distributor. */
export function effectiveUnitPrice({
  retailPrice,
  distributorPriceTiers,
  quantity,
  useDistributorPricing,
}) {
  const retail = Number(retailPrice);
  if (!useDistributorPricing) return retail;
  const tierPrice = resolveDistributorUnitPrice(distributorPriceTiers, quantity);
  return tierPrice != null ? tierPrice : retail;
}

export function cartItemRetailPrice(item) {
  return Number(item?.retailPrice ?? item?.price ?? 0);
}

export function cartLineUnitPrice(item, useDistributorPricing) {
  return effectiveUnitPrice({
    retailPrice: cartItemRetailPrice(item),
    distributorPriceTiers: item?.distributorPriceTiers,
    quantity: item?.quantity,
    useDistributorPricing,
  });
}

export function cartLineSubtotal(item, useDistributorPricing) {
  return cartLineUnitPrice(item, useDistributorPricing) * Number(item?.quantity || 0);
}

/** Unit price from volume tiers for a line quantity; null if no tier matches. */
export function resolveDistributorUnitPrice(tiers, quantity) {
  const normalized = normalizeDistributorPriceTiers(tiers);
  const qty = Number(quantity);
  if (!normalized.length || !Number.isInteger(qty) || qty < 1) return null;

  for (const tier of normalized) {
    if (qty < tier.minQty) continue;
    if (tier.maxQty != null && qty > tier.maxQty) continue;
    return tier.price;
  }
  return null;
}

export function normalizeProductImages(images) {
  if (!Array.isArray(images)) return [];
  return images
    .filter((url) => typeof url === "string" && url.trim())
    .map((url) => url.trim())
    .slice(0, PRODUCT_MAX_IMAGES);
}

function parseOptionalPrice(value) {
  if (value === undefined || value === null || value === "") return null;
  const amount = Number(value);
  return Number.isNaN(amount) ? null : amount;
}

export function normalizeVariants(input) {
  if (!Array.isArray(input)) return [];
  return input
    .map((variant) => ({
      id: variant.id ? Number(variant.id) : undefined,
      name: String(variant.name || "").trim(),
      price: Number(variant.price),
      compareAtPrice: parseOptionalPrice(variant.compareAtPrice),
      stock: Number(variant.stock),
    }))
    .filter((variant) => variant.name);
}

export function salePrice(variant) {
  const price = Number(variant?.price || 0);
  const compareAt = parseOptionalPrice(variant?.compareAtPrice);
  const onSale = compareAt != null && compareAt > price;
  return { price, compareAt, onSale };
}

export async function syncProductSummary(tx, productId) {
  const variants = await tx.productVariant.findMany({ where: { productId } });
  const totalStock = variants.reduce((sum, variant) => sum + variant.stock, 0);
  const minPrice = variants.length ? Math.min(...variants.map((variant) => Number(variant.price))) : 0;

  await tx.product.update({
    where: { id: productId },
    data: { stock: totalStock, price: minPrice },
  });
}

export function cheapestInStockVariant(product) {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const available = variants.filter((variant) => Number(variant.stock) > 0);
  const pool = available.length ? available : variants;
  if (!pool.length) return null;
  return [...pool].sort((a, b) => Number(a.price) - Number(b.price))[0];
}

export async function replaceProductVariants(tx, productId, variants) {
  const existing = await tx.productVariant.findMany({ where: { productId } });
  const existingIds = new Set(existing.map((variant) => variant.id));
  const keepIds = variants.filter((variant) => variant.id && existingIds.has(variant.id)).map((variant) => variant.id);

  if (keepIds.length) {
    await tx.productVariant.deleteMany({
      where: { productId, id: { notIn: keepIds } },
    });
  } else {
    await tx.productVariant.deleteMany({ where: { productId } });
  }

  for (const variant of variants) {
    const data = {
      name: variant.name,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice,
      stock: variant.stock,
    };
    if (variant.id && existingIds.has(variant.id)) {
      await tx.productVariant.update({
        where: { id: variant.id },
        data,
      });
    } else {
      await tx.productVariant.create({
        data: { productId, ...data },
      });
    }
  }

  await syncProductSummary(tx, productId);
}