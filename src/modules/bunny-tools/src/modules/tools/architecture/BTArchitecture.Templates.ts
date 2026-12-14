// BTArchitecture.Templates.ts — 10 built-in architecture templates.

import type {
  BTArchitectureField,
  BTArchitectureTemplate,
} from "../../../types/BTTypes";

function field(label: string, guidance: string): BTArchitectureField {
  return {
    id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    label,
    guidance,
    hint: guidance.slice(0, 80),
    length: { preset: "medium" },
  };
}

export const BT_ARCHITECTURE_BUILTIN_TEMPLATES: BTArchitectureTemplate[] = [
  {
    id: "builtin-saas-mvp",
    name: "SaaS MVP",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    fields: [
      field("Context", "Users, core problem, and business constraints."),
      field("Components", "Web app, API, background jobs, and their responsibilities."),
      field("Data model", "Core entities, ownership, and storage choices."),
      field("Auth & security", "Authentication, authorization, tenant isolation, and data protection."),
      field("Billing & plans", "Subscription model, payment provider, and entitlement checks."),
      field("Deployment", "Hosting, environments, CI/CD, and observability."),
      field("MVP", "Smallest valuable slice to ship first."),
    ],
  },
  {
    id: "builtin-ecommerce",
    name: "E-commerce Storefront",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    fields: [
      field("Context", "Catalog size, target markets, and sales channels."),
      field("Storefront", "Catalog browsing, search, product pages, and cart/checkout."),
      field("Payments", "Payment providers, currencies, taxes, and refunds."),
      field("Inventory & fulfillment", "Stock synchronization, orders, shipping, and returns."),
      field("Data model", "Products, variants, orders, customers, and inventory."),
      field("Security & compliance", "PCI scope, fraud checks, privacy, and access control."),
      field("MVP", "First launch scope and phased roadmap."),
    ],
  },
  {
    id: "builtin-marketplace",
    name: "Two-sided Marketplace",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    fields: [
      field("Context", "Supply side, demand side, and trust assumptions."),
      field("Matching", "Discovery, search, ranking, and matching mechanics."),
      field("Transactions", "Orders, payments, escrow/payouts, fees, and disputes."),
      field("Trust & safety", "Verification, reviews, moderation, and fraud prevention."),
      field("Data model", "Users, listings, transactions, payouts, and reviews."),
      field("Cold-start plan", "How to bootstrap supply and demand."),
      field("MVP", "Minimal viable marketplace slice."),
    ],
  },
  {
    id: "builtin-mobile-app",
    name: "Mobile App",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    fields: [
      field("Context", "Platform, audience, and core job to be done."),
      field("Client architecture", "Navigation, state management, offline support, and device APIs."),
      field("Backend", "API layer, authentication, sync, and push notifications."),
      field("Data model", "Local storage, server entities, and sync conflict handling."),
      field("Release & analytics", "Store releases, crash reporting, experiments, and metrics."),
      field("MVP", "Core screens and first release scope."),
    ],
  },
  {
    id: "builtin-ai-product",
    name: "AI / ML Product",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    fields: [
      field("Context", "User problem, decision/automation goal, and constraints."),
      field("Model strategy", "Models, providers, prompting/fine-tuning, and fallbacks."),
      field("Data pipeline", "Ingestion, preprocessing, embeddings, evaluation sets, and retention."),
      field("Product API", "Request flow, streaming, rate limits, caching, and cost controls."),
      field("Evaluation & safety", "Quality metrics, guardrails, abuse handling, and human review."),
      field("Observability & cost", "Tracing, feedback loops, token/cost monitoring, and drift."),
      field("MVP", "Smallest trustworthy AI slice."),
    ],
  },
  {
    id: "builtin-data-platform",
    name: "Data & Analytics Platform",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    fields: [
      field("Context", "Data sources, consumers, latency, and governance needs."),
      field("Ingestion", "Batch/stream collectors, schemas, and data contracts."),
      field("Storage & modeling", "Warehouse/lake, layers, transformation strategy, and lineage."),
      field("Processing", "Orchestration, quality checks, and backfills."),
      field("Serving & BI", "Query layer, dashboards, semantic layer, and access control."),
      field("Operations", "Monitoring, cost management, schema evolution, and disaster recovery."),
      field("MVP", "First pipeline and decisions it unlocks."),
    ],
  },
  {
    id: "builtin-internal-tool",
    name: "Internal Tool / Admin",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    fields: [
      field("Context", "Internal users, workflows, and current pain points."),
      field("Core workflows", "Key screens, approvals, bulk actions, and audit needs."),
      field("Integrations", "Existing systems, identity provider, and data sources."),
      field("Permissions", "Roles, access boundaries, and audit logging."),
      field("Data model", "Entities, source of truth, and sync strategy."),
      field("MVP", "Highest-leverage manual workflow to eliminate first."),
    ],
  },
  {
    id: "builtin-realtime-collab",
    name: "Real-time Collaboration",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    fields: [
      field("Context", "Collaborators, shared objects, and concurrency expectations."),
      field("Realtime transport", "WebSockets/SSE, presence, rooms, and reconnection."),
      field("Conflict resolution", "CRDT/OT strategy, ordering, and offline editing."),
      field("Data model", "Documents, operations/log, snapshots, and permissions."),
      field("Notifications", "Mentions, activity feeds, email/push, and digests."),
      field("Scale & reliability", "Fan-out, persistence, horizontal scaling, and recovery."),
      field("MVP", "First collaborative workflow."),
    ],
  },
  {
    id: "builtin-api-platform",
    name: "API / Integration Platform",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    fields: [
      field("Context", "Consumers, use cases, SLA, and versioning needs."),
      field("API surface", "Resources, protocols (REST/GraphQL/webhooks), and contracts."),
      field("Authentication & quotas", "API keys/OAuth, scopes, rate limits, and billing."),
      field("Integration runtime", "Connectors, retries, idempotency, and event delivery."),
      field("Developer experience", "Docs, sandbox, SDKs, keys management, and status page."),
      field("Operations", "Monitoring, schema evolution, and incident handling."),
      field("MVP", "First endpoint/connector set."),
    ],
  },
  {
    id: "builtin-legacy-modernization",
    name: "Legacy Modernization",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    fields: [
      field("Context", "Existing system, business criticality, and pain points."),
      field("Current state", "Architecture, dependencies, data stores, and integration map."),
      field("Target architecture", "Modern components, boundaries, and migration pattern."),
      field("Migration strategy", "Strangler/parallel run, data migration, and cutover plan."),
      field("Risk & rollback", "Compatibility, dual writes, rollback, and testing."),
      field("Sequencing", "Phases, milestones, and success metrics."),
      field("MVP", "First slice to migrate safely."),
    ],
  },
];

export function btArchitectureBuiltinTemplate(
  id: string,
): BTArchitectureTemplate | undefined {
  return BT_ARCHITECTURE_BUILTIN_TEMPLATES.find((template) => template.id === id);
}
