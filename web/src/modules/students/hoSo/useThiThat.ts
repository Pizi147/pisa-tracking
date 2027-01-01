import { useEffect, useRef, useState } from 'react';
import { api, invalidate } from '../../../lib/api.ts';
import { useApi } from '../../../lib/useApi.ts';
import { fmtBand } from '../../../lib/format.ts';
import { useToast } from '../../../ui/Toast.tsx';
import { type TtLuu } from '../../../ui/KhuonViec.tsx';
import { useNgayNghiepVu } from '../../../ui/ngayNghiepVu.ts';
import { useLoiForm } from '../../../ui/loiForm.tsx';
import { laBand } from '../StudentPlanPanel.tsx';
import { useKhoiPhucThiThat, type TrangThaiBuocTiep } from '../PanelBuocTiep.tsx';
import { HOC_TIEP_TRONG, duongViecHocTiep, loiHocTiep, thanHocTiep, tinHocTiep, viecHocTiep, type GiaTriDung, type GiaTriHocTiep } from '../PanelLoTrinhMoi.tsx';
import { diemBanDau, layLaiBanDau, type KyNangThi } from '../diemLanTruoc.tsx';
import { kemGiao, useHopGiaoViec } from '../../../ui/HopGiaoViec.tsx';
import { gioVnNay } from '../../congViec/gioVn.ts';
import { useViecVuaSinh } from '../../congViec/khoVuaSinh.ts';
import { NHAN_SAU_THI, giuHocTiep, ketQuaKyThi, ketQuaThiThat, kiemDiemKyThi, kyThiCuaChuongTrinh, type HuongSauThi, type ViecSeGiao, type ViecSinh } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

export const KN = ['l', 'r', 'w', 's'] as const;
export type DiemThi = Record<(typeof KN)[number], string>;
const so = (v: number | null | undefined) => (v === null || v === undefined ? '' : fmtBand(v));
const soNguyen = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v));
/* PR-38c (agent PR-41): + `/tuyen`, `/giao-viec` — khối Tuyến của việc Thi thật lên "Xong 2/2" ngay sau Lưu (trước đây đứng "1/2"). */
export const LAM_MOI = ['/students', '/classes', '/hoc-vien-lop', '/lo-trinh', '/my-work', '/work', '/cycles', '/tong-quan', '/tuyen', '/giao-viec'];
/** Lộ trình đã có kết quả thi thật (đủ 4 kỹ năng hoặc Không thi). */
/** Ngày thi: KQ đã ghi, không thì ngày thi đã chốt (exam_date dạng ngày). */
const ngayThiCua = (c: any): string | null => c.thi_that_ngay ?? (c.exam_date && /^\d{4}-\d{2}-\d{2}$/.test(c.exam_date) ? c.exam_date : null);
const coKqCua = (c: any) => !!c && (!!c.thi_that_khong_thi || KN.every((k) => c[`thi_that_${k}`] !== null && c[`thi_that_${k}`] !== undefined));
/** Đầu câu lỗi khi điểm đã lưu mà bước tiếp chưa: panel hiện nguyên câu, không thêm "Không lưu được". */
export const CAU_LUU_NUA = t('Đã lưu KQ, chưa lưu bước tiếp');
const DIEM_TRONG: DiemThi = { l: '', r: '', w: '', s: '' };

/**
 * Tải, kiểm ô, lưu và hoàn tác của lần thi thật + bước tiếp (tách từ `PanelSauThi`, N373 phần 6). Hai nơi vẽ dùng chung MỘT đường lưu:
 * panel Thi thật ở Công việc (`congViec/PanelSauThi.tsx`) và khung ba bước ở Hồ sơ HV (`hoSo/KhungThiThat.tsx`).
 */
