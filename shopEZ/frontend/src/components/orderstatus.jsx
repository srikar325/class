import "./orderstatus.css";

export const STATUS_LABELS = {
  placed: "Placed",
  processing: "Processing",
  shipped: "Shipped",
  undelivered: "Delivery failed",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STEPS = ["placed", "processing", "shipped", "delivered"];

// A small coloured label, for example "Shipped"
export function StatusBadge({ status }) {
  const extra =
    status === "undelivered"
      ? { color: "#b45309", background: "#fef3c7" }
      : undefined;

  return (
    <span className={`status-badge status-${status}`} style={extra}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

// A row of four steps showing how far the order has come
export function OrderTracker({ status }) {
  if (status === "cancelled") {
    return (
      <p className="notice notice-error" style={{ marginBottom: "18px" }}>
        This order was cancelled.
      </p>
    );
  }

  if (status === "undelivered") {
    return (
      <p className="notice notice-error" style={{ marginBottom: "18px" }}>
        We could not deliver this order. Details are below.
      </p>
    );
  }

  const current = STEPS.indexOf(status);

  return (
    <ol className="tracker" aria-label="Order progress">
      {STEPS.map((step, index) => (
        <li
          key={step}
          className={index < current ? "done" : index === current ? "current" : ""}
        >
          <span className="tracker-dot">{index <= current ? "✓" : index + 1}</span>
          <span className="tracker-label">{STATUS_LABELS[step]}</span>
        </li>
      ))}
    </ol>
  );
}