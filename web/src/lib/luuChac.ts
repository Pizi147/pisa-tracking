/** OV-14a (audit 17/10): lưu chắc chắn — hàm thuần, không React, để phép kiểm `prOv14a` gọi thẳng. */

/** Mỗi lần gọi hàm trả về là mở một lượt; nó trả hàm cho biết lượt đó còn là lượt MỚI NHẤT không — phản hồi cũ về sau thì bỏ (F04). */
export function taoLuot() {
  let n = 0;
  return () => { const m = ++n; return () => m === n; };
}

/** Khoá nháp một ô Góp ý: có NGƯỜI đăng nhập — máy dùng chung, người sau cùng tab không thấy (và không lưu dưới tên mình) chữ của người trước. */
export const khoaNhapO = (uid: number | undefined, classId: number, tuan: string, sid: number, skill: string) => `${uid ?? 0}:${classId}:${tuan}:${sid}:${skill}`;

export type TrangThaiO = 'idle' | 'dang' | 'xong' | 'loi';

/**
 * Một ô chữ lưu khi rời ô (F01): không bao giờ hai lần gửi cùng lúc; gõ thêm khi đang gửi thì chữ mới KHÔNG bị ghi đè, và lần lưu được
 * yêu cầu trong lúc gửi chạy tiếp ngay sau (xếp lượt). Chỉ báo `xong` khi chữ đang có = chữ máy chủ đã nhận.
 * `gui` trả `null` = đã lưu; chuỗi = lỗi ('' = lỗi mạng, chữ khác = lý do máy chủ).
 */
export function taoOLuu(daLuu: string, gui: (v: string | null) => Promise<string | null>, bao: (tt: TrangThaiO, lyDo: string) => void) {
  let nhap = daLuu;
  let tt: TrangThaiO = 'idle';
  let dang: Promise<void> | null = null;
  let dangGui: string | null = null;
  let xepLuot = false;
  const dat = (x: TrangThaiO, lyDo = '') => { tt = x; bao(x, lyDo); };
  const khac = () => nhap.trim() !== daLuu.trim();
  const luu = (): Promise<void> => {
    if (dang) { xepLuot = true; return dang; }
    if (!khac()) { if (tt === 'loi') dat('idle'); return Promise.resolve(); }
    const v = nhap.trim();
    dangGui = v;
    dat('dang');
    dang = gui(v || null).catch(() => '').then((loi) => {
      dang = dangGui = null;
      const lai = xepLuot;
      xepLuot = false;
      if (loi !== null) return dat('loi', loi);
      daLuu = v;
      if (!khac()) return dat('xong');
      if (lai) return luu();
      dat('idle');
    });
    return dang;
  };
  return {
    luu,
    go: (v: string) => { nhap = v; if (tt !== 'dang') dat('idle'); },
    nhap: () => nhap,
    chuaLuu: khac,
    /** Chữ đang trên đường tới máy chủ; `null` = không có lượt lưu nào. Ô bắt buộc bị xoá trắng lúc này thì trả về chữ đó. */
    dangGui: () => dangGui,
    /** Bản máy chủ mới (tải lại / vừa lưu): chưa gõ gì (hoặc chữ đã lưu xong, chỉ dư dấu cách) thì nhận và trả chữ mới cho ô; đang gõ dở thì giữ chữ, trả `null`. */
    nhanGoc: (v: string): string | null => {
      const sach = nhap === daLuu || (!khac() && nhap.trim() !== v.trim());
      daLuu = v;
      if (!sach) return null;
      nhap = v;
      return v;
    },
  };
}

/** Bản người khác vừa lưu ở ô đang gõ, máy chủ gửi kèm 409 (`giuChuMoi`, cùng dạng với mô tả Case). */
export type BanKhac = { luc: string | null; moTa: string | null; nhom: { code: string; label: string }[] };
/**
 * Đợt 79c: hai người cùng ghi một ô của phiếu. Nhớ chữ máy chủ mà ô đang dựa vào (gửi kèm mỗi lần lưu là `vuaLuu`) và bản người khác vừa lưu.
 * Có bản đó thì ô không gửi lại (Đóng, rời ô) tới khi người gõ chọn "Lưu đè" (`de`) hay "Lấy bản mới" (`nhan`).
 */
