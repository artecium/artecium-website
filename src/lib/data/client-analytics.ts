import {
  type DataFetchResult,
  fromQueryResult,
  skippedFetchResult,
} from "@/lib/data/supabase-query";
import {
  CLIENT_GOOGLE_CONNECTION_STATUSES,
  isGoogleConnectionReadyForMetrics,
  pickPreferredGoogleConnection,
} from "@/lib/data/client-google-integrations";
import { createClient } from "@/lib/supabase/server";

export interface ClientAnalyticsConnection {
  id: string;
  property_id: string | null;
  display_name: string | null;
  status: string;
  connected_at: string | null;
  last_sync_at: string | null;
}

export interface ClientAnalyticsMetricRow {
  id: string;
  metric_date: string;
  users: number | null;
  sessions: number | null;
  page_views: number | null;
  conversions: number | null;
  payload: unknown | null;
}

export interface ClientAnalyticsOverview {
  connection: ClientAnalyticsConnection | null;
  metrics: ClientAnalyticsMetricRow[];
}

export async function getClientAnalyticsOverview(
  companyIds: string[],
): Promise<DataFetchResult<ClientAnalyticsOverview>> {
  const empty: ClientAnalyticsOverview = { connection: null, metrics: [] };

  if (!companyIds.length) {
    return skippedFetchResult(empty, "getClientAnalyticsOverview requires companyIds");
  }

  const supabase = await createClient();

  const { data: connectionRows, error: connectionError } = await supabase
    .from("analytics_connections")
    .select("id, property_id, display_name, status, connected_at, last_sync_at")
    .in("company_id", companyIds)
    .in("status", [...CLIENT_GOOGLE_CONNECTION_STATUSES])
    .order("connected_at", { ascending: false })
    .limit(5);

  const connection = pickPreferredGoogleConnection(connectionRows ?? []);

  if (connectionError) {
    return fromQueryResult(
      "client-analytics.getClientAnalyticsOverview.connection",
      empty,
      connectionError,
      empty,
    );
  }

  if (!connection) {
    return fromQueryResult(
      "client-analytics.getClientAnalyticsOverview",
      empty,
      null,
      empty,
    );
  }

  if (!isGoogleConnectionReadyForMetrics(connection.status)) {
    return fromQueryResult(
      "client-analytics.getClientAnalyticsOverview",
      {
        connection: {
          id: connection.id as string,
          property_id: (connection.property_id as string | null) ?? null,
          display_name: (connection.display_name as string | null) ?? null,
          status: connection.status as string,
          connected_at: (connection.connected_at as string | null) ?? null,
          last_sync_at: (connection.last_sync_at as string | null) ?? null,
        },
        metrics: [],
      },
      null,
      empty,
    );
  }

  const { data: metrics, error: metricsError } = await supabase
    .from("analytics_data")
    .select("id, metric_date, users, sessions, page_views, conversions, payload")
    .eq("connection_id", connection.id)
    .order("metric_date", { ascending: true });

  if (metricsError) {
    return fromQueryResult(
      "client-analytics.getClientAnalyticsOverview.metrics",
      empty,
      metricsError,
      empty,
    );
  }

  return fromQueryResult(
    "client-analytics.getClientAnalyticsOverview",
    {
      connection: {
        id: connection.id as string,
        property_id: (connection.property_id as string | null) ?? null,
        display_name: (connection.display_name as string | null) ?? null,
        status: connection.status as string,
        connected_at: (connection.connected_at as string | null) ?? null,
        last_sync_at: (connection.last_sync_at as string | null) ?? null,
      },
      metrics: (metrics ?? []).map((row) => ({
        id: row.id as string,
        metric_date: row.metric_date as string,
        users: row.users !== null ? Number(row.users) : null,
        sessions: row.sessions !== null ? Number(row.sessions) : null,
        page_views: row.page_views !== null ? Number(row.page_views) : null,
        conversions: row.conversions !== null ? Number(row.conversions) : null,
        payload: (row.payload as unknown) ?? null,
      })),
    },
    null,
    empty,
  );
}
