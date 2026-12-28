import { Fragment, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { taiXlsx, type SheetXuat } from '../test/keHoach/taiXlsx.ts';
import { quenBanXem, useApi } from '../../lib/useApi.ts';
import { dongSauKhiLuu } from '../../lib/luuChac.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { ChonDangNut } from '../../ui/ui.tsx';
import { HopBoChu } from '../../ui/Drawer.tsx';
import { KhungPanel, NUT_DONG, QuayLaiPanel } from '../../ui/KhungPanel.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { useChanRoiNhap } from '../../ui/chanRoiNhap.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { ChuLuu } from '../../ui/KhuonViec.tsx';
import { ONguoiViet, tenViet } from './NguoiVietBc.tsx';
import { DaiChon, HangThang, KhungThamKhao, LY_DO_CHI_DOC, RuotVietBc, useThamKhao, useVietBc, type DuLieuPhan, type EmKhong, type EmPhan, type MoThamKhao, type OBc, type ThamKhao, type VietBc } from './VietBc.tsx';
import { HopDotBaoCaoPh, guiDotBc, lamMoiBaoCaoPh } from './HopDotBaoCaoPh.tsx';
import { OChon, ThanhChonNhieu, useChonNhieu } from '../students/chonNhieuHocVien.tsx';
import { ChipHan, HanViecXong } from '../../ui/Nhan.tsx';
import { DongHan } from '../../ui/DongHan.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useSession } from '../../lib/session.tsx';
import { KhoiPtHan } from '../../ui/KhoiPtHan.tsx';
import { useTheoDoiViec } from '../congViec/theoDoiViec.tsx';
import { OPtGhiDe } from '../congViec/OPtGhiDe.tsx';
import { phimHangTab } from '../../ui/HangTab.tsx';
import {
  boPhanBc, keTiepBc, nhanMucBc, nhanOChu, ngay, tieuChiPhan, tieuChiTrong,
  cotMinhViet, oMinhViet, phanCuaViecBc, type MucBc, type NguoiViet, type NguonNhap, type PhanBc,
} from '@shared/domain/index.ts';
import { dich, donViHv, t } from '@shared/i18n/index.ts';

type PhanCot = { khoa: string; ngan: string; ten: string; cuaToi: boolean; /** Người xem đang được giao việc của cột (N388 ①) — viết được như cột của mình (`cotMinhViet`). */ duocGiao: boolean;
  /** N388 ①: người viết của cột (đã tính đổi người) — tên ở đầu cột; `laToi`: đúng một người và là người xem. */ nguoi: NguoiViet[]; laToi: boolean;
  /** Đợt 32b: mọi người giữ ít nhất một ô của phần (cả người viết riêng một HV) — `phanCuaViecBc`. */ gv: NguoiViet[] };
export type TrangBc = {
  lop: { id: number; ma: string; cn: number; ft: boolean; /** Rà #2353 P1-2: chương trình — bộ phần cho panel viết từ Công việc. */ ct: string | null; /** Đợt 50a: bộ phần của chương trình không có Test. */ bo?: readonly PhanBc[] }; dsDot: { ma: string; nhan: string; mo: string; han: string; /** N281: hạn tính khi đợt đã sửa hạn ở lớp này. */ hanGoc?: string | null; them: boolean; ten: string | null }[]; dot: string | null; dotDau: string | null;
  /** BC-DOT-QL: đợt đã bỏ (chỉ QL / Admin) · đợt bỏ đang xem · được bỏ / thêm đợt. */
  dsBo: { ma: string; nhan: string }[]; daBo: { ma: string; nhan: string } | null; quyetDot: boolean;
  /** LG-2: đợt thêm chưa tới ngày mở (mọi người xem lớp) · đợt sắp mở đang xem (thẻ, không bảng). */
  dsSapMo: DotSapMo[]; sapMo: DotSapMo | null;
  /** BO-BAO-CAO-PH: `bo` = em đã bỏ báo cáo đợt này (ai, lúc nào) — hiện mờ cuối bảng, không đếm "n/N". */
  phan: PhanCot[]; em: EmBc[]; vietHo: boolean; xuat: boolean;
  /** N359 ②: người xem đổi được người viết (Head, GĐCN, Admin chi nhánh, QT). */ doiNguoi: boolean;
};
/** BC-PH-KY-NANG: `khong` = phần em không cần làm — 'khong_hoc' (môn đăng ký FT) · 'bo' (Head / Quản trị / Admin bỏ kỹ năng). */
type EmBc = {
  id: number; ten: string; dob?: string | null; o: Record<string, OBc>; bo: { ten: string | null; luc: string } | null; khong: Record<string, 'khong_hoc' | 'bo'>;
  /** Kỹ năng em không học (môn đăng ký, trước ghi đè) · kỹ năng không học mà Head / QT / Admin đã chọn "Cần báo cáo" (PTA chốt 28/11). */
  khongHoc: string[]; ghiDe: string[];
  /** Đợt 32b: người viết riêng của HV này (phần → người); vắng = theo cột. */ nguoi: Record<string, NguoiViet>;
};
type Mo = { phan: string; em: number };
type DotSapMo = { ma: string; id: number; nhan: string; ten: string | null; mo: string; han: string };

/** Nút bật (aria-pressed) trên thanh chọn: viền + nền nhấn, như ô đang chọn của dải `.thang-bc`. */
const NUT_BAT = '!border-[color:var(--accent)] !bg-[color:var(--accent-soft)] font-semibold text-slate-100';
const duongTrang = (lopId: number, dot: string | null) => `/classes/${lopId}/bao-cao-ph${dot ? `?dot=${encodeURIComponent(dot)}` : ''}`;
/** Em đủ ở các phần `ds` — phần em không cần làm (BC-PH-KY-NANG) không tính (cùng luật máy chủ `emDuDot`). */
const emDuHet = (e: Pick<EmBc, 'o' | 'khong'>, ds: readonly PhanCot[]) => ds.every((p) => e.khong[p.khoa] || e.o[p.khoa] === 'du');
/** Em cần làm phần `k`? */
const can = (e: Pick<EmBc, 'khong'>, k: string) => !e.khong[k];

/**
 * TAB "BÁO CÁO PH" CỦA HỒ SƠ LỚP (Đợt 42d-2, khung `thiet-ke/v75` màn 8, N494 ⑥): đợt + hạn + phần còn lại · thẻ từng phần (n/m, người viết) · danh sách HV và form một HV
 * ngay tại chỗ (`VietTaiTab`, ruột chung `RuotVietBc`). Màn nhỏ giữ thẻ HV và khung viết. Đợt nằm trên URL (`?dot=`). Lưu xong cập nhật số tại chỗ, không tải lại bảng.
 */
export function TabBaoCaoPh({ lopId, ct, dot, onDot, onDuHet, onDoiDot, viet, onViet }: {
  lopId: number; ct: string | null; dot: string | null; onDot: (ma: string | null) => void;
  /** AU-GON B3-10: tới từ việc "Viết ›" (`?viet=1`) → tự mở panel viết phần của mình ở em đầu còn thiếu, rồi gỡ tham số. */
  viet?: boolean; onViet?: () => void;
  /** BC-DOT-QL: đợt vừa bỏ / thêm / khôi phục — chip trên tab (ở trang lớp) đọc lại. */
  onDoiDot?: () => void;
  /** RA-LOI-0611 (PTA 06/11): đợt đang xem đủ mọi em mọi phần? — tính từ bảng đã nạp + ô vừa lưu, không thêm request (chip "quá hạn" trên tab tắt tại chỗ). */
  onDuHet?: (dot: string, du: boolean) => void;
}) {
  const { data: tho, loading, error, reload, setData } = useApi<TrangBc>(duongTrang(lopId, dot), [lopId, dot]);
  /* Tên phần đến từ máy chủ bằng tiếng Việt ("Chung", "Nhận xét chung") — dịch một chỗ cho mọi nơi vẽ. */
  const data = useMemo(() => tho && { ...tho, phan: tho.phan.map((p) => ({ ...p, ngan: dich(p.ngan), ten: dich(p.ten) })) }, [tho]);
  const dotDang = useRef<string | null>(null);   // N281: đợt đang vẽ (null = đã rời tab)
  useEffect(() => { dotDang.current = data?.dot ?? null; return () => { dotDang.current = null; }; }, [data?.dot]);
  const dt = useDienThoai();
  const toiId = useSession().session?.user?.id ?? null;
  const [mo, setMo] = useState<Mo | null>(null);   // màn nhỏ: khung viết
  /** Phần đang viết tại chỗ. `em` 0 = HV đầu còn thiếu; `lan` đổi = dựng lại form (mở từ việc "Viết ›"). */
  const [cho, setCho] = useState<{ phan: string | null; em: number; lan: number }>({ phan: null, em: 0, lan: 0 });
  const [emDang, setEmDang] = useState<number | null>(null);
  const tay = useRef<VietBc | null>(null);
  const tk = useThamKhao(lopId, data?.dot);
  /* Lưu trong panel → ô bảng đổi tại chỗ (khoá `em:phần`). */
  const [doi, setDoi] = useState<Record<string, OBc>>({});
  useEffect(() => setDoi({}), [data]);
  useEffect(() => {
    if (!data?.dot || !onDuHet) return;
    const ds = data.em.filter((e) => !e.bo);
    onDuHet(data.dot, ds.length > 0 && ds.every((e) => data.phan.every((p) => e.khong[p.khoa] || (doi[`${e.id}:${p.khoa}`] ?? e.o[p.khoa]) === 'du')));
  }, [data, doi]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!viet || !data?.dot) return;
    const ph = data.phan.find(cotMinhViet);
    const e = ph && data.em.find((x) => !x.bo && can(x, ph.khoa) && oMinhViet(ph, x, toiId) && x.o[ph.khoa] !== 'du');
    if (ph && e) { if (dt) setMo({ phan: ph.khoa, em: e.id }); else void (tay.current?.roi() ?? Promise.resolve(true)).then((xong) => { if (xong) setCho((x) => ({ phan: ph.khoa, em: e.id, lan: x.lan + 1 })); }); }
    onViet?.();
  }, [viet, data]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [them, setThem] = useState(false);
  const [hopXuat, setHopXuat] = useState(false);
  const nutXuat = useRef<HTMLButtonElement>(null);
  const [hop, setHop] = useState<'bo' | 'them' | 'sua' | null>(null);
  const [datNhanh, setDatNhanh] = useState(false);
  const nutDatNhanh = useRef<HTMLButtonElement>(null);
  const { homNay } = useNgayNghiepVu();
  const bo = useMemo(() => data?.lop.bo ?? boPhanBc(ct), [data?.lop.bo, ct]);
  const toast = useToast();
  /* BO-BAO-CAO-PH (chủ SP 26/11 "cho chọn tick nhiều đi"): tick em (Head / Quản trị / Admin) → thanh dính đáy "Không báo cáo · n em" / "Khôi phục · n em". Đổi đợt = bỏ chọn. */
  const chonGoc = useChonNhieu();
  const [dangBo, setDangBo] = useState(false);
  useEffect(() => chonGoc.tatCa([], false), [lopId, dot]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* BC-PH-KY-NANG (chủ SP 28/11): kỹ năng không cần báo cáo của các em đã tick — [] = cả em. Chọn một em đã bỏ kỹ năng → chọn sẵn đúng kỹ năng đó. */
  const [kyBo, setKyBo] = useState<string[]>([]);
  /* PTA chốt 28/11 ("kĩ năng nào không cần HOẶC CÓ CẦN"): kỹ năng em không học mà vẫn cần báo cáo — ghi đè "Không học". */
  const [kyCan, setKyCan] = useState<string[]>([]);
  const chonKey = [...chonGoc.chon].sort().join(',');
  useEffect(() => {
    const mot = chonGoc.chon.size === 1 ? data?.em.find((e) => chonGoc.chon.has(e.id)) : null;
    setKyBo(mot && !mot.bo ? Object.keys(mot.khong).filter((k) => mot.khong[k] === 'bo') : []);
    setKyCan(mot && !mot.bo ? mot.ghiDe : []);
  }, [chonKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* "Không ghi điểm" lúc xuất (chủ SP 28/11): bỏ tick → tệp xuất không có điểm (mọi em, mọi phần). */
  const [ghiDiem, setGhiDiem] = useState(true);
  /* N232 (chủ SP 15/12): xuất MẶC ĐỊNH Anh + Việt; tick "Chỉ tiếng Anh" → giữ chữ GV viết. */
  const [banGoc, setBanGoc] = useState(false);
  /* Xuất Excel (PR b) / PDF (BCPH-PDF): `null` = không đang xuất · "xlsx:0" = cả lớp · "pdf:{id em}". File = ảnh lúc bấm; không đánh dấu "đã xuất". */
  const [dangXuat, setDangXuat] = useState<string | null>(null);
  const [td, setTd] = useState<[number, number] | null>(null);   // tiến độ PDF cả lớp: [em đang dựng, tổng]
  const xuat = async (emId: number | null, kieu: KieuXuat = 'xlsx') => {
    if (dangXuat !== null || !data?.dot) return;
    setDangXuat(`${kieu}:${emId ?? 0}`); setTd(null);
    try {
      toast.push('ok', chuDaTao(await taiBc(kieu, lopId, data.dot, emId, (i, n) => setTd([i, n]), { ghiDiem, banGoc })));
    } catch (e: any) {
      toast.push('error', e?.message ?? t('Chưa tạo được file.'));
    } finally { setDangXuat(null); }
  };
  /* RA-LOI-0611: `?dot=` không còn trong lịch lớp (tuần thi đã dời, link cũ) → về đợt mặc định thay vì kẹt ở màn lỗi 404. */
  useEffect(() => { if (error?.status === 404 && dot) onDot(null); }, [error, dot]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (loading || !data || !bo) return <Skeleton rows={6} />;
  const tatCa = data.em.map((e) => ({ ...e, o: { ...e.o, ...Object.fromEntries(data.phan.flatMap((p) => (`${e.id}:${p.khoa}` in doi ? [[p.khoa, doi[`${e.id}:${p.khoa}`]]] : []))) } }));
  /* BO-BAO-CAO-PH: `em` = em CẦN báo cáo đợt này (mọi số đếm, ô viết, Đặt nhanh); `emBo` = em Head / Quản trị / Admin đã bỏ — dòng mờ cuối bảng. */
  const em = tatCa.filter((e) => !e.bo);
  const emBo = tatCa.filter((e) => e.bo);
  const soDu = em.filter((e) => emDuHet(e, data.phan)).length;
  /* Phần của người xem còn bao nhiêu ô (HV × phần, ô `oMinhViet`); không có phần của mình thì không ghi. */
  const phanToi = data.phan.filter(cotMinhViet);
  const thieuO = (p: PhanCot, e: EmBc) => can(e, p.khoa) && e.o[p.khoa] !== 'du';
  const toiCon = phanToi.length && em.length ? em.reduce((n, e) => n + phanToi.filter((p) => oMinhViet(p, e, toiId) && thieuO(p, e)).length, 0) : null;
  const dotHien = data.dsDot.find((d) => d.ma === data.dot);
  const mo_ = (phan: PhanCot, emId: number) => setMo({ phan: phan.khoa, em: emId });   // N172 (chủ SP 08/12): mọi người mở cùng form; không viết được → form khoá chỉ đọc
  const nhanO = (e: { ten: string }, p: PhanCot, o: OBc) => `${e.ten} · ${p.ngan} · ${o === 'du' ? t('Đủ') : o === 'nhap' ? t('Nháp') : t('Chưa viết')}`;
  const nhanKhong = (k: 'khong_hoc' | 'bo') => (k === 'khong_hoc' ? t('Không học') : t('Không cần'));
  /* Số em cần phần `k` (mẫu số "n/N" từng cột). */
  const canPhan = (k: string) => em.filter((e) => can(e, k));

  /* BC-DOT-QL: QL / Quản trị / Admin bỏ đợt (hoặc xoá đợt thêm) · thêm đợt bất chợt · khôi phục đợt bỏ. Mọi việc có Hoàn tác (toast). */
  const sauDoi = (ma?: string | null) => { onDoiDot?.(); if (ma !== undefined && ma !== dot) onDot(ma); else reload(); };
  const loiToast = (e: any) => toast.push('error', e?.message ?? t('Không lưu được'));
  /* N281: Head / GĐCN / Admin / QT sửa hạn đợt tính ngay tại chữ hạn (`DongHan`: lưu ngay, "✓ Đã lưu · Hoàn tác", Về mặc định) — chỉ vẽ lại đợt vừa đổi. */
  const luuHan = async (ma: string, han: string | null, hanCu: string | null, hoanTac?: boolean) => {
    const r = await guiDotBc({ viec: 'han', classId: lopId, ma, han, hanCu, ...(hoanTac ? { hoanTac } : {}) }).catch((e) => {
      if (dotDang.current !== ma) toast.push('error', `${t('Hạn {dot} chưa lưu', { dot: dich(data!.dsDot.find((x) => x.ma === ma)?.nhan ?? '') })} · ${e?.message ?? ''}`);   // đã sang đợt / tab khác: ô sửa không còn để báo
      throw e;
    });
    lamMoiBaoCaoPh(); onDoiDot?.();
    setData((d) => ({ ...(d ?? data!), dsDot: (d ?? data!).dsDot.map((x) => (x.ma === ma ? { ...x, han: r.han ?? x.han, hanGoc: r.hanGoc ?? null } : x)) }));
  };
  const khoiPhuc = async () => {
    const d = data.daBo!;
    try {
      await guiDotBc({ viec: 'khoi-phuc', classIds: [lopId], ma: d.ma }); lamMoiBaoCaoPh();
      toast.hoanTac(t('Đã khôi phục đợt {dot}', { dot: dich(d.nhan) }), async () => {
        try { await guiDotBc({ viec: 'bo', classIds: [lopId], ma: d.ma }); lamMoiBaoCaoPh(); toast.push('ok', t('Đã hoàn tác')); sauDoi(null); } catch (e) { loiToast(e); }
      }, { key: `bc-dot:${lopId}` });
      sauDoi(d.ma);
    } catch (e) { loiToast(e); }
  };
  const xoaDotThem = async () => {
    const dx = dotHien ?? data.sapMo;   // LG-2: đợt sắp mở xoá cùng đường
    if (!dx) return;
    const ids = [Number(dx.ma.slice(5))];
    try {
      await guiDotBc({ viec: 'xoa', dotIds: ids }); lamMoiBaoCaoPh();
      toast.hoanTac(t('Đã xoá đợt {dot}', { dot: dich(dx.nhan) }), async () => {
        try { await guiDotBc({ viec: 'hoan-xoa', dotIds: ids }); lamMoiBaoCaoPh(); toast.push('ok', t('Đã hoàn tác')); sauDoi(dx.ma); } catch (e) { loiToast(e); }
      }, { key: `bc-dot:${lopId}` });
      sauDoi(null);
    } catch (e) { loiToast(e); }
  };
  /* BO-BAO-CAO-PH: bỏ / khôi phục báo cáo các em đã tick, đợt này — làm ngay, MỘT toast Hoàn tác cho cả lô (không hộp hỏi: khôi phục được, bài đã viết giữ). */
  const chon = { ...chonGoc, bat: data.quyetDot };
  const daChon = tatCa.filter((e) => chonGoc.chon.has(e.id));
  /* BC-PH-KY-NANG: "Khôi phục" cả em bỏ lẫn em đã bỏ một số kỹ năng. */
  const coBoKy = (e: EmBc) => Object.values(e.khong).includes('bo') || e.ghiDe.length > 0;
  const chonCan = daChon.filter((e) => !e.bo), chonBo = daChon.filter((e) => e.bo || coBoKy(e));
  type QuyetDinh = 'em' | /** N531: Hoàn tác về "tự Không báo cáo". */ 'tu_dong' | { bo: string[]; can: string[] } | null;
  const gui = async (ids: number[], q: QuyetDinh) => (await api.post<{ doi: number[]; truoc: Record<string, QuyetDinh> }>(`/classes/${lopId}/bao-cao-ph/bo-em`,
    { dot: data.dot, studentIds: ids, ...(q === null ? { khoiPhuc: true } : q === 'tu_dong' ? { veLuat: true } : q === 'em' ? {} : { phan: q.bo, can: q.can }) }));
  const nganKy = (ds: string[]) => ds.map((k) => data.phan.find((p) => p.khoa === k)?.ngan ?? k).join(' · ');
  /* "Không báo cáo W2 · Cần báo cáo W1" — chữ của nút và toast. */
  const chuKy = (q: { bo: string[]; can: string[] }) => [q.bo.length ? t('Không báo cáo {ky}', { ky: nganKy(q.bo) }) : null,
    q.can.length ? t('Cần báo cáo {ky}', { ky: nganKy(q.can) }) : null].filter(Boolean).join(' · ');
  const boEm = async (ds: { id: number; ten: string }[], q: QuyetDinh) => {
    if (!ds.length || dangBo) return;
    const ai = ds.length === 1 ? ds[0].ten : t('{n} HV', { n: ds.length });
    const nhan = q === null ? t('Đã khôi phục báo cáo · {ten}', { ten: ai })
      : typeof q === 'string' ? t('Không báo cáo · {ten}', { ten: ai }) : `${chuKy(q)} · ${ai}`;
    setDangBo(true);
    try {
      const r = await gui(ds.map((e) => e.id), q); lamMoiBaoCaoPh();
      chonGoc.tatCa([], false);
      if (r.doi.length) {
        /* Hoàn tác: trả từng em về đúng quyết định trước (không bỏ / bỏ cả em / bỏ đúng các kỹ năng cũ) — gom em cùng quyết định, mỗi nhóm một lần gửi. */
        const nhom = new Map<string, number[]>();
        for (const id of r.doi) { const k = JSON.stringify(r.truoc?.[id] ?? null); nhom.set(k, [...(nhom.get(k) ?? []), id]); }
        toast.hoanTac(nhan, async () => {
          try {
            for (const [k, ids] of nhom) await gui(ids, JSON.parse(k));
            lamMoiBaoCaoPh(); toast.push('ok', t('Đã hoàn tác')); sauDoi();
          } catch (x) { loiToast(x); }
        }, { key: `bc-bo-em:${lopId}` });
      }
      sauDoi();
    } catch (x) { loiToast(x); } finally { setDangBo(false); }
  };
  const kyNang = data.phan.filter((p) => p.khoa !== 'chung');
  /* Hàng "Cần báo cáo": chỉ kỹ năng có em đã chọn KHÔNG học (môn đăng ký). Bật một kỹ năng ở hàng này thì gỡ nó khỏi "Không cần" và ngược lại. */
  const kyKhongHoc = kyNang.filter((p) => chonCan.some((e) => e.khongHoc.includes(p.khoa)));
  const theoThuTu = (ds: string[]) => kyNang.map((y) => y.khoa).filter((k) => ds.includes(k));
  const bat = (k: string, hang: 'bo' | 'can') => {
    const [cua, khac] = hang === 'bo' ? [setKyBo, setKyCan] : [setKyCan, setKyBo];
    cua((x) => (x.includes(k) ? x.filter((y) => y !== k) : theoThuTu([...x, k])));
    khac((x) => x.filter((y) => y !== k));
  };
  const kyQuyet = kyBo.length || kyCan.length ? { bo: kyBo, can: kyCan } : null;
  const nutKy = (p: PhanCot, on: boolean, hang: 'bo' | 'can') => (
    <button key={p.khoa} type="button" aria-pressed={on} title={p.ten} className={`btn btn-sm min-h-[44px] min-w-[44px] justify-center sm:min-h-0 ${on ? NUT_BAT : ''}`}
      onClick={() => bat(p.khoa, hang)}>{p.ngan}</button>
  );
  /** Đổi phần, đổi đợt: đẩy lưu và chờ xong; còn ô lỗi thì ở lại. */
  const roi = async (viec: () => void) => { if (!tay.current || await tay.current.roi()) viec(); };
  const doiDot = (ma: string | null) => void roi(() => onDot(ma));
  const thanhChon = data.quyetDot && (
    <ThanhChonNhieu chon={chon} dangChay={dangBo} onViec={(k) => void roi(() => void (k === 'bo' ? boEm(chonCan, kyQuyet ?? 'em') : boEm(chonBo, null)))}
      /* Chọn tại chỗ trên thanh: "Cả em" hoặc từng kỹ năng không cần / cần báo cáo (bấm lại để bỏ chọn) — không mở hộp. */
      dongTren={chonCan.length > 0 && (
        <span className="grid gap-1.5">
          <span role="group" aria-label={t('Không cần báo cáo')} className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 min-w-[124px] text-[13px] text-slate-400">{t('Không cần báo cáo')}</span>
            <button type="button" aria-pressed={!kyQuyet} className={`btn btn-sm min-h-[44px] sm:min-h-0 ${!kyQuyet ? NUT_BAT : ''}`} onClick={() => { setKyBo([]); setKyCan([]); }}>{t('Cả HV')}</button>
            {kyNang.map((p) => nutKy(p, kyBo.includes(p.khoa), 'bo'))}
          </span>
          {kyKhongHoc.length > 0 && (
            <span role="group" aria-label={t('Cần báo cáo')} className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 min-w-[124px] text-[13px] text-slate-400">{t('Cần báo cáo')}</span>
              {kyKhongHoc.map((p) => nutKy(p, kyCan.includes(p.khoa), 'can'))}
              <span className="text-[12px] text-slate-400">{t('dù không học')}</span>
            </span>
          )}
        </span>
      )}
      viec={[
        ...(chonCan.length ? [{ key: 'bo', nhan: kyQuyet ? `${chuKy(kyQuyet)} · ${t('{n} HV', { n: chonCan.length })}` : t('Không báo cáo · {n} HV', { n: chonCan.length }), chinh: true }] : []),
        ...(chonBo.length ? [{ key: 'khoi-phuc', nhan: t('Khôi phục · {n} HV', { n: chonBo.length }), chinh: !chonCan.length }] : []),
      ]} />
  );
  const oTick = (e: { id: number; ten: string }) => data.quyetDot && <OChon chon={chon} id={e.id} ten={e.ten} />;
  /* N531: không ai bấm (`luc` rỗng) = tự miễn vì mới lên FT một tuần. */
  const nhanBo = (b: { ten: string | null; luc: string }) => [t('Không báo cáo'), b.luc ? b.ten : t('FT 1 tuần'), b.luc ? ngay(b.luc, homNay) : null].filter(Boolean).join(' · ');
  const nutDot = 'btn btn-sm min-h-[44px] font-semibold sm:min-h-0';
  /* Phần người xem đặt nhanh được = phần viết được (GV đúng phần · QL viết hộ — như quyền máy chủ) có tiêu chí. */
  const phanDat = data.dot && em.length ? data.phan.filter((p) => (cotMinhViet(p) || data.vietHo) && canPhan(p.khoa).length && bo.some((x) => x.khoa === p.khoa && tieuChiPhan(x).length > 0)) : [];
  const mucDot = !data.quyetDot ? [] : [
    { key: 'them', nhan: t('+ Đợt báo cáo'), onChon: () => setHop('them') },
    ...(data.sapMo || (data.dot && dotHien?.them) ? [{ key: 'sua', nhan: t('Sửa đợt'), onChon: () => setHop('sua') }, { key: 'xoa', nhan: t('Xoá đợt'), nguyHiem: true, onChon: () => void xoaDotThem() }] : []),
    ...(data.dot && dotHien && !dotHien.them ? [{ key: 'bo', nhan: t('Không báo cáo đợt này'), onChon: () => setHop('bo') }] : []),
  ];
  const congCu = (
    <div className="bbc-dau">
      <ChonDangNut aria-label={t('Đợt báo cáo')} value={data.dot ?? data.daBo?.ma ?? data.sapMo?.ma ?? ''} onChange={(ev) => doiDot(ev.target.value || null)}>
        {!data.dot && !data.daBo && !data.sapMo && <option value="">—</option>}
        {data.dsSapMo.length > 0 && <optgroup label={t('Sắp mở')}>{data.dsSapMo.map((d) => <option key={d.ma} value={d.ma}>{dich(d.nhan)} · {t('Sắp mở {ngay}', { ngay: ngay(d.mo, homNay) })}</option>)}</optgroup>}
        {data.dsDot.map((d) => <option key={d.ma} value={d.ma}>{dich(d.nhan)}</option>)}
        {data.dsBo.length > 0 && <optgroup label={t('Không báo cáo')}>{data.dsBo.map((d) => <option key={d.ma} value={d.ma}>{dich(d.nhan)}</option>)}</optgroup>}
      </ChonDangNut>
      {data.sapMo && !data.dot && <span className="font-semibold text-soon">{t('Sắp mở {ngay}', { ngay: ngay(data.sapMo.mo, homNay) })}</span>}
      {/* N281: cả lớp đủ → hạn như việc đã xong (xám, không ⚠); Head / GĐCN / Admin / QT bấm hạn đợt tính để sửa (đợt thêm: "Sửa đợt"). */}
      {dotHien ? <span className="inline-flex items-center gap-1.5"><span className="text-dim">{t('Hạn')}</span><DongHan key={dotHien.ma} gon noi toiThieu={dotHien.mo} han={dotHien.han} hanMacDinh={dotHien.hanGoc ?? dotHien.han} hanChon={dotHien.hanGoc ? dotHien.han : null}
        xong={em.length > 0 && soDu === em.length} suaDuoc={data.quyetDot && !dotHien.them} onLuu={(han, hanCu, hoanTac) => luuHan(dotHien.ma, han, hanCu, hoanTac)} onTaiLai={reload} /></span>
        : !data.dot && data.sapMo && <ChipHan loai="viec-van-hanh" han={data.sapMo.han} vien />}
      {data.dot && toiCon !== null && (toiCon > 0
        ? <span className="font-semibold tabular-nums text-soon">{t('Bạn còn {n} phần', { n: toiCon })}</span>
        : <span className="font-semibold text-ok">✓ {t('Xong phần của bạn')}</span>)}
      <span className="flex-1" />
      {/* BAO-PH-DAT-NHANH (chủ SP 15/11). Chỉ khi người xem viết được một phần có tiêu chí. */}
      {phanDat.length > 0 && <button ref={nutDatNhanh} type="button" className="btn" aria-haspopup="dialog" aria-expanded={datNhanh} onClick={() => void roi(() => { setMo(null); setDatNhanh((x) => !x); })}>{t('Đặt nhanh')}</button>}
      {data.xuat && data.dot && <button ref={nutXuat} type="button" className="btn" aria-haspopup="dialog" aria-expanded={hopXuat} onClick={() => void roi(() => setHopXuat((x) => !x))}>
        {dangXuat ? chuDangXuat(dangXuat.split(':')[0] as KieuXuat, td) : t('Xuất')}</button>}
      <MenuDong muc={mucDot} nhan={t('Đợt báo cáo')} giuMenu lopNut="btn w-9 justify-center px-0" />
    </div>
  );
  const emXuat = emDang && !dt ? em.find((e) => e.id === emDang) ?? null : null;
  const cotDang = data.phan.find((p) => p.khoa === cho.phan) ?? data.phan.find(cotMinhViet) ?? data.phan[0];
  const hopDot = hop && (
    <HopDotBaoCaoPh kieu={hop} lopId={lopId} lopMa={data.lop.ma} chiNhanh={data.lop.cn} ft={data.lop.ft}
      dot={hop === 'bo' && dotHien ? { ma: dotHien.ma, nhan: dotHien.nhan } : undefined}
      sua={hop === 'sua' ? data.sapMo ?? (dotHien?.them ? { ...dotHien, id: Number(dotHien.ma.slice(5)) } : undefined) : undefined}
      onClose={() => setHop(null)} onDone={sauDoi} />
  ) || (hopXuat && data.xuat && data.dot && (
    <HopXuat neo={nutXuat} soHv={em.length} hv={emXuat} dang={dangXuat ? chuDangXuat(dangXuat.split(':')[0] as KieuXuat, td) : null} tuy={{ ghiDiem, banGoc }}
      onTuy={(x) => { setGhiDiem(x.ghiDiem); setBanGoc(x.banGoc); }} onTai={(kieu, id) => void xuat(id, kieu).then(() => setHopXuat(false))} onDong={() => setHopXuat(false)} />
  )) || (datNhanh && data.dot && phanDat.length > 0 && (
    <HopDatNhanh neo={nutDatNhanh} lopId={lopId} lopMa={data.lop.ma} dot={data.dot} bo={bo}
      phan={phanDat.map((p) => ({ khoa: p.khoa, ngan: p.ngan, ten: p.khoa === 'chung' ? t('Nhận xét chung') : p.ten, vietHo: !cotMinhViet(p), conThieu: canPhan(p.khoa).some((e) => e.o[p.khoa] !== 'du') }))} dau={dt ? undefined : cotDang?.khoa}
      onDoi={(ds) => { setDoi((x) => ({ ...x, ...ds })); tay.current?.taiLaiHet(); }} onDong={() => setDatNhanh(false)} />
  ));
  if (!data.dot) {
    return (
      <section className="card p-4">
        {congCu}
        {data.sapMo ? (
          <div className="rounded-lg border px-4 py-5 text-center" style={{ borderColor: 'var(--line)' }}>
            <h2 className="m-0 text-[16px] font-bold text-slate-100">{dich(data.sapMo.nhan)} · {t('Sắp mở {ngay}', { ngay: ngay(data.sapMo.mo, homNay) })}</h2>
            <p className="m-0 mt-1 text-sm text-slate-400">{t('Hạn {ngay}', { ngay: ngay(data.sapMo.han, homNay) })}</p>
          </div>
        ) : data.daBo ? (
          <div className="rounded-lg border px-4 py-5 text-center" style={{ borderColor: 'var(--line)' }}>
            <h2 className="m-0 text-[16px] font-bold text-slate-300">{dich(data.daBo.nhan)} · {t('Không báo cáo')}</h2>
            <p className="m-0 mt-1 text-sm text-slate-400">{t('Bài đã viết vẫn còn; khôi phục là hiện lại.')}</p>
            <button type="button" className={`${nutDot} mt-3`} onClick={() => void khoiPhuc()}>{t('Khôi phục')}</button>
          </div>
        ) : (
          <div className="px-4 py-6 text-center">
            <h2 className="m-0 text-[16px] font-bold text-slate-100">{t('Chưa có đợt')}</h2>
            {data.dotDau && <p className="m-0 mt-1 text-sm text-slate-400">{t('Đợt đầu: {dot}', { dot: dich(data.dotDau) })}</p>}
          </div>
        )}
        {hopDot}
      </section>
    );
  }

  const panel = dt && mo && (() => {
    const ph = bo.find((p) => p.khoa === mo.phan)!;
    const cot = data.phan.find((p) => p.khoa === mo.phan)!;
    const capNhat = (sid: number, o: OBc) => setDoi((x) => ({ ...x, [`${sid}:${mo.phan}`]: o }));
    const phanTiep = data.phan.filter((p) => cotMinhViet(p) && p.khoa !== mo.phan);
    return <PanelVietBc key={`${mo.phan}:${data.dot}`} lopId={lopId} lopMa={data.lop.ma} dot={data.dot!} phan={ph} emDau={mo.em} {...nguoiVietPanel(data, cot, lopId, toiId)} tk={tk} onDoi={capNhat}
      chiDoc={cotMinhViet(cot) || data.vietHo ? undefined : LY_DO_CHI_DOC()}
      phanTiep={phanTiep.map((p) => ({ khoa: p.khoa, ten: p.ten, thieu: canPhan(p.khoa).filter((e) => oMinhViet(p, e, toiId) && e.o[p.khoa] !== 'du').map((e) => e.id) }))}
      onPhanTiep={(k, emId) => setMo({ phan: k, em: emId })} onDong={() => setMo(null)} />;
  })();

  if (dt) {
    /* 375 (mockup g2): hàng "Phần của bạn" (lối viết) + thẻ em (Thiếu / Nháp theo phần; tên phần bấm được) + dòng đếm Đủ. */
    const cuaToi = data.phan.filter(cotMinhViet);
    const hien = them ? em : em.slice(0, 8);
    return (
      <section className="card p-3">
        {congCu}
        {cuaToi.length > 0 && (
          <div className="mb-2">
            <p className="m-0 mb-1.5 text-[13px] font-medium text-slate-400">{t('Phần của bạn')}</p>
            <div className="grid grid-cols-2 gap-2">
              {cuaToi.map((p) => {
                const ds = canPhan(p.khoa).filter((e) => oMinhViet(p, e, toiId));
                const n = ds.filter((e) => e.o[p.khoa] === 'du').length;
                const dau = ds.find((e) => e.o[p.khoa] !== 'du') ?? ds[0];
                return <button key={p.khoa} type="button" className="btn min-h-[44px] justify-center font-semibold" disabled={!dau} title={dau ? undefined : t('Lớp chưa có học viên')}
                  onClick={() => dau && setMo({ phan: p.khoa, em: dau.id })}>{t('Viết {phan} · {n}/{tong}', { phan: p.ngan, n, tong: ds.length })}</button>;
              })}
            </div>
            {/* S4-GD (đề xuất 14): nút "Viết …" mờ vì lớp chưa có em — nói lý do ngay dưới nút (375 không có tooltip). */}
            {!em.length && <p className="m-0 mt-1.5 text-[12px] text-slate-400">{t('Lớp chưa có học viên')}</p>}
          </div>
        )}
        <ul className="m-0 list-none divide-y p-0" style={{ borderColor: 'var(--line)' }}>
          {hien.map((e) => {
            const thieu = data.phan.filter((p) => can(e, p.khoa) && !e.o[p.khoa]);
            const nhap = data.phan.filter((p) => can(e, p.khoa) && e.o[p.khoa] === 'nhap');
            const khong = data.phan.filter((p) => !can(e, p.khoa));
            const nutPhan = (p: PhanCot) => (
              <button key={p.khoa} type="button" onClick={() => mo_(p, e.id)} aria-label={nhanO(e, p, e.o[p.khoa])}
                className={`inline-flex min-h-[32px] appearance-none items-center border-0 bg-transparent px-0.5 font-bold ${cotMinhViet(p) ? 'text-[color:var(--accent)]' : 'text-slate-100'} tai-cho`}>{p.ngan}</button>
            );
            return (
              <li key={e.id} className="py-2">
                {/* BO-BAO-CAO-PH: "Không báo cáo" trên dòng tên — dòng Thiếu / Nháp giữ cả bề ngang. */}
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-2">{oTick(e)}<Link className="ten-ho-so min-w-0 text-[14px]" to={`/hoc-vien/${e.id}`}>{e.ten}</Link></span>
                </div>
                {!thieu.length && !nhap.length && <div className="text-[13px] text-slate-400">✓ {t('đủ')}</div>}
                {thieu.length > 0 && <div className="flex flex-wrap items-center gap-x-1 text-[13px] text-slate-400">{t('Thiếu')} {thieu.map((p, i) => <Fragment key={p.khoa}>{i > 0 && <span aria-hidden>·</span>}{nutPhan(p)}</Fragment>)}</div>}
                {nhap.length > 0 && <div className="flex flex-wrap items-center gap-x-1 text-[13px] text-soon">{t('Nháp')} {nhap.map((p, i) => <Fragment key={p.khoa}>{i > 0 && <span aria-hidden>·</span>}{nutPhan(p)}</Fragment>)}</div>}
                {/* BC-PH-KY-NANG: phần em không cần làm — một dòng mờ, không bấm. */}
                {khong.length > 0 && <div className="text-[13px] text-slate-400">{(['khong_hoc', 'bo'] as const).map((k) => {
                  const ds = khong.filter((p) => e.khong[p.khoa] === k);
                  return ds.length ? `${nhanKhong(k)} ${ds.map((p) => p.ngan).join(' · ')}` : null;
                }).filter(Boolean).join(' · ')}</div>}
              </li>
            );
          })}
        </ul>
        {!them && em.length > 8 && <button type="button" className="btn mt-2 min-h-[44px] font-semibold" onClick={() => setThem(true)}>{t('Xem thêm {n} HV', { n: em.length - 8 })}</button>}
        {/* BO-BAO-CAO-PH: em đã bỏ — danh sách mờ riêng sau mọi em cần báo cáo; Khôi phục bấm thẳng (Head / Quản trị / Admin). */}
        {emBo.length > 0 && (
          <ul className="m-0 mt-2 list-none divide-y border-t p-0" style={{ borderColor: 'var(--line)' }}>
            {emBo.map((e) => (
              <li key={e.id} className="row-muted py-2">
                <span className="inline-flex min-w-0 items-center gap-2">{oTick(e)}<Link className="ten-ho-so min-w-0 text-[14px]" to={`/hoc-vien/${e.id}`}>{e.ten}</Link></span>
                <div className="text-[13px]">{nhanBo(e.bo!)}</div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-x-3 border-t pt-2 text-[12px] text-slate-400" style={{ borderColor: 'var(--line-strong)' }}>
          {/* BC-PH-KY-NANG (PTA rà #2335): mẫu số theo từng cột = em cần phần đó (như hàng Đủ ở 1440). */}
          <span>{t('Đủ')}</span>
          {data.phan.map((p) => <span key={p.khoa}>{p.ngan} <b className="tabular-nums text-slate-100">{canPhan(p.khoa).filter((e) => e.o[p.khoa] === 'du').length}</b>/{canPhan(p.khoa).length}</span>)}
        </div>
        {thanhChon}
        {panel}
        {hopDot}
      </section>
    );
  }

  const phDang = bo.find((p) => p.khoa === cotDang?.khoa);
  const doiPhan = (k: string, emId = 0) => { if (k !== cotDang?.khoa) void roi(() => setCho((x) => ({ phan: k, em: emId, lan: x.lan }))); };
  /** Bỏ / khôi phục từ form một HV: đẩy lưu bài đang mở trước (bài đã viết vẫn giữ). */
  const boTuForm = (e: { id: number; ten: string }, q: QuyetDinh) => void roi(() => void boEm([e], q));
  const boKy = (e: EmBc) => Object.keys(e.khong).filter((k) => e.khong[k] === 'bo');
  const emKhong: EmKhong[] = !cotDang ? [] : tatCa.filter((e) => e.bo || !can(e, cotDang.khoa)).map((e) => {
    const ly = e.bo ? 'em' : e.khong[cotDang.khoa], k = cotDang.khoa;
    const q: QuyetDinh = ly === 'bo' ? { bo: boKy(e).filter((x) => x !== k), can: e.ghiDe } : { bo: boKy(e), can: theoThuTu([...e.ghiDe, k]) };
    return { id: e.id, ten: e.ten, dob: e.dob, nhan: ly === 'khong_hoc' ? t('Không học') : t('Không báo cáo'), than: (
      <div className="bbc-kbc">
        <b>{e.bo ? nhanBo(e.bo) : ly === 'khong_hoc' ? t('Không học {phan}', { phan: cotDang.ten }) : t('Không báo cáo {ky}', { ky: cotDang.ten })}</b>
        {data.quyetDot && <button type="button" className="btn" disabled={dangBo} onClick={() => boTuForm(e, e.bo || (ly === 'bo' && !q.bo.length && !q.can.length) ? null : q)}>{ly === 'khong_hoc' ? t('Cần báo cáo') : t('Khôi phục')}</button>}
      </div>
    ) };
  });
  return (
    <section className="card p-4" aria-label={`${t('Báo cáo PH')} · ${dich(dotHien!.nhan)}`}>
      {congCu}
      {!tatCa.length ? <p className="m-0 py-6 text-center text-sm text-dim">{t('Lớp chưa có học viên')}</p> : cotDang && phDang && <>
        <div className="bbc-the" style={{ '--n': data.phan.length } as React.CSSProperties}>
          {data.phan.map((p) => <ThePhanBc key={p.khoa} p={p} du={canPhan(p.khoa).filter((e) => e.o[p.khoa] === 'du').length} tong={canPhan(p.khoa).length} chon={p.khoa === cotDang.khoa} onChon={() => doiPhan(p.khoa)}
            doi={data.doiNguoi ? { lopId, dot: data.dot! } : null} />)}
        </div>
        <VietTaiTab key={`${cotDang.khoa}:${data.dot}:${cho.lan}`} data={data} lopId={lopId} cot={cotDang} phan={phDang} emDau={cho.em} tk={tk} tay={tay} khong={emKhong} oTick={data.quyetDot ? oTick : undefined}
          onLuu={(sid, o) => setDoi((x) => ({ ...x, [`${sid}:${cotDang.khoa}`]: o }))} onEm={setEmDang} onPhan={doiPhan}
          thieu={(k, id) => { const p = data.phan.find((x) => x.khoa === k), e = em.find((x) => x.id === id); return !!p && !!e && thieuO(p, e) && (cotMinhViet(p) ? oMinhViet(p, e, toiId) : data.vietHo); }}
          khongBc={data.quyetDot ? (e) => {
            const x = em.find((y) => y.id === e.id);
            return x && <NutKhongBc phan={cotDang} dang={dangBo} onCa={() => boTuForm(x, 'em')} onPhan={() => boTuForm(x, { bo: theoThuTu([...boKy(x), cotDang.khoa]), can: x.ghiDe.filter((k) => k !== cotDang.khoa) })} />;
          } : undefined} />
      </>}
      {thanhChon}
      {hopDot}
    </section>
  );
}

/** Thẻ một phần: cả ô là nút đổi phần; tên người viết là nút riêng nằm trên (`ONguoiViet`), bấm tên không đổi phần. */
function ThePhanBc({ p, du, tong, chon, onChon, doi }: { p: PhanCot; du: number; tong: number; chon: boolean; onChon: () => void; /** Người xem đổi được người viết. */ doi: { lopId: number; dot: string } | null }) {
  const xong = tong > 0 && du === tong, ten = p.khoa === 'chung' ? t('Chung') : p.ten;
  return (
    <div className={`bbc-o ${chon ? 'chon' : ''}`}>
      <button type="button" className="bbc-p" aria-pressed={chon} onClick={onChon}><b>{ten}</b><span className={xong ? 'text-ok' : ''}>{xong ? '✓ ' : ''}{du}/{tong}</span></button>
      <div className={`bbc-gv ${doi ? 'bam' : ''}`} title={doi ? undefined : tenCotBc(p)}>{doi ? <ONguoiViet key={doi.dot} lopId={doi.lopId} dot={doi.dot} phan={phanHop(p)} nguoi={p.nguoi} ten={tenCotBc(p)} /> : tenCotBc(p)}</div>
    </div>
  );
}

/** Chữ chỉ mất khi rời tab hoặc đổi đợt. */
const conTrong: NguonNhap['conTrong'] = (tu, den) => tu.pathname === den.pathname && ['tab', 'dot', 'xem'].every((k) => new URLSearchParams(tu.search).get(k) === new URLSearchParams(den.search).get(k));

/** Viết một phần ngay tại tab: ruột chung với khung ở Công việc, thêm chân "Lưu, sang HV kế". */
function VietTaiTab({ data, lopId, cot, phan, emDau, tk, tay, khong, oTick, onLuu, onEm, onPhan, thieu, khongBc }: {
  data: TrangBc; lopId: number; cot: PhanCot; phan: PhanBc; emDau: number; tk: ThamKhao | null; /** Tab đẩy lưu trước khi đổi phần, đổi đợt, Đặt nhanh. */ tay: MutableRefObject<VietBc | null>;
  khong: readonly EmKhong[]; oTick?: (e: { id: number; ten: string }) => ReactNode; onLuu: (sid: number, o: OBc) => void; onEm: (id: number | null) => void; onPhan: (k: string, em?: number) => void;
  thieu: (phan: string, em: number) => boolean; khongBc?: (e: EmPhan) => ReactNode;
}) {
  const toiId = useSession().session?.user?.id ?? null;
  const v = useVietBc({ lopId, dot: data.dot!, phan, emDau, chiDoc: cotMinhViet(cot) || data.vietHo ? undefined : LY_DO_CHI_DOC(), onDoi: onLuu });
  const [moTk, setMoTk] = useState<MoThamKhao | null>(null);
  const { em, b, ds } = v, id = em?.id ?? null;
  useEffect(() => { tay.current = v; });   // sau khi form của phần cũ đã gỡ (nó đặt về null)
  useEffect(() => () => { tay.current = null; }, [tay]);
  useEffect(() => onEm(v.chon ?? id), [v.chon, id]);   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ báo khi đổi HV
  /* Rời tab: đẩy lưu và chờ kết quả; còn bài gửi hỏng thì mới hỏi. */
  const [hoi, setHoi] = useState<{ di: () => void; o: () => void } | null>(null);
  const moTa = t('Còn {n} HV chưa lưu được. Rời đi sẽ mất chữ.', { n: Math.max(1, v.hang.chuaLuu.size) });
  useChanRoiNhap(v.chuaChac, moTa, conTrong, (di, o) => void v.dayHet().then((xong) => (xong ? di() : setHoi({ di, o }))));
  /* Sang HV kế: con trỏ vào ô nhận xét, dòng HV trong tầm nhìn. */
  const khung = useRef<HTMLDivElement>(null), sang = useRef(emDau > 0);
  useEffect(() => {
    if (!sang.current || id === null) return;
    sang.current = false;
    khung.current?.querySelector('textarea')?.focus({ preventScroll: true });
    khung.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [id]);
  if (v.error) return <ErrorState message={v.error.message} hint={v.error.hint} status={v.error.status} onRetry={v.reload} />;
  if (v.loading || !v.data) return <div className="pt-4"><Skeleton rows={6} /></div>;
  const ke = em && keTiepBc({ phan: phan.khoa, em: em.id }, data.phan.filter(cotMinhViet).map((p) => p.khoa), [...new Set([...ds.map((e) => e.id), ...data.em.map((e) => e.id)])], thieu);
  const luuSang = async () => {
    if (!em || !b) return;
    await v.luuNgayEm(em.id);
    if (b.tt === 'loi' || !ke) return;   // lỗi: ở lại HV này, chữ còn
    if (ke.phan !== phan.khoa) onPhan(ke.phan, ke.em);
    else { sang.current = true; v.setChon(ke.em); }
  };
  return (
    <div ref={khung}>
      <RuotVietBc v={v} lopId={lopId} dot={data.dot!} phan={phan} {...ruotCua(data, cot, lopId, toiId)} tk={tk} onMo={setMoTk} khong={khong} oTick={oTick} laTab
        chan={em && !v.chiDoc && (
          <footer>{khongBc?.(em)}<span className="flex-1" />
            <button type="button" className="btn btn-primary" onClick={() => void luuSang()}>{!ke ? t('Lưu') : ke.phan === phan.khoa ? t('Lưu, sang HV kế') : t('Lưu, sang {phan}', { phan: ke.phan === 'chung' ? t('Chung') : data.phan.find((p) => p.khoa === ke.phan)!.ten })}</button>
          </footer>
        )} />
      {moTk && <KhungThamKhao lopId={lopId} mo={moTk} onDong={() => setMoTk(null)} />}
      {hoi && <HopBoChu tieuDe={t('Bỏ nháp chưa lưu?')} than={moTa} nut={t('Bỏ nháp, rời đi')} onO={() => { hoi.o(); setHoi(null); }} onBo={() => { setHoi(null); hoi.di(); }} />}
    </div>
  );
}

/** "Không báo cáo" ở chân form (người quyết đợt): phần kỹ năng hỏi bỏ phần này hay cả HV; phần Chung chỉ bỏ được cả HV. */
function NutKhongBc({ phan, dang, onCa, onPhan }: { phan: PhanCot; dang: boolean; onCa: () => void; onPhan: () => void }) {
  const [mo, setMo] = useState(false);
  const nut = useRef<HTMLButtonElement>(null);
  const chon = (viec: () => void) => { setMo(false); viec(); };
  return (
    <>
      <button ref={nut} type="button" className="btn" disabled={dang} aria-haspopup={phan.khoa === 'chung' ? undefined : 'dialog'} aria-expanded={phan.khoa === 'chung' ? undefined : mo} onClick={() => (phan.khoa === 'chung' ? onCa() : setMo(!mo))}>{t('Không báo cáo')}</button>
      {mo && <HopNeo neo={nut} nhan={t('Không báo cáo')} rong={240} lop="p-1.5" onNgoai={() => setMo(false)}>
        <button type="button" className="bc-chon" onClick={() => chon(onPhan)}>{t('Chỉ phần {phan}', { phan: phan.ten })}</button>
        <button type="button" className="bc-chon" onClick={() => chon(onCa)}>{t('Cả HV')}</button>
      </HopNeo>}
    </>
  );
}

/** Hộp Xuất: của cả lớp hay HV đang mở, Excel hay PDF, có ghi điểm, chỉ tiếng Anh. Đóng hộp lúc đang tạo thì tệp vẫn tạo tiếp (nút Xuất hiện tiến độ). */
function HopXuat({ neo, soHv, hv, dang, tuy, onTuy, onTai, onDong }: {
  neo: RefObject<HTMLButtonElement | null>; soHv: number; hv: { id: number; ten: string } | null; dang: string | null; tuy: TuyXuat; onTuy: (x: TuyXuat) => void; onTai: (kieu: KieuXuat, em: number | null) => void; onDong: () => void;
}) {
  const [mot, setMot] = useState(false), [kieu, setKieu] = useState<KieuXuat>('xlsx');
  const doan = <K,>(nhan: string, ds: [K, string][], chon: K, dat: (k: K) => void) => (
    <div className="grid gap-1.5"><span className="text-[13px] text-dim">{nhan}</span>
      <span role="group" aria-label={nhan} className="doan w-full">{ds.map(([k, chu]) => <button key={chu} type="button" className="flex-1" aria-pressed={k === chon} onClick={() => dat(k)}>{chu}</button>)}</span></div>
  );
  return (
    <HopNeo neo={neo} nhan={t('Xuất')} rong={300} lop="btd-hop" onNgoai={onDong}>
      {hv && doan(t('Của'), [[false, `${t('Cả lớp')} · ${soHv}`], [true, t('HV này')]], mot, setMot)}
      {doan(t('Tệp'), [['xlsx', 'Excel'], ['pdf', 'PDF']], kieu, setKieu)}
      <label className="bbc-tich"><input type="checkbox" checked={tuy.ghiDiem} onChange={(ev) => onTuy({ ...tuy, ghiDiem: ev.target.checked })} />{t('Ghi điểm')}</label>
      <OBanGoc banGoc={tuy.banGoc} onDoi={(banGoc) => onTuy({ ...tuy, banGoc })} />
      <div className="btd-chan"><button type="button" className="btn btn-primary" disabled={dang !== null} onClick={() => onTai(kieu, mot && hv ? hv.id : null)}>{dang ?? t('Tải {tep}', { tep: kieu === 'pdf' ? 'PDF' : 'Excel' })}</button></div>
    </HopNeo>
  );
}

type KqDatNhanh = { o: { studentId: number; khoa: string[]; o: OBc; moi: boolean }[]; soO: number; boQua: number; loi: { studentId: number; lyDo: string }[]; thieuChu: number };

/**
 * BAO-PH-DAT-NHANH (chủ SP 15/11, nghiệm thu P1-4): hộp nhỏ neo nút "Đặt nhanh" — chọn phần (phần người xem viết được) + mức → "Áp cho n ô trống".
 * Chỉ điền tiêu chí còn trống của em chưa đủ (`tieuChiTrong`, cùng hàm máy chủ); ô đã có mức / đặt sẵn giữ; ô chữ không đụng (nói số em còn thiếu).
 * Lưu MỘT request; xong đóng hộp, ô bảng đổi tại chỗ, toast Hoàn tác trả về trống đúng các ô vừa đặt. Đếm ô từ đường GET panel một phần (sẵn có).
 */
function HopDatNhanh({ neo, lopId, lopMa, dot, bo, phan, dau, onDoi, onDong }: {
  neo: RefObject<HTMLButtonElement | null>; /** Phần đang mở ở tab. */ dau?: string; lopId: number; lopMa: string; dot: string; bo: readonly PhanBc[];
  phan: { khoa: string; ngan: string; ten: string; vietHo: boolean; conThieu: boolean }[];
  onDoi: (ds: Record<string, OBc>) => void; onDong: () => void;
}) {
  const toast = useToast();
  /* bcph 30/11: phần mặc định tính lại theo danh sách hiện tại — phần đã chọn rời danh sách (dữ liệu đổi khi hộp đang mở) thì về mặc định, không `!` sập trang. */
  const macDinh = (phan.find((p) => p.khoa === dau) ?? phan.find((p) => !p.vietHo && p.conThieu) ?? phan.find((p) => p.conThieu) ?? phan[0]).khoa;
  const [chon, setKhoa] = useState(macDinh);
  const khoa = phan.some((p) => p.khoa === chon) ? chon : macDinh;
  const [muc, setMuc] = useState<MucBc>('tot');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const ph = bo.find((x) => x.khoa === khoa)!;   // `phan` lấy từ `bo` (phanDat) — luôn có
  const duong = `/classes/${lopId}/bao-cao-ph`;
  const { data: dl, loading, error, reload } = useApi<DuLieuPhan>(`${duong}/phan?dot=${encodeURIComponent(dot)}&phan=${encodeURIComponent(khoa)}`, [lopId, dot, khoa]);
  /* harden: vừa đổi phần mà bản phần cũ còn trên tay → coi như đang tải (không đếm / gửi ô của phần cũ). */
  const data = dl?.phan === khoa ? { ...dl, em: dl.em.filter((e) => e.viet) } : null;   // Đợt 32b: HV đã giao người khác viết riêng không đặt
  /* Ô trống từng em (BC-PH-KY-NANG: em đủ vẫn có thể còn ô trống — mức không bắt buộc, Đặt nhanh vẫn điền được). */
  const o = useMemo(() => Object.fromEntries((data?.em ?? []).map((e) => [e.id, tieuChiTrong(ph, e.banGhi, e.mucTruoc)] as const).filter(([, k]) => k.length)), [data, ph]);
  const soEm = Object.keys(o).length;
  const soO = Object.values(o).reduce((n, k) => n + k.length, 0);
  const thieuChu = (data?.em ?? []).filter((e) => o[e.id] && !e.banGhi?.chu.trim()).length;
  const ten = (sid: number) => data?.em.find((e) => e.id === sid)?.ten ?? `#${sid}`;
  const tenPhan = phan.find((p) => p.khoa === khoa)!.ten;
  const oChu = nhanOChu(ph).toLowerCase();
  const nhan = (r: KqDatNhanh) => Object.fromEntries(r.o.map((x) => [`${x.studentId}:${khoa}`, x.o]));

  const ap = async () => {
    setBusy(true); setLoi(null);
    try {
      const r = await api.post<KqDatNhanh>(`${duong}/dat-nhanh`, { dot, phan: khoa, muc, o });
      quenBanXem(duong);
      onDoi(nhan(r));
      const phu = [r.thieuChu ? t('{n} HV còn thiếu {o}', { n: r.thieuChu, o: oChu }) : null,
        r.boQua ? t('{n} ô vừa có người chấm — giữ nguyên', { n: r.boQua }) : null].filter(Boolean).join(' · ');
      const kq = Object.fromEntries(r.o.map((x) => [x.studentId, x.khoa]));
      const moi = r.o.filter((x) => x.moi).map((x) => x.studentId);
      if (r.soO) {
        /* Phần Chung: ô chữ đã mang tên phần ("nhận xét chung") — không nhắc tên phần hai lần. */
        toast.hoanTac([t('Đã đặt {muc} cho {n} ô', { muc: nhanMucBc(muc), n: r.soO }), khoa === 'chung' ? null : tenPhan, phu || null].filter(Boolean).join(' · '), async () => {
          try {
            const h = await api.post<KqDatNhanh>(`${duong}/dat-nhanh`, { dot, phan: khoa, muc, o: kq, moi, hoanTac: true });
            quenBanXem(duong);
            onDoi(nhan(h));
            toast.push('ok', h.boQua ? `${t('Đã hoàn tác')} · ${t('{n} ô đã có người sửa — giữ nguyên', { n: h.boQua })}` : t('Đã hoàn tác'));
          } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); }
        }, { key: `bc-dat-nhanh:${lopId}` });
      } else if (phu) toast.push('info', phu);
      if (r.loi.length) toast.push('error', t('Chưa đặt được: {ds}', { ds: r.loi.map((x) => `${ten(x.studentId)} (${dich(x.lyDo)})`).join(', ') }));
      onDong();
    } catch (e: any) {
      setLoi(e?.message ?? t('Không lưu được'));   // một giao dịch: không ô nào được lưu — ở lại hộp, bấm lại được
    } finally { setBusy(false); }
  };

  /* Đang lưu thì chưa đóng (kết quả về sẽ đóng hộp). Không có chữ gõ dở nên không hỏi. */
  const ngoai = () => { if (!busy) onDong(); };
  /* PTA rà #1719: hai lựa chọn + một nút = HỘP NHỎ neo nút (không panel). 375 → tấm dưới (như hộp Tình hình học tập).
     Thang 5 nấc (chủ SP 30/11): hộp 440 → 540 để nhãn "Mức" + 5 nút cùng một hàng. */
  const hep = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 639px)').matches;
  const nhanPhan = (p: (typeof phan)[number]) => p.ten;
  const than = (
    <>
      <div className="-mt-1 flex items-center gap-2 border-b pb-2.5" style={{ borderColor: 'var(--line)' }}>
        <b className="min-w-0 flex-1 truncate text-[14px] font-bold text-slate-100">{t('Đặt nhanh')} <span className="text-[13px] font-medium text-dim">· {lopMa}</span></b>
        <button type="button" className={`${NUT_DONG} -mr-1`} aria-label={t('Đóng')} onClick={ngoai}>✕</button>
      </div>
      {/* Cùng dáng hàng Mức (`HangThang`): nhãn trái · dải phải; 375 xếp dọc, dải rộng hết. */}
      <div className="grid items-center gap-x-3.5 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <span id="dn-phan" className="text-sm leading-[1.45] text-slate-100">{t('Phần')}</span>
        {phan.length === 1 ? <b className="text-sm font-semibold text-slate-100">{nhanPhan(phan[0])}</b>
          : phan.length <= 4 ? <DaiChon nhan="dn-phan" ds={phan.map((p) => ({ k: p.khoa, chu: p.ngan, ten: nhanPhan(p) }))} chon={khoa} onChon={setKhoa} />
          : <ChonNguoi key={khoa} value={{ kieu: 'tai_khoan', id: phan.findIndex((p) => p.khoa === khoa) + 1, ten: nhanPhan(phan.find((p) => p.khoa === khoa)!) }}
              nhom="nhan_vien" choToi={false} choNgoai={false} ariaLabel={t('Phần')} ds={phan.map((p, k) => ({ id: k + 1, ten: nhanPhan(p) }))}
              onChange={(v) => { if (v?.kieu === 'tai_khoan' && phan[v.id - 1]) setKhoa(phan[v.id - 1].khoa); }} />}
      </div>
      <HangThang ten={t('Mức')} muc={muc} san={false} dotTruoc={null} onChon={setMuc} />
      <div aria-live="polite" className="border-t pt-2.5 text-sm" style={{ borderColor: 'var(--line)' }}>
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
          : loading || !data ? <Skeleton rows={2} />
          : soO ? <>
            <p className="m-0 text-slate-100"><b className="tabular-nums">{soO}</b> {t('ô trống')} · <b className="tabular-nums">{soEm}</b> {donViHv(soEm)}</p>
            <p className="m-0 mt-1 text-slate-400">{t('Ô đã chấm giữ nguyên.')}</p>
            {thieuChu > 0 && <p className="m-0 mt-1 font-semibold text-soon">{t('{n} HV còn thiếu {o} — viết từng HV sau', { n: thieuChu, o: oChu })}</p>}
          </> : <p className="m-0 text-slate-400">{t('Mọi HV đã có mức ở phần này.')}</p>}
        {loi && <p role="alert" className="m-0 mt-2 font-semibold text-bad">{loi} · {t('Chưa ô nào được lưu.')}</p>}
      </div>
      <div className="flex justify-end gap-2 border-t pt-2.5" style={{ borderColor: 'var(--line)' }}>
        <button type="button" className="btn max-sm:h-11 max-sm:flex-1" disabled={busy} onClick={ngoai}>{t('Đóng')}</button>
        <button type="button" className="btn btn-primary font-semibold max-sm:h-11 max-sm:flex-1" disabled={busy || !data || !soO} onClick={() => void ap()}>
          {busy ? t('Đang lưu…') : soO ? t('Áp cho {n} ô trống', { n: soO }) : t('Không còn ô trống')}</button>
      </div>
    </>
  );
  return hep
    ? createPortal(
      <div className="fixed inset-0 z-[60] flex flex-col justify-end bg-black/60" onClick={(e) => { if (e.target === e.currentTarget) ngoai(); }} onKeyDown={(e) => { if (e.key === 'Escape') ngoai(); }}>
        <div role="dialog" aria-label={t('Đặt nhanh')} className="grid gap-3 rounded-t-[14px] border-t p-4 pb-5" style={{ background: 'var(--surface)', borderColor: 'var(--line-strong)' }}>{than}</div>
      </div>, document.body)
    : <HopNeo neo={neo} nhan={t('Đặt nhanh')} rong={540} onNgoai={ngoai}>{than}</HopNeo>;
}


type KieuXuat = 'xlsx' | 'pdf';
/** Tải báo cáo PH: Excel, hoặc PDF (BCPH-PDF — mỗi em một tệp; thư viện + phông nạp lười chỉ khi bấm). Trả tên tệp. */
type TuyXuat = { ghiDiem: boolean; banGoc: boolean };
type DaTao = { tep: string; chuaDich: number };
async function taiBc(kieu: KieuXuat, lopId: number, dot: string, emId: number | null, tienDo: (i: number, n: number) => void, tuy: TuyXuat): Promise<DaTao> {
  if (kieu === 'xlsx') return taiBaoCaoPh(lopId, dot, emId, tuy);
  const { taiPdfBaoCaoPh } = await import('./xuatPdfBaoCaoPh.ts');
  return taiPdfBaoCaoPh(lopId, dot, emId, tienDo, tuy);
}
/** Thông báo sau khi tạo tệp — N120 / N232: đoạn chưa dịch được (tắt dịch / hết lượt / lỗi) chỉ có bản Anh, nói rõ số đoạn. */
export const chuDaTao = (r: DaTao) => t('Đã tạo {tep}', { tep: r.tep }) + (r.chuaDich ? ` · ${t('{n} đoạn chưa dịch được, chỉ có tiếng Anh', { n: r.chuaDich })}` : '');
/** N120 / N232: ô "Chỉ tiếng Anh" cạnh "Ghi điểm" ở mọi chỗ xuất Báo cáo PH — bỏ tick (mặc định) = Anh + dòng trống + Việt. */
export function OBanGoc({ banGoc, onDoi }: { banGoc: boolean; onDoi: (v: boolean) => void }) {
  return (
    <label className="bbc-tich">
      <input type="checkbox" checked={banGoc} onChange={(ev) => onDoi(ev.target.checked)} />{t('Chỉ tiếng Anh')}
    </label>
  );
}
/** Chữ nút xuất cả lớp khi đang chạy: PDF cả lớp → "Đang tạo i/n" (U04; trước khi dựng em đầu: "Đang tải…"). */
const chuDangXuat = (kieu: KieuXuat, td: [number, number] | null) =>
  kieu === 'pdf' ? (td ? t('Đang tạo {i}/{n}', { i: td[0], n: td[1] }) : t('Đang tải…')) : t('Đang tạo file…');

/** Tải Excel báo cáo PH một lớp (`emId` null) / một em — trả tên tệp. Dùng ở tab và việc Admin ở Công việc. */
export async function taiBaoCaoPh(lopId: number, dot: string, emId: number | null, tuy: TuyXuat): Promise<DaTao> {
  /* N232: `&goc=1` (ô "Chỉ tiếng Anh") — mặc định máy chủ trả Anh + Việt. */
  const r = await api.get<{ sheets: SheetXuat[]; tenTep: string; chuaDich?: number }>(
    `/classes/${lopId}/bao-cao-ph/xuat?dot=${encodeURIComponent(dot)}${emId ? `&em=${emId}` : ''}${tuy.ghiDiem ? '' : '&diem=0'}${tuy.banGoc ? '&goc=1' : ''}`);
  await taiXlsx(r.sheets, r.tenTep, true);
  return { tep: r.tenTep, chuaDich: r.chuaDich ?? 0 };
}

/** Việc Admin (Công việc) "Xuất báo cáo PH" của lớp đã đủ: Excel / PDF cả lớp tải ngay (PTA chốt 05/11, BCPH-PDF) — không chuyển trang, không dấu "đã xuất". */
export function NutXuatLopBc({ lopId, dot }: { lopId: number; dot: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState<KieuXuat | null>(null);
  const [td, setTd] = useState<[number, number] | null>(null);
  /* BC-PH-KY-NANG (PTA rà #2335): "Ghi điểm" ở MỌI chỗ xuất — một kiểu như tab lớp. */
  const [ghiDiem, setGhiDiem] = useState(true);
  const [banGoc, setBanGoc] = useState(false);
  /* 375 (mockup g3): ẩn — chạm cả dòng mở tab Báo cáo PH, Xuất bấm trong tab. */
  return (
    <span className="inline-flex items-center gap-2 max-sm:hidden">
      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] text-slate-300">
        <input type="checkbox" className="h-4 w-4" checked={ghiDiem} onChange={(ev) => setGhiDiem(ev.target.checked)} />{t('Ghi điểm')}
      </label>
      <OBanGoc banGoc={banGoc} onDoi={setBanGoc} />
      {(['xlsx', 'pdf'] as const).map((k) => (
        <button key={k} type="button" className="btn btn-sm min-h-[44px] font-semibold sm:min-h-[30px]" disabled={busy !== null}
          onClick={async () => {
            setBusy(k); setTd(null);
            try { toast.push('ok', chuDaTao(await taiBc(k, lopId, dot, null, (i, n) => setTd([i, n]), { ghiDiem, banGoc }))); }
            catch (e: any) { toast.push('error', e?.message ?? t('Chưa tạo được file.')); }
            finally { setBusy(null); }
          }}>{busy === k ? chuDangXuat(k, td) : k === 'pdf' ? t('Xuất PDF lớp') : t('Xuất Excel lớp')}</button>
      ))}
    </span>
  );
}

// ---------------------------------------------------------------- panel viết


/**
 * PANEL VIẾT MỘT PHẦN (mockup a2 · a3 · a5 · c1 · g1): trái danh sách em (✓ đủ / nháp), phải form một em — Điểm (tự điền, Sửa) → tiêu chí (hàng 4 nút,
 * đặt sẵn = viền đứt) → ô chữ → "Lưu · em tiếp ›". Tự lưu khi chọn mức / rời ô (`taoOLuu` xếp lượt — gõ tiếp khi đang lưu không mất chữ); lỗi lưu giữ chữ.
 */
/**
 * Rà #2353 P1-2 (N83): việc "Viết Báo cáo PH" làm TẠI CHỖ ở Công việc — GV đã rời lớp (không còn quyền xem trang lớp) vẫn viết phần mình; dùng lại `PanelVietBc`
 * của tab. Mở phần của người xem còn thiếu đầu tiên, em thiếu đầu tiên; "Phần tiếp" như ở tab. Đóng: có lưu → `onXong` (Công việc tải lại), không thì `onDong`.
 */
export function PanelVietBcViec({ lopId, dot, nguoi, tenPt = null, khoa = null, doiNguoi, onDong, onXong }: { lopId: number; dot: string; /** Chủ việc (`bc-ph:{người}:…`) — bcph 30/11. */ nguoi: number | null;
  /** PR Theo dõi việc: khoá việc Công việc (`bc-ph:…`) — ô Theo dõi + Nhật ký. */ khoa?: string | null;
  /** Đợt 3 · f (N287): Head / GĐCN / QT đổi người phụ trách tại ô Phụ trách (đường ghi đè của cột danh sách). */ doiNguoi?: { loai: string; khoa: string };
  /** Tên người phụ trách của dòng (`it.owner` — có ghi đè thì là người được giao). */ tenPt?: string | null;
  onDong: () => void; onXong: () => void }) {
  const td = useTheoDoiViec('bc_ph', khoa);
  const [ptMoi, setPtMoi] = useState<{ ten: string; khoa: string } | null>(null);   // người vừa đổi tại ô — khoá việc mang người đang viết nên cũng đổi theo
  const { data, error, reload } = useApi<TrangBc>(duongTrang(lopId, dot), [lopId, dot]);
  const phien = useSession().session;
  const toiId = phien?.user?.id ?? null;
  const tenToi = phien?.user?.fullName ?? '';
  const tk = useThamKhao(lopId, data?.dot);
  const [doi, setDoi] = useState<Record<string, OBc>>({});
  const [mo, setMo] = useState<{ phan: string; em: number } | null>(null);
  const bo = useMemo(() => data?.lop.bo ?? boPhanBc(data?.lop.ct ?? null) ?? [], [data?.lop.bo, data?.lop.ct]);
  if (error || !data) {
    return (
      <KhungPanel tieuDe={t('Viết Báo cáo PH')} loai={t('Báo cáo PH · viết')} rong="bang" onDong={onDong} dau={{ dong2: [] }}>
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : <Skeleton rows={4} />}
      </KhungPanel>
    );
  }
  const o = (e: EmBc, k: string): OBc => doi[`${e.id}:${k}`] ?? e.o[k] ?? null;
  /* bcph 30/11: việc của GV khác (QL / QT "Tất cả") → đúng phần người đó, kể cả khi người xem cũng có phần ở lớp; không khớp phần nào mà viết hộ được → mọi phần. */
  /* KC-2 (rà bảo mật #2551, luật ⑯): không viết hộ được và không phải việc của mình (CX / Lead TVV ở "Tất cả") → chỉ xem.
     N172 (chủ SP 08/12): chỉ xem = CÙNG form, khoá + một dòng lý do (trước: một câu chặn, không thấy bài). */
  const chiDoc = !data.vietHo && !!nguoi && nguoi !== toiId;
  /* Phần của việc = phần của GV trong khoá `bc-ph:{GV}:…` — việc giao cho người khác vẫn là phần của GV đó, không phải phần người nhận tự giữ (bấm thử 23/12). */
  const gvKhoa = Number((ptMoi?.khoa ?? khoa)?.split(':')[1]) || null;
  const cuaViec = data.vietHo || nguoi === toiId || chiDoc ? phanCuaViecBc(data.phan, gvKhoa || nguoi, toiId) : [];
  /* Đợt 32b: việc chỉ gồm ô người đó giữ — HV giao người khác viết riêng không tính là thiếu; không rõ phần của ai thì mọi HV. */
  const oCuaViec = (e: EmBc, k: string) => !cuaViec.length || oMinhViet({ ...data.phan.find((p) => p.khoa === k)!, duocGiao: false }, e, gvKhoa || nguoi || toiId);
  const thieu = (k: string) => data.em.filter((e) => !e.bo && can(e, k) && oCuaViec(e, k) && o(e, k) !== 'du').map((e) => e.id);
  const cuaToi0 = cuaViec.length ? cuaViec : data.vietHo || chiDoc ? data.phan : [];
  /* N251: phần nay không còn của người xem (đổi phân công / đã xong) → vẫn CÙNG form, chỉ đọc + một dòng lý do — không màn chữ rỗng. */
  const khongCon = !cuaToi0.length;
  const cuaToi = khongCon ? data.phan : cuaToi0;
  const dau = mo ?? (() => { const p = cuaToi.find((x) => thieu(x.khoa).length) ?? cuaToi[0]; return p ? { phan: p.khoa, em: thieu(p.khoa)[0] ?? data.em[0]?.id ?? 0 } : null; })();
  const ph = dau && bo.find((x) => x.khoa === dau.phan);
  const dong = () => (Object.keys(doi).length ? onXong() : onDong());
  if (!dau || !ph || !data.dot) {
    return (
      <KhungPanel tieuDe={t('Viết Báo cáo PH')} loai={t('Báo cáo PH · viết')} rong="bang" onDong={onDong} dau={{ dong2: [data.lop.ma] }}>
        <p role="status" className="m-0 pt-4 text-sm text-slate-400">{t('Chưa có đợt')}</p>
      </KhungPanel>
    );
  }
  /* CV-6 (mockup v30 d14 · d15): khối Phụ trách · Hạn (người giữ phần của việc) + tab phần (Chung · L · R…) của người đó — đổi phần tại chỗ (trước: chỉ "Phần tiếp ›" khi xong). */
  const pcViec = data.phan.find((p) => p.khoa === dau.phan);
  const ptViec = tenPt || (!nguoi || nguoi === toiId ? tenToi : pcViec?.gv.find((g) => g.id === nguoi)?.ten ?? pcViec?.gv.map((g) => g.ten).join(', ') ?? '');
  const hanViec = data.dsDot.find((d) => d.ma === data.dot)?.han ?? null;
  return <PanelVietBc key={`${dau.phan}:${data.dot}`} lopId={lopId} lopMa={data.lop.ma} dot={data.dot} phan={ph} emDau={dau.em} chiDoc={chiDoc || khongCon ? LY_DO_CHI_DOC() : undefined}
    khoi={{ pt: doiNguoi ? <OPtGhiDe it={{ doiNguoi, ownerId: nguoi }} ten={ptMoi?.ten ?? ptViec} onDoi={(ten, macDinh, moi) => { setMo(dau); setPtMoi({ ten: ten ?? macDinh ?? '', khoa: moi! }); invalidate(`/classes/${lopId}/bao-cao-ph`); }} /> : ptViec, ptId: nguoi ?? toiId, han: hanViec, theoDoi: td.o, nhatKy: td.nhatKy }}
    {...nguoiVietPanel(data, pcViec!, lopId, toiId)} tk={tk} phuTrach={undefined} cua={(id) => { const e = data.em.find((x) => x.id === id); return !e || oCuaViec(e, dau.phan); }}
    tabs={cuaToi.length > 1 ? cuaToi.map((p) => ({ khoa: p.khoa, ten: p.khoa === 'chung' ? t('Chung') : p.ten, du: !thieu(p.khoa).length })) : undefined}
    onTab={(k) => setMo({ phan: k, em: thieu(k)[0] ?? data.em[0]?.id ?? 0 })}
    onDoi={(sid, x) => setDoi((m) => ({ ...m, [`${sid}:${dau.phan}`]: x }))}
    phanTiep={cuaToi.filter((p) => p.khoa !== dau.phan).map((p) => ({ khoa: p.khoa, ten: p.ten, thieu: thieu(p.khoa) }))}
    onPhanTiep={(k, emId) => setMo({ phan: k, em: emId })} onDong={dong} />;
}

/** N388 ①: tên ở đầu cột — tab Báo cáo PH và Theo dõi Báo cáo PH dùng chung. */
export const tenCotBc = (p: TrangBc['phan'][number]) => (p.laToi ? t('Bạn') : p.nguoi.map((g) => g.ten).join(', ') || t('Chưa phân công'));
const phanHop = (p: PhanCot) => ({ khoa: p.khoa, ten: p.khoa === 'chung' ? t('Nhận xét chung') : p.ten });
type CuaRuot = { nguoiCua: (em: EmPhan) => ReactNode; tenPhan: ReadonlyMap<string, string> };
/** Phần của trang mà ruột form cần: "{X} viết" ở đầu form (người đổi được thì là nút đổi riêng HV đó; chính mình thì không ghi) và tên ngắn từng phần. */
const ruotCua = (b: TrangBc, cot: PhanCot, lopId: number, toiId: number | null): CuaRuot => ({
  tenPhan: new Map(b.phan.filter((p) => p.khoa !== 'chung').map((p) => [p.khoa, p.ngan])),
  nguoiCua: (em) => {
    const nguoi = em.nguoi ? [em.nguoi] : cot.nguoi, ten = nguoi.length ? t('{ten} viết', { ten: nguoi.map((g) => tenViet(g, toiId)).join(', ') }) : t('Chưa phân công');
    return b.doiNguoi && b.dot ? <ONguoiViet key={`${cot.khoa}:${b.dot}:${em.id}`} lon lopId={lopId} dot={b.dot} phan={phanHop(cot)} hv={em} nguoi={nguoi} ten={ten} /> : nguoi.length === 1 && nguoi[0].id === toiId ? null : <span className="text-dim">{ten}</span>;
  },
});
/** Đợt 32b (khung v73): người viết ở panel viết — "Phụ trách {cả cột}" ở đầu + phần chung của ruột (`ruotCua`). */
export const nguoiVietPanel = (b: TrangBc, cot: PhanCot, lopId: number, toiId: number | null): { phuTrach?: ReactNode } & CuaRuot => ({
  ...ruotCua(b, cot, lopId, toiId),
  phuTrach: b.doiNguoi && b.dot ? <ONguoiViet key={`${cot.khoa}:${b.dot}`} lon lopId={lopId} dot={b.dot} phan={phanHop(cot)} nguoi={cot.nguoi} ten={tenCotBc(cot)} /> : cot.laToi ? undefined : tenCotBc(cot),
});


export function PanelVietBc({ lopId, lopMa, dot, phan, emDau, phuTrach, nguoiCua, tenPhan, tk = null, cua = () => true, onDoi, phanTiep, onPhanTiep, onDong, onLui, khoi, tabs, onTab, chiDoc: chiDocPhan }: {
  /** N324: mở từ bảng lớp của panel Theo dõi: "‹ {lớp}" về bảng đó (mọi khổ màn); ✕ / Đóng vẫn là `onDong`. */ onLui?: () => void;
  lopId: number; lopMa: string; dot: string; phan: PhanBc; emDau: number;
  /** N172 (chủ SP 08/12): người không viết được phần này — CÙNG form, khoá chỉ đọc, chữ = một dòng lý do; không lưu, không "Bạn đã ghi". */ chiDoc?: string; /** bcph 30/11: phần của GV khác → "Phụ trách {GV}" ở đầu panel (không dải làm thay); người đổi được thì là nút (`nguoiVietPanel`). */ phuTrach?: ReactNode;
  /** Đợt 32b: người viết của một HV (dòng "Người viết cho {HV}") · HV thuộc việc đang mở (HV người khác viết riêng không đếm, không nhảy tới). */ nguoiCua: (em: EmPhan) => ReactNode; tenPhan: ReadonlyMap<string, string>; /** Tham khảo khi viết — nơi mở đọc một lần (`useThamKhao`). */ tk?: ThamKhao | null; cua?: (id: number) => boolean; onDoi: (sid: number, o: OBc) => void;
  /** CV-6: mở từ Công việc — khối Phụ trách · Hạn (N113) ở đầu thân + tab phần của việc (✓ = phần đủ). */
  khoi?: { pt: ReactNode; ptId?: number | null; han: string | null; theoDoi?: ReactNode; nhatKy?: ReactNode }; tabs?: { khoa: string; ten: string; du: boolean }[]; onTab?: (khoa: string) => void;
  phanTiep: { khoa: string; ten: string; thieu: number[] }[]; onPhanTiep: (khoa: string, emId: number) => void; onDong: () => void;
}) {
  const dt = useDienThoai();
  const [moTk, setMoTk] = useState<MoThamKhao | null>(null);
  const v = useVietBc({ lopId, dot, phan, emDau, cua, chiDoc: chiDocPhan, onDoi });
  const { data, loading, error, reload, hang, em, b, dsViet, soDu, con, xong, chiDoc, keTiep, chuaLuu, tt, gio, xaHet, luuTiep, taiLaiEm, baoChuaLuu } = v;
  const dongPanel0 = dongSauKhiLuu(hang, onDong, baoChuaLuu);
  const dongNut0 = dongSauKhiLuu(hang, onDong, baoChuaLuu, true);
  const lui0 = dongSauKhiLuu(hang, onLui ?? onDong, baoChuaLuu);
  const lui = () => { xaHet(); return lui0(); };
  const dongPanel = () => { xaHet(); return dongPanel0(); };
  const dongNut = () => { xaHet(); return dongNut0(); };

  /* CV-6 (mockup v30 d14): "Báo cáo PH · {lớp}"; có tab phần thì tên phần ở tab, không lặp ở tiêu đề. */
  const maLop1 = lopMa.replace(/ /g, ' ');   // mã lớp luôn một dòng (375: không gãy "MB / FOU 12")
  const tieuDe = tabs ? `${t('Báo cáo PH')} · ${maLop1}` : `${t('Báo cáo PH')} · ${maLop1} · ${phan.khoa === 'chung' ? t('Nhận xét chung') : phan.ten}`;
  /* CV-6 (mockup d14): dòng phụ chỉ tên đợt; số HV còn ở chân, hạn ở khối đầu. Mở từ hồ sơ lớp — không khối — thì hạn ở đầu như panel việc khác (Đợt 38: đỏ khi quá, xám khi đủ). */
  const ngCanh = data && [dich(data.dot.nhan)];
  const hanDau = data && !khoi && <HanViecXong.Provider value={dsViet.length && !con ? { han: data.dot.han } : null}><ChipHan loai="viec-van-hanh" han={data.dot.han} /></HanViecXong.Provider>;
  const chan = xong || !em || chiDoc ? { huy: { nhan: t('Đóng'), onClick: dongNut } } : {
    huy: { nhan: t('Đóng'), onClick: dongNut }, daSua: chuaLuu, tuHoi: false,
    /* CV-6 (mockup v30 d14 chân "còn 5 / 6 HV"): trái = trạng thái lưu + số HV còn; phải = "Lưu · HV tiếp ›" (HV kế ở title). */
    trai: <span className="flex flex-wrap items-center gap-x-2 text-[13px] text-slate-400">{b?.xd && em
      ? <span role="alert" className="font-semibold text-bad">⚠ {b.loi} <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0"
          onMouseDown={(ev) => ev.preventDefault()} onClick={() => taiLaiEm(em.id)}>{t('Tải lại')}</button></span>
      : tt && <ChuLuu tt={tt} loi={b?.loi} luc={gio} gon />}
      <span className="tabular-nums">{t('còn {con} / {tong} HV', { con, tong: dsViet.length })}</span></span>,
    chinh: <button type="button" className="btn btn-primary min-h-[44px] font-semibold max-sm:w-full sm:min-h-0" onClick={() => void luuTiep()}
      title={keTiep ? `${t('Tiếp:')} ${keTiep.ten}` : undefined}>
      {b?.tt === 'dang' ? t('Đang lưu…') : t('Lưu · HV tiếp ›')}</button>,
  };

  /* Bấm Case / vi phạm ở tham khảo: thay ruột khung này, "‹" về bài đang viết (form vẫn giữ ở `useVietBc`); không khung chồng khung.
     Chỉ mở khi mọi bài đã lưu xong (`roi`): khung này không biết còn chữ lưu hỏng, đóng nó là mất. */
  if (moTk) return <QuayLaiPanel.Provider value={{ nhan: tieuDe, onClick: () => setMoTk(null) }}><KhungThamKhao lopId={lopId} mo={moTk} onDong={dongPanel} /></QuayLaiPanel.Provider>;
  return (
    <KhungPanel hd="bao-cao-ph" tieuDe={tieuDe} loai={chiDoc ? t('Báo cáo PH · đọc') : t('Báo cáo PH · viết')} rong="bang" onDong={dongPanel} quayLai={dt || onLui ? { nhan: lopMa, onClick: lui } : undefined}
      dau={{ dong2: ngCanh ?? [], han: hanDau, su: phuTrach ? [[t('Phụ trách'), phuTrach]] : undefined }} chan={chan}>
      {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
        : loading || !data ? <Skeleton rows={6} />
        : !em ? <p className="m-0 text-sm text-slate-400">{t('Đợt này không có học viên.')}</p>
        : xong ? <HetEm con={con} lopMa={lopMa} phan={phan} dotNhan={dich(data.dot.nhan)} so={`${soDu}/${dsViet.length}`} phanTiep={phanTiep} onPhanTiep={onPhanTiep} onDong={dongNut} onLui={onLui && lui} />
        : (
          <div className="grid gap-4 pt-4">
          {khoi && <KhoiPtHan pt={khoi.pt} ptId={khoi.ptId} han={khoi.han} loaiHan="viec-van-hanh" theoDoi={khoi.theoDoi} />}
          {chiDoc && <p className="m-0 text-[13px] text-slate-400">{chiDoc}</p>}
          {tabs && <TabPhan tabs={tabs} dang={phan.khoa} onTab={(k) => { xaHet(); onTab?.(k); }} />}
          <RuotVietBc v={v} lopId={lopId} dot={dot} phan={phan} nguoiCua={nguoiCua} tenPhan={tenPhan} tk={tk} onMo={(m) => void v.roi().then((xong) => { if (xong) setMoTk(m); })} />
          {khoi?.nhatKy}
          </div>
        )}
    </KhungPanel>
  );
}

/** CV-6 (mockup v30 d14 `.tabs`): tab phần của việc Báo cáo PH (Chung · Listening · Reading…) — ✓ = phần đủ mọi HV. Đổi phần: đẩy lưu phần đang viết trước. */
function TabPhan({ tabs, dang, onTab }: { tabs: { khoa: string; ten: string; du: boolean }[]; dang: string; onTab: (khoa: string) => void }) {
  return (
    <div role="tablist" aria-label={t('Phần báo cáo')} onKeyDown={phimHangTab} className="flex gap-5 border-b" style={{ borderColor: 'var(--line)' }}>
      {tabs.map((x) => (
        <button key={x.khoa} type="button" role="tab" aria-selected={x.khoa === dang} tabIndex={x.khoa === dang ? 0 : -1} onClick={() => { if (x.khoa !== dang) onTab(x.khoa); }}
          className={`-mb-px inline-flex min-h-[44px] items-center gap-1.5 border-0 border-b-2 bg-transparent px-1 text-sm font-semibold sm:min-h-[40px] ${x.khoa === dang ? 'border-[color:var(--accent)] text-slate-100' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>
          {x.ten}{x.du && <span aria-label={t('Đủ')} className="text-ok">✓</span>}
        </button>
      ))}
    </div>
  );
}

function HetEm({ con, lopMa, phan, dotNhan, so, phanTiep, onPhanTiep, onDong, onLui }: {
  /** Đợt 38: HV chưa đủ (vd vừa xoá hết chữ của HV đang mở) — chưa phải "Xong". */ con: number;
  lopMa: string; phan: PhanBc; dotNhan: string; so: string; phanTiep: { khoa: string; ten: string; thieu: number[] }[];
  onPhanTiep: (khoa: string, emId: number) => void; onDong: () => void; onLui?: () => void;
}) {
  const tiep = phanTiep.find((p) => p.thieu.length) ?? phanTiep[0];
  return (
    <div className="py-2">
      <h3 className="m-0 text-[16px] font-bold text-slate-100">{con ? t('Còn {n} HV', { n: con }) : onLui ? t('Xong') : t('Xong phần của bạn')}</h3>
      <p className="m-0 mt-1 text-sm text-slate-400">{lopMa} · {phan.khoa === 'chung' ? t('Nhận xét chung') : phan.ten} · {dotNhan}: {t('{so} HV đủ', { so })}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {tiep && <button type="button" className="btn btn-primary min-h-[44px] font-semibold sm:min-h-0" onClick={() => onPhanTiep(tiep.khoa, tiep.thieu[0] ?? 0)}>
          {t('Phần tiếp: {phan} ›', { phan: tiep.khoa === 'chung' ? t('Nhận xét chung') : tiep.ten })}</button>}
        <button type="button" className="btn min-h-[44px] font-semibold sm:min-h-0" onClick={onLui ?? onDong}>{onLui ? `‹ ${lopMa}` : t('Đóng')}</button>
      </div>
    </div>
  );
}