export function taoNen() {
  const nen = new Map<string, string>(), khac = new Map<string, { ban: BanKhac; loi: unknown }>();
  return {
    khac: (o: string): BanKhac | null => khac.get(o)?.ban ?? null,
    /** Bắt đầu gõ: `thay` = chữ đã lưu đang thấy. Phiếu tải lại lúc gõ dở không đổi nền. */
    go(o: string, thay: string) { if (!nen.has(o)) nen.set(o, thay); },
    /** Ô đã nhận bản máy chủ (tải lại, Hoàn tác, "Lấy bản mới"). */
    nhan(o: string) { nen.delete(o); khac.delete(o); },
    de(o: string) { const x = khac.get(o); if (x) { nen.set(o, x.ban.moTa ?? ''); khac.delete(o); } },
    /** Gửi chữ `moi`; `goc` = chữ đã lưu của ô, dùng khi ô chưa có nền riêng. */
    async gui<T>(o: string, goc: string, moi: string, goi: (vuaLuu: string) => Promise<T>): Promise<T> {
      const cu = khac.get(o);
      if (cu) throw cu.loi;
      try { const r = await goi(nen.get(o) ?? goc); nen.set(o, moi); return r; } catch (e: any) {
        if (e?.status === 409 && Array.isArray(e.details?.nhom)) khac.set(o, { ban: e.details, loi: e });
        throw e;
      }
    },
  };
}

/**
 * F01 (audit 03/11): các ô `taoOLuu` của MỘT phiếu (bàn giao): `xong()` chờ mọi lần lưu đang chạy — kể cả ô vừa gỡ khi đổi em / đóng panel;
 * `chuaLuu` giữ chữ của ô lưu lỗi theo khoá ô (mở lại ô đó thì chữ còn; Xác nhận phiếu không chạy bằng bản cũ). `doi`: báo nơi dùng vẽ lại.
 */
export function taoHangLuu(doi: () => void = () => {}) {
  const cho = new Set<Promise<unknown>>();
  const chuaLuu = new Map<string, string>();
  return {
    cho,
    nen: taoNen(),
    chuaLuu,
    daBaoDong: false,
    async xong() { while (cho.size) await Promise.allSettled([...cho]); },
    /** Một ô của phiếu: như `taoOLuu`, thêm — lần lưu vào `cho`; lưu lỗi thì chữ vào `chuaLuu[khoa]`, lưu được / gõ về bản máy chủ thì bỏ. */
    o(khoa: string, daLuu: string, gui: (v: string | null) => Promise<string | null>, bao: (tt: TrangThaiO, lyDo: string) => void) {
      const x = taoOLuu(daLuu, gui, (tt, lyDo) => {
        const truoc = chuaLuu.has(khoa);
        if (tt === 'loi') chuaLuu.set(khoa, x.nhap()); else if (!x.chuaLuu()) chuaLuu.delete(khoa);
        if (truoc !== chuaLuu.has(khoa)) doi();
        bao(tt, lyDo);
      });
      return {
        ...x,
        luu: () => { const p = x.luu(); cho.add(p); void p.finally(() => cho.delete(p)); return p; },
        go: (v: string) => { x.go(v); if (chuaLuu.has(khoa)) chuaLuu.set(khoa, v); },
      };
    },
  };
}
export type HangLuu = ReturnType<typeof taoHangLuu>;

/**
 * Đóng phiếu sau khi lần lưu đang chạy xong; lần đó lỗi thì ở lại (chữ còn trong ô). `nut` (nút Đóng ở chân — không qua hộp hỏi của panel):
 * còn ô lỗi từ trước thì báo một lần, bấm lần nữa mới đóng. ✕ / Esc / nền: panel đã hỏi "Bỏ chữ, đóng" (`chan.daSua`).
 */
export function dongSauKhiLuu(hang: HangLuu, onClose: () => void, baoLoi: (n: number) => void, nut = false) {
  return async () => {
    const coCho = hang.cho.size > 0;
    await hang.xong();
    if (hang.chuaLuu.size && (coCho || (nut && !hang.daBaoDong))) { hang.daBaoDong = true; baoLoi(hang.chuaLuu.size); return; }
    onClose();
  };
}

