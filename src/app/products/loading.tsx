export default function ProductsLoading() {
  return (
    <section
      className="catalog-page"
      aria-labelledby="products-loading-title"
      aria-busy="true"
    >
      <header className="catalog-heading">
        <p className="catalog-eyebrow">Marketplace collection</p>
        <h1 id="products-loading-title">Products</h1>
      </header>
      <p className="sr-only" role="status">
        Loading products
      </p>
      <div className="product-grid product-grid-loading" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="product-card product-card-skeleton" key={index}>
            <div className="product-card-image" />
            <div className="product-card-skeleton-lines">
              <span />
              <span />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
