import { getRepo } from "@/data/runtime";
import { apiRequest, shouldUseServerApi } from "@/lib/api-client";
import { COLLECTIONS } from "@/lib/collections";
import { resolveOrderCommission } from "@/lib/commission";
import { ACTIVE_WORK_STATUSES } from "@/lib/order-status";
import { nowISO, sortByDateDesc, sum } from "@/lib/utils";
import { categorySchema, validate } from "@/lib/validators";
import type {
  AdminLog,
  AppUser,
  Category,
  Order,
  PaymentSimulation,
  Review,
  ReviewStatus,
  Service,
  ServiceStatus,
  StudentProfile,
  UserStatus,
} from "@/types";
import { assertRole, makeAdminLog, makeNotification } from "./helpers";

export interface AdminDashboardStats {
  totalUsers: number;
  totalUmkm: number;
  totalStudents: number;
  verifiedStudents: number;
  pendingVerifications: number;
  activeServices: number;
  totalOrders: number;
  activeWorkOrders: number;
  completedOrders: number;
  pendingPayments: number;
  approvedDpTotal: number;
  completedOrderVolume: number;
  commissionEstimatedTotal: number;
  commissionEarnedNetTotal: number;
  commissionRefundTotal: number;
}

export async function getAdminDashboardStats(actor: AppUser): Promise<{
  stats: AdminDashboardStats;
  recentLogs: AdminLog[];
  orders: Order[];
  pendingPaymentsList: PaymentSimulation[];
  pendingStudentsList: StudentProfile[];
}> {
  assertRole(actor, ["admin"]);
  const r = getRepo();
  const [users, students, services, orders, payments, logs] = await Promise.all([
    r.list<AppUser>(COLLECTIONS.users),
    r.list<StudentProfile>(COLLECTIONS.studentProfiles),
    r.list<Service>(COLLECTIONS.services),
    r.list<Order>(COLLECTIONS.orders),
    r.list<PaymentSimulation>(COLLECTIONS.paymentSimulations),
    r.list<AdminLog>(COLLECTIONS.adminLogs),
  ]);

  const pendingPaymentsList = sortByDateDesc(payments.filter((p) => p.status === "pending"));
  const pendingStudentsList = sortByDateDesc(students.filter((s) => s.verificationStatus === "pending"));
  const completed = orders.filter((o) => o.status === "completed");
  const resolvedCommissions = orders.map((o) => resolveOrderCommission(o));
  const commissionEstimatedTotal = sum(
    resolvedCommissions.filter((c) => c.commissionStatus === "estimated").map((c) => c.baseCommissionAmount),
  );
  const commissionEarnedNetTotal = sum(
    resolvedCommissions.filter((c) => c.commissionStatus === "earned").map((c) => c.effectiveCommissionAmount),
  );
  const commissionRefundTotal = sum(resolvedCommissions.map((c) => c.adjustmentTotal));

  return {
    stats: {
      totalUsers: users.length,
      totalUmkm: users.filter((u) => u.role === "umkm").length,
      totalStudents: users.filter((u) => u.role === "student").length,
      verifiedStudents: students.filter((s) => s.verificationStatus === "verified").length,
      pendingVerifications: pendingStudentsList.length,
      activeServices: services.filter((s) => s.status === "active").length,
      totalOrders: orders.length,
      activeWorkOrders: orders.filter((o) => ACTIVE_WORK_STATUSES.includes(o.status)).length,
      completedOrders: completed.length,
      pendingPayments: pendingPaymentsList.length,
      approvedDpTotal: sum(payments.filter((p) => p.status === "approved").map((p) => p.amount)),
      completedOrderVolume: sum(completed.map((o) => o.totalPrice)),
      commissionEstimatedTotal,
      commissionEarnedNetTotal,
      commissionRefundTotal,
    },
    recentLogs: sortByDateDesc(logs).slice(0, 10),
    orders: sortByDateDesc(orders),
    pendingPaymentsList,
    pendingStudentsList,
  };
}

export async function listAllUsers(actor: AppUser): Promise<AppUser[]> {
  assertRole(actor, ["admin"]);
  return sortByDateDesc(await getRepo().list<AppUser>(COLLECTIONS.users));
}

export async function updateUserStatus(actor: AppUser, targetUid: string, status: UserStatus): Promise<void> {
  assertRole(actor, ["admin"]);
  if (targetUid === actor.id) throw new Error("Anda tidak dapat mengubah status akun sendiri.");
  const r = getRepo();
  const target = await r.get<AppUser>(COLLECTIONS.users, targetUid);
  if (!target) throw new Error("Pengguna tidak ditemukan.");

  const now = nowISO();
  const log = makeAdminLog(r, actor, {
    action: "update_user_status",
    targetType: "users",
    targetId: targetUid,
    details: `Mengubah status ${target.displayName} (${target.email}) menjadi ${status}.`,
  });

  await r.batch([
    { type: "update", col: COLLECTIONS.users, id: targetUid, data: { status, updatedAt: now } },
    { type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log },
  ]);
}

