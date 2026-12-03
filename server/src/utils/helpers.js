/** Escape user text before embedding into a MongoDB RegExp. */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Format a CSV cell while neutralizing spreadsheet formula injection. */
export function csvCell(value) {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Build a shared Mongoose status + search filter for paginated admin lists. */
export function buildListFilter({ status, search }, searchFields) {
  const filter = {};
  if (status && status !== "all") {
    filter.status = new RegExp(`^${escapeRegex(status)}$`, "i");
  }
  if (search?.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = searchFields.map((field) => ({ [field]: regex }));
  }
  return filter;
}
