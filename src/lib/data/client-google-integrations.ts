/** Connection statuses visible to client portal users (OAuth done, metrics may still be pending). */
export const CLIENT_GOOGLE_CONNECTION_STATUSES = ["active", "pending_property"] as const;

export function isGoogleConnectionReadyForMetrics(status: string): boolean {
  return status === "active";
}

export function pickPreferredGoogleConnection<T extends { status: string; connected_at: string | null }>(
  rows: T[],
): T | null {
  if (!rows.length) return null;

  const rank = (status: string) => {
    if (status === "active") return 0;
    if (status === "pending_property") return 1;
    return 9;
  };

  return [...rows].sort((a, b) => {
    const byStatus = rank(a.status) - rank(b.status);
    if (byStatus !== 0) return byStatus;
    const aTime = a.connected_at ? Date.parse(a.connected_at) : 0;
    const bTime = b.connected_at ? Date.parse(b.connected_at) : 0;
    return bTime - aTime;
  })[0]!;
}