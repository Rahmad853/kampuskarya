/**
 * Domain types KampusKarya.
 * Semua dokumen memakai `id`, `createdAt`, `updatedAt` (ISO 8601 string)
 * agar identik antara mode DEMO (localStorage) dan mode Firebase (Firestore).
 */

export type ISODate = string;

export type Role = "umkm" | "student" | "admin";
export type Actor = Role | "system";
export type UserStatus = "active" | "suspended";

export interface BaseDoc {
  id: string;
  createdAt: ISODate;
  updatedAt: ISODate;
  /** true untuk data contoh (mode DEMO / seed demo). */
  isDemo?: boolean;
}

export interface Attachment {
  id?: string;
  name: string;
  url: string;
  contentType?: string;
  size?: number;
  visibility?: "public" | "private";
}

export interface PrivateFileMetadata {
  id: string;
  purpose: "student_ktm" | "order_brief_reference" | "order_payment_proof" | "order_deliverable" | "order_revision";
  visibility: "private";
  storageProvider: "vercel_blob_private";
  blobPathname: string;
  ownerId: string;
  ownerRole: Role;
  orderId: string | null;
  originalName: string;
  contentType: string;
  size: number;
  sha256: string;
  createdAt: ISODate;
}

/* ---------- users ---------- */
export interface AppUser extends BaseDoc {
  email: string;
  displayName: string;
  role: Role;
  status: UserStatus;
  photoURL?: string | null;
  /** Kartu Tanda Mahasiswa (privat, hanya pemilik & admin). Khusus role student. */
  studentCardUrl?: string | null;
}

/* ---------- student_profiles (id == uid) ---------- */
export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export interface StudentProfile extends BaseDoc {
  userId: string;
  fullName: string;
  university: string;
  faculty?: string;
  major: string;
  semester?: number | null;
  city: string;
  province?: string;
  bio: string;
  skills: string[];
  photoURL?: string | null;
  verificationStatus: VerificationStatus;
  verificationNote?: string | null;
  verificationRequestedAt?: ISODate | null;
  verifiedAt?: ISODate | null;
  verifiedBy?: string | null;
}

/* ---------- umkm_profiles (id == uid) ---------- */
export interface UmkmProfile extends BaseDoc {
  userId: string;
  businessName: string;
  ownerName: string;
  businessType: string;
  description: string;
  address: string;
  city: string;
  province?: string;
  phone: string;
  logoUrl?: string | null;
}

/* ---------- categories ---------- */
export interface Category extends BaseDoc {
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  sortOrder: number;
}

/* ---------- services ---------- */
export type PackageTier = "basic" | "standard" | "premium";
export type ServiceStatus = "active" | "inactive" | "suspended";

export interface ServicePackage {
  id: string;
  tier: PackageTier;
  name: string;
  description: string;
  price: number;
  durationDays: number;
  /** Batas revisi. Selalu bilangan bulat terbatas (0–5), tidak ada revisi tanpa batas. */
  revisions: number;
  /** Persentase DP simulasi dari harga paket (30–100). */
  dpPercent: number;
  features: string[];
}

export interface Service extends BaseDoc {
  studentId: string;
  categoryId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  galleryUrls: string[];
  packages: ServicePackage[];
  tags: string[];
  status: ServiceStatus;
  moderationNote?: string | null;
}

/* ---------- portfolios ---------- */
export interface Portfolio extends BaseDoc {
  studentId: string;
  categoryId: string;
  title: string;
  description: string;
  imageUrls: string[];
  projectYear?: number | null;
}

/* ---------- orders ---------- */
export type OrderStatus =
  | "pending_acceptance"
  | "accepted"
  | "rejected"
  | "waiting_dp_proof"
  | "payment_verification"
  | "in_progress"
  | "submitted_for_review"
  | "revision_requested"
  | "completed"
  | "cancelled";

