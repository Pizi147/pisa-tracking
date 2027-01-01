/**
 * KHO "MỘT PANEL MỘT LÚC" (PR-UX0, N-4, G-8) — thuần, không React, kiểm được bằng harness máy chủ.
 *
 * Mở panel B khi panel A đang mở → gọi `dong` của A (một lần) rồi ghi B; không bao giờ có hai panel. Đóng A sau khi B
 * đã mở (cleanup của A chạy muộn) → không làm gì, để không đóng nhầm B. `KhungPanel` dùng một kho chung toàn web.
 * Đợt 81b: B mở từ BÊN TRONG A (`cha` = A) thì A ở lại dưới B; đóng A là gỡ luôn B, nên trước đây B vừa mở đã mất.
 */
export type KhoPanel = {
  mo(id: string, dong: () => void, cha?: string | null): void;
  dong(id: string): void;
  dangMo(): string | null;
};

export function taoKhoPanel(): KhoPanel {
  /** Dưới lên trên: khung, khung mở từ trong nó, … */
  let chong: { id: string; dong: () => void }[] = [];
  return {
    mo(id, dong, cha) {
      const cu = chong, n = cu.findIndex((x) => x.id === cha) + 1;
      chong = [...cu.slice(0, n), { id, dong }];
      for (const x of cu.slice(n).reverse()) if (x.id !== id) x.dong();
    },
    dong(id) {
      chong = chong.filter((x) => x.id !== id);
    },
    dangMo() {
      return chong.at(-1)?.id ?? null;
    },
  };
}

/**
 * MỘT Ô VẼ PANEL CHO MỖI KHOÁ `?so-lieu=` (PT-SO-LOI 12/11) — thuần, kiểm ở `prSl1` SL1-4b. Nhiều ô số cùng khoá (Phân tích › Giáo viên: Đúng hạn ·
 * Làm muộn · Chưa làm · "+ S chéo chung" cùng nguồn) mà ô nào cũng vẽ panel → hai `KhungPanel`, kho một panel đóng cái cũ → `?so-lieu=` bị gỡ
 * (lùi lịch sử) → số "nháy", không panel nào. Chủ = ô vừa bấm (`gan(…, true)`), không thì ô gắn trước (link dán, F5); ô chủ gỡ → ô kế.
 */
export function taoChuSoLieu() {
  const ds = new Map<string, string[]>();
  const nghe = new Set<() => void>();
  const bao = () => nghe.forEach((f) => f());
  return {
    nghe(f: () => void) { nghe.add(f); return () => { nghe.delete(f); }; },
    chu: (khoa: string): string | null => ds.get(khoa)?.[0] ?? null,
    gan(khoa: string, o: string, truoc = false) {
      const cu = ds.get(khoa) ?? [];
      if (cu.includes(o) && (!truoc || cu[0] === o)) return;
      ds.set(khoa, truoc ? [o, ...cu.filter((x) => x !== o)] : [...cu, o]);
      bao();
    },
    go(khoa: string, o: string) {
      const cu = ds.get(khoa);
      if (!cu?.includes(o)) return;
      const con = cu.filter((x) => x !== o);
      if (con.length) ds.set(khoa, con); else ds.delete(khoa);
      bao();
    },
  };
}

/**
 * KHOÁ `?so-lieu=` CỦA MỘT SỐ BẤM ĐƯỢC (OV-13b; SL1 A1-01). Hai nơi cùng trang vẽ cùng một số (dải "HV cần chú ý" và hàng tổng bảng) phải khác
 * `vung` — trùng khoá thì bấm một số mở HAI panel, kho một panel đóng cả hai (số "nháy"). Không `vung` = khoá cũ (link đã lưu vẫn mở).
 */
export function khoaSoLieu(o: { id?: string; extra?: Record<string, string>; nguon?: string; vung?: string }): string {
  const goc = o.id !== undefined ? `${o.id}${o.extra ? `|${new URLSearchParams(o.extra)}` : ''}` : `nguon:${o.nguon}`;
  return o.vung ? `${goc}|@${o.vung}` : goc;
}