/** Máy chủ từ chối nội dung (4xx). Hết phiên, chờ quá lâu, gửi quá dày thì như mất mạng: chữ không sai, gửi lại được. */
const biTuChoi = (e: unknown) => { const s = (e as { status?: number } | null)?.status ?? 0; return s >= 400 && s < 500 && ![401, 408, 429].includes(s); };
type PhanO = Record<string, unknown>;
export type TinGop<R> = { tt: 'dang' } | /** Một lần gửi đã vào máy chủ. */ { tt: 'luu'; r: R } | { tt: 'hong'; o: string; loi: unknown }
  | /** Hết phần chờ: mọi lần lưu từ lần báo `da` trước (Hoàn tác lùi hết), ô lưu sau cùng. */ { tt: 'da'; ds: R[]; o: string | null } | /** Mất mạng: phần chờ giữ nguyên. */ { tt: 'loi'; loi: unknown };
/**
 * Đợt 62h (ý 4): các ô "bấm là lưu" của MỘT lựa chọn (Bước tiếp đã lưu). `sua(ô, giá trị)` xếp vào phần chờ rồi gửi cả phần đó, mỗi lúc MỘT lần gửi:
 * bấm tiếp khi đang gửi thì xong lần này gửi thêm một lần với mọi ô mới nhất, nên máy chủ nhận đúng thứ tự và lần cuối = cái người bấm đang thấy.
 * Mất mạng: phần chờ giữ nguyên (ô vẫn hiện lựa chọn), `thuLai()` gửi lại. Máy chủ từ chối: lần gửi có nhiều ô thì gửi lại từng ô để biết ô nào; ô đó ra khỏi phần chờ
 * (`hong`, vẫn hiện, không gửi kèm lần sau), `thuLai(ô)` gửi lại riêng nó.
 * ponytail: mất mạng SAU khi máy chủ đã ghi rồi bấm tiếp giá trị khác thì lần đó không vào `ds` (Hoàn tác lùi thiếu một bước); muốn đúng cả ca đó phải có mã lượt ở máy chủ.
 */
export function taoGopSua<R>(gui: (phu: PhanO) => Promise<R>, bao: (x: TinGop<R>) => void) {
  const cho = new Map<string, PhanO>(), hong = new Map<string, { them: PhanO; loi: unknown }>();
  let dang: Promise<void> | null = null, bamTiep = false, rieng = 0, ds: R[] = [], oCuoi: string | null = null;
  const xep = (o: string, them: PhanO) => { hong.delete(o); cho.delete(o); cho.set(o, them); };   // xuống cuối: đúng thứ tự bấm
  const chay = async () => {
    bao({ tt: 'dang' });
    while (cho.size) {
      const lan = rieng > 0 ? [...cho].slice(0, 1) : [...cho];
      bamTiep = false;
      let r: R;
      try { r = await gui(Object.assign({}, ...lan.map(([, x]) => x))); } catch (loi) {
        if (!biTuChoi(loi)) {
          rieng = 0;
          if (bamTiep) continue;   // đã bấm tiếp: lần sau gửi đủ, lỗi của lần này không còn nghĩa
          dang = null; bao({ tt: 'loi', loi }); throw loi;
        }
        if (lan.length > 1) { rieng = lan.length; continue; }
        rieng = Math.max(0, rieng - 1);
        const [o, them] = lan[0];
        if (cho.get(o) === them) { cho.delete(o); hong.set(o, { them, loi }); bao({ tt: 'hong', o, loi }); }   // ô vừa bấm lại: chỉ xét giá trị mới
        continue;
      }
      rieng = Math.max(0, rieng - 1);
      ds.push(r); oCuoi = lan.at(-1)![0];
      for (const [o, x] of lan) if (JSON.stringify(cho.get(o)) === JSON.stringify(x)) cho.delete(o);
      bao({ tt: 'luu', r });
    }
    dang = null;
    const x = { tt: 'da' as const, ds, o: oCuoi };
    ds = []; oCuoi = null;
    bao(x);
  };
  const luu = (): Promise<void> => {
    if (dang) bamTiep = true; else { const p = chay(); if (cho.size) dang ??= p; else return p; }
    return dang!;
  };
  return {
    /** Lỗi ném ra: mất mạng, hoặc chính ô này bị từ chối. */
    sua: async (o: string, them: PhanO) => { xep(o, them); await luu(); const h = hong.get(o); if (h?.them === them) throw h.loi; },
    thuLai: (o?: string) => { const h = o ? hong.get(o) : null; if (h) xep(o!, h.them); return luu(); },
    /** Phần đang hiện mà máy chủ chưa có. */
    phu: (): PhanO => Object.assign({}, ...[...hong.values()].map((h) => h.them), ...cho.values()),
    hong: () => [...hong],
    coCho: () => cho.size > 0,
    /** Chụp / trả phần chưa lưu (đóng hộp giao việc = bỏ lần đổi đó); `null` = bỏ hết. Chỉ gọi khi không đang gửi. */
    chup: () => ({ cho: [...cho], hong: [...hong] }),
    tra: (x: { cho: [string, PhanO][]; hong: [string, { them: PhanO; loi: unknown }][] } | null) => { cho.clear(); hong.clear(); x?.cho.forEach(([o, v]) => cho.set(o, v)); x?.hong.forEach(([o, v]) => hong.set(o, v)); },
    dangGui: () => !!dang,
    /** Chờ lần gửi đang chạy xong (kể cả lỗi). */
    xong: async () => { while (dang) await dang.catch(() => {}); },
  };
}