export interface StudentVerificationRow {
  profile: StudentProfile;
  user: AppUser | null;
}

export async function listStudentVerifications(actor: AppUser): Promise<StudentVerificationRow[]> {
  assertRole(actor, ["admin"]);
  const r = getRepo();
  const [profiles, users] = await Promise.all([
    r.list<StudentProfile>(COLLECTIONS.studentProfiles),
    r.list<AppUser>(COLLECTIONS.users, { where: [["role", "==", "student"]] }),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));
  return sortByDateDesc(profiles).map((profile) => ({
    profile,
    user: userMap.get(profile.id) ?? null,
  }));
}

export async function decideStudentVerification(
  actor: AppUser,
  studentId: string,
  decision: "verified" | "rejected",
  note: string,
): Promise<void> {
  assertRole(actor, ["admin"]);
  const cleanNote = note.trim();
  if (decision === "rejected" && cleanNote.length < 5) {
    throw new Error("Berikan alasan penolakan verifikasi minimal 5 karakter.");
  }

  if (shouldUseServerApi()) {
    await apiRequest(`/api/admin/students/${encodeURIComponent(studentId)}/verify`, {
      method: "POST",
      body: { decision, note: cleanNote },
    });
    return;
  }

  const r = getRepo();
  const profile = await r.get<StudentProfile>(COLLECTIONS.studentProfiles, studentId);
  if (!profile) throw new Error("Profil mahasiswa tidak ditemukan.");

  const now = nowISO();
  const finalNote = cleanNote || (decision === "verified" ? "Profil mahasiswa terverifikasi." : "Verifikasi ditolak.");

  const log = makeAdminLog(r, actor, {
    action: "verify_student",
    targetType: "student_profiles",
    targetId: studentId,
    details: `${decision === "verified" ? "Menyetujui" : "Menolak"} verifikasi ${profile.fullName}: ${finalNote}`,
  });

  const notif = makeNotification(r, {
    userId: studentId,
    title: decision === "verified" ? "Profil Mahasiswa Terverifikasi" : "Pengajuan Verifikasi Ditolak",
    message:
      decision === "verified"
        ? "Selamat! Profil mahasiswa Anda telah terverifikasi dan lencana verifikasi kini tampil di katalog."
        : `Pengajuan verifikasi ditolak: ${finalNote}. Anda dapat memperbarui data lalu mengajukan kembali.`,
    link: "/dashboard/mahasiswa/profil",
    createdBy: actor.id,
  });

  await r.batch([
    {
      type: "update",
      col: COLLECTIONS.studentProfiles,
      id: studentId,
      data: {
        verificationStatus: decision,
        verificationNote: finalNote,
        verifiedAt: decision === "verified" ? now : null,
        verifiedBy: decision === "verified" ? actor.id : null,
        updatedAt: now,
      },
    },
    { type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log },
    { type: "set", col: COLLECTIONS.notifications, id: notif.id, data: notif },
  ]);
}

export async function saveCategory(
  actor: AppUser,
  input: { id?: string; name: string; slug: string; description: string; sortOrder: number; isActive: boolean },
): Promise<Category> {
  assertRole(actor, ["admin"]);
  const v = validate(categorySchema, input);
  if (!v.ok) throw new Error(v.message);

  const r = getRepo();
  const now = nowISO();
  const id = input.id || r.newId(COLLECTIONS.categories);
  const existing = input.id ? await r.get<Category>(COLLECTIONS.categories, input.id) : null;

  const doc: Category = {
    id,
    name: v.data.name,
    slug: v.data.slug,
    description: v.data.description,
    sortOrder: v.data.sortOrder,
    isActive: v.data.isActive,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  const log = makeAdminLog(r, actor, {
    action: input.id ? "update_category" : "create_category",
    targetType: "categories",
    targetId: id,
    details: `${input.id ? "Memperbarui" : "Menambahkan"} kategori "${doc.name}".`,
  });

  await r.batch([
    { type: "set", col: COLLECTIONS.categories, id, data: doc },
    { type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log },
  ]);

  return doc;
}

export async function deleteCategory(actor: AppUser, categoryId: string): Promise<void> {
  assertRole(actor, ["admin"]);
  const r = getRepo();
  const services = await r.list<Service>(COLLECTIONS.services, { where: [["categoryId", "==", categoryId]] });
  if (services.length > 0) {
    throw new Error("Kategori masih digunakan oleh layanan aktif/terdaftar. Nonaktifkan saja sebagai gantinya.");
  }
  const cat = await r.get<Category>(COLLECTIONS.categories, categoryId);
  if (!cat) throw new Error("Kategori tidak ditemukan.");

  const log = makeAdminLog(r, actor, {
    action: "delete_category",
    targetType: "categories",
    targetId: categoryId,
    details: `Menghapus kategori "${cat.name}".`,
  });

  await r.batch([
    { type: "delete", col: COLLECTIONS.categories, id: categoryId },
    { type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log },
  ]);
}

export async function listAllServicesAdmin(actor: AppUser): Promise<
  Array<{ service: Service; student: StudentProfile | null; category: Category | null }>
> {
  assertRole(actor, ["admin"]);
  const r = getRepo();
  const [services, students, categories] = await Promise.all([
    r.list<Service>(COLLECTIONS.services),
    r.list<StudentProfile>(COLLECTIONS.studentProfiles),
    r.list<Category>(COLLECTIONS.categories),
  ]);
  const sMap = new Map(students.map((s) => [s.id, s]));
  const cMap = new Map(categories.map((c) => [c.id, c]));
  return sortByDateDesc(services).map((service) => ({
    service,
    student: sMap.get(service.studentId) ?? null,
    category: cMap.get(service.categoryId) ?? null,
  }));
}

export async function moderateService(
  actor: AppUser,
  serviceId: string,
  status: ServiceStatus,
  note: string,
): Promise<void> {
  assertRole(actor, ["admin"]);

  if (shouldUseServerApi()) {
    await apiRequest(`/api/admin/services/${encodeURIComponent(serviceId)}/moderate`, {
      method: "POST",
      body: { status, note: note.trim() },
    });
    return;
  }

  const r = getRepo();
  const svc = await r.get<Service>(COLLECTIONS.services, serviceId);
  if (!svc) throw new Error("Layanan tidak ditemukan.");

  const now = nowISO();
  const cleanNote = note.trim();
  const log = makeAdminLog(r, actor, {
    action: "moderate_service",
    targetType: "services",
    targetId: serviceId,
    details: `Mengubah status layanan "${svc.title}" menjadi ${status}${cleanNote ? `: ${cleanNote}` : ""}.`,
  });
  const notif = makeNotification(r, {
    userId: svc.studentId,
    title: status === "suspended" ? "Layanan Ditangguhkan Admin" : "Status Layanan Diperbarui",
    message: `Layanan "${svc.title}" diubah menjadi ${status}${cleanNote ? ` (${cleanNote})` : ""}.`,
    link: "/dashboard/mahasiswa/layanan",
    createdBy: actor.id,
  });

  await r.batch([
    {
      type: "update",
      col: COLLECTIONS.services,
      id: serviceId,
      data: { status, moderationNote: cleanNote || null, updatedAt: now },
    },
    { type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log },
    { type: "set", col: COLLECTIONS.notifications, id: notif.id, data: notif },
  ]);
}

export async function listAllReviewsAdmin(actor: AppUser): Promise<Review[]> {
  assertRole(actor, ["admin"]);
  return sortByDateDesc(await getRepo().list<Review>(COLLECTIONS.reviews));
}

export async function moderateReview(
  actor: AppUser,
  reviewId: string,
  status: ReviewStatus,
  note: string,
): Promise<void> {
  assertRole(actor, ["admin"]);
  const r = getRepo();
  const rev = await r.get<Review>(COLLECTIONS.reviews, reviewId);
  if (!rev) throw new Error("Ulasan tidak ditemukan.");

  const now = nowISO();
  const cleanNote = note.trim();
  const log = makeAdminLog(r, actor, {
    action: "moderate_review",
    targetType: "reviews",
    targetId: reviewId,
    details: `Mengubah status ulasan pesanan ${rev.orderId} menjadi ${status}${cleanNote ? `: ${cleanNote}` : ""}.`,
  });

  await r.batch([
    {
      type: "update",
      col: COLLECTIONS.reviews,
      id: reviewId,
      data: { status, moderatedBy: actor.id, moderationNote: cleanNote || null, updatedAt: now },
    },
    { type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log },
  ]);
}

export async function listAdminLogs(actor: AppUser): Promise<AdminLog[]> {
  assertRole(actor, ["admin"]);
  return sortByDateDesc(await getRepo().list<AdminLog>(COLLECTIONS.adminLogs));
}
