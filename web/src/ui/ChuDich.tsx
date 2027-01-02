/**
 * P14 DICH (N19, spec 3.11): chữ GV nhập + nút "Dịch" khi ngôn ngữ chữ ≠ ngôn ngữ giao diện (đoán ở trình duyệt, không gọi AI).
 * Chỉ gửi (bảng, id, cột, đích) — máy chủ tự đọc chữ và kiểm quyền. Không đổi chữ gốc: bản dịch chỉ hiện tại chỗ, kèm "Xem bản gốc".
 * Lỗi / hết lượt → giữ bản gốc + câu lỗi + "Thử lại". Máy chủ tắt dịch (`session.dichBat`) → chỉ in chữ, không nút.
 * R1-DICH-2: đổi nguồn / chữ → đặt lại trạng thái, phản hồi về muộn bị bỏ; máy chủ trả `gocBam` — lệch chữ đang thấy thì không gắn bản dịch.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { canDich } from '@shared/domain/index.ts';
import { NGON_NGU, dich, dichDu, t } from '@shared/i18n/index.ts';
import { api } from '../lib/api.ts';
import { useSession } from '../lib/session.tsx';
import { ChuNhe } from './ChuDinhDang.tsx';

export type NguonDich = { bang: string; id: number; cot: string; kyNang?: string; /** `tien_do_lop` mở từ hồ sơ HV: máy chủ xét quyền theo HV này. */ hv?: number;
  /** N632: người chỉ xem việc qua Tuyến (`loai:khoa` của tuyến) · khoá bước của Tuyến. */ tuyen?: string; buoc?: string };

/** Bản dịch đã có trong phiên trang — khoá gồm cả chữ gốc: sửa chữ thì dịch lại. */
const daDich = new Map<string, string>();
const khoaCua = (n: NguonDich, chu: string) => JSON.stringify([n.bang, n.id, n.cot, n.kyNang ?? '', n.tuyen ?? '', n.buoc ?? '', NGON_NGU, chu]);

/** Băm như máy chủ (`dich.ts`, `gocBam`): sha256 của chữ đã cắt khoảng trắng hai đầu, 16 ký tự hex đầu. */
async function bamChu(chu: string): Promise<string> {
  if (!crypto.subtle) return '';   // http qua IP LAN (không phải HTTPS / localhost): không băm được → bỏ bước so
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chu)));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

/* Vùng bấm ~44 px bằng `::after` (mẫu `DauTrangLop`) — không giãn dòng chữ đang đọc. */
const NUT = "link relative ml-1.5 appearance-none border-0 bg-transparent p-0 text-xs after:absolute after:-inset-x-2 after:-inset-y-3.5 after:content-['']";

/**
 * `anGoc`: chỗ đã có chữ gốc ngay cạnh (ô nhập) — chỉ in nút, và bản dịch khi đã dịch. `doan` (N187): phần GV ghi trong một đoạn máy lập sẵn — một phần
 * khác ngôn ngữ giao diện cũng hiện nút (cả đoạn có khung chữ Việt của máy thì đoán ra "vi"). `ngoac`: chữ trích (nhận xét, ghi chú) — “ ” bọc chữ, nút Dịch đứng ngoài ngoặc.
 * `chuGoc` (N632): chữ máy chủ giữ, khi `chu` đang hiện là bản từ điển của nó: bản dịch gắn theo chữ này.
 */