type PhienGon = { authenticated: boolean; user?: { id: number }; gocNhin?: { dangChon: string | null } | null; hetPhien?: boolean };
/**
 * LUU-HET-PHIEN (GV báo 03/12): phiên vừa tải so với phiên đang dùng. Đang dùng mà máy chủ báo chưa đăng nhập (deploy sang DB mới, 30 ngày không dùng)
 * → GIỮ phiên cũ + `hetPhien`: trang, ô đang gõ, nháp (chủ nháp không đổi) còn nguyên, App hiện hộp đăng nhập lại. Đăng nhập lại cùng người + góc nhìn → phiên mới;
 * người / góc nhìn khác → 'doi-nguoi' (nơi gọi tải lại cả trang: không lộ dữ liệu, chữ của người trước).
 * N205 A07: phiên CHƯA hết mà máy chủ trả người / góc nhìn khác (tab khác cùng cookie vừa đăng nhập / đổi) cũng là 'doi-nguoi' — đổi trong tab này
 * (đổi tài khoản, góc nhìn, đăng xuất) đặt phiên null trước khi tải nên không vào đây.
 */
export function phienSauKhiTai<S extends PhienGon>(cu: S | null, moi: S): S | 'doi-nguoi' {
  if (cu?.authenticated && !moi.authenticated) return { ...cu, hetPhien: true };
  if (cu?.authenticated && (moi.user?.id !== cu.user?.id || (moi.gocNhin?.dangChon ?? null) !== (cu.gocNhin?.dangChon ?? null))) return 'doi-nguoi';
  return moi;
}

/**
 * N205 A06 (rà ngoài sau #2857): xem trước tự chạy `ms` sau lần đổi cuối. Đổi đầu vào — kể cả trong lúc chờ, trước khi lượt mới gọi máy chủ — hay `huy()`
 * (đóng panel) là bỏ ngay phản hồi / lỗi của mọi lượt trước (`taoLuot`): kết quả hiện ra luôn của đúng đầu vào đang thấy.
 */
export function taoXemTruoc<I, R>(goi: (x: I) => Promise<R>, nhan: (r: R, x: I) => void, baoLoi: (e: unknown) => void, ms = 400) {
  const bat = taoLuot();
  let hen: ReturnType<typeof setTimeout> | undefined;
  const huy = () => { clearTimeout(hen); bat(); };
  return {
    huy,
    doi(x: I) {
      clearTimeout(hen);
      const conMoi = bat();
      hen = setTimeout(() => { goi(x).then((r) => { if (conMoi()) nhan(r, x); }, (e) => { if (conMoi()) baoLoi(e); }); }, ms);
    },
  };
}

/**
 * N252: chạy `f` cho từng mục, TỐI ĐA `gioiHan` lời gọi cùng lúc (không dồn n lời gọi một lúc lên máy chủ) — kết quả đúng thứ tự `ds`,
 * một mục lỗi không dừng mục khác (như `Promise.allSettled`).
 */
export async function theoLuot<T, R>(ds: readonly T[], gioiHan: number, f: (x: T) => Promise<R>): Promise<PromiseSettledResult<R>[]> {
  const ra: PromiseSettledResult<R>[] = new Array(ds.length);
  let i = 0;
  const chay = async () => {
    while (i < ds.length) {
      const k = i++;
      try { ra[k] = { status: 'fulfilled', value: await f(ds[k]) }; } catch (reason) { ra[k] = { status: 'rejected', reason }; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(Math.max(1, gioiHan), ds.length) }, chay));
  return ra;
}