export function useThiThat(cycleId: number, onDaLam: () => void) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast(), moVuaSinh = useViecVuaSinh();
  const cy = useApi<any>(`/cycles/${cycleId}`, [cycleId]);
  /* N224 lệch 1: `quyen=1` — chưa có KQ (mục chưa có) máy chủ vẫn trả `coTheChon` (cùng hàm lúc chọn): bước 2 mở / khoá theo quyền thật. */
  const bt = useApi<TrangThaiBuocTiep>(`/cycles/${cycleId}/buoc-tiep?quyen=1`, [cycleId]);
  /* P1-07 (A3-01 = B3-10): Học tiếp chuyển KQ vào lịch sử (máy chủ xoá cột thi thật của lộ trình) — panel giữ ẢNH CHỤP lúc lưu cho tới khi dữ liệu tải lại có KQ
     (Hoàn tác trả về), không vẽ lại thành "Đã thi · chờ KQ". */
  const [chup, setChup] = useState<any>(null);
  const c = chup && !coKqCua(cy.data) ? chup : cy.data;
  const [diemNap, setDiem] = useState<DiemThi | null>(null);
  const [ngayNhap, setNgayNhap] = useState('');
  const [layLai, setLayLai] = useState<KyNangThi[]>([]);   // THI-LAI-1-KN: ô lấy điểm KQ thi thật lần trước
  const [suaDiem, setSuaDiem] = useState(false);
  const [ttDiem, setTtDiem] = useState<TtLuu | null>(null);
  const [gioDiem, setGioDiem] = useState<string | null>(null);
  const [loiDiem, setLoiDiem] = useState<string | null>(null);
  const [chon, setChon] = useState<HuongSauThi | null>(null);
  const [dung, setDung] = useState<GiaTriDung>({ ngay: '', lyDo: '', quayLai: false });
  const [hocTiep, setHocTiep] = useState<GiaTriHocTiep>(HOC_TIEP_TRONG);
  const [ghiChu, setGhiChu] = useState('');
  const [taoViec, setTaoViec] = useState(false);   // N200, N499 ⑦: ô "Giao việc" của Học tiếp (giữ lớp), Kết thúc, Tạm dừng — tắt sẵn; Lộ trình mới giữ ô riêng ở `useLoTrinhMoi`
  const lfD = useLoiForm();
  const lf = useLoiForm();
  const [tt, setTt] = useState<TtLuu | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  /* VH3 (#2): `ht` = Hoàn tác riêng của lần lưu (Lộ trình mới · lớp khác · ngay — bản chụp `dao`), khi Hoàn tác chung (DELETE) không gỡ được. */
  const [daChot, setDaChot] = useState<{ gio: string; chu: string; k?: HuongSauThi; ht?: () => Promise<unknown>; /** Số việc vừa giao từ hộp. */ soViec?: number; viecSinh?: ViecSinh[]; /** Lưu y cũ: không có gì để Hoàn tác. */ khongDoi?: boolean } | null>(null);
  const [lichSu, setLichSu] = useState(false);
  const [suaKq, setSuaKq] = useState(false);   // đã chọn bước tiếp từ trước → "Sửa" ở PanelBuocTiep về form này
  /* Lúc MỞ panel em đã có bước tiếp chưa — chốt / Hoàn tác ngay trong panel không đổi kiểu panel (bt cũ còn `chon` tới khi tải lại). */
  const [chonLucMo, setChonLucMo] = useState<boolean | null>(null);
  if (chonLucMo === null && (bt.data || (!bt.loading && !bt.error))) setChonLucMo(!!bt.data?.chon);
  /* Hoàn tác / Khôi phục bản trước — xong thì nạp lại ô từ dữ liệu MỚI (bản đang có lúc bấm = `napLai`). */
  const napLai = useRef<unknown>(null), cyNay = useRef<unknown>(null);   // `cyNay`: bản đang có lúc BẤM Hoàn tác ở toast (toast giữ hàm của lần vẽ cũ)
  cyNay.current = cy.data;
  const khoiPhuc = useKhoiPhucThiThat(cycleId, () => { napLai.current = cyNay.current ?? true; setChup(null); setSuaDiem(false); cy.reload(); bt.reload(); onDaLam(); });

  /* P13 KET-PET: lộ trình KET / PET — điểm Cambridge (số nguyên trong thang), Overall · Grade · CEFR máy tính; không Bước tiếp. */
  const kt = c && !c.route ? kyThiCuaChuongTrinh(c.programme_code) : null;
  const coKq = coKqCua(c);
  const ngayThi = c ? ngayThiCua(c) : null;
  /* Nạp điểm đang lưu MỘT lần — tải lại nền không xoá chữ đang gõ. */
  const napDiem = (x: any) => {
    const k = !x.route ? kyThiCuaChuongTrinh(x.programme_code) : null;
    const ll = k ? [] : layLaiBanDau(x);
    setLayLai(ll); setDiem(diemBanDau(x, ll, k ? soNguyen : so));
    setNgayNhap(ngayThiCua(x) ?? '');
  };
  if (c && !diemNap) napDiem(c);
  useEffect(() => { if (napLai.current && cy.data && cy.data !== napLai.current) { napLai.current = null; napDiem(cy.data); } }, [cy.data]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Đủ dữ liệu để vẽ form; chưa đủ thì ô trống, nơi gọi vẽ khung chờ. */
  const san = !!c && !!diemNap && !(bt.loading && !bt.data);
  const diem = diemNap ?? DIEM_TRONG;
  const target: number | null = c?.target_score ?? null;
  const b = bt.data ?? { chon: null, han: null, coTheChon: false, hen: null, hoanTacDuoc: false, lopNay: null } as unknown as TrangThaiBuocTiep;

  /* ① Kết quả thi thật */
  const moDiem = !coKq || suaDiem;
  const saiO = (s: string) => s.trim() !== '' && (kt ? !/^\d+$/.test(s.trim()) || !!kiemDiemKyThi(kt, Number(s)) : !laBand(s));
  const soO = (s: string) => (s.trim() === '' ? null : Number(s));
  const diemSo = { l: soO(diem.l), r: soO(diem.r), w: soO(diem.w), s: soO(diem.s) };
  const coSai = KN.some((k) => saiO(diem[k]));
  const kq = coSai || kt ? null : ketQuaThiThat({ ...diemSo, khongThi: false }, target);
  const kqKt = !coSai && kt ? ketQuaKyThi(kt, { thi_that_l: diemSo.l, thi_that_r: diemSo.r, thi_that_w: diemSo.w, thi_that_s: diemSo.s, thi_that_khong_thi: false, target_score: target }) : null;
  /* `diemDaGui`: điểm vừa lưu ở lần bấm này mà bước tiếp chưa xong — bấm lại không gửi điểm lần nữa, Hoàn tác vẫn trả được điểm. */
  const diemDaGui = useRef<{ than: string; ids: number[] } | null>(null);
  const htBuoc = useRef<(() => Promise<unknown>) | undefined>(undefined);   // Hoàn tác riêng của bước tiếp vừa lưu
  const sinhBuoc = useRef<{ ds?: ViecSinh[]; so: number; khongDoi?: boolean }>({ so: 0 });   // 43c: việc chính bước tiếp vừa lưu giao ra
  /** `kem`: còn gửi bước tiếp ngay sau — chưa tải lại, chưa hiện toast riêng (một lần lưu, một toast); lỗi thì ném lại cho `luuCaHai`. */
  const guiDiem = async (than: object, kem = false): Promise<boolean> => {
    if (kem && diemDaGui.current?.than === JSON.stringify(than)) return true;
    setTtDiem('dang'); setLoiDiem(null);
    try {
      const r = await api.put<{ khoiPhucId?: number | null }>(`/cycles/${cycleId}/outcome`, than);
      if (kem) { diemDaGui.current = { than: JSON.stringify(than), ids: [...(r?.khoiPhucId ? [r.khoiPhucId] : []), ...(diemDaGui.current?.ids ?? [])] }; setTtDiem(null); return true; }
      diemDaGui.current = null;
      LAM_MOI.forEach((k) => invalidate(k));
      setTtDiem('da'); setGioDiem(gioVnNay()); setSuaDiem(false); setSuaKq(false); setChup(null); cy.reload(); bt.reload(); onDaLam();
      /* SUA-LUU-TRU (việc 1): mỗi lần lưu có đổi → toast Hoàn tác (trả đúng bản trước; có người sửa sau thì máy chủ từ chối). */
      const id = r?.khoiPhucId ?? null;
      if (id) toast.hoanTac((than as { khongThi?: boolean }).khongThi ? t('Đã lưu · Không thi') : t('Đã lưu kết quả thi thật'), () => { khoiPhuc(id, true).catch((e: any) => toast.push('error', e?.message ?? t('Không lưu được'))); }, { key: `thi-that:${cycleId}` });
      return true;
    } catch (e: any) { setTtDiem('loi'); setLoiDiem(e?.message ?? null); if (kem) throw e; return false; }
  };
  const loiNgay = ngayNhap !== '' && !!homNay && ngayNhap > homNay;
  const loiD = [
    ...KN.filter((k) => saiO(diem[k])).map((k) => ({ khoa: `diem-${k}`, nhan: k.toUpperCase(), lyDo: kt ? t('Số nguyên {min}–{max}', { min: kt.min, max: kt.max }) : t('0–9, bước 0.5') })),
    /* Lưu thiếu kỹ năng được (em báo dần) — trống cả bốn thì không có gì để lưu. */
    ...(KN.every((k) => diem[k].trim() === '') ? [{ khoa: 'diem-l', nhan: 'L', lyDo: t('Nhập điểm') }] : []),
    ...(loiNgay ? [{ khoa: 'ngay-thi', nhan: t('Ngày thi'), lyDo: t('Không sau hôm nay') }] : []),
  ];
  const thanDiem = () => ({ khongThi: false, ngayThi: ngayNhap || null, ...diemSo, ghiChu: c.outcome_note ?? '', layLai });
  const luuDiem = async (): Promise<boolean> => {
    lfD.bam();
    if (loiD.length) return false;
    return guiDiem(thanDiem());
  };
  const trong = moDiem && c?.thiTruoc && !kt ? KN.filter((k) => diem[k].trim() === '') : [];
  const layTrong = () => { setDiem({ ...diem, ...Object.fromEntries(trong.map((k) => [k, so(c.thiTruoc[k])])) }); setLayLai([...layLai, ...trong]); };
  const duBon = !!c && KN.every((k) => c[`thi_that_${k}`] !== null && c[`thi_that_${k}`] !== undefined);

  /* ② Bước tiếp */
  const daChonTruoc = !!b.chon;
  /* N191 (chủ SP 10/12, không khoá cứng): đã lưu bước tiếp vẫn chọn lại được — chọn khác = Đổi (máy chủ gỡ lựa chọn cũ rồi áp lựa chọn mới trong một giao dịch;
     Hoàn tác lùi về lựa chọn trước). Khoá chỉ khi máy chủ báo không chọn được (`coTheChon`: không quyền — N224: Lưu trữ không khoá) — nói lý do dưới nhóm nút. */
  const daLuuK: HuongSauThi | null = daChot?.k ?? (b.chon ? (b.chon === 'tam_dung' || b.chon === 'ket_thuc' ? 'dung' : b.chon === 'hoc_tiep' ? 'hoc_tiep' : 'lo_trinh_moi') : null);
  const daCo = !!daChot || daChonTruoc;
  const doiChon = daCo && !!chon && chon !== daLuuK;
  const moChon = !daCo || doiChon;   // khối nhập của lựa chọn chỉ mở khi đang chọn mới / đổi
  /* Đợt 40c-2 (N495 ①): Bước tiếp mở sẵn cho người chọn được, kể cả lúc chưa gõ điểm; đủ bốn kỹ năng mới lưu được (panel kiểm trước khi gửi). */
  const khoaBuoc2 = !b.coTheChon;
  const loiB = !chon ? [{ khoa: 'chon', nhan: t('Bước tiếp'), lyDo: t('Chọn một bước') }] : chon === 'hoc_tiep' ? loiHocTiep(hocTiep, b) : [];
  const chuChot = chon === 'dung' ? (dung.quayLai ? NHAN_SAU_THI.tam_dung : NHAN_SAU_THI.ket_thuc) : chon === 'hoc_tiep' ? NHAN_SAU_THI.hoc_tiep : t('Chốt bước tiếp');
  /* N367: Học tiếp sang lớp khác → hộp báo giao việc trước khi lưu. Giữ lớp, Kết thúc, Tạm dừng: chỉ khi tích "Giao việc". Hẹn tuần sau cũng giao ngay lúc lưu (N543). */
  const hop = useHopGiaoViec();
  const sangLop = chon === 'hoc_tiep' && hocTiep.lopKhac, tich = taoViec && !sangLop && !b.luuTru;
  const duongViec = chon === 'hoc_tiep' ? (tich || sangLop ? duongViecHocTiep(cycleId, hocTiep) : null)
    : tich && chon === 'dung' ? `/cycles/${cycleId}/buoc-tiep/viec?chon=${dung.quayLai ? 'tam_dung' : 'ket_thuc'}` : null;
  const viecXem = useApi<{ viec: ViecSeGiao[] }>(duongViec, [duongViec]);
  const viecGiao = sangLop && hocTiep.batDau === 'ngay' ? viecHocTiep(hocTiep) : duongViec ? viecXem.data?.viec ?? [] : [];
  const tinGiao = chon === 'hoc_tiep' ? tinHocTiep(hocTiep) : [];
  /* Chưa biết sẽ giao việc gì thì chưa cho lưu. */
  const choViec = sangLop && hocTiep.batDau === 'ngay' ? !!hocTiep.lopMoiId && !hocTiep.viec : !!duongViec && !viecXem.data;
  /** `sua`: sửa ô của lựa chọn ĐÃ LƯU cùng nhóm (khung thi thật, nút Đổi) — máy chủ chỉ đổi ô, Hoàn tác trả ô cũ.
   *  `giao`: trả lời từ hộp giao việc (lỗi ném lại cho hộp hiện). Sửa ô không đụng Lớp / Bắt đầu thì giữ câu trả lời cũ, không hỏi lại. */
  const chot = async (sua = false, giao?: boolean, /** Nơi gọi tự báo lỗi. */ nem = giao !== undefined): Promise<boolean> => {
    lf.bam();
    if (loiB.length) return false;
    const cu = sua ? b.chiTiet?.vao : undefined;
    const khongHoi = !!cu && (sangLop ? hocTiep.lopMoiId === (cu.lopMoiId ?? null) && (hocTiep.batDau === (cu.batDau ?? 'ngay') || cu.taoViec === false || !!b.hen) : !!cu.taoViec);
    if (choViec) return false;
    if (viecGiao.length && giao === undefined && !khongHoi) { moHop(sua); return false; }
    /* Đã chuyển lớp lúc lưu lần trước: "Giữ lớp" = lớp mới đang học, gửi lại đúng lớp đó để máy chủ không trả HV về lớp cũ. */
    const suaHt = !cu ? {} : { sua: true, ...(!b.hen && cu.lopMoiId && !hocTiep.lopKhac ? { lopMoiId: cu.lopMoiId } : {}), ...(sangLop && giao === undefined && cu.taoViec === false ? { taoViec: false } : {}) };
    /* HV ở Lưu trữ: ô Giao việc không hiện, sửa ô của đúng lựa chọn đó thì giữ câu trả lời cũ (gửi `false` là máy chủ dừng hết việc đã giao). */
    const giuGiao = !!cu && !!b.luuTru && cu.chon === (chon === 'hoc_tiep' ? chon : dung.quayLai ? 'tam_dung' : 'ket_thuc');
    const giaoLe = giuGiao ? { taoViec: cu.taoViec } : sangLop ? (giao === false ? { taoViec: false } : {}) : { taoViec: tich && giao !== false };
    setTt('dang'); setLoi(null);
    try {
      /* "Tạm dừng / Kết thúc học": ô bật → `tam_dung`, tắt → `ket_thuc` (máy chủ ghi như cũ). N51 Học tiếp: hai ô tuỳ chọn Target / Lớp. */
      const kq2 = await api.post<{ dao?: number; viecSinh?: ViecSinh[]; khongDoi?: boolean }>(`/cycles/${cycleId}/buoc-tiep`, chon === 'hoc_tiep' ? { ...giuHocTiep(b), ...thanHocTiep(hocTiep), ghiChu: ghiChu.trim() || null, ...suaHt, ...giaoLe }
        : { ...(sua ? { sua: true } : {}), chon: dung.quayLai ? 'tam_dung' : 'ket_thuc', ghiChu: ghiChu.trim() || null, date: dung.ngay || undefined, lyDo: dung.lyDo.trim() || undefined, ...giaoLe });
      /* P1-07: Học tiếp — chụp KQ lúc lưu (vừa gộp "Lưu điểm · Học tiếp" thì lấy điểm vừa gõ). */
      const vua = diemDaGui.current && JSON.parse(diemDaGui.current.than);
      if (chon === 'hoc_tiep') setChup(!vua ? c : { ...c, thi_that_khong_thi: vua.khongThi ? 1 : 0, ...Object.fromEntries(KN.map((k) => [`thi_that_${k}`, vua[k] ?? null])), thi_that_ngay: vua.ngayThi ?? null, thi_that_nhap_luc: new Date().toISOString() });
      LAM_MOI.forEach((k) => invalidate(k));
      /* Học tiếp đổi lớp ngay trả `dao` (bản chụp trước khi chuyển lớp); sửa ô thì gỡ đúng lần sửa. */
      const ht = kq2?.dao ? () => api.post(`/cycles/${cycleId}/buoc-tiep/hoan-tac-doi-lop`, { dao: kq2.dao }) : sua ? () => api.del(`/cycles/${cycleId}/buoc-tiep?sua=1`) : undefined;
      const soViec = giao ? viecGiao.length : 0;
      sinhBuoc.current = { ds: kq2?.viecSinh, so: soViec, khongDoi: kq2?.khongDoi };
      htBuoc.current = ht; setTt(null); setDaChot({ gio: gioVnNay(), chu: kemGiao(chuChot, soViec), k: chon ?? undefined, ht, soViec, viecSinh: kq2?.viecSinh, khongDoi: kq2?.khongDoi }); bt.reload(); onDaLam();
      return true;
    } catch (e: any) { if (nem) { setTt(null); throw e; } setTt('loi'); setLoi(e?.message ?? null); return false; }
  };
  const moHop = (sua = false) => hop.mo({ tieuDe: t('{chon} và giao {n} việc', { chon: chuChot, n: viecGiao.length }), viec: viecGiao, tin: tinGiao, chi: t('Chỉ lưu'), chinh: t('Lưu và giao việc'),
    luu: async (giao) => { await chot(sua, giao); } });
  /** Trả null = xong, chuỗi = lý do máy chủ. `ht`: Hoàn tác riêng của lần lưu (gồm cả điểm khi lưu một lần). */
  const hoanTac = async (ht = daChot?.ht): Promise<string | null> => {
    setTt('dang'); setLoi(null);
    /* Học tiếp: ảnh chụp giữ tới khi `/cycles/:id` tải lại có KQ (máy chủ trả về) — không chớp "chờ KQ". */
    try { await (ht ? ht() : b.daoDoiLop ? api.post(`/cycles/${cycleId}/buoc-tiep/hoan-tac-doi-lop`, { dao: b.daoDoiLop }) : api.del(`/cycles/${cycleId}/buoc-tiep`)); LAM_MOI.forEach((k) => invalidate(k)); setTt(null); setDaChot(null); setChon(null); lf.datLai(); diemDaGui.current = null;
      /* Đợt 36b: mở lại sau Học tiếp thì ô điểm trống (điểm ở lịch sử); Hoàn tác trả điểm về → nạp lại ô, trừ khi đang gõ dở. */
      if (KN.every((k) => !diem[k].trim() || layLai.includes(k))) napLai.current = cyNay.current ?? true; cy.reload(); bt.reload(); onDaLam(); return null; }
    catch (e: any) { setTt('loi'); setLoi(e?.message ?? null); if (b.daoDoiLop) bt.reload(); return e?.message ?? t('Không lưu được'); }   // Đợt 36b: hết hạn / đã đổi tiếp → tải lại, nút tự ẩn
  };
  /* Lộ trình mới lưu bằng `useLoTrinhMoi`, hai nơi vẽ gọi về đây. */
  const daMoLoTrinh = (x: { hoanTac?: () => Promise<unknown>; khongDoi?: boolean }, soViec = 0, ds?: ViecSinh[]) => {
    LAM_MOI.forEach((k) => invalidate(k)); setChon(null); lf.datLai();   /* VH3: về panel Thi thật không báo "Chọn một bước" của lần rời ô trước */
    htBuoc.current = x.hoanTac; sinhBuoc.current = { ds, so: soViec, khongDoi: x.khongDoi };
    setDaChot({ gio: gioVnNay(), chu: kemGiao(NHAN_SAU_THI.lo_trinh_moi, soViec), k: 'lo_trinh_moi', ht: x.hoanTac }); cy.reload(); bt.reload(); onDaLam();
  };
  /**
   * LƯU MỘT LẦN (Đợt 40c-2, N495 ①, N496 ⑬): PUT điểm rồi POST bước tiếp, cho cả ba hướng. Nơi gọi đã kiểm HẾT ô và hỏi xong hộp giao việc trước khi vào đây.
   * Điểm lỗi: dừng, bước tiếp chưa gửi. Bước tiếp lỗi: nói rõ điểm đã lưu, chữ giữ nguyên, bấm lại chỉ gửi bước tiếp. Hoàn tác một lần: gỡ bước tiếp trước, rồi trả điểm.
   * `dong`: đóng khung đang đứng khi việc vừa giao mở ở chỗ chung; trống = người dùng đã bấm sang việc tiếp, chỉ báo.
   * `diem` null = điểm không đổi · `gopChot` = bước tiếp của hướng đang chọn (Lộ trình mới do `useLoTrinhMoi` gửi).
   */
  const luuCaHai = async (diem: object | null, gopChot: ((giao?: boolean) => Promise<boolean>) | null, giao?: boolean, dong?: () => void): Promise<boolean> => {
    if (!gopChot) return diem ? guiDiem(diem) : true;
    setLoi(null);
    if (diem) try { await guiDiem(diem, true); } catch (e) { if (giao !== undefined) throw e; return false; }
    const daGui = diemDaGui.current;
    let xong = false, cau: string | null = null;
    try { xong = await gopChot(giao); } catch (e: any) { cau = e?.message ?? t('Không lưu được'); }
    if (!xong) {
      if (daGui) { cau = `${CAU_LUU_NUA}${cau ? `: ${cau}` : ''}`; LAM_MOI.forEach((k) => invalidate(k)); onDaLam(); }
      if (giao !== undefined) throw new Error(cau ?? t('Không lưu được'));
      setTt('loi'); setLoi(cau);
      return false;
    }
    diemDaGui.current = null; setSuaDiem(false); setSuaKq(false); setChon(null); setTaoViec(false); setGhiChu(''); lf.datLai(); lfD.datLai(); if (daGui) cy.reload();
    const go = htBuoc.current ?? (() => api.del(`/cycles/${cycleId}/buoc-tiep`));
    /* Trả điểm hỏng mà bấm lại: phần đã gỡ không gỡ lần nữa (gỡ hai lần là mất luôn lựa chọn trước đó). */
    const { ds, so, khongDoi } = sinhBuoc.current, con = [...(khongDoi ? [] : [go]), ...(daGui?.ids ?? []).map((id) => () => khoiPhuc(id, true))];
    const ht = async () => { while (con.length) { await con[0](); con.shift(); } };
    const chu = daGui ? t('Đã lưu KQ và bước tiếp') : t('Đã lưu bước tiếp');
    if (!con.length) { toast.push('ok', chu, { key: `buoc-tiep:${cycleId}` }); return true; }
    setDaChot((x) => x && { ...x, ht });
    const hoan = () => hoanTac(ht).then((e) => { if (e) toast.push('error', e); return !e; });
    if (!dong || !moVuaSinh(ds, { chu, so, hoan, tai: true, dong })) toast.hoanTac(chu, () => void hoan(), { key: `buoc-tiep:${cycleId}` });
    return true;
  };

  return {
    cy, bt, c, san, b, kt, coKq, ngayThi, target, napDiem, diem, setDiem, ngayNhap, setNgayNhap, layLai, setLayLai, suaDiem, setSuaDiem, ttDiem, setTtDiem, gioDiem, loiDiem,
    chon, setChon, dung, setDung, hocTiep, setHocTiep, ghiChu, setGhiChu, lfD, lf, tt, setTt, loi, daChot, lichSu, setLichSu, suaKq, setSuaKq, chonLucMo, khoiPhuc, chup, taoViec, setTaoViec, viecXem, choViec, thanDiem, chuChot,
    moDiem, kq, kqKt, guiDiem, loiD, luuDiem, trong, layTrong, duBon, daChonTruoc, daLuuK, doiChon, moChon, khoaBuoc2, loiB, chot, hoanTac, luuCaHai, daMoLoTrinh, hop: hop.hop, viecGiao, tinGiao, moHop,
  };
}