/**
 * NHÁP THEO KHOÁ VIỆC (NEN-PANEL, 08 K12; T15, T16) — chữ đang gõ trong panel việc giữ ở máy (`sessionStorage` của thẻ trình duyệt), khoá =
 * khoá việc + tên ô. Tải lại trang / lỡ rời trang rồi mở lại đúng việc đó → chữ còn. Lưu xong hoặc "Bỏ chữ" → `xoaNhapViec`. Kho hỏng
 * (chế độ riêng tư, đầy) thì bỏ qua: nháp là tiện ích, không được chặn việc gõ / lưu. Thuần, kiểm được ở harness máy chủ.
 */
export type KhoNhap = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;
const TIEN_TO_NHAP = 'pisa-nhap:';
const khoaNhap = (viec: string, o: string) => `${TIEN_TO_NHAP}${viec}\u0001${o}`;

export function docNhap<T>(kho: KhoNhap | null, viec: string, o: string): T | undefined {
  try {
    const s = kho?.getItem(khoaNhap(viec, o));
    return s == null ? undefined : JSON.parse(s) as T;
  } catch { return undefined; }
}

/**
 * U03 (chủ SP 13/11 "Ẩn, không mockup") · T21: phần bàn phím ảo che (px) — 0 = coi như không mở. Chỉ điện thoại (< 768), có ô nhập đang focus và
 * `visualViewport` thấp hơn cửa sổ > 80 px (thanh công cụ trình duyệt / phóng to trên máy tính không tính).
 */
export function banPhimChe(o: { cao: number; vvCao: number; vvTren: number; rong: number; dangGo: boolean }): number {
  const che = Math.round(o.cao - o.vvCao - o.vvTren);
  return o.rong < 768 && o.dangGo && che > 80 ? che : 0;
}

/**
 * AUDIT-1454 (PTA 11/11): ô đổi khoá (vd Kết quả PA: theo PA → theo PA + kỳ). Đọc khoá mới; chưa có thì lấy chữ dưới khoá `cu` MỘT lần — ghi sang
 * khoá mới rồi xoá khoá cũ (lần sau, kỳ sau không còn thấy).
 */
export function docNhapChuyen<T>(kho: KhoNhap | null, viec: string, o: string, cu: string): T | undefined {
  const moi = docNhap<T>(kho, viec, o);
  if (moi !== undefined) return moi;
  const gt = docNhap<T>(kho, viec, cu);
  if (gt !== undefined) { ghiNhap(kho, viec, o, gt, false); ghiNhap(kho, viec, cu, null, true); }
  return gt;
}

/**
 * N272 a3: việc đổi khoá dòng (nhóm `gop:…` còn một HV → `action:…`) — ô chưa có nháp dưới khoá việc mới thì lấy nháp CÙNG ô dưới khoá việc cũ MỘT lần
 * (ghi sang khoá mới, xoá khoá cũ): chữ gõ dở ở HV khác không mất khi lưu một HV làm nhóm tan.
 */
export function docNhapTuViec<T>(kho: KhoNhap | null, viec: string, o: string, viecCu: string | null | undefined): T | undefined {
  const moi = docNhap<T>(kho, viec, o);
  if (moi !== undefined || !viecCu || viecCu === viec) return moi;
  const gt = docNhap<T>(kho, viecCu, o);
  if (gt !== undefined) { ghiNhap(kho, viec, o, gt, false); ghiNhap(kho, viecCu, o, null, true); }
  return gt;
}

/** `trong` = ô đã về giá trị ban đầu → xoá khoá (không để nháp rỗng làm panel tưởng còn chữ). */
export function ghiNhap(kho: KhoNhap | null, viec: string, o: string, gt: unknown, trong: boolean): void {
  try {
    if (trong) kho?.removeItem(khoaNhap(viec, o));
    else kho?.setItem(khoaNhap(viec, o), JSON.stringify(gt));
  } catch { /* kho đầy / bị chặn — chữ vẫn trong ô */ }
}

