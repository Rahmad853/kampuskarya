export const COLLECTIONS = {
  users: "users",
  studentProfiles: "student_profiles",
  umkmProfiles: "umkm_profiles",
  categories: "categories",
  services: "services",
  portfolios: "portfolios",
  orders: "orders",
  orderBriefs: "order_briefs",
  orderStatusHistory: "order_status_history",
  paymentSimulations: "payment_simulations",
  deliverables: "deliverables",
  revisions: "revisions",
  reviews: "reviews",
  notifications: "notifications",
  adminLogs: "admin_logs",
  commissionRules: "commission_rules",
  commissionRuleHistories: "commission_rule_histories",
  commissionEntries: "commission_entries",
  commissionAdjustments: "commission_adjustments",
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

export const ALL_COLLECTIONS = Object.values(COLLECTIONS) as CollectionName[];
