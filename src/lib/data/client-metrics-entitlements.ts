import { FEATURE_SLUGS, SERVICE_SLUGS } from "@/config/services/catalog";
import { hasFeature } from "@/lib/services/entitlements";
import type { ClientSubscription, SubscriptionEntitlement } from "@/types/platform";

const ACTIVE_SUBSCRIPTION_STATUSES = new Set([
  "trialing",
  "active",
  "past_due",
]);

function isActiveSubscription(subscription: ClientSubscription): boolean {
  return ACTIVE_SUBSCRIPTION_STATUSES.has(subscription.status);
}

export function clientHasAnalyticsService(
  subscriptions: ClientSubscription[],
): boolean {
  return subscriptions.some(
    (subscription) =>
      isActiveSubscription(subscription) &&
      subscription.service?.slug === SERVICE_SLUGS.ANALYTICS,
  );
}

export function clientHasSeoService(subscriptions: ClientSubscription[]): boolean {
  return subscriptions.some(
    (subscription) =>
      isActiveSubscription(subscription) &&
      subscription.service?.slug === SERVICE_SLUGS.SEO,
  );
}

export function isAnalyticsIncluded(
  subscriptions: ClientSubscription[],
  entitlements: SubscriptionEntitlement[],
): boolean {
  return (
    hasFeature(entitlements, FEATURE_SLUGS.ANALYTICS_ACCESS) ||
    clientHasAnalyticsService(subscriptions)
  );
}

export function isSeoIncluded(
  subscriptions: ClientSubscription[],
  entitlements: SubscriptionEntitlement[],
): boolean {
  return (
    hasFeature(entitlements, FEATURE_SLUGS.SEO_ACCESS) ||
    hasFeature(entitlements, FEATURE_SLUGS.BASIC_SEO) ||
    hasFeature(entitlements, FEATURE_SLUGS.ADVANCED_SEO) ||
    clientHasSeoService(subscriptions)
  );
}