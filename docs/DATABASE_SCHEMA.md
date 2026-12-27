# Skema Database & Alur Status Pesanan — KampusKarya

Seluruh dokumen pada 20 koleksi menyimpan minimal `id`, `createdAt`, dan `updatedAt` (ISO 8601). Implementasi tipe lengkap berada di [src/types/index.ts](../src/types/index.ts).

## Daftar Koleksi (20 Koleksi)

| # | Koleksi | Kunci Dokumen | Deskripsi & Relasi Utama |
| --- | --- | --- | --- |
| 1 | `users` | `uid` | Akun dasar (`email`, `displayName`, `role`: `umkm`/`student`/`admin`, `status`: `active`/`suspended`, `studentCardUrl` privat). |
| 2 | `student_profiles` | `uid` | Profil publik mahasiswa (`userId`, `fullName`, `university`, `faculty?`, `major`, `city`, `province?`, `skills[]`, `verificationStatus`: `unverified`/`pending`/`verified`/`rejected`). Tidak menyimpan data sensitif seperti NIM. |
| 3 | `umkm_profiles` | `uid` | Profil usaha UMKM (`userId`, `businessName`, `ownerName`, `businessType`, `address`, `city`, `province?`, `phone`, `logoUrl`). |
| 4 | `categories` | auto ID | Kategori layanan (`name`, `slug`, `description`, `isActive`, `sortOrder`). |
| 5 | `services` | auto ID | Katalog jasa mahasiswa (`studentId`, `categoryId`, `title`, `thumbnailUrl`, `packages[]` harga tetap dengan batas revisi 0–5, `status`). Hanya mahasiswa dengan `verificationStatus == "verified"` yang dapat menerbitkan/mengaktifkan layanan. |
| 6 | `portfolios` | auto ID | Galeri portofolio mahasiswa (`studentId`, `categoryId`, `title`, `description`, `imageUrls[]`, `projectYear`). |
| 7 | `orders` | auto ID | Pesanan utama (`code`, `umkmId`, `studentId`, `serviceId`, `packageSnapshot`, `totalPrice`, `dpPercent`, `dpAmount`, `revisionLimit`, `revisionsUsed`, `status`, `paymentStatus`, `reviewed`). |
| 8 | `order_briefs` | `orderId` | Formulir brief kerja standar 12 field (`orderId`, `title`, `serviceType`, `description`, `goal`, `references[]`, `referenceLinks[]`, `outputFormat`, `requiredText`, `colorConcept`, `deadline`, `packageName`, `revisionLimit`, `notes`). Immutable setelah dikirim. |
| 9 | `order_status_history` | auto ID | Jejak audit setiap perubahan status pesanan (`orderId`, `fromStatus`, `toStatus`, `changedBy`, `changedByRole`, `changedByName`, `note`, `createdAt`). Immutable. |
| 10 | `payment_simulations` | auto ID | Bukti simulasi pembayaran DP (`orderId`, `amount`, `method`, `senderName`, `proof`, `status`: `pending`/`approved`/`rejected`, `isSimulation: true`, `reviewedBy`, `reviewedAt`, `reviewNote`). |
| 11 | `deliverables` | auto ID | File hasil pekerjaan berversi (`orderId`, `version`, `files[]`, `note`). Immutable. |
| 12 | `revisions` | auto ID | Riwayat permintaan revisi (`orderId`, `revisionNumber`, `note`, `attachments[]`, `status`: `open`/`resolved`, `resolvedDeliverableId`). |
| 13 | `reviews` | `orderId` | Rating (1–5) dan ulasan asli (`orderId`, `serviceId`, `studentId`, `umkmId`, `rating`, `comment`, `status`: `published`/`hidden`). 1 pesanan selesai maksimal 1 ulasan. |
| 14 | `notifications` | auto ID | Notifikasi dalam aplikasi (`userId`, `title`, `message`, `link`, `read`, `createdBy`). |
| 15 | `admin_logs` | auto ID | Log audit tindakan Admin (`adminId`, `adminName`, `action`, `targetType`, `targetId`, `details`). Immutable. |
| 16 | `private_files` | UUID | Metadata berkas privat Vercel Blob (*server-only*, tidak dapat dibaca langsung dari client; menyimpan `purpose`, `blobPathname`, `ownerId`, `orderId`, `sha256`). |
| 17 | `commission_rules` | `global` / auto ID | Aturan komisi transaksi berbasis keberhasilan (cakupan `global`, `category`, `service`; default global 0% nonaktif). |
| 18 | `commission_rule_histories` | auto ID | Riwayat audit setiap perubahan aturan komisi oleh Admin. Immutable. |
| 19 | `commission_entries` | `orderId` | Catatan komisi yang benar-benar diperoleh platform saat pesanan berstatus `completed`. |
| 20 | `commission_adjustments` | auto ID | Catatan koreksi/refund komisi tanpa menghapus riwayat `commission_entries`. Immutable. |

---

## State Machine Status Pesanan (10 Status)

Implementasi aturan transisi: [src/lib/order-status.ts](../src/lib/order-status.ts).

| Dari Status | Ke Status | Aktor Diizinkan | Keterangan |
| --- | --- | --- | --- |
| `pending_acceptance` | `accepted` | `student` | Mahasiswa menerima pesanan |
| `pending_acceptance` | `rejected` | `student` | Mahasiswa menolak pesanan (wajib alasan) |
| `pending_acceptance` | `cancelled` | `umkm`, `admin` | Pembatalan sebelum diterima |
| `accepted` | `waiting_dp_proof` | `system` | Otomatis saat mahasiswa menerima pesanan |
| `accepted` | `cancelled` | `umkm`, `admin` | Pembatalan sebelum DP |
| `waiting_dp_proof` | `payment_verification` | `umkm` | UMKM mengunggah bukti pembayaran DP simulasi |
| `waiting_dp_proof` | `cancelled` | `umkm`, `admin` | Pembatalan sebelum DP diverifikasi |
| `payment_verification` | `in_progress` | `admin` | Admin menyetujui bukti DP simulasi |
| `payment_verification` | `waiting_dp_proof` | `admin` | Admin menolak bukti DP simulasi (UMKM dapat unggah ulang) |
| `payment_verification` | `cancelled` | `admin` | Pembatalan oleh Admin |
| `in_progress` | `submitted_for_review` | `student` | Mahasiswa mengunggah hasil pekerjaan |
| `in_progress` | `cancelled` | `admin` | Pembatalan oleh Admin |
| `submitted_for_review` | `revision_requested` | `umkm` | UMKM meminta revisi (wajib `revisionsUsed < revisionLimit`) |
| `submitted_for_review` | `completed` | `umkm` | UMKM mengonfirmasi pekerjaan selesai |
| `submitted_for_review` | `cancelled` | `admin` | Pembatalan oleh Admin |
| `revision_requested` | `submitted_for_review` | `student` | Mahasiswa mengunggah hasil perbaikan revisi |
| `revision_requested` | `cancelled` | `admin` | Pembatalan oleh Admin |
| `completed`, `rejected`, `cancelled` | *(tidak ada)* | — | Status terminal (tidak dapat diubah lagi) |
