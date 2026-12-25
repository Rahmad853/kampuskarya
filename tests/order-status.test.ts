import test from "node:test";
import assert from "node:assert/strict";
import {
  ALL_ORDER_STATUSES,
  assertTransition,
  canTransition,
  isTerminal,
  TERMINAL_STATUSES,
  TransitionError,
} from "../src/lib/order-status";

test("transisi status pesanan yang sah diterima sesuai aktor", () => {
  assert.equal(canTransition("pending_acceptance", "accepted", "student"), true);
  assert.equal(canTransition("pending_acceptance", "rejected", "student"), true);
  assert.equal(canTransition("pending_acceptance", "cancelled", "umkm"), true);
  assert.equal(canTransition("pending_acceptance", "cancelled", "admin"), true);
  assert.equal(canTransition("accepted", "waiting_dp_proof", "system"), true);
  assert.equal(canTransition("waiting_dp_proof", "payment_verification", "umkm"), true);
  assert.equal(canTransition("payment_verification", "in_progress", "admin"), true);
  assert.equal(canTransition("payment_verification", "waiting_dp_proof", "admin"), true);
  assert.equal(canTransition("in_progress", "submitted_for_review", "student"), true);
  assert.equal(canTransition("submitted_for_review", "revision_requested", "umkm"), true);
  assert.equal(canTransition("submitted_for_review", "completed", "umkm"), true);
  assert.equal(canTransition("revision_requested", "submitted_for_review", "student"), true);
});

test("aktor tidak sah tidak boleh melakukan transisi status", () => {
  assert.equal(canTransition("pending_acceptance", "accepted", "umkm"), false);
  assert.equal(canTransition("payment_verification", "in_progress", "student"), false);
  assert.equal(canTransition("payment_verification", "in_progress", "umkm"), false);
  assert.equal(canTransition("in_progress", "completed", "student"), false);
  assert.equal(canTransition("submitted_for_review", "completed", "student"), false);
  assert.equal(canTransition("waiting_dp_proof", "in_progress", "umkm"), false);
  assert.throws(() => assertTransition("pending_acceptance", "completed", "umkm"), TransitionError);
});

test("status terminal tidak dapat berpindah ke status mana pun", () => {
  for (const terminal of TERMINAL_STATUSES) {
    assert.equal(isTerminal(terminal), true);
    for (const target of ALL_ORDER_STATUSES) {
      for (const actor of ["umkm", "student", "admin", "system"] as const) {
        assert.equal(canTransition(terminal, target, actor), false);
      }
    }
  }
});
