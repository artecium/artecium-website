/**
 * Client SEO entitlements + portal nav separation (Booking group).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  isAnalyticsIncluded,
  isSeoIncluded,
} from "../src/lib/data/client-metrics-entitlements.ts";
import {
  CLIENT_GOOGLE_CONNECTION_STATUSES,
  isGoogleConnectionReadyForMetrics,
  pickPreferredGoogleConnection,
} from "../src/lib/data/client-google-integrations.ts";
const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

let passed = 0;
let failed = 0;

function pass(name) {
  passed += 1;
  console.log(`PASS  ${name}`);
}

function fail(name, detail) {
  failed += 1;
  console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
}

const maintenanceEntitlements = [
  {
    feature_id: "f1",
    feature_slug: "basic_seo",
    feature_name: "Basic SEO",
    value_type: "boolean",
    is_enabled: true,
    limit_value: null,
    limit_unit: null,
    source: "plan",
  },
];

if (isSeoIncluded([], maintenanceEntitlements)) {
  pass("isSeoIncluded — basic_seo from maintenance plan");
} else {
  fail("isSeoIncluded — basic_seo from maintenance plan");
}

if (!isSeoIncluded([], [])) {
  pass("isSeoIncluded — no entitlements");
} else {
  fail("isSeoIncluded — no entitlements");
}

if (
  isAnalyticsIncluded(
    [],
    [
      {
        feature_id: "f2",
        feature_slug: "analytics_access",
        feature_name: "Analytics",
        value_type: "boolean",
        is_enabled: true,
        limit_value: null,
        limit_unit: null,
        source: "override",
      },
    ],
  )
) {
  pass("isAnalyticsIncluded — analytics_access entitlement");
} else {
  fail("isAnalyticsIncluded — analytics_access entitlement");
}

if (CLIENT_GOOGLE_CONNECTION_STATUSES.includes("pending_property")) {
  pass("CLIENT_GOOGLE_CONNECTION_STATUSES includes pending_property");
} else {
  fail("CLIENT_GOOGLE_CONNECTION_STATUSES includes pending_property");
}

if (!isGoogleConnectionReadyForMetrics("pending_property")) {
  pass("isGoogleConnectionReadyForMetrics — pending is not ready");
} else {
  fail("isGoogleConnectionReadyForMetrics — pending is not ready");
}

if (isGoogleConnectionReadyForMetrics("active")) {
  pass("isGoogleConnectionReadyForMetrics — active is ready");
} else {
  fail("isGoogleConnectionReadyForMetrics — active is ready");
}

const picked = pickPreferredGoogleConnection([
  { status: "pending_property", connected_at: "2026-01-02T00:00:00Z" },
  { status: "active", connected_at: "2026-01-01T00:00:00Z" },
]);
if (picked?.status === "active") {
  pass("pickPreferredGoogleConnection — prefers active");
} else {
  fail("pickPreferredGoogleConnection — prefers active", picked?.status);
}

const platformNav = readFileSync(join(root, "src/config/navigation/platform.ts"), "utf8");
if (
  platformNav.includes('def.id !== "booking"') &&
  platformNav.includes("options.includeBooking === true")
) {
  pass("platform nav — booking group gated by includeBooking");
} else {
  fail("platform nav — booking group gated by includeBooking");
}

const clientLayout = readFileSync(join(root, "src/app/client/layout.tsx"), "utf8");
if (clientLayout.includes("includeBooking: false")) {
  pass("client layout — includeBooking false");
} else {
  fail("client layout — includeBooking false");
}

if (!clientLayout.includes("hasBookingPortal === true")) {
  pass("client layout — no hasBookingPortal nav gate");
} else {
  fail("client layout — no hasBookingPortal nav gate");
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);