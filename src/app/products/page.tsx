import type { Metadata } from "next";
import { connection } from "next/server";
import { PackageOpen } from "lucide-react";
import { ProductsList } from "@/src/features/listing/components/list";
import {
  getPublicProductListings,
  type PublicProductListing,
} from "@/src/features/listing/actions";

export const metadata: Metadata = {
  title: "Products | Marketplace",
  description: "Browse active product listings from marketplace stores.",
};

export default async function ProductsPage() {
  await connection();

  let products: PublicProductListing[];

  try {
    products = await getPublicProductListings();
  } catch (error) {
    console.error("Failed to load public product listings", error);
    return (
      <section className="catalog-page" aria-labelledby="products-title">
        <header className="catalog-heading">
          <p className="catalog-eyebrow">Marketplace collection</p>
          <h1 id="products-title">Products</h1>
        </header>
        <div className="catalog-state catalog-state-error" role="alert">
          <h2>Products could not be loaded</h2>
          <p>Please try again in a moment.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="catalog-page" aria-labelledby="products-title">
      <header className="catalog-heading">
        <p className="catalog-eyebrow">Marketplace collection</p>
        <h1 id="products-title">Products</h1>
        <p>Discover active offers from stores across the marketplace.</p>
      </header>

      {products.length === 0 ? (
        <div className="catalog-state">
          <PackageOpen aria-hidden="true" />
          <h2>No products available yet</h2>
          <p>Active listings will appear here when stores add their offers.</p>
        </div>
      ) : (
        <ProductsList products={products} />
      )}
    </section>
  );
}