export function ChuDich({ chu, nguon, anGoc = false, doan, chuGoc, ngoac: coNgoac = false }: { chu: string | null | undefined; nguon: NguonDich | null | undefined; anGoc?: boolean; doan?: readonly string[]; chuGoc?: string | null; ngoac?: boolean }) {
  const { session } = useSession();
  const goc = chu ?? '', may = chuGoc ?? goc;
  const ngoac = coNgoac && !goc.includes('\n');   // chữ nhiều dòng vẽ thành khối: dấu “ ” rơi thành dòng riêng
  const khoa = nguon ? khoaCua(nguon, may) : '';
  const [xemDich, setXemDich] = useState(false);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  /* Đổi Case / học viên / chữ trong cùng chỗ → không mang spinner, lỗi, bản dịch của chữ trước sang. */
  const khoaHienTai = useRef(khoa);
  useEffect(() => { khoaHienTai.current = khoa; setXemDich(false); setDang(false); setLoi(null); }, [khoa]);

  /* DON-CHU: chữ hệ thống sinh đã lưu (mô tả PA quy chế…) từ điển dịch trọn câu → in bản dịch, không cần nút Dịch. */
  const tuDien = dichDu(goc);
  if (tuDien !== goc || !nguon || !session?.dichBat || !(canDich(goc, NGON_NGU) || doan?.some((x) => canDich(x, NGON_NGU)))) return anGoc ? null : <>{ngoac && '“'}<ChuNhe chu={tuDien} />{ngoac && '”'}</>;
  const ban = daDich.get(khoa);

  const goi = async () => {
    if (ban) { setXemDich(true); return; }
    const k = khoa;
    setDang(true); setLoi(null);
    try {
      const [r, bam] = await Promise.all([api.post<{ banDich: string; gocBam: string }>('/dich', { ...nguon, den: NGON_NGU }), bamChu(may.trim())]);
      if (khoaHienTai.current !== k) return;   // về muộn: chỗ này đã sang chữ khác
      if (bam && r.gocBam !== bam) { setLoi(t('Nội dung vừa đổi — tải lại trang để dịch.')); return; }
      daDich.set(k, r.banDich);
      setXemDich(true);
    } catch (e) {
      if (khoaHienTai.current === k) setLoi((e as Error).message || t('Chưa dịch được. Bản gốc vẫn giữ — thử lại sau.'));
    } finally { if (khoaHienTai.current === k) setDang(false); }
  };

  const hienDich = xemDich && !!ban;
  /* N278 ⑦: nút Dịch / Xem bản gốc chặn cú bấm (như link trong `ChuNhe`) — chữ đặt trong `GiaTriSua` (bấm chữ là sửa, N97) không mở ô sửa khi chỉ muốn xem bản dịch.
     ponytail: nút lồng trong nút (`GiaTriSua` là <button>) — trình duyệt vẫn chạy đúng vì React dựng DOM; nâng cấp = `GiaTriSua kieu='chu'` thành `div role=button`. */
  /* Lệch chữ: gọi lại cùng nguồn vẫn lệch tới khi trang có chữ mới → nói bước tiếp, không đưa nút lặp. */
  const lech = loi === t('Nội dung vừa đổi — tải lại trang để dịch.');
  return (
    <>
      {(!anGoc || hienDich) && <span lang={hienDich ? NGON_NGU : undefined} title={hienDich ? t('Bản dịch tự động') : undefined}>{ngoac && '“'}<ChuNhe chu={hienDich ? ban : goc} />{ngoac && '”'}</span>}
      {/* MỘT nút đổi nhãn qua các trạng thái — người dùng bàn phím không mất chỗ đứng (focus) khi bấm. */}
      <span aria-live="polite" className={loi && !dang ? 'mt-1 block text-xs' : 'whitespace-nowrap'}>
        {loi && !dang && !hienDich && <span role="alert" className="text-bad">{loi}</span>}
        {!lech && <button type="button" className={NUT} aria-disabled={dang || undefined} aria-busy={dang || undefined}
          onClick={(e) => { e.stopPropagation(); if (dang) return; if (hienDich) setXemDich(false); else void goi(); }}>
          {hienDich ? t('Xem bản gốc') : dang ? t('Đang dịch…') : loi ? t('Thử lại') : t('Dịch')}
        </button>}
      </span>
    </>
  );
}

/**
 * VI-PHAM-MO (chủ SP 21/11): MỘT nút Dịch cho NHIỀU chữ cùng chỗ (vi phạm: tên + mô tả) — dùng chung bộ nhớ `daDich`, hàm băm và đường `/dich` ở trên.
 * Chữ rỗng / không dịch được bị bỏ qua (không bao giờ gọi máy chủ với chữ rỗng). `chu(i)` = bản dịch khi đang xem dịch, không thì chữ gốc.
 */
export type MucDich = { chu: string | null | undefined; nguon: NguonDich };
/** Chữ nào đang XEM BẢN DỊCH — dùng chung giữa nút Dịch (`useDichGop`) và chữ ở nơi khác trang (`TenDich`): đổi ở nút, chữ ở dòng cha đổi theo. */
const xemChung = new Set<string>();
const nguoiNghe = new Set<() => void>();
const theoDoi = (f: () => void) => { nguoiNghe.add(f); return () => { nguoiNghe.delete(f); }; };
const datXem = (khoas: string[], xem: boolean) => { for (const k of khoas) { if (xem) xemChung.add(k); else xemChung.delete(k); } nguoiNghe.forEach((f) => f()); };
/** Chữ ở dòng cha (vd tên vi phạm): bản dịch khi nút Dịch của phần mở đang xem dịch, không thì chữ gốc. */
export function TenDich({ chu, nguon }: { chu: string; nguon: NguonDich }) {
  const k = khoaCua(nguon, chu);
  const ban = useSyncExternalStore(theoDoi, () => (xemChung.has(k) ? daDich.get(k) : undefined));
  return <>{ban ?? chu}</>;
}
const LECH_CHU = () => t('Nội dung vừa đổi — tải lại trang để dịch.');
export function useDichGop(muc: MucDich[]) {
  const { session } = useSession();
  const ds = muc.map((m) => ({ goc: m.chu ?? '', nguon: m.nguon }));
  const lamDuoc = (x: { goc: string }) => x.goc.trim() !== '' && dichDu(x.goc) === x.goc && canDich(x.goc, NGON_NGU);
  const cac = ds.filter(lamDuoc);
  const khoa = JSON.stringify(cac.map((x) => khoaCua(x.nguon, x.goc)));
  const khoaMuc = cac.map((x) => khoaCua(x.nguon, x.goc));
  const xemDich = useSyncExternalStore(theoDoi, () => khoaMuc.length > 0 && khoaMuc.every((k) => xemChung.has(k)));
  const setXemDich = (xem: boolean) => datXem(khoaMuc, xem);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const khoaHienTai = useRef(khoa);
  useEffect(() => { khoaHienTai.current = khoa; setDang(false); setLoi(null); }, [khoa]);
  const co = !!session?.dichBat && cac.length > 0;
  const daCo = cac.every((x) => daDich.has(khoaCua(x.nguon, x.goc)));
  const hien = co && xemDich && daCo;
  const goi = async () => {
    if (daCo) { setXemDich(true); return; }
    const k = khoa;
    setDang(true); setLoi(null);
    try {
      await Promise.all(cac.filter((x) => !daDich.has(khoaCua(x.nguon, x.goc))).map(async (x) => {
        const [r, bam] = await Promise.all([api.post<{ banDich: string; gocBam: string }>('/dich', { ...x.nguon, den: NGON_NGU }), bamChu(x.goc.trim())]);
        if (bam && r.gocBam !== bam) throw new Error(LECH_CHU());
        daDich.set(khoaCua(x.nguon, x.goc), r.banDich);
      }));
      if (khoaHienTai.current !== k) return;   // về muộn: chỗ này đã sang chữ khác
      setXemDich(true);
    } catch (e) {
      if (khoaHienTai.current === k) setLoi((e as Error).message || t('Chưa dịch được. Bản gốc vẫn giữ — thử lại sau.'));
    } finally { if (khoaHienTai.current === k) setDang(false); }
  };
  return {
    co, hien, dang, loi, lech: loi === LECH_CHU(),
    bam: dang ? undefined : hien ? () => setXemDich(false) : goi,
    chu: (i: number) => { const x = ds[i]; return hien && lamDuoc(x) ? daDich.get(khoaCua(x.nguon, x.goc)) ?? x.goc : x.goc; },
  };
}

