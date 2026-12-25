"use client";

import { APP_MODE } from "@/lib/env";
import { demoBackend } from "./demo/demo-backend";
import { firebaseBackend } from "./firebase/firebase-backend";
import { registerDefaultRepo } from "./runtime";
import type { Backend } from "./types";

/** Backend aktif (DEMO lokal atau Firebase), dipilih dari environment. */
export const backend: Backend = APP_MODE === "firebase" ? firebaseBackend : demoBackend;

registerDefaultRepo(backend.repo);

export const repo = backend.repo;
export const authAdapter = backend.auth;
export const storage = backend.storage;
