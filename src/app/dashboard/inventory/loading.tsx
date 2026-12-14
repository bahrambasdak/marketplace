export default function InventoryLoading() {
  return (
    <section
      className="mx-auto w-full max-w-4xl space-y-6"
      aria-labelledby="inventory-loading-title"
      aria-busy="true"
    >
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Workspace
        </p>
        <h1
          id="inventory-loading-title"
          className="mt-2 text-3xl font-semibold tracking-tight"
        >
          Inventory
        </h1>
      </header>
      <p className="sr-only" role="status">
        Loading inventory
      </p>
      <div className="grid gap-4" aria-hidden="true">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            className="h-44 animate-pulse rounded-xl border bg-muted"
            key={index}
          />
        ))}
      </div>
    </section>
  );
}
