import type { Repository } from "./types";

let defaultRepo: Repository | null = null;
let overrideRepo: Repository | null = null;

export function registerDefaultRepo(repo: Repository): void {
  defaultRepo = repo;
}

export function setRepoOverride(repo: Repository | null): void {
  overrideRepo = repo;
}

export function isUsingRepoOverride(): boolean {
  return overrideRepo !== null;
}

export function getRepo(): Repository {
  if (overrideRepo) return overrideRepo;
  if (defaultRepo) return defaultRepo;
  throw new Error("Repository belum diinisialisasi.");
}