export type PaymentStatus = "none" | "pending" | "approved" | "rejected";

export interface Order extends BaseDoc {
  code: string;
  umkmId: string;
  studentId: string;
  serviceId: string;
  categoryId: string;
  /** Snapshot saat pemesanan, agar riwayat tetap utuh walau layanan diubah. */
  serviceTitle: string;
  studentName: string;
  umkmName: string;
  packageSnapshot: ServicePackage;
  totalPrice: number;
  dpPercent: number;
  dpAmount: number;
  revisionLimit: number;
  revisionsUsed: number;
  deadline: ISODate;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  deliverableCount: number;
  reviewed: boolean;
  lastStatusNote?: string | null;
  acceptedAt?: ISODate | null;
  startedAt?: ISODate | null;
  completedAt?: ISODate | null;
  cancelledAt?: ISODate | null;
}

/* ---------- order_briefs (id == orderId) ---------- */
export interface OrderBrief extends BaseDoc {
  orderId: string;
  umkmId: string;
  studentId: string;
  title: string;
  serviceType: string;
  description: string;
  goal: string;
  references: Attachment[];
  referenceLinks: string[];
  outputFormat: string;
  requiredText: string;
  colorConcept: string;
  deadline: ISODate;
  packageName: string;
  revisionLimit: number;
  notes: string;
}

/* ---------- order_status_history ---------- */
export interface OrderStatusHistory extends BaseDoc {
  orderId: string;
  umkmId: string;
  studentId: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  changedBy: string;
  changedByRole: Actor;
  changedByName: string;
  note: string;
}

/* ---------- payment_simulations ---------- */
export type PaymentMethod = "simulasi_transfer_bank" | "simulasi_ewallet";
export type PaymentSimulationStatus = "pending" | "approved" | "rejected";

export interface PaymentSimulation extends BaseDoc {
  orderId: string;
  orderCode: string;
  umkmId: string;
  studentId: string;
  amount: number;
  totalPrice: number;
  dpPercent: number;
  method: PaymentMethod;
  senderName: string;
  proof: Attachment;
  status: PaymentSimulationStatus;
  /** Penanda eksplisit: bukan transaksi uang sungguhan. */
  isSimulation: true;
  reviewedBy?: string | null;
  reviewedByName?: string | null;
  reviewedAt?: ISODate | null;
  reviewNote?: string | null;
}

/* ---------- deliverables ---------- */
export interface Deliverable extends BaseDoc {
  orderId: string;
  umkmId: string;
  studentId: string;
  version: number;
  files: Attachment[];
  note: string;
}

/* ---------- revisions ---------- */
export type RevisionStatus = "open" | "resolved";

export interface Revision extends BaseDoc {
  orderId: string;
  umkmId: string;
  studentId: string;
  revisionNumber: number;
  note: string;
  attachments: Attachment[];
  status: RevisionStatus;
  resolvedDeliverableId?: string | null;
  resolvedAt?: ISODate | null;
}

/* ---------- reviews (id == orderId) ---------- */
export type ReviewStatus = "published" | "hidden";

export interface Review extends BaseDoc {
  orderId: string;
  serviceId: string;
  studentId: string;
  umkmId: string;
  reviewerName: string;
  serviceTitle: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  moderatedBy?: string | null;
  moderationNote?: string | null;
}

/* ---------- notifications ---------- */
export interface AppNotification extends BaseDoc {
  userId: string;
  title: string;
  message: string;
  link?: string | null;
  read: boolean;
  createdBy: string;
}

/* ---------- admin_logs ---------- */
export interface AdminLog extends BaseDoc {
  adminId: string;
  adminName: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
}

/* ---------- derived / view models ---------- */
export interface RatingSummary {
  average: number;
  count: number;
}

export interface ServiceListing {
  service: Service;
  student: StudentProfile | null;
  category: Category | null;
  rating: RatingSummary;
  startingPrice: number;
}
