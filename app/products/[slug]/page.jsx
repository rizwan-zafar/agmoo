import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCustomerSession } from "@/lib/auth";
import { toPlain } from "@/lib/utils";
import { productDetailInclude, productListInclude } from "@/lib/product";
import ProductDetailActions from "@/components/products/ProductDetailActions";
import ProductGrid from "@/components/products/ProductGrid";
import ProductImageCarousel from "@/components/products/ProductImageCarousel";
import { normalizeProductImages } from "@/lib/product";

async function getProduct(slug) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: productDetailInclude,
  });
  if (!product || product.status !== "ACTIVE") return null;
  return toPlain(product);
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product Not Found | Agmoo" };
  return {
    title: `${product.name} | Agmoo`,
    description: product.description?.slice(0, 150),
  };
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const relatedProducts = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      categoryId: product.categoryId,
      id: { not: product.id },
    },
    take: 4,
    include: productListInclude,
  });

  const images = normalizeProductImages(product.images);

  const session = await getCustomerSession();
  let showDistributorPricing = false;
  if (session?.customerId) {
    const customer = await prisma.customer.findUnique({
      where: { id: session.customerId },
      select: { role: true, status: true },
    });
    showDistributorPricing =
      customer?.role === "DISTRIBUTOR" && customer?.status === "ACTIVE";
  }

  const productForActions = showDistributorPricing
    ? product
    : { ...product, distributorPriceTiers: undefined };

  return (
    <div className="container-app py-10">
      <nav className="text-sm text-stone-500 mb-6">
        <Link href="/" className="hover:text-brand-600">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/products" className="hover:text-brand-600">Products</Link>
        <span className="mx-2">/</span>
        <span className="text-stone-700">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <ProductImageCarousel images={images} alt={product.name} />

        <div className="flex flex-col gap-5">
          <div>
            <Link
              href={`/categories/${product.category.slug}`}
              className="text-xs font-semibold uppercase tracking-wide text-brand-500 hover:text-brand-700"
            >
              {product.category.name}
            </Link>
            <h1 className="font-display text-3xl font-bold text-stone-800 mt-1">
              {product.name}
            </h1>
          </div>

          {product.description && (
            <p className="text-stone-600 leading-relaxed">{product.description}</p>
          )}

          <ProductDetailActions
            product={productForActions}
            showDistributorPricing={showDistributorPricing}
          />

          <div className="border-t border-stone-200 pt-5 text-sm text-stone-500 space-y-1.5">
            <p>Cash on Delivery available</p>
            <p>Quality checked before dispatch</p>
            <p>No account required — USB-C, Lightning, and audio options</p>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display text-2xl font-bold text-stone-800 mb-6">
            You Might Also Like
          </h2>
          <ProductGrid products={toPlain(relatedProducts)} />
        </section>
      )}
    </div>
  );
}