/** Nút của `useDichGop` — cùng nhãn / trạng thái như `ChuDich` (một nút đổi nhãn, giữ focus). */
export function NutDichGop({ d }: { d: ReturnType<typeof useDichGop> }) {
  if (!d.co) return null;
  return (
    <span aria-live="polite" className={d.loi && !d.dang ? 'mt-1 block text-xs' : 'whitespace-nowrap'}>
      {d.loi && !d.dang && !d.hien && <span role="alert" className="text-bad">{d.loi}</span>}
      {!d.lech && <button type="button" className={NUT} aria-disabled={d.dang || undefined} aria-busy={d.dang || undefined} onClick={(e) => { e.stopPropagation(); d.bam?.(); }}>
        {d.hien ? t('Xem bản gốc') : d.dang ? t('Đang dịch…') : d.loi ? t('Thử lại') : t('Dịch')}
      </button>}
    </span>
  );
}

/**
 * N278 ⑥: chữ "Việc tiếp" (máy ghép "Kết quả PA {Nội dung PA}") — phần Nội dung PA người gõ có nút Dịch tại chỗ (nguồn `case_interventions/description`),
 * phần máy ghép theo tiếng giao diện. Không tách được (PA hệ thống, chữ đã dịch theo từ điển) → chữ thường như cũ.
 */
export function ChuViecTiep({ v }: { v: { chu: string; paId?: number | null; paMoTa?: string | null } }) {
  const chu = dich(v.chu);
  const i = v.paId != null && v.paMoTa ? chu.indexOf(v.paMoTa) : -1;
  if (i < 0) return <>{chu}</>;
  return <>{chu.slice(0, i)}<ChuDich chu={v.paMoTa} nguon={{ bang: 'case_interventions', id: v.paId!, cot: 'description' }} />{chu.slice(i + v.paMoTa!.length)}</>;
}

/** PR-74: tên việc tiếp KHÔNG kèm tên / nội dung PA (dòng "PA" ngay trên đã có) — HV & Lớp › Mở rộng SOS, hồ sơ HV. Tiền tố khớp `viecTiepCuaCase` (sosV4.ts). */
export function tenViecTiep(v: { chu: string; paId?: number | null }): string {
  const cu = / \(lớp cũ\)$/.test(v.chu) ? t(' (lớp cũ)') : '';
  if (v.paId == null) return dich(v.chu);
  if (/^Kết quả cuối /.test(v.chu)) return t('Ghi kết quả cuối') + cu;
  if (/^Kết quả PA /.test(v.chu)) return t('Ghi kết quả PA') + cu;
  if (/^Xác nhận PA /.test(v.chu)) return t('Xác nhận PA');
  if (/^Chọn PA /.test(v.chu)) return t('Chọn PA');
  return dich(v.chu);
}

/** N278 ⑥: tên PA ở hồ sơ HV / HV & Lớp — PA người gõ nội dung (tên = nội dung) thì có nút Dịch; PA hệ thống in tên theo tiếng giao diện như cũ. */
export function ChuPa({ p }: { p: { id: number; ten: string; moTa?: string | null } }) {
  return p.moTa && p.moTa === p.ten ? <ChuDich chu={p.moTa} nguon={{ bang: 'case_interventions', id: p.id, cot: 'description' }} /> : <>{dich(p.ten)}</>;
}