/** Trả hàm ghi lại đúng nháp vừa xoá — HOAN-TAC-XN: Hoàn tác lần lưu thì chữ đã gõ về lại ô (mở lại việc đọc từ kho). */
export function xoaNhapViec(kho: KhoNhap | null, viec: string): () => void {
  const bo: [string, string][] = [];
  if (!kho) return () => {};
  try {
    const dau = `${TIEN_TO_NHAP}${viec}\u0001`;   // \u0001: khoá việc có thể chứa ':' / '|'
    for (let i = 0; i < kho.length; i++) { const k = kho.key(i); if (k?.startsWith(dau)) bo.push([k, kho.getItem(k) ?? '']); }
    for (const [k] of bo) kho.removeItem(k);
  } catch { /* như trên */ }
  return () => { try { for (const [k, v] of bo) kho.setItem(k, v); } catch { /* như trên */ } };
}

/** "Lưu · việc tiếp ›" (V5; R1-LUU-TIEP đổi chữ 07 mục 4.4): chỉ sang việc kế SAU khi máy chủ trả đã lưu — `luu` trả `false` / ném lỗi thì ở lại, chữ giữ. */
export async function luuRoiTiep(luu: () => Promise<boolean | void>, tiep: () => void): Promise<void> {
  if ((await luu()) !== false) tiep();
}

/**
 * CHỦ NHÁP (rà #530): nháp chỉ của MỘT người + góc nhìn. Phiên đổi chủ (đăng xuất, đổi tài khoản, đổi góc nhìn, hết phiên rồi người khác đăng
 * nhập cùng thẻ) → xoá mọi nháp trước khi trang mới vẽ — chữ của người trước không lọt sang người sau cùng máy. Khoá chủ ngoài tiền tố nháp.
 */
export function datChuNhap(kho: KhoNhap | null, chu: string): void {
  if (!kho) return;
  try {
    if (kho.getItem('pisa-nhap-chu') === chu) return;
    const bo: string[] = [];
    for (let i = 0; i < kho.length; i++) { const k = kho.key(i); if (k?.startsWith(TIEN_TO_NHAP)) bo.push(k); }
    for (const k of bo) kho.removeItem(k);
    kho.setItem('pisa-nhap-chu', chu);
  } catch { /* kho hỏng: không có nháp để lọt */ }
}

/** N294 ①: hỏi "Hoàn thành luôn?" khi rời panel — chỉ khi vừa gõ Kết quả ở lần mở này, chữ đã lưu, và người này hoàn thành được việc còn mở. */
export const nenHoiHoanThanh = (x: { vuaGo: boolean; coThe: boolean; xong: boolean; daRut?: boolean; ketQua: string | null | undefined }): boolean =>
  x.vuaGo && x.coThe && !x.xong && !x.daRut && !!x.ketQua?.trim();

/**
 * Thứ tự hai hộp (N294 ①, N295 ㉑) — không bao giờ chồng nhau: hỏi việc này → Hoàn thành xong mới tới hộp "Hoàn thành việc chính?" → trả lời rồi mới rời.
 * Trả false = ở lại panel (bỏ hộp hỏi, hoặc Hoàn thành không được).
 */
export async function gacRoiViec(o: { nenHoi: boolean; hoi: () => Promise<'ht' | 'luu' | null>; hoanThanh: () => Promise<boolean>; doiViecChinh: () => Promise<void> }): Promise<boolean> {
  if (!o.nenHoi) return true;
  const tra = await o.hoi();
  if (tra === null) return false;
  if (tra === 'luu') return true;
  if (!await o.hoanThanh()) return false;
  await o.doiViecChinh();
  return true;
}
