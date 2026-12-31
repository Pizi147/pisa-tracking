import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { quenBanXem, useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { ApiError, api, invalidate, invalidateGop } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { useChanRoiNhap } from '../../ui/chanRoiNhap.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useDienThoai, useManHinh } from '../../ui/TheDong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import type { NguoiTrongDs } from '../../ui/PeoplePicker.tsx';
import { DongLuuO, HopChoDoi, HopLuuPhanCong, hopCaseVanO, luuThang, type LopLuuPc, type LuuTaiO } from '../classes/HopLuuPhanCong.tsx';
import { HopDoiNguoi } from '../platform/HopChuyenNguoi.tsx';
import { BangLopPc } from './phanCongGv/BangLopPc.tsx';
import { ChonGvPc, OGv, type TrangThaiO } from './phanCongGv/OGv.tsx';
import { DaiToPc, TongHopPc } from './phanCongGv/TongHopPc.tsx';
import { TheLopPc } from './phanCongGv/TheLopPc.tsx';
import { ThanhLuuPc } from './phanCongGv/ThanhLuuPc.tsx';
import {
  boDauPc, chonCuaLop, conTrongGocPc, demPhanCong, doiTheoO, duongHoSoGiaoVien, gopNhapBanMoi, kiemDongPc, laCapBanGiao, laVaiQuanLy, locLopPc, lopSauNhap, luuNgayDuoc, moRongPhanCong,
  nhanDayDuoc, oDongPc, oPhanCong, oThieuLop, oThieuPc, oTrongPc, slotsDongPc, tenMonNgan, tuanLich,
  type ChonDongPc, type DemGv, type DoiO, type GocNhapPc, type GvPc, type KetQuaLuuPc, type LopPc, type SlotPhanCong, type TrangPhanCongGv, type XemTruocLuu,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';

const KHONG: DemGv = { ft: 0, th: 0, cnFt: 0, cnTh: 0 };
const DUONG_PC = '/hoc-vien-lop/phan-cong';
const bang = (a: ChonDongPc, b: ChonDongPc) => Object.keys({ ...a, ...b }).every((k) => (a[k] ?? '') === (b[k] ?? ''));

/**
 * GÓC "PHÂN CÔNG GV" ở Học viên & Lớp (PC-GV-C, đặc tả 2026-10-30-phan-cong-gv-design.md, mockup `thiet-ke/v9/phan-cong-gv.html`).
 * Tải MỘT lần theo chi nhánh (`GET /hoc-vien-lop/phan-cong`); số tổng hợp, dòng phụ ô chọn, dải tô đều từ `demPhanCong` (một nguồn) — có nháp thì
 * "cũ → mới". Sửa theo DÒNG: đổi ô → dòng nháp (kiểm ba luật ngay, `kiemDongPc` = hàm máy chủ) → Lưu (hộp hiệu lực + bàn giao khi có cặp A → B).
 * Sau lưu KHÔNG tải lại cả bảng: dòng nhận bức tranh vừa gửi + phiên bản mới, `invalidateGop` khớp lại một lần. 409 / 400 có `classId` → giữ MỌI nháp, lỗi đúng dòng.
 * Đợt 36b (N487 ③): ô TRỐNG chọn một người, không gì khác đang dở (`luuNgayDuoc`) → lưu ngay, không nháp: khoá các ô của dòng tới khi có phiên bản mới,
 *   "✓ Đã lưu · Hoàn tác" hoặc câu lỗi + Thử lại ngay dưới ô; không tải lại bảng.
 * Dòng nháp nhớ bản gốc (`GocNhapPc`); Lưu gửi phiên bản của bản gốc; bản mới về khác phiên bản → gộp ba bản (rà #726: không trả lại thay đổi người khác).
 * QL / Quản trị / Admin chi nhánh sửa; CX chỉ xem (máy chủ 403 với GV / TVV).
 */
export function GocPhanCongGv({ branchId, khung, chonKhung, q, onQ, coTheTaoLop, onTaoLop, chonCn }: {
  branchId: number | null; khung: 'tat-ca' | 'ft' | 'thuong'; q: string; onQ: (q: string) => void;
  coTheTaoLop?: boolean; onTaoLop?: () => void;
  /** Quản trị ở phạm vi toàn hệ thống: ô chọn chi nhánh trong khung rỗng (góc cần MỘT chi nhánh). */
  chonCn?: ReactNode;
  /** Đoạn Loại lớp của trang, cạnh ô tìm (Đợt 40c-1). */ chonKhung?: ReactNode;
}) {
  const { session } = useSession();
  const { homNay } = useNgayNghiepVu();
  const toast = useToast(), moVuaSinh = useViecVuaSinh();
  const hep = useManHinh('(max-width: 1023px)');
  const dt = useDienThoai();
  const duong = `/hoc-vien-lop/phan-cong${branchId ? `?branchId=${branchId}` : ''}`;
  const trang = useApi<TrangPhanCongGv>(duong, [duong], { giuCu: true });
  const data = trang.data;

  const [nhap, setNhap] = useState<Record<number, ChonDongPc>>({});
  const [ghiDe, setGhiDe] = useState<Record<number, { slots: SlotPhanCong[]; phienBan: string; cho?: LopPc['cho'] }>>({});
  const [daLuu, setDaLuu] = useState<Set<number>>(new Set());
  const [loiHang, setLoiHang] = useState<Record<number, string>>({});
  const [khacDoi, setKhacDoi] = useState<Record<number, string[]>>({});
  /** Đợt 36b: ô lưu ngay, khoá `lớp|ô`; `khoaDong`: dòng đang lưu ngay (`luu`) hoặc đã Hoàn tác, chờ bản mới (`tra`). */
  const [oLuu, setOLuu] = useState<Record<string, LuuTaiO>>({});
  const [khoaDong, setKhoaDong] = useState<Record<number, 'luu' | 'tra'>>({});
  const dangTai = useRef(false);
  dangTai.current = trang.refreshing;
  const boOLuu = (dk: (k: string, x: LuuTaiO) => boolean) => setOLuu((s) => (Object.entries(s).some(([k, x]) => dk(k, x)) ? Object.fromEntries(Object.entries(s).filter(([k, x]) => !dk(k, x))) : s));
  const nhoGoc = useRef<Record<number, GocNhapPc>>({});
  const [to, setTo] = useState<number | null>(null);
  const [thieu, setThieu] = useState(false);
  const [mo, setMo] = useState<{ classId: number; khoa: string } | null>(null);
  const [hop, setHop] = useState<{ ids: number[]; tuan: string | null; neo: HTMLElement | null; san?: XemTruocLuu | null } | null>(null);
  const [hopCho, setHopCho] = useState<{ classId: number; neo: HTMLElement | null } | null>(null);
  const [dangSuaThe, setDangSuaThe] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [thay, setThay] = useState<number | null>(null);
  const oRef = useRef(new Map<string, HTMLButtonElement>());
  const thanhLuu = useRef<HTMLButtonElement>(null);

  /* Bản mới về (khớp lại sau lưu, Hoàn tác, Chờ đổi, 409): bỏ phần tự cập nhật tại chỗ; MỌI dòng nháp có phiên bản khác bản gốc đã nhớ → gộp ba bản
     (`gopNhapBanMoi`) — ô đã sửa giữ, ô chưa sửa theo bản mới, ô người khác vừa đổi ghi "↻"; nháp trùng bản mới thì hết nháp. */
  useEffect(() => {
    if (!data) return;
    setGhiDe({});
    const moi: Record<number, ChonDongPc | null> = {};
    const khac: Record<number, string[]> = {};
    for (const [id, nho] of Object.entries(nhoGoc.current)) {
      const l = data.lop.find((x) => x.id === Number(id));
      const n = nhap[Number(id)];
      const g = l && n ? gopNhapBanMoi(nho, l, n) : null;
      if (!l || !g) continue;
      if (g.chon) nhoGoc.current[l.id] = g.nho; else delete nhoGoc.current[l.id];
      moi[l.id] = g.chon;
      khac[l.id] = g.khac;
    }
    const ids = Object.keys(moi).map(Number);
    if (!ids.length) return;
    const het = ids.filter((id) => !moi[id]);
    setNhap((n) => { const x = { ...n }; for (const id of ids) { if (moi[id]) x[id] = moi[id]!; else delete x[id]; } return x; });
    setKhacDoi((k) => { const x = { ...k, ...khac }; het.forEach((id) => delete x[id]); return x; });
    if (het.length) setLoiHang((x) => { const y = { ...x }; het.forEach((id) => delete y[id]); return y; });
    boOLuu((k, x) => x.tt === 'loi' && het.includes(Number(k.split('|')[0])));
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  /* Hoàn tác tại ô: mở khoá dòng khi bản mới đã về (phiên bản cũ mà chọn tiếp thì bị 409). */
  useEffect(() => { if (!trang.refreshing) setKhoaDong((s) => (Object.values(s).includes('tra') ? Object.fromEntries(Object.entries(s).filter(([, v]) => v !== 'tra')) : s)); }, [trang.refreshing]);
  /* Đổi bộ lọc: dòng vừa lưu thôi ghim. */
  useEffect(() => boOLuu((_, x) => x.tt === 'da'), [q, khung, thieu]);

  const lop = useMemo(() => (data?.lop ?? []).map((l) => (ghiDe[l.id] ? { ...l, cho: [], ...ghiDe[l.id] } : l)), [data, ghiDe]);
  const gv = data?.gv ?? [];
  const gvMap = useMemo(() => new Map(gv.map((g) => [g.id, g])), [gv]);
  const ten = (id: number | null) => (id === null ? t('Chưa có') : gvMap.get(id)?.ten ?? '…');
  const dem = useMemo(() => demPhanCong(lop), [lop]);
  const demNhap = useMemo(() => demPhanCong(lopSauNhap(lop, nhap)), [lop, nhap]);
  const ghim = useMemo(() => new Set([...Object.keys(nhap), ...Object.keys(oLuu).map((k) => k.split('|')[0])].map(Number)), [nhap, oLuu]);   // ô vừa lưu còn Hoàn tác được: dòng chưa rời "Thiếu GV"
  const hien = locLopPc(lop, gv, { q, khung, thieu, ghim });
  const chiXem = !data?.sua;
  const coTheMoHoSo = (id: number) => duongHoSoGiaoVien(id, { userId: session?.user?.id ?? 0, laQuanLy: laVaiQuanLy(session?.roles) || !!session?.nav?.phanTichGv });

  const goc = (l: LopPc) => chonCuaLop(l);
  const chonDong = (l: LopPc) => nhap[l.id] ?? goc(l);
  const loiCua = (l: LopPc) => (nhap[l.id] ? kiemDongPc(l, nhap[l.id], gv) : []);
  const soDoi = (l: LopPc) => { const a = goc(l); const b = chonDong(l); return oDongPc(l).filter((k) => (a[k] ?? '') !== (b[k] ?? '')).length; };
  const nhanO = (l: LopPc, k: string) => (k === 'gvcn' ? t('GVCN') : tenMonNgan(l.ct, k));
  /** Dòng nháp chờ bấm Lưu (không kể dòng đang tự lưu). */
  const coNhap = (l: LopPc) => !!nhap[l.id] && !khoaDong[l.id];
  const idNhap = lop.filter(coNhap).map((l) => l.id);
  const soLopNhap = idNhap.length;
  const soONhap = lop.filter(coNhap).reduce((n, l) => n + soDoi(l), 0);
  useChanRoiNhap(soLopNhap > 0, t('{n} ô đổi ở {l} lớp chưa lưu — rời đi sẽ mất.', { n: soONhap, l: soLopNhap }), conTrongGocPc);

  /** Đợt 36b: chọn `khoa` = `moi[khoa]` có lưu ngay được không. Dòng cũ có ô nhiều người: lưu cả dòng là bỏ bớt người → phải tự bấm Lưu. */
  const luuNgay = (l: LopPc, khoa: string, moi: ChonDongPc) => {
    const g = goc(l);
    return luuNgayDuoc({
      oTrong: oTrongPc({ khoa }, g), coLichCho: l.cho.some((c) => c.khoa === khoa), chon: moi[khoa] ? Number(moi[khoa]) : null,
      nhieuNguoi: oDongPc(l).some((k) => new Set(l.slots.filter((s) => (s.isCore ? 'gvcn' : s.skill) === k).map((s) => s.userId)).size > 1),
      loi: kiemDongPc(l, moi, gv)[0]?.lyDo ?? null, dongCoNhap: oDongPc(l).some((k) => k !== khoa && (moi[k] ?? '') !== (g[k] ?? '')),
    });
  };
  const setO = (l: LopPc, khoa: string, v: number | '') => {
    if (khoaDong[l.id]) return;
    const moi = { ...chonDong(l), [khoa]: v };
    boOLuu((k, x) => k === `${l.id}|${khoa}` || (x.tt === 'loi' && k.startsWith(`${l.id}|`)));
    const het = bang(moi, goc(l));
    if (het) delete nhoGoc.current[l.id];
    else nhoGoc.current[l.id] ??= { phienBan: l.phienBan, goc: goc(l) };
    setNhap((n) => { const x = { ...n }; if (het) delete x[l.id]; else x[l.id] = moi; return x; });
    setDaLuu((s) => { if (!s.has(l.id)) return s; const x = new Set(s); x.delete(l.id); return x; });
    setKhacDoi((k) => (k[l.id] ? { ...k, [l.id]: k[l.id].filter((x) => x !== khoa) } : k));
    if (luuNgay(l, khoa, moi)) void luuO(l, khoa, moi);
  };
  const boNhap = (ids: number[]) => {
    ids.forEach((id) => delete nhoGoc.current[id]);
    setNhap((n) => { const x = { ...n }; ids.forEach((id) => delete x[id]); return x; });
    setLoiHang((n) => { const x = { ...n }; ids.forEach((id) => delete x[id]); return x; });
    setKhacDoi((n) => { const x = { ...n }; ids.forEach((id) => delete x[id]); return x; });
    boOLuu((k, x) => x.tt === 'loi' && ids.includes(Number(k.split('|')[0])));
  };
  const huyDong = (ids: number[]) => {
    boNhap(ids);
    if (dangSuaThe !== null && ids.includes(dangSuaThe)) setDangSuaThe(null);
  };

  /* ------------------------------------------------------------ lưu */
  const lopLuu = (ids: number[]): LopLuuPc[] => ids.map((id) => lop.find((l) => l.id === id)!).filter(Boolean)
    .map((l) => ({ classId: l.id, code: l.code, slots: slotsDongPc(l, chonDong(l)), phienBan: nhoGoc.current[l.id]?.phienBan ?? l.phienBan }));
  const loiLuu = (e: unknown, ids: number[]) => {
    setBusy(false);
    setHop(null);
    if (e instanceof ApiError && e.details?.classId && ids.includes(Number(e.details.classId))) {
      const id = Number(e.details.classId);
      setLoiHang((x) => ({ ...x, [id]: e.message }));
      if (e.status === 409) invalidate('/hoc-vien-lop/phan-cong');   // bản mới về → effect `[data]` gộp dòng (phiên bản khác bản gốc)
      return;
    }
    toast.push('error', (e as any)?.message ?? t('Không lưu được'));
  };
  const daLuuXong = (kq: KetQuaLuuPc & { viec: number; soViec: number; nguoiCu: string | null }, ds: LopLuuPc[]) => {
    setBusy(false);
    setHop(null);
    const ids = ds.map((l) => l.classId);
    const coCho = kq.lop.some((x) => x.cho);
    setGhiDe((g) => {
      const x = { ...g };
      for (const l of ds) {
        if (kq.lop.find((r) => r.classId === l.classId)?.cho) continue;
        const goc0 = lop.find((y) => y.id === l.classId)!;
        x[l.classId] = { slots: moRongPhanCong(goc0.ct, goc0.kyNang, l.slots), phienBan: kq.lop.find((r) => r.classId === l.classId)?.phienBan ?? goc0.phienBan };
      }
      return x;
    });
    huyDong(ids);
    setDaLuu((s) => new Set([...s, ...kq.lop.filter((x) => !x.cho).map((x) => x.classId)]));
    const chu = ds.length > 1 ? t('{n} lớp', { n: ds.length }) : ds[0].code;
    const text = kq.viec
      ? (kq.nguoiCu ? t('Đã lưu phân công {lop} · tạo {n} việc bàn giao cho {gv}', { lop: chu, n: kq.viec, gv: kq.nguoiCu }) : t('Đã lưu phân công {lop} · tạo {n} việc bàn giao', { lop: chu, n: kq.viec }))
      : t('Đã lưu phân công {lop}', { lop: chu });
    const hoan = kq.lo === null ? undefined : () => api.post('/phan-cong/hoan-tac', { lo: kq.lo })
      .then(() => {
        invalidate('/hoc-vien-lop/phan-cong'); invalidateGop('/my-work', '/classes');
        setDaLuu((s) => { const x = new Set(s); ids.forEach((id) => x.delete(id)); return x; });
        toast.push('ok', t('Đã hoàn tác'));
        return true;
      }, (e: any) => { toast.push('error', e?.message ?? t('Không hoàn tác được')); return false; });
    if (!moVuaSinh(kq.viecSinh, { chu: text, so: kq.soViec, hoan })) { if (hoan) toast.hoanTac(text, () => void hoan()); else toast.push('ok', text); }
    /* Lịch chờ cần id thật (nút Chờ đổi) → tải lại ngay; đổi ngay thì dòng đã tự cập nhật, khớp lại một lần sau (gộp). */
    if (coCho) { invalidate('/hoc-vien-lop/phan-cong'); invalidateGop('/my-work', '/classes'); } else invalidateGop('/hoc-vien-lop/phan-cong', '/my-work', '/classes');
  };
  /** Đợt 36b: lưu MỘT ô trống vừa chọn. Xong: dòng nhận bức tranh + phiên bản mới rồi mới mở khoá; hỏng: dòng còn nháp, lỗi ngay dưới ô. */
  const luuO = async (l: LopPc, khoa: string, moi: ChonDongPc) => {
    const k = `${l.id}|${khoa}`;
    const moKhoa = () => setKhoaDong((s) => { const x = { ...s }; delete x[l.id]; return x; });
    const dat = (x: LuuTaiO) => setOLuu((s) => ({ ...s, [k]: x }));
    setLoiHang((x) => { const y = { ...x }; delete y[l.id]; return y; });
    setKhoaDong((s) => ({ ...s, [l.id]: 'luu' }));
    dat({ tt: 'dang' });
    const slots = slotsDongPc(l, moi);
    try {
      const kq = await luuThang([{ classId: l.id, slots, phienBan: nhoGoc.current[l.id]?.phienBan ?? l.phienBan }]);
      setGhiDe((g) => ({ ...g, [l.id]: { slots: moRongPhanCong(l.ct, l.kyNang, slots), phienBan: kq.lop[0]?.phienBan ?? l.phienBan, cho: l.cho } }));
      boNhap([l.id]);
      /* Bảng không tải lại; GET đang bay có thể là bản trước lần lưu → bỏ và tải lại một lần. */
      if (dangTai.current) invalidate(DUONG_PC); else quenBanXem(DUONG_PC);
      invalidateGop('/my-work', '/classes');
      moKhoa();
      dat({ tt: 'da', hoanTac: kq.lo === null ? undefined : async () => {
        setKhoaDong((s) => ({ ...s, [l.id]: 'tra' }));
        try { await api.post('/phan-cong/hoan-tac', { lo: kq.lo }); } catch (e) { moKhoa(); throw e; }
        invalidate(DUONG_PC); invalidateGop('/my-work', '/classes');
      } });
    } catch (e) {
      moKhoa();
      if (e instanceof ApiError && e.huy) { boOLuu((x) => x === k); return; }   // tự đóng hộp hỏi: còn nháp, không phải lỗi
      dat({ tt: 'loi', loi: e instanceof Error ? e.message : t('Không lưu được') });
      if (e instanceof ApiError && e.status === 409) invalidate(DUONG_PC);   // bản mới về → effect `[data]` gộp dòng
    }
  };
  const luu = async (ids: number[], neo: HTMLElement | null) => {
    if (busy) return;
    const loi = ids.map((id) => lop.find((l) => l.id === id)!).find((l) => l && loiCua(l).length);
    if (loi) {
      const k = loiCua(loi)[0].khoa;
      oRef.current.get(`${loi.id}|${k}`)?.focus();
      return;
    }
    const ds = lopLuu(ids);
    let tuan: string | null = null;
    const doiHet: DoiO[] = [];
    const coCap = ds.some((x) => {
      const l = lop.find((y) => y.id === x.classId)!;
      const doi = doiTheoO(l.ct, l.kyNang, l.slots, moRongPhanCong(l.ct, l.kyNang, x.slots));
      for (const d of doi) tuan ??= l.cho.find((c) => c.khoa === d.khoa)?.hieuLuc ?? null;
      doiHet.push(...doi);
      return doi.some(laCapBanGiao);
    });
    setLoiHang((x) => { const y = { ...x }; ids.forEach((id) => delete y[id]); return y; });
    boOLuu((k, x) => x.tt === 'loi' && ids.includes(Number(k.split('|')[0])));
    if (coCap || tuan) { setHop({ ids, tuan, neo }); return; }
    setBusy(true);
    try { const san = await hopCaseVanO(ds, doiHet); if (san) { setHop({ ids, tuan, neo, san }); setBusy(false); return; } daLuuXong({ ...(await luuThang(ds)), viec: 0, soViec: 0, nguoiCu: null }, ds); } catch (e) { loiLuu(e, ids); }
  };

  /* ------------------------------------------------------------ ô + danh sách chọn */
  const tenCn = data?.chiNhanh?.code ?? '';
  const soNguoi = (id: number) => {
    const a = dem.get(id) ?? KHONG; const b = demNhap.get(id) ?? KHONG;
    const s = (x: number, y: number) => (x === y ? `${x}` : `${x} → ${y}`);
    return t('dạy {a} · GVCN {b}', { a: s(a.ft + a.th, b.ft + b.th), b: s(a.cnFt + a.cnTh, b.cnFt + b.cnTh) });
  };
  const dsChon = (l: LopPc, khoa: string): NguoiTrongDs[] => {
    const ung = gv.filter((g) => !g.nghi);
    const c = chonDong(l);
    const hienTai = (g: GvPc) => (c[khoa] === g.id ? `${t('hiện tại')} · ` : '');
    if (khoa === 'gvcn') {
      const dayLop = (g: GvPc) => oDongPc(l).filter((k) => k !== 'gvcn' && c[k] === g.id).map((k) => tenMonNgan(l.ct, k));
      const a = ung.filter((g) => dayLop(g).length);
      return [
        ...a.map((g) => ({ id: g.id, ten: g.ten, phu: `${hienTai(g)}${t('{mon} lớp này', { mon: dayLop(g).join(', ') })} · ${soNguoi(g.id)}`, nhom: t('Đang dạy lớp này') })),
        ...ung.filter((g) => !dayLop(g).length).map((g) => ({ id: g.id, ten: g.ten, phu: `${hienTai(g)}${soNguoi(g.id)}`, ...(a.length ? { nhom: t('GV khác · {cn}', { cn: tenCn }) } : {}) })),
      ];
    }
    /* GD-13c (mockup ⑥ K6): ô môn cũng nhóm "Đang dạy lớp này" (người giữ ô nào của lớp, kể cả GVCN) → "GV khác · {cn}"; trong nhóm: dạy được môn trước. */
    const o = oPhanCong(l.ct, l.kyNang).find((x) => x.khoa === khoa);
    const duoc = (g: GvPc) => (o ? nhanDayDuoc(l.ct, o, g.kyNang) : []);
    const oLop = (g: GvPc) => oDongPc(l).filter((k) => c[k] === g.id).map((k) => (k === 'gvcn' ? t('GVCN') : tenMonNgan(l.ct, k)));
    const phu = (g: GvPc) => [`${hienTai(g)}${oLop(g).length ? `${t('{mon} lớp này', { mon: oLop(g).join(', ') })} · ` : ''}${soNguoi(g.id)}`,
      duoc(g).length ? t('dạy được {ds}', { ds: duoc(g).join(', ') }) : ''].filter(Boolean).join(' · ');
    const xep = (ds: GvPc[]) => [...ds].sort((x, y) => Number(c[khoa] === y.id) - Number(c[khoa] === x.id) || Number(duoc(y).length > 0) - Number(duoc(x).length > 0));
    const a = xep(ung.filter((g) => oLop(g).length));
    /* AU-GON A2-26: người chưa có kỹ năng của ô tách khỏi người dạy được — nhóm "Dạy được {môn}" trước, "Chưa có kỹ năng {môn}" sau (không còn trộn trong "GV khác").
       ponytail: tài khoản không có vai GV (QL) vẫn nằm trong danh sách — máy chủ `teacherCandidatesBranch` cho QL kiêm GVCN; chỉ rơi xuống nhóm "Chưa có kỹ năng". */
    const khac = xep(ung.filter((g) => !oLop(g).length));
    if (!o) return [...a.map((g) => ({ id: g.id, ten: g.ten, phu: phu(g), nhom: t('Đang dạy lớp này') })), ...khac.map((g) => ({ id: g.id, ten: g.ten, phu: phu(g), ...(a.length ? { nhom: t('GV khác · {cn}', { cn: tenCn }) } : {}) }))];
    const mon = tenMonNgan(l.ct, khoa);
    const coKn = khac.filter((g) => duoc(g).length), chuaKn = khac.filter((g) => !duoc(g).length);
    return [
      ...a.map((g) => ({ id: g.id, ten: g.ten, phu: phu(g), nhom: t('Đang dạy lớp này') })),
      ...coKn.map((g) => ({ id: g.id, ten: g.ten, phu: phu(g), ...(a.length || chuaKn.length ? { nhom: t('Dạy được {mon} · {cn}', { mon, cn: tenCn }) } : {}) })),
      ...chuaKn.map((g) => ({ id: g.id, ten: g.ten, phu: phu(g), ...(a.length || coKn.length ? { nhom: t('Chưa có kỹ năng {mon}', { mon }) } : {}) })),
    ];
  };
  const oCua = (l: LopPc, khoa: string, h?: number, c?: number) => {
    const a = goc(l)[khoa] ?? ''; const v = chonDong(l)[khoa] ?? '';
    const g = v ? gvMap.get(Number(v)) ?? null : null;
    const loi = loiCua(l).find((x) => x.khoa === khoa)?.lyDo;
    const cho = l.cho.find((x) => x.khoa === khoa);
    const khac = !!khacDoi[l.id]?.includes(khoa);
    const k = `${l.id}|${khoa}`;
    const ngay = oLuu[k];
    const doi = v !== a && ngay?.tt !== 'dang';
    const trangThai: TrangThaiO = loi || ngay?.tt === 'loi' ? 'loi' : khac ? 'khac-doi' : doi ? 'da-doi' : cho ? 'cho-doi' : !g ? 'trong' : g.nghi ? 'nghi' : 'binh-thuong';
    const phu = khac ? t('↻ người khác vừa đổi') : doi ? t('trước: {ten}', { ten: a ? ten(Number(a)) : t('Chưa có') })
      : g?.nghi ? (g.nghi === 'nghi' ? t('⚠ đã nghỉ') : t('⚠ ngoài chi nhánh')) : cho ? `→ ${ten(cho.nguoiMoi)}` : undefined;
    return (
      <OGv ref={(el) => { if (el) oRef.current.set(k, el); else oRef.current.delete(k); }}
        nhanO={`${nhanO(l, khoa)} ${l.code}`} ten={g?.ten ?? null} trangThai={trangThai} to={to !== null && g?.id === to} phu={phu}
        loi={loi ? dich(loi) : undefined} idLoi={`pc-loi-${l.id}-${khoa}`} chiXem={chiXem}
        mo={mo?.classId === l.id && mo.khoa === khoa} dataO={h !== undefined ? `${h},${c}` : undefined}
        khoa={!!khoaDong[l.id]}
        duoi={ngay && <DongLuuO x={ngay} onHoanTac={() => boOLuu((x) => x === k)}
          onThuLai={() => { const moi = chonDong(l); if (luuNgay(l, khoa, moi)) void luuO(l, khoa, moi); else void luu([l.id], oRef.current.get(k) ?? null); }} />}
        onMo={() => setMo(mo?.classId === l.id && mo.khoa === khoa ? null : { classId: l.id, khoa })} />
    );
  };
  const phuDong = (l: LopPc) => {
    if (coNhap(l)) return <span className="pc-nhan-nhap">{t('Nháp · {n} ô đổi', { n: soDoi(l) })}</span>;
    /* K4-L07: ghi đủ các tuần đang chờ, không chỉ tuần của lịch đầu; mỗi tuần một dòng (`whitespace-pre-line`) để không tràn sang cột bên. */
    if (l.cho.length) return <span className="pc-nhan-cho whitespace-pre-line">{t('Chờ đổi · {tuan}', { tuan: [...new Set(l.cho.map((c) => c.hieuLuc))].sort().map((m) => tuanLich(m, homNay)).join(',\n') })}{l.cho.some((c) => c.loi) && !chiXem ? ` · ⚠ ${t('chưa đổi được')}` : ''}</span>;
    return <span className="pc-phu">{[l.ft ? l.route : l.tuan ? t('tuần {n}/{tong}', { n: l.tuan.n, tong: l.tuan.tong }) : null, t('{n} HV', { n: l.soHv })].filter(Boolean).join(' · ')}</span>;
  };
  const nutCuoi = (l: LopPc, the = false) => {
    if (chiXem || khoaDong[l.id]) return null;
    if (nhap[l.id] || (the && dangSuaThe === l.id)) {
      const loi = loiCua(l);
      const lyDo = loi.length ? `${nhanO(l, loi[0].khoa)}: ${dich(loi[0].lyDo)}` : undefined;
      return (
        <div className={the ? 'pc-hai-nut' : 'pc-hang-nut'}>
          <button type="button" className="btn btn-sm" aria-label={t('Huỷ sửa {lop}', { lop: l.code })} onClick={() => { huyDong([l.id]); if (the) setDangSuaThe(null); }}>{t('Huỷ sửa')}</button>
          <button type="button" className="btn btn-sm btn-primary" aria-label={t('Lưu {lop}', { lop: l.code })} aria-disabled={!!loi.length || !nhap[l.id] || busy || undefined}
            aria-describedby={loi.length ? `pc-loi-${l.id}-${loi[0].khoa}` : undefined} title={lyDo}
            onClick={(e) => { if (nhap[l.id]) void luu([l.id], e.currentTarget); }}>{t('Lưu')}</button>
        </div>
      );
    }
    if (daLuu.has(l.id)) return <div className="pc-hang-nut"><span className="pc-phu-luu">✓ {t('Đã lưu')}</span></div>;
    if (l.cho.length) {
      return (
        <div className="pc-hang-nut">
          <button type="button" className="btn btn-sm" aria-haspopup="dialog" aria-expanded={hopCho?.classId === l.id}
            onClick={(e) => setHopCho({ classId: l.id, neo: e.currentTarget })}>{t('Chờ đổi')}</button>
        </div>
      );
    }
    return null;
  };
  const onPhim = (l: LopPc, e: KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (coNhap(l)) void luu([l.id], e.target as HTMLElement); return; }
    const o = (e.target as HTMLElement).dataset?.o;
    if (!o || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const [h, c] = o.split(',').map(Number);
    const di = (dh: number, dc: number) => {
      for (let i = 1; i < 30; i++) {
        const el = document.querySelector<HTMLElement>(`[data-o="${h + dh * i},${c + dc * i}"]`);
        if (el) return el;
        if (dc !== 0 && (c + dc * i < 0 || c + dc * i > 8)) return null;
      }
      return null;
    };
    const dich2 = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key as 'ArrowLeft']!;
    const el = di(dich2[0], dich2[1]);
    if (el) { e.preventDefault(); el.focus(); }
  };

  /* ------------------------------------------------------------ tô sáng */
  const gvTo = to !== null ? gvMap.get(to) ?? null : null;
  const lopCuaTo = to !== null ? lop.filter((l) => l.slots.some((s) => s.userId === to)) : [];
  const batTo = (id: number | null) => {
    setTo(id);
    if (id !== null) requestAnimationFrame(() => document.querySelector('[data-to="true"]')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  };

  if (trang.error) return <ErrorState message={trang.error.message} hint={trang.error.hint} status={trang.error.status} onRetry={trang.reload} />;
  if (!data) return <div className="card p-4"><Skeleton rows={8} /></div>;
  if (data.canChonChiNhanh) {
    return <div className="card pc-rong"><span className="tieu">{t('Chọn chi nhánh để xem phân công')}</span>{chonCn}</div>;
  }

  const loiNhap = lop.filter(coNhap).find((l) => loiCua(l).length);
  const oThieu = oThieuPc(lop, gv);
  const soNghi = gv.filter((g) => g.nghi).length;
  const lopMo = mo ? lop.find((l) => l.id === mo.classId) : null;
  const lopCho = hopCho ? lop.find((l) => l.id === hopCho.classId) : null;
  /* GD-13c (⑥ K6): ô tìm có kính lúp như các tab khác (`o-tim`); chip "Thiếu GV {n}" dáng ⑥, số 0 không bấm (trừ khi đang bật). */
  const tim = (
    <span className="o-tim max-sm:flex-1">
      <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input className="field pc-tim h-9 w-full text-sm sm:w-[260px] max-sm:min-h-[44px]" aria-label={t('Tìm lớp, GV')} placeholder={t('Tìm lớp, GV')} autoComplete="off" spellCheck={false}
        value={q} onChange={(e) => onQ(e.target.value)} />
    </span>
  );
  /* Đợt 77e: ô tìm ra đúng một GV đang giữ lớp thì thay người đó ở mọi lớp một lần. Còn dòng nháp thì lưu nháp trước. */
  const gvKhop = chiXem || !q.trim() || soLopNhap || !hien.length ? [] : gv.filter((g) => boDauPc(g.ten).includes(boDauPc(q)) && dem.has(g.id)), motGv = gvKhop.length === 1 ? gvKhop[0] : null;
  const phanMotGv = motGv ? lop.reduce((n, l) => n + oDongPc(l).filter((k) => chonDong(l)[k] === motGv.id).length, 0) : 0;
  const nutThieu = oThieu === 0 && !thieu
    ? <span className="nut-loc nut-loc-tat" aria-disabled="true">{t('Thiếu GV')} <b className="tabular-nums">0</b></span>
    : <button type="button" className="nut-loc" aria-pressed={thieu} aria-label={t('Thiếu GV · {n} ô', { n: oThieu })} title={t('Ô Chưa có + ô của GV đã nghỉ')} onClick={() => setThieu((v) => !v)}>
        {t('Thiếu GV')} <b className="tabular-nums">{oThieu}</b>
      </button>;
  const rong = !lop.length
    ? <div className="pc-rong"><span className="tieu">{t('Chi nhánh chưa có lớp nào')}</span>{coTheTaoLop && onTaoLop && <button type="button" className="btn btn-primary" onClick={onTaoLop}>{t('+ Lớp mới')}</button>}</div>
    : !hien.length
      ? <div className="pc-rong"><span className="tieu">{q.trim() ? t('Không có lớp hay GV khớp “{q}”', { q: q.trim() }) : t('Không có lớp khớp bộ lọc')}</span>
          <button type="button" className="btn btn-ghost" onClick={() => { onQ(''); setThieu(false); }}>{t('Xoá tìm · {n} lớp', { n: lop.length })}</button></div>
      : null;

  return (
    <div className="space-y-3">
      {chiXem && (
        <div className="pc-bao-chi-xem" role="status">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
          <span>{t('Chỉ xem · Head chi nhánh đổi phân công.')}</span>
        </div>
      )}
      <div className="loc-hvl pc-cong-cu">
          {tim}{chonKhung}
          <div className="pc-cong-cu-2">
            <span aria-hidden className="vach-loc max-sm:hidden" />
            {nutThieu}
            {motGv && <button type="button" className="btn h-9 whitespace-nowrap text-sm font-semibold" onClick={() => setThay(motGv.id)}>{t('Thay {ten} · {n} phần', { ten: motGv.ten, n: phanMotGv })}</button>}
            <span className="phai">
              <span><b>{lop.length}</b> {t('lớp')} · <b>{gv.length}</b> {t('GV')}{soNghi > 0 && !hep && <span className="pc-phu"> {t('({n} đã nghỉ)', { n: soNghi })}</span>}</span>
              {!hep && (
                <NutLuat label={t('Cách dùng')} phai>{chiXem
                  ? t('Bấm tên GV ở bảng tổng hợp để tô các ô của GV đó.')
                  : t('Ô trống: chọn là lưu. Đổi người: Lưu cuối dòng. Phím: mũi tên, Enter mở, Esc đóng.')}</NutLuat>
              )}
            </span>
          </div>
      </div>
      <section className="card pc-the-lop-bang" aria-label={t('Phân công theo lớp')}>
        {gvTo && (
          <DaiToPc g={gvTo} dem={dem.get(gvTo.id)} demNhap={demNhap.get(gvTo.id)} soLop={lopCuaTo.length} hoSo={coTheMoHoSo(gvTo.id)} gon={hep}
            onChiHien={() => onQ(gvTo.ten)} onBo={() => setTo(null)} />
        )}
        {rong ?? (hep
          ? <TheLopPc lop={hien} tong={lop} chiXem={chiXem} chon={chonDong} ten={(id) => ten(id)} nghi={(id) => !!gvMap.get(id)?.nghi} to={to}
              gon={dt && !q.trim() && !thieu} ghim={(l) => !!nhap[l.id] || l.cho.length > 0 || dangSuaThe === l.id || oThieuLop(l, gv) > 0}
              dangSua={dangSuaThe} phu={phuDong} o={(l, k) => oCua(l, k)} cuoi={(l) => <>{loiHang[l.id] && <p className="pc-loi-the" role="alert">⚠ {loiHang[l.id]}</p>}{nutCuoi(l, true)}</>}
              lopThe={(l) => (nhap[l.id] || dangSuaThe === l.id ? 'nhap' : daLuu.has(l.id) ? 'da-luu' : '')}
              onSua={(l) => { if (dangSuaThe !== null && dangSuaThe !== l.id && nhap[dangSuaThe]) { oRef.current.get(`${dangSuaThe}|gvcn`)?.scrollIntoView({ block: 'center' }); return; } setDangSuaThe(l.id); }} />
          : <BangLopPc lop={hien} tong={lop} chiXem={chiXem}
              ve={{ o: oCua, phu: phuDong, cuoi: (l) => nutCuoi(l), lop: (l) => (coNhap(l) ? 'nhap' : daLuu.has(l.id) ? 'da-luu' : ''),
                loiHang: (l) => (loiHang[l.id] ? <span><b>⚠ {loiHang[l.id]}</b>{khacDoi[l.id]?.length ? ` ${t('Ô {o} theo bản mới — kiểm lại rồi bấm Lưu.', { o: khacDoi[l.id].map((k) => nhanO(l, k)).join(', ') })}` : ''}</span> : null),
                onPhim }} />)}
        {soLopNhap >= 2 && !chiXem && (
          <ThanhLuuPc ref={thanhLuu} soLop={soLopNhap} soO={soONhap} mo={!!hop && hop.ids.length > 1} busy={busy}
            loi={loiNhap ? t('{lop}: sửa ô báo lỗi trước khi lưu', { lop: loiNhap.code }) : null}
            onHuyHet={() => huyDong(idNhap)} onLuu={() => void luu(idNhap, thanhLuu.current)} />
        )}
      </section>

      <TongHopPc dem={dem} demNhap={demNhap} gv={gv} to={to} onTo={batTo} gon={dt} />

      {thay !== null && <HopDoiNguoi userId={thay} cua="gv" onDong={() => setThay(null)} onXong={() => invalidate('/hoc-vien-lop/phan-cong')} />}
      {lopMo && mo && !chiXem && (
        <ChonGvPc neo={oRef.current.get(`${mo.classId}|${mo.khoa}`) ?? null} nhanO={`${nhanO(lopMo, mo.khoa)} ${lopMo.code}`} ds={dsChon(lopMo, mo.khoa)} tamDuoi={dt}
          onChon={(v) => setO(lopMo, mo.khoa, v)} onDong={() => setMo(null)} />
      )}
      {hop && (
        <HopLuuPhanCong san={hop.san} lop={lopLuu(hop.ids)} tuanMacDinh={hop.tuan} neoEl={hop.neo} neo={dt || hep ? 'tam-duoi' : 'dong'} ten={ten}
          onQuayLai={() => { const neo = hop.neo; setHop(null); neo?.focus(); }} onLoi={(e) => loiLuu(e, hop.ids)} onDaLuu={(kq) => daLuuXong(kq, lopLuu(hop.ids))} />
      )}
      {lopCho && hopCho && (
        <HopChoDoi code={lopCho.code} cho={lopCho.cho} nhanO={(k) => nhanO(lopCho, k)} ten={ten} neoEl={hopCho.neo} tamDuoi={dt}
          onDong={() => setHopCho(null)}
          onXong={(viec, kq) => {
            setHopCho(null);
            invalidate('/hoc-vien-lop/phan-cong');
            invalidateGop('/my-work', '/classes');
            toast.hoanTac(viec === 'huy' ? t('Đã huỷ lịch đổi {lop}', { lop: lopCho.code }) : t('Đã đổi ngày hiệu lực {lop}', { lop: lopCho.code }), () => {
              api.post('/phan-cong/hoan-tac', { dao: kq.dao })
                .then(() => { invalidate('/hoc-vien-lop/phan-cong'); invalidateGop('/my-work', '/classes'); toast.push('ok', t('Đã hoàn tác')); })   // PR-08 B3-12: như lúc lưu
                .catch((e: any) => toast.push('error', e?.message ?? t('Không hoàn tác được')));
            });
          }} />
      )}
    </div>
  );
}
