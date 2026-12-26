/**
 * Membandingkan `firestore.rules` yang AKTIF di produksi (Firebase Rules API — read-only)
 * dengan `firestore.rules` pada branch `main` dan working tree repository saat ini.
 *
 * Penggunaan:
 *   npx tsx scripts/compare-live-rules.ts
 */
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";

function normalizeNewlines(s: string): string {
  return s.replace(/\r\n/g, "\n").trimEnd();
}

function sha256(s: string): string {
  return createHash("sha256").update(s, "utf8").digest("hex");
}

function resolveServiceAccount(): { projectId: string; sa: Record<string, string> } {
  const cwd = process.cwd();
  const envPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  const candidate =
    envPath && fs.existsSync(envPath)
      ? envPath
      : fs
          .readdirSync(cwd)
          .filter((f) => f.includes("firebase-adminsdk") && f.endsWith(".json"))
          .map((f) => path.join(cwd, f))[0];

  if (!candidate) throw new Error("Service account JSON lokal tidak ditemukan.");
  const sa = JSON.parse(fs.readFileSync(candidate, "utf8")) as Record<string, string>;
  return { projectId: sa.project_id, sa };
}

function computeLineDiff(labelA: string, textA: string, labelB: string, textB: string): string[] {
  const a = textA.split("\n");
  const b = textB.split("\n");
  const setA = new Set(a);
  const setB = new Set(b);
  const diffs: string[] = [];
  a.forEach((line, i) => {
    if (!setB.has(line) && line.trim()) diffs.push(`- [${labelA} L${i + 1}] ${line}`);
  });
  b.forEach((line, i) => {
    if (!setA.has(line) && line.trim()) diffs.push(`+ [${labelB} L${i + 1}] ${line}`);
  });
  return diffs;
}

async function main() {
  const { projectId, sa } = resolveServiceAccount();
  const credential = cert(sa);
  const app = getApps()[0] ?? initializeApp({ credential, projectId });
  void app;

  const tokenResult = await credential.getAccessToken();
  const headers = { Authorization: `Bearer ${tokenResult.access_token}` };

  const relRes = await fetch(
    `https://firebaserules.googleapis.com/v1/projects/${projectId}/releases/cloud.firestore`,
    { headers },
  );
  if (!relRes.ok) {
    throw new Error(`Gagal membaca release Firebase Rules (HTTP ${relRes.status}): ${await relRes.text()}`);
  }
  const release = (await relRes.json()) as {
    name: string;
    rulesetName: string;
    updateTime?: string;
    createTime?: string;
  };

  const rsRes = await fetch(`https://firebaserules.googleapis.com/v1/${release.rulesetName}`, { headers });
  if (!rsRes.ok) {
    throw new Error(`Gagal membaca isi ruleset ${release.rulesetName} (HTTP ${rsRes.status})`);
  }
  const ruleset = (await rsRes.json()) as {
    name: string;
    createTime?: string;
    source?: { files?: Array<{ name: string; content: string }> };
  };

  const liveRaw = ruleset.source?.files?.[0]?.content ?? "";
  const liveNorm = normalizeNewlines(liveRaw);

  const mainRaw = execSync("git show main:firestore.rules", { encoding: "utf8" });
  const mainNorm = normalizeNewlines(mainRaw);

  const workingRaw = fs.readFileSync(path.resolve("firestore.rules"), "utf8");
  const workingNorm = normalizeNewlines(workingRaw);

  const liveHash = sha256(liveNorm);
  const mainHash = sha256(mainNorm);
  const workingHash = sha256(workingNorm);

  console.log(
    JSON.stringify(
      {
        projectId,
        releaseName: release.name,
        activeRulesetName: release.rulesetName,
        releaseUpdateTime: release.updateTime ?? null,
        rulesetCreateTime: ruleset.createTime ?? null,
        lineCounts: {
          liveProduction: liveNorm.split("\n").length,
          repoMain: mainNorm.split("\n").length,
          currentBranchWorkingTree: workingNorm.split("\n").length,
        },
        hashes: {
          liveProduction: liveHash,
          repoMain: mainHash,
          currentBranchWorkingTree: workingHash,
        },
        liveMatchesRepoMain: liveHash === mainHash,
        liveMatchesCurrentBranch: liveHash === workingHash,
        diffLiveVsMain: liveHash === mainHash ? [] : computeLineDiff("live", liveNorm, "main", mainNorm),
        diffLiveVsCurrentBranch:
          liveHash === workingHash ? [] : computeLineDiff("live", liveNorm, "branch", workingNorm),
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error("COMPARE_RULES_FAILED:", err instanceof Error ? err.message : err);
  process.exit(1);
});
