import { PackageOpen } from "lucide-react";
import type { PublicProductListing } from "@/src/features/listing/actions";

type ProductsListProps = {
  products: PublicProductListing[];
};

const rialFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "IRR",
  currencyDisplay: "code",
  maximumFractionDigits: 2,
});

export function ProductsList({ products }: ProductsListProps) {
  return (
    <div className="product-grid">
      {products.map((product) => (
        <article className="product-card" key={product.id}>
          <div className="product-card-image">
            {product.image ? (
              // Product images may come from any store-provided host.
              <img
                src={product.image.url}
                alt={product.image.altText?.trim() || product.title}
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            ) : (
              <PackageOpen aria-hidden="true" />
            )}
          </div>
          <div className="product-card-content">
            <p className="product-card-category">{product.categoryName}</p>
            <h2>{product.title}</h2>
            <p className="product-card-variant">{product.variantTitle}</p>
            <div className="product-card-meta">
              <p className="product-card-price">
                {rialFormatter.format(Number(product.price))}
              </p>
              <span
                className={
                  product.stock > 0
                    ? "product-card-stock"
                    : "product-card-stock product-card-stock-sold-out"
                }
              >
                {product.stock > 0 ? "In stock" : "Sold out"}
              </span>
            </div>
            <p className="product-card-store">{product.storeName}</p>
          </div>
        </article>
      ))}
    </div>
  );
}