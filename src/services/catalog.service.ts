import { getRepo } from "@/data/runtime";
import { COLLECTIONS } from "@/lib/collections";
import { sortByDateDesc } from "@/lib/utils";
import type { Category, Portfolio, RatingSummary, Review, Service, ServiceListing, StudentProfile } from "@/types";
import { computeRatingMapByField, computeRatingSummary } from "./helpers";

export interface CatalogFilters {
  search?: string;
  categoryId?: string;
  province?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  verifiedOnly?: boolean;
  sortBy?: "newest" | "price_asc" | "price_desc";
}

export async function listCategories(activeOnly = true): Promise<Category[]> {
  const r = getRepo();
  const list = await r.list<Category>(COLLECTIONS.categories);
  return list
    .filter((c) => (!activeOnly ? true : c.isActive))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export async function listPublicServices(filters?: CatalogFilters): Promise<ServiceListing[]> {
  const r = getRepo();
  const [services, students, categories, reviews] = await Promise.all([
    r.list<Service>(COLLECTIONS.services, { where: [["status", "==", "active"]] }),
    r.list<StudentProfile>(COLLECTIONS.studentProfiles),
    r.list<Category>(COLLECTIONS.categories),
    r.list<Review>(COLLECTIONS.reviews, { where: [["status", "==", "published"]] }),
  ]);

  const studentMap = new Map(students.map((s) => [s.id, s]));
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const ratingMap = computeRatingMapByField(reviews, "serviceId");

  let listings: ServiceListing[] = services
    .filter((svc) => svc.packages.length > 0)
    .map((service) => {
      const startingPrice = Math.min(...service.packages.map((p) => p.price));
      return {
        service,
        student: studentMap.get(service.studentId) ?? null,
        category: catMap.get(service.categoryId) ?? null,
        rating: ratingMap[service.id] ?? { average: 0, count: 0 },
        startingPrice,
      };
    });

  if (filters?.categoryId && filters.categoryId !== "all") {
    listings = listings.filter((l) => l.service.categoryId === filters.categoryId);
  }
  if (filters?.province && filters.province !== "all") {
    listings = listings.filter((l) => l.student?.province === filters.province);
  }
  if (filters?.city?.trim()) {
    const cityQ = filters.city.trim().toLowerCase();
    listings = listings.filter((l) => (l.student?.city.toLowerCase().includes(cityQ) ?? false));
  }
  if (filters?.verifiedOnly) {
    listings = listings.filter((l) => l.student?.verificationStatus === "verified");
  }
  if (typeof filters?.minPrice === "number" && filters.minPrice > 0) {
    listings = listings.filter((l) => l.startingPrice >= filters.minPrice!);
  }
  if (typeof filters?.maxPrice === "number" && filters.maxPrice > 0) {
    listings = listings.filter((l) => l.startingPrice <= filters.maxPrice!);
  }
  if (filters?.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    listings = listings.filter(
      (l) =>
        l.service.title.toLowerCase().includes(q) ||
        l.service.description.toLowerCase().includes(q) ||
        l.service.tags.some((t) => t.toLowerCase().includes(q)) ||
        (l.student?.fullName.toLowerCase().includes(q) ?? false) ||
        (l.student?.university.toLowerCase().includes(q) ?? false) ||
        (l.student?.city.toLowerCase().includes(q) ?? false) ||
        (l.student?.province?.toLowerCase().includes(q) ?? false) ||
        (l.student?.skills.some((sk) => sk.toLowerCase().includes(q)) ?? false) ||
        (l.category?.name.toLowerCase().includes(q) ?? false),
    );
  }

  switch (filters?.sortBy) {
    case "price_asc":
      listings.sort((a, b) => a.startingPrice - b.startingPrice);
      break;
    case "price_desc":
      listings.sort((a, b) => b.startingPrice - a.startingPrice);
      break;
    default:
      listings.sort((a, b) => b.service.createdAt.localeCompare(a.service.createdAt));
      break;
  }

  return listings;
}

export interface ServiceDetailData {
  service: Service;
  student: StudentProfile | null;
  category: Category | null;
  reviews: Review[];
  rating: RatingSummary;
  studentRating: RatingSummary;
}

export async function getServiceDetail(serviceId: string): Promise<ServiceDetailData | null> {
  const r = getRepo();
  const service = await r.get<Service>(COLLECTIONS.services, serviceId);
  if (!service) return null;

  const [student, category, serviceReviews, studentReviews] = await Promise.all([
    r.get<StudentProfile>(COLLECTIONS.studentProfiles, service.studentId),
    r.get<Category>(COLLECTIONS.categories, service.categoryId),
    r.list<Review>(COLLECTIONS.reviews, {
      where: [
        ["serviceId", "==", serviceId],
        ["status", "==", "published"],
      ],
    }),
    r.list<Review>(COLLECTIONS.reviews, {
      where: [
        ["studentId", "==", service.studentId],
        ["status", "==", "published"],
      ],
    }),
  ]);

  const publishedServiceReviews = sortByDateDesc(serviceReviews.filter((rev) => rev.status === "published"));
  return {
    service,
    student,
    category,
    reviews: publishedServiceReviews,
    rating: computeRatingSummary(publishedServiceReviews),
    studentRating: computeRatingSummary(studentReviews),
  };
}

export interface StudentPublicDetail {
  profile: StudentProfile;
  portfolios: Portfolio[];
  services: ServiceListing[];
  reviews: Review[];
  rating: RatingSummary;
  categories: Category[];
}

export async function getStudentPublicDetail(studentId: string): Promise<StudentPublicDetail | null> {
  const r = getRepo();
  const profile = await r.get<StudentProfile>(COLLECTIONS.studentProfiles, studentId);
  if (!profile) return null;

  const [portfolios, services, reviews, categories] = await Promise.all([
    r.list<Portfolio>(COLLECTIONS.portfolios, { where: [["studentId", "==", studentId]] }),
    r.list<Service>(COLLECTIONS.services, {
      where: [
        ["studentId", "==", studentId],
        ["status", "==", "active"],
      ],
    }),
    r.list<Review>(COLLECTIONS.reviews, {
      where: [
        ["studentId", "==", studentId],
        ["status", "==", "published"],
      ],
    }),
    r.list<Category>(COLLECTIONS.categories),
  ]);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const ratingMap = computeRatingMapByField(reviews, "serviceId");
  const publishedReviews = sortByDateDesc(reviews.filter((rev) => rev.status === "published"));

  const activeListings: ServiceListing[] = sortByDateDesc(services.filter((s) => s.status === "active")).map((svc) => ({
    service: svc,
    student: profile,
    category: catMap.get(svc.categoryId) ?? null,
    rating: ratingMap[svc.id] ?? { average: 0, count: 0 },
    startingPrice: svc.packages.length > 0 ? Math.min(...svc.packages.map((p) => p.price)) : 0,
  }));

  return {
    profile,
    portfolios: sortByDateDesc(portfolios),
    services: activeListings,
    reviews: publishedReviews,
    rating: computeRatingSummary(publishedReviews),
    categories,
  };
}
