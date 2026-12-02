import {
  CLIENT_GOOGLE_CONNECTION_STATUSES,
  pickPreferredGoogleConnection,
} from "@/lib/data/client-google-integrations";
import { isPermissionDenied, logDataQueryError } from "@/lib/data/supabase-query";
import { createClient } from "@/lib/supabase/server";
import type { EmptyDataState } from "@/types/platform";

export async function getDatabaseReadyState(): Promise<EmptyDataState> {
  const supabase = await createClient();

  const { error } = await supabase.from("profiles").select("id").limit(1);

  if (error) {
    return {
      configured: false,
      message:
        "A base de dados ainda não está configurada. Execute a migration Supabase em supabase/migrations/001_initial_schema.sql.",
    };
  }

  return {
    configured: true,
    message: "",
  };
}

export async function getAnalyticsConnectionState(
  companyIds: string[] = [],
): Promise<EmptyDataState> {
  const db = await getDatabaseReadyState();
  if (!db.configured) return db;

  if (!companyIds.length) {
    return {
      configured: false,
      message: "Google Analytics connection status is unavailable without company context.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("analytics_connections")
    .select("id, status, company_id, connected_at")
    .in("company_id", companyIds)
    .in("status", [...CLIENT_GOOGLE_CONNECTION_STATUSES])
    .order("connected_at", { ascending: false })
    .limit(5);

  if (error) {
    logDataQueryError("platform-state.getAnalyticsConnectionState", error);
    return {
      configured: false,
      message: isPermissionDenied(error)
        ? "Não foi possível verificar o Google Analytics — acesso recusado."
        : "Não foi possível carregar o estado do Google Analytics.",
    };
  }

  const connection = pickPreferredGoogleConnection(data ?? []);
  if (!connection) {
    return {
      configured: false,
      message: "Google Analytics ainda não está ligado.",
    };
  }

  if (connection.status === "pending_property") {
    return {
      configured: true,
      message:
        "Conta Google autorizada — aguarda seleção da propriedade GA4 pela equipa Artecium.",
    };
  }

  return { configured: true, message: "" };
}

export async function getSeoConnectionState(
  companyIds: string[] = [],
): Promise<EmptyDataState> {
  const db = await getDatabaseReadyState();
  if (!db.configured) return db;

  if (!companyIds.length) {
    return {
      configured: false,
      message: "Google Search Console connection status is unavailable without company context.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("seo_connections")
    .select("id, status, company_id, connected_at")
    .in("company_id", companyIds)
    .in("status", [...CLIENT_GOOGLE_CONNECTION_STATUSES])
    .order("connected_at", { ascending: false })
    .limit(5);

  if (error) {
    logDataQueryError("platform-state.getSeoConnectionState", error);
    return {
      configured: false,
      message: isPermissionDenied(error)
        ? "Não foi possível verificar o Search Console — acesso recusado."
        : "Não foi possível carregar o estado do Search Console.",
    };
  }

  const connection = pickPreferredGoogleConnection(data ?? []);
  if (!connection) {
    return {
      configured: false,
      message: "Google Search Console ainda não está ligado.",
    };
  }

  if (connection.status === "pending_property") {
    return {
      configured: true,
      message:
        "Conta Google autorizada — aguarda seleção do site Search Console pela equipa Artecium.",
    };
  }

  return { configured: true, message: "" };
}
