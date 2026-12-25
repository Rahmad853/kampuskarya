import { getRepo } from "@/data/runtime";
import { COLLECTIONS } from "@/lib/collections";
import { nowISO, sortByDateDesc } from "@/lib/utils";
import type { AppNotification, AppUser } from "@/types";
import { assertActiveUser } from "./helpers";

export async function listNotifications(actor: AppUser): Promise<AppNotification[]> {
  assertActiveUser(actor);
  const items = await getRepo().list<AppNotification>(COLLECTIONS.notifications, {
    where: [["userId", "==", actor.id]],
  });
  return sortByDateDesc(items);
}

export async function markNotificationRead(actor: AppUser, id: string): Promise<void> {
  assertActiveUser(actor);
  const r = getRepo();
  const notif = await r.get<AppNotification>(COLLECTIONS.notifications, id);
  if (!notif || notif.userId !== actor.id) return;
  await r.update(COLLECTIONS.notifications, id, { read: true, updatedAt: nowISO() });
}

export async function markAllNotificationsRead(actor: AppUser): Promise<void> {
  assertActiveUser(actor);
  const r = getRepo();
  const unread = await r.list<AppNotification>(COLLECTIONS.notifications, {
    where: [
      ["userId", "==", actor.id],
      ["read", "==", false],
    ],
  });
  if (unread.length === 0) return;
  const now = nowISO();
  await r.batch(
    unread.map((n) => ({
      type: "update" as const,
      col: COLLECTIONS.notifications,
      id: n.id,
      data: { read: true, updatedAt: now },
    })),
  );
}
