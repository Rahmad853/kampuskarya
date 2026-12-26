import assert from "node:assert/strict";
import test from "node:test";
import {
  handleCancelOrder,
  handleCompleteOrder,
  handleCreateOrder,
  handleRejectOrder,
  type CommissionHandlerDeps,
  type CommissionServerStore,
} from "../src/lib/server/commission-handlers";
import { createMemoryRateLimiter } from "../src/lib/server/rate-limit";
import { isSafeAttachmentUrl, isValidEntityId } from "../src/lib/utils";
import { attachmentSchema, orderBriefSchema, validate } from "../src/lib/validators";

test("isSafeAttachmentUrl & attachmentSchema hanya mengizinkan https:// dan path internal aman (/api/files/, /demo/)", () => {
  // Diizinkan
  assert.equal(isSafeAttachmentUrl("https://cdn.example.com/file.png"), true);
  assert.equal(isSafeAttachmentUrl("/api/files/abc-123_XYZ"), true);
  assert.equal(isSafeAttachmentUrl("/demo/bukti-dp-simulasi.svg"), true);
  assert.equal(validate(attachmentSchema, { name: "ok.png", url: "/api/files/f1" }).ok, true);
  assert.equal(validate(attachmentSchema, { name: "ok.png", url: "https://example.com/a.png" }).ok, true);

  // Ditolak (XSS, downgrade HTTP, data URI, traversal, path internal acak)
  const dangerous = [
    "javascript:alert(1)",
    "JAVASCRIPT:alert(document.cookie)",
    "vbscript:msgbox(1)",
    "data:text/html,<script>alert(1)</script>",
    "data:image/svg+xml,<svg onload=alert(1)>",
    "http://insecure.example.com/a.png",
    "//evil.example.com/a.png",
    "/api/files/../../etc/passwd",
    "/dashboard/admin",
    "file:///etc/passwd",
  ];
  for (const url of dangerous) {
    assert.equal(isSafeAttachmentUrl(url), false, `Seharusnya ditolak: ${url}`);
    assert.equal(validate(attachmentSchema, { name: "x.png", url }).ok, false, `Schema harus menolak: ${url}`);
  }
});

test("orderBriefSchema menolak javascript: dan http:// pada references maupun referenceLinks", () => {
  const future = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
  const base = {
    title: "Poster Promo Produk",
    serviceType: "Desain Promosi",
    description: "Poster promosi minuman kopi untuk media sosial dan cetak A4.",
    goal: "Meningkatkan penjualan harian",
    outputFormat: "PNG & PDF",
    requiredText: "Diskon 20%",
    colorConcept: "Navy & putih",
    deadline: future,
    packageName: "Paket Dasar",
    revisionLimit: 1,
    notes: "",
  };

  assert.equal(
    validate(orderBriefSchema, {
      ...base,
      references: [{ name: "xss.pdf", url: "javascript:alert(1)" }],
      referenceLinks: [],
    }).ok,
    false,
  );
  assert.equal(
    validate(orderBriefSchema, {
      ...base,
      references: [],
      referenceLinks: ["http://insecure.example.com/ref"],
    }).ok,
    false,
  );
  assert.equal(
    validate(orderBriefSchema, {
      ...base,
      references: [{ name: "ref.png", url: "/api/files/ref-123" }],
      referenceLinks: ["https://example.com/ref"],
    }).ok,
    true,
  );
});

test("isValidEntityId & handler API menolak serviceId/orderId berbahaya dengan HTTP 400", async () => {
  assert.equal(isValidEntityId("svc-123_abc"), true);
  assert.equal(isValidEntityId("../orders/1"), false);
  assert.equal(isValidEntityId("a/b"), false);
  assert.equal(isValidEntityId("x"), false);

  const mockStore = {
    async getService() {
      throw new Error("Tidak boleh mencapai store bila ID tidak valid");
    },
    async completeOrderAtomic() {
      throw new Error("Tidak boleh mencapai store bila ID tidak valid");
    },
    async cancelOrderAtomic() {
      throw new Error("Tidak boleh mencapai store bila ID tidak valid");
    },
    async rejectOrderAtomic() {
      throw new Error("Tidak boleh mencapai store bila ID tidak valid");
    },
  } as unknown as CommissionServerStore;

  const makeDeps = (role: "umkm" | "student"): CommissionHandlerDeps => ({
    authenticate: async () => ({
      uid: `u-${role}`,
      email: `${role}@test.local`,
      role,
      status: "active",
      displayName: "Tester",
      emailVerified: true,
    }),
    getStore: () => mockStore,
    rateLimiter: createMemoryRateLimiter(),
    now: () => "2026-12-26T12:00:00.000Z",
    newId: () => "id-test-1",
  });

  // 1. Invalid serviceId pada POST /api/orders -> 400
  const rBadSvc = await handleCreateOrder(
    new Request("http://localhost/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId: "../admin/secret", packageId: "p1", brief: {} }),
    }),
    makeDeps("umkm"),
  );
  assert.equal(rBadSvc.status, 400);

  // 2. Invalid orderId pada complete / cancel / reject -> 400
  const rBadComplete = await handleCompleteOrder(
    new Request("http://localhost/api/orders/x/complete", { method: "POST", body: "{}" }),
    "bad/order/id",
    makeDeps("umkm"),
  );
  assert.equal(rBadComplete.status, 400);

  const rBadCancel = await handleCancelOrder(
    new Request("http://localhost/api/orders/x/cancel", { method: "POST", body: JSON.stringify({ reason: "alasan cukup panjang" }) }),
    "../traversal",
    makeDeps("umkm"),
  );
  assert.equal(rBadCancel.status, 400);

  const rBadReject = await handleRejectOrder(
    new Request("http://localhost/api/orders/x/reject", { method: "POST", body: JSON.stringify({ reason: "alasan cukup panjang" }) }),
    "a/b",
    makeDeps("student"),
  );
  assert.equal(rBadReject.status, 400);
});
