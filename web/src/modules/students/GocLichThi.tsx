import { lazyHop } from '../../ui/lazyHop.tsx';
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, cauHoanTacTrung, invalidate, invalidateGop } from '../../lib/api.ts';
import { quenBanXem, useApi } from '../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { HaiBan } from '../../ui/HaiBan.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { NhanLich } from '../../ui/Nhan.tsx';
import { Bang, OBang, type CotBang } from '../../ui/Bang.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { MuiTenMo, boQuaNutCon } from '../../ui/HangNhom.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { PhanTrang, usePhanTrang } from '../../ui/PhanTrang.tsx';
import { CotLoc } from './CotLoc.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useChanRoiNhap } from '../../ui/chanRoiNhap.tsx';
import { OChu, OGoLich, OKq, OLich, OMt, OSos, OTarget, VungMo, locThiCua, oChuaLuu, type Hang, type HangHien, type LuuBody, type OSua, type TrangThaiLuu } from './HangLichThi.tsx';
import { bodyVe, oLich } from './luuLich.ts';
import {
  catTheoNhom, demTich, dsThangLichThi, khopTich, nhomLichThi, nhomTheoThang, nhanThang, thangTrongKhoang, nhanThangDuKien, shortDate, thangKeTiep, tuanLich,
  type NguCanhDs, type LichThi,
} from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
const PanelSauThi = lazyHop(() => import('../congViec/PanelSauThi.tsx').then((x) => x.PanelSauThi));

type Trang = { thang: string[]; rows: Hang[] };

/** `?thang=` của trang → khoảng [từ, đến]; mặc định tháng này → tháng sau (V4 khung 3: 09/2026 → 10/2026). */
export function khoangThang(thangUrl: string | null, homNay: string): [string, string] {
  const d = dsThangLichThi(thangUrl);
  return d.length ? [d[0], d[d.length - 1]] : [homNay.slice(0, 7), thangKeTiep(homNay)];
}

/** MỘT chip lịch thi thật cho Học viên & Lớp (cột Lịch thi + góc Lịch thi): Thi 17/09 · Đã thi · Chưa chốt · 09/2026 · Dự kiến 10/2026 · Chưa có lịch. */
export function ChipLichThi({ l, them, haiDong }: { l: LichThi | null | undefined; them?: string; /** Chữ dòng thứ hai trong chip (chỉ "Đã thi"). */ haiDong?: string }) {
  const { homNay } = useNgayNghiepVu();
  if (!l || l.trangThai === 'chua-co') return <NhanLich loai="chua">{t('Chưa có lịch')}</NhanLich>;
  const sau = them ? ` · ${them}` : '';
  if (l.trangThai === 'da-chot-ngay') return <NhanLich loai="co">{t('Thi {ngay}', { ngay: shortDate(l.ngay, homNay) })}{sau}</NhanLich>;
  if (l.trangThai === 'da-thi') return <NhanLich loai="da-thi" haiDong={haiDong}>{t('Đã thi {ngay}', { ngay: shortDate(l.ngay, homNay) })}{sau}</NhanLich>;
  const moc = l.tuan ? tuanLich(l.tuan, homNay) : nhanThang(l.thang!);
  return l.trangThai === 'chua-chot-ngay'
    ? <NhanLich loai="du-kien">{t('Chưa chốt ngày thi · {moc}', { moc })}</NhanLich>
    : <NhanLich loai="du-kien">{nhanThangDuKien(l.thang!)}</NhanLich>;
}

/** Overall so với kỳ vọng → ký hiệu của `ODiem` (vượt / bằng / dưới). */
export const kqOverall = (ovr: number | null | undefined, kv: number | null | undefined) =>
  ovr == null || kv == null ? null : ovr > kv ? 'vuot' as const : ovr === kv ? 'bang' as const : 'duoi' as const;

/*
 * CỘT LỊCH THI (Đợt 40c-2, khung v75 `c-1-ds.js`): `rong` gồm đệm 8 px mỗi bên, Ghi chú giãn; tổng ≤ 1036 = khung ở 1280 khi cột lọc đang mở. BPXL không có cột MT.
 * Lớp nằm dưới tên; tháng ở đầu mục.
 */
const COT_LICH: CotBang[] = [
  { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 196 },
  { key: 'target', nhan: 'Target', kieu: 'so', rong: 80 },
  { key: 'mt', nhan: t('MT gần nhất'), kieu: 'chu', rong: 114 },
  { key: 'sos', nhan: 'SOS', kieu: 'chu', rong: 134 },
  { key: 'noi', nhan: t('Nơi thi'), kieu: 'chu', rong: 88 },
  { key: 'lich', nhan: t('Lịch thi'), kieu: 'chu', rong: 154 },
  { key: 'kq', nhan: t('KQ'), kieu: 'chu', rong: 134 },
  { key: 'ghi', nhan: t('Ghi chú'), kieu: 'chu', linhHoat: true },
];
const HOAN_TAC_MS = 10_000;
/** URL mới vẫn là tab Lịch thi (tìm, lọc, đổi tháng): chữ chưa lưu còn trên màn, không hỏi. */
const conTrongLichThi = (_: unknown, toi: { pathname: string; search: string }) => toi.pathname === '/hoc-vien' && new URLSearchParams(toi.search).get('view') === 'lich-thi';
/** Ô tích trạng thái thi (N493). */
const NHOM_THI = nhomLichThi<HangHien>(locThiCua);
/** Khoá mục tháng trên URL (`moThang`). */
const khoaMuc = (thang: string | null) => thang ?? 'chua';

/** Hợp dữ liệu mới tải với hàng đang hiện: giữ việc làm tại chỗ (`tt`) — HV vừa đổi lịch ra khỏi khoảng đang xem (`ngoai`), HV còn chữ chưa lưu vẫn ở lại tới khi rời trang. */
const hopNhat = (cu: readonly HangHien[], moi: readonly Hang[]): HangHien[] => {
  const giu = new Map(cu.map((r) => [r.studentId, r])), co = new Set(moi.map((r) => r.studentId));
  return [...moi.map((r): HangHien => ({ ...r, tt: giu.get(r.studentId)?.tt })), ...cu.filter((c) => (c.ngoai || oChuaLuu(c)) && !co.has(c.studentId))];
};

/** Cái cần PUT để trả về như trước khi lưu (Hoàn tác, XM-2): đúng ô vừa đổi — ghi chú, nơi thi, hoặc lịch (ngày · tháng kèm tuần · chưa có lịch → `boLich`). */
const bodyHoanTac = (r: HangHien, da: LuuBody): LuuBody => (da.ghiChu !== undefined ? { ghiChu: r.luu?.ghiChu ?? '' } : bodyVe(r, da));
const oCuaBody = (b: LuuBody): OSua => (b.ghiChu !== undefined ? 'ghi' : b.noiThi !== undefined ? 'noi' : 'lich');
/** Bản trên máy chủ của một ô: giữ từ lúc mở ô, gửi kèm (`cu`) để không đè bản người khác vừa lưu. */
const banCua = (r: HangHien, o: OSua): string => (o === 'ghi' ? r.luu?.ghiChu : o === 'noi' ? r.noiThi : oLich(r)) ?? '';
const KHOA_O = { ghi: 'ghiChu', noi: 'noiThi', lich: 'lich' } as const, TEN_O = { ghi: t('Ghi chú'), noi: t('Nơi thi'), lich: t('Lịch thi') };

/**
 * DANH SÁCH HỌC SINH › LỊCH THI (Đợt 40c-2, N493; khung v75 màn 1): mỗi mục một THÁNG thi, gập được — mở sẵn tháng này (không có HV thì tháng kế có HV); chia trang chỉ đếm mục đang mở.
 * Nơi thi, Lịch thi, Ghi chú sửa ngay tại ô, lưu ngay (`PUT /hoc-vien-lop/lich-thi/:cycleId`, có nhật ký) + "✓ Đã lưu · Hoàn tác" tại ô; đổi tháng thì HV sang mục mới, mục đó mở và trang
 * theo tới. KQ mở khung Nhập KQ có sẵn. `duongGoc`: đuôi truy vấn của trang. Khoảng tháng (`thang=từ,đến`) và mục đang mở (`moThang`) ở URL.
 */
export function GocLichThi({ duongGoc, thangUrl, onDoiThang, moUrl, onMoThang, bpxl, onIds, ds, locTren, locLop, dangLocLop, loc, tich, onTich, dangLoc, onBoLoc, onMoCase }: {
  duongGoc: string; thangUrl: string | null; onDoiThang: (thang: string[]) => void;
  /** Mục tháng đang mở trên URL (null = mặc định, '-' = gập hết). */ moUrl: string | null; onMoThang: (v: string | null) => void;
  /** BPXL xem gọn: không điểm MT, không điểm KQ. */ bpxl: boolean;
  /** Bộ lọc Lớp / khung của trang (cùng `trongLoc` của các góc khác) — chủ SP 29/10: chọn CP FT 116 mà còn em CP FT 130 là lỗi. */
  loc?: (classId: number, ft: boolean) => boolean;
  /** Em đang hiện — nút Xuất đầu trang lấy đúng danh sách này. */
  onIds?: (ids: number[]) => void;
  ds?: NguCanhDs;
  /** Ô Tìm + ô Mọi lớp của trang, đặt đầu hàng lọc của góc (375: Mọi lớp vào nút "Lọc" như tab Tất cả — B26). */
  locTren?: ReactNode; locLop?: ReactNode; dangLocLop?: boolean;
  /** Ô tích của trang (`tich` trên URL) · trang đang tìm / lọc lớp · Bỏ lọc. */ tich: ReadonlySet<string>; onTich: (k: string) => void; dangLoc: boolean; onBoLoc: () => void;
  /** Dòng Case ở vùng mở bấm → panel Case của HV (lối mở sẵn có của trang). */
  onMoCase?: (studentId: number, caseId: number) => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const dienThoai = useDienThoai();
  const [tu, den] = khoangThang(thangUrl, homNay);
  const thang = useMemo(() => thangTrongKhoang(tu, den), [tu, den]);
  const duong = `/hoc-vien-lop/lich-thi${duongGoc}${duongGoc.includes('?') ? '&' : '?'}thang=${thang.join(',')}`;
  const { data, loading, error, reload, cu } = useApi<Trang>(duong, [duong], { giuCu: true });
  const [rows, setRows] = useState<HangHien[]>([]);
  const duongDa = useRef(duong);
  useEffect(() => {
    const cungKhoang = duongDa.current === duong;
    duongDa.current = duong;
    setRows((x) => hopNhat(cungKhoang ? x : x.filter((r) => oChuaLuu(r)), data?.rows ?? []));
  }, [data]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [mo, setMo] = useState<Set<number>>(new Set());
  const [sua, setSua] = useState<{ id: number; o: OSua; cu: string } | null>(null);
  const toast = useToast();
  const [panel, setPanel] = useState<{ id: number; cycleId: number; ten: string; lop: string } | null>(null);
  const [moLoc, setMoLoc] = useState(false);
  const hen = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => () => { hen.current.forEach(clearTimeout); }, []);

  const trongPham = rows.filter((r) => !loc || loc(r.classId, !r.thuong) || oChuaLuu(r));
  const soCho = rows.reduce((n, r) => n + oChuaLuu(r, true), 0);
  useChanRoiNhap(soCho > 0, t('Còn {n} ô chưa lưu, rời đi sẽ mất.', { n: soCho }), conTrongLichThi);
  /* Hàng vừa đổi trạng thái (vd chốt ngày khi đang lọc "Chưa chốt ngày") ở lại tới khi đổi bộ lọc — không biến mất giữa lúc làm. */
  const khoaTich = [...tich].join(), daHien = useRef({ khoa: khoaTich, ids: new Set<number>() });
  if (daHien.current.khoa !== khoaTich) daHien.current = { khoa: khoaTich, ids: new Set() };
  const nhom = nhomTheoThang(trongPham.filter((r) => khopTich(r, NHOM_THI, tich) || daHien.current.ids.has(r.studentId) || oChuaLuu(r)));
  const hien = nhom.flatMap((g) => g.ds);
  useEffect(() => { for (const r of hien) daHien.current.ids.add(r.studentId); });
  const thangNay = homNay.slice(0, 7), coThang = nhom.filter((g) => g.thang), macDinh = coThang.find((g) => g.thang! >= thangNay) ?? coThang[coThang.length - 1] ?? nhom[0];
  const moMuc = new Set(moUrl !== null ? moUrl.split(',') : macDinh ? [khoaMuc(macDinh.thang)] : []);
  const mucDs = nhom.map((g) => ({ k: khoaMuc(g.thang), ds: g.ds, mo: moMuc.has(khoaMuc(g.thang)) }));
  const dongMo = mucDs.filter((g) => g.mo).flatMap((g) => g.ds);
  const pt = usePhanTrang(dongMo.length, `${khoaTich}|${duong}|${dangLocLop}`, t('HV'), undefined, { co: [20, 50], macDinh: 20, khoa: 'hvl' });
  const hienKey = hien.map((r) => r.studentId).join(',');
  useEffect(() => { onIds?.(hien.map((r) => r.studentId)); }, [hienKey]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Lưu, Hoàn tác xong sau vài giây: đọc mục đang mở và hàm ghi URL của LÚC ĐÓ. */
  const muc = useRef({ moMuc, onMoThang }); muc.current = { moMuc, onMoThang };
  const datMuc = (k: string, bat: boolean) => { const n = new Set(muc.current.moMuc); n.delete('-'); if (bat) n.add(k); else n.delete(k); muc.current.onMoThang([...n].join(',') || '-'); };
  const moHet = mucDs.length > 0 && mucDs.every((g) => g.mo);

  /* Đổi lịch xong: tới đúng trang có HV, cuộn tới dòng nếu khuất, con trỏ bàn phím về ô vừa sửa. */
  const [toi, setToi] = useState<number | null>(null);
  const bang = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (toi === null) return;
    const i = dongMo.findIndex((r) => r.studentId === toi);
    if (i < 0) return;
    pt.thanh.onTrang(Math.floor(i / pt.thanh.co) + 1);
    setToi(null);
    requestAnimationFrame(() => {
      const d = bang.current?.querySelector<HTMLElement>(`[data-hv="${toi}"]`), o = d?.getBoundingClientRect();
      if (!d || !o) return;
      if (o.top < 150 || o.bottom > window.innerHeight - 24) d.scrollIntoView({ block: 'center' });
      d.querySelector<HTMLElement>('.lt-o-lich')?.focus({ preventScroll: true });
    });
  });

  const suaHang = (id: number, f: (r: HangHien) => HangHien) => setRows((x) => x.map((r) => (r.studentId === id ? f(r) : r)));
  const datTt = (id: number, o: OSua, tt: TrangThaiLuu | undefined, /** Chỉ thay khi ô còn ở đúng lần gửi này (chưa gõ tiếp). */ cua?: TrangThaiLuu) =>
    suaHang(id, (x) => (cua && x.tt?.[o] !== cua ? x : { ...x, tt: { ...x.tt, [o]: tt } }));
  const xoaTtSau = (id: number, o: OSua, tt: TrangThaiLuu) => {
    const h = setTimeout(() => { hen.current.delete(h); datTt(id, o, undefined, tt); }, HOAN_TAC_MS);
    hen.current.add(h);
  };
  /** Nhận hàng máy chủ trả: lưu xong, hoặc bản người khác vừa lưu. Nhật ký có dòng mới → "Xem tất cả" đọc đủ (một lần), không tải lại danh sách. */
  const nhanHang = (r: HangHien, o: OSua, kq: Partial<Hang>, im: boolean) => {
    const l = kq.lichThi ?? r.lichThi;
    suaHang(r.studentId, (x) => ({ ...x, ...kq, lsCu: true, ngoai: l.thang ? !thang.includes(l.thang) : r.thuong }));
    if (o === 'lich') { if (l.thang !== r.lichThi.thang) datMuc(khoaMuc(l.thang), true); if (!im) setToi(r.studentId); }
  };
  /**
   * Lưu MỘT ô, kèm bản lúc mở ô (`cu`). Lỗi: chữ vừa gõ ở lại ô, có "Thử lại". Người khác vừa đổi đúng ô đó (409): không đè, hai bản nằm dưới hàng để chọn (`HaiBan`);
   * lúc Hoàn tác thì nhận bản của họ và nói ai đổi. Lưu xong → "✓ Đã lưu · Hoàn tác" 10 giây (PUT lại giá trị cũ). `im`: vừa bấm sang chỗ khác — không kéo mắt về dòng này.
   */
  /** Chữ mới nhất của ô đang chờ chọn (người dùng gõ tiếp lúc bản đầu còn đang gửi). */
  const chuCho = useRef(new Map<string, LuuBody>());
  const dongO = (id: number, o: OSua) => setSua((s) => (s?.id === id && s.o === o ? null : s));
  const luu = (r: HangHien, body: LuuBody, cu: string, { im = false, hoanTac = false } = {}) => {
    if (!r.cycleId) return;
    const o = oCuaBody(body), id = r.studentId, khoa = `${id}:${o}`;
    /* Đang chờ chọn: rời ô, Enter chỉ giữ chữ, không gửi. */
    if (chuCho.current.has(khoa)) { chuCho.current.set(khoa, body); suaHang(id, (x) => ({ ...x, tt: { ...x.tt, [o]: { ...x.tt![o]!, gui: body } } })); return; }
    const dang: TrangThaiLuu = { kieu: 'luu', gui: body, cu };
    dongO(id, o);
    datTt(id, o, dang);
    api.put<Partial<Hang>>(`/hoc-vien-lop/lich-thi/${r.cycleId}`, { ...body, cu: { [KHOA_O[o]]: cu } })
      .then((kq) => {
        /* Làm mới các trang khác nhưng KHÔNG đường của chính góc này — tải lại làm HV vừa đổi tháng biến mất khỏi danh sách. */
        quenBanXem('/hoc-vien-lop/lich-thi?', false);   // đổi Tìm / tháng rồi quay lại: tải bản mới, không hiện bản trước khi lưu
        invalidate('/hoc-vien-lop?'); invalidate('/hoc-vien-lop/theo-vai'); invalidate('/hoc-vien-lop/em'); invalidate('/students'); invalidateGop('/my-work');   // PTA 30/11: có ngày thi → việc "Chốt ngày thi" hết
        chuCho.current.delete(khoa);
        const sau: HangHien = { ...r, ...kq }, tt: TrangThaiLuu = { kieu: 'xong', hoanTac: hoanTac ? undefined : () => luu(sau, bodyHoanTac(r, body), banCua(sau, o), { hoanTac: true }) };
        nhanHang(r, o, kq, im);
        datTt(id, o, tt, dang);
        xoaTtSau(id, o, tt);
      })
      .catch((e: any) => {
        const moi: Partial<Hang> | undefined = e?.status === 409 ? e.details?.moi : undefined;
        if (!moi) { chuCho.current.delete(khoa); datTt(id, o, { kieu: 'loi', gui: body, cu, loi: e?.message ?? t('Không lưu được'), lai: () => luu(r, body, cu, { im, hoanTac }) }, dang); return; }
        const nay: HangHien = { ...r, ...moi }, ban = banCua(nay, o);
        if (hoanTac) { nhanHang(r, o, moi, true); datTt(id, o, undefined); toast.push('error', cauHoanTacTrung(e)); return; }
        chuCho.current.set(khoa, body);
        /* Ô có thể đang mở lại: cho nó chốt chữ trước (rời ô → `chuCho`), rồi mới gửi hoặc bỏ. */
        const chon = (lam: (b: LuuBody) => void) => () => { (document.activeElement as HTMLElement | null)?.blur?.(); const b = chuCho.current.get(khoa) ?? body; chuCho.current.delete(khoa); dongO(id, o); lam(b); };
        datTt(id, o, { kieu: 'trung', gui: body, cu: ban, trung: { bao: `${TEN_O[o]} · ${e.message}`, kia: ban ? e.details.chu : null, onGiu: chon((b) => luu(nay, b, ban)), onDung: chon(() => { nhanHang(r, o, moi, true); datTt(id, o, undefined); }) } }, dang);
      });
  };
  const doiMo = (id: number) => setMo((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  /** B7 (chủ SP 08/11): bấm dòng / thẻ mở vùng chi tiết — trừ khi bấm vào link, nút, ô nhập, menu, hộp (việc riêng của chúng). Bàn phím: mũi trước tên. */
  const bamDong = (id: number) => (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('a, button, input, select, textarea, label, [role="menu"], [role="dialog"], .lt-vung')) return;
    if (window.getSelection()?.toString()) return;   // đang bôi chữ để chép — không mở / thu
    doiMo(id);
  };
  const cot = bpxl ? COT_LICH.filter((c) => c.key !== 'mt') : COT_LICH;
  const oCua = (r: HangHien, c: CotBang) => {
    const dang = sua?.id === r.studentId ? sua.o : null, bam = (o: OSua) => () => setSua({ id: r.studentId, o, cu: r.tt?.[o]?.cu ?? banCua(r, o) }), dong = () => setSua(null);
    switch (c.key) {
      case 'ten': return (
        <span className="hvl-ten">
          <MuiTenMo mo={mo.has(r.studentId)} onMo={() => doiMo(r.studentId)} nhan={r.ten} />
          <span className="hvl-2d">
            <Link className="ten-hv ten-ho-so khong-mui" to={`/hoc-vien/${r.studentId}`} state={ds ? { ds } : undefined}>{r.ten}</Link>
            <small><Link className="lt-lop-ma" to={`/hoc-vien/lop/${r.classId}`}>{r.classCode}</Link></small>
          </span>
        </span>);
      case 'target': return <OTarget r={r} />;
      case 'mt': return <OMt r={r} />;
      case 'sos': return <OSos r={r} />;
      case 'noi': return <OChu r={r} o="noi" sua={dang === 'noi'} onSua={bam('noi')} onDong={dong} onLuu={(noiThi, im) => luu(r, { noiThi }, sua!.cu, { im })} />;
      case 'lich': return <><OLich r={r} dangSua={dang === 'lich'} onSua={bam('lich')} />{dang === 'lich' && <OGoLich r={r} onDong={dong} onLuu={(b, im) => luu(r, b, sua!.cu, { im })} />}</>;
      case 'kq': return <OKq r={r} bpxl={bpxl} onKq={() => setPanel({ id: r.studentId, cycleId: r.cycleId!, ten: r.ten, lop: r.classCode })} />;
      default: return <OChu r={r} o="ghi" sua={dang === 'ghi'} onSua={bam('ghi')} onDong={dong} onLuu={(ghiChu, im) => luu(r, { ghiChu }, sua!.cu, { im })} />;
    }
  };
  /** Dưới hàng: ô đang chờ chọn giữa hai bản, rồi vùng chi tiết khi mở. */
  const duoiHang = (r: HangHien) => {
    const trung = (['noi', 'lich', 'ghi'] as const).flatMap((o) => { const x = r.tt?.[o]?.trung; return x ? [<HaiBan key={o} {...x} />] : []; });
    return trung.length || mo.has(r.studentId) ? <>{trung}{mo.has(r.studentId) && <VungMo r={r} bpxl={bpxl} moCase={onMoCase} />}</> : null;
  };
  const dongBang = (r: HangHien) => { const duoi = duoiHang(r); return (
    <>
      <tr data-hv={r.studentId} className={`cursor-pointer ${mo.has(r.studentId) ? 'hvl-dang-mo' : ''}`} onClick={bamDong(r.studentId)}>
        {cot.map((c) => <OBang key={c.key} c={c}>{oCua(r, c)}</OBang>)}
      </tr>
      {duoi && <tr className="hang-dai"><td colSpan={cot.length}>{duoi}</td></tr>}
    </>
  ); };
  /* Dưới 640 px: mỗi HV một thẻ, cùng các ô của bảng. */
  const the = (r: HangHien) => (
    <article key={r.studentId} data-hv={r.studentId} className="lt-the-hv" onClick={bamDong(r.studentId)}>
      {cot.map((c) => <div key={c.key} data-o={c.key}>{c.key !== 'ten' && <span className="lt-the-nh">{c.nhan}</span>}{oCua(r, c)}</div>)}
      {duoiHang(r)}
    </article>
  );
  const dauMuc = (k: string, tatCa: readonly HangHien[], moNay: boolean, tiep: boolean) => {
    const ten = k === 'chua' ? t('Chưa có lịch') : t('Tháng {thang}', { thang: nhanThang(k) }), dem = (l: string) => tatCa.filter((r) => locThiCua(r) === l).length;
    const phu = k === 'chua' ? [] : [[dem('cho-kq'), t('chờ KQ')], [dem('chua-chot'), t('chưa chốt ngày')]].filter(([n]) => n);
    return (
      <div className={`hl-lop hl-thang ${moNay ? 'mo-lop' : ''}`} onClick={(e) => boQuaNutCon(e, () => datMuc(k, !moNay))}>
        <MuiTenMo mo={moNay} onMo={() => datMuc(k, !moNay)} nhan={ten} />
        <b className="hvl-ma">{ten}</b>
        <span className="whitespace-nowrap tabular-nums">{t('{n} HV', { n: tatCa.length })}{tiep && <i> {t('tiếp')}</i>}</span>
        <span className="hl-thang-dem">{phu.map(([n, chu]) => <span key={chu}>{n} {chu}</span>)}</span>
      </div>
    );
  };

  const khoang = `${nhanThang(tu)} → ${nhanThang(den)}`;
  const oThang = (v: string, ten: string, f: (m: string) => void) => <ONgay kieu="thang" gon value={v} ariaLabel={ten} onChange={(m) => m && f(m.slice(0, 7))} />;
  const oTu = oThang(tu, t('Từ tháng'), (m) => onDoiThang(m > den ? [m, m] : [m, den]));
  const oDen = oThang(den, t('Đến tháng'), (m) => onDoiThang(m < tu ? [m, m] : [tu, m]));
  /* 375: số bộ lọc đang bật trên nút "Lọc" (lớp · trạng thái thi). */
  const oDangTich = NHOM_THI.flatMap((n) => n.muc).filter((m) => tich.has(m.k)), soDangLoc = Number(!!dangLocLop) + oDangTich.length;

  return (
    <div className="space-y-3">
      {/* GD-13a / ⑥ R6.2: MỘT thứ tự hàng lọc mọi tab — Tìm · Mọi lớp · Mọi TVV · lọc riêng của tab · phải. */}
      <div className="loc-hvl flex flex-wrap items-center gap-2" data-hd="hvl-lich-thi">
        {locTren}
        {dienThoai && (
          <button type="button" className={`btn btn-sm min-h-[44px] ${moLoc || soDangLoc ? 'nut-loc-dang' : ''}`} aria-expanded={moLoc} onClick={() => setMoLoc(!moLoc)}>
            {soDangLoc ? `${t('Lọc')} · ${soDangLoc}` : t('Lọc')}
          </button>
        )}
        {(!dienThoai || moLoc) && <>
          {locLop}
          <span className="flex items-center gap-2 max-sm:w-full max-sm:[&>span]:min-w-0 max-sm:[&>span]:flex-1">
            <span className="text-[13px] font-medium text-faint max-sm:hidden">{t('Tháng thi')}</span>
            <span className="w-[134px]">{oTu}</span><span aria-hidden className="text-faint max-sm:!flex-none">→</span><span className="w-[134px]">{oDen}</span>
          </span>
        </>}
        {mucDs.length > 0 && <button type="button" className="btn ml-auto h-9 whitespace-nowrap text-sm font-semibold" aria-expanded={moHet}
          onClick={() => onMoThang(moHet ? '-' : mucDs.map((g) => g.k).join(','))}>{moHet ? t('Thu gọn tất cả') : t('Mở tất cả')}</button>}
      </div>
      <div className="hvl-hai">
      {(!dienThoai || moLoc) && <CotLoc nhom={NHOM_THI} tich={tich} dem={demTich(trongPham, NHOM_THI, tich)} soHv={hien.length} soLoc={oDangTich.length} dangLoc={dangLoc || oDangTich.length > 0} onTich={onTich} onBoLoc={onBoLoc} />}
      <div className="card hvl-bang">
      {error && <div className="p-3"><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></div>}
      {loading && !data && <div className="p-3"><Skeleton rows={5} /></div>}
      {data && hien.length === 0 && (
          <div className="lt-rong">
            {oDangTich.length > 0 && trongPham.length > 0
              ? <><span className="lt-rong-t">{t('Không HV nào “{loc}” trong {khoang}.', { loc: oDangTich.map((m) => m.nhan).join(', '), khoang })}</span>
                <button type="button" className="btn btn-sm nut-nho" onClick={onBoLoc}>{t('Bỏ lọc')}</button></>
              : <span className="lt-rong-t">{t('Không có HV có lịch thi trong {khoang}.', { khoang })}</span>}
          </div>
      )}
      {data && hien.length > 0 && (
        <div ref={bang} className={cu ? 'dang-tai-lai' : ''} aria-busy={cu || undefined}>
          <div ref={pt.thanh.dauBang} />
          <div className="bang-hv bang-thi">
            {catTheoNhom(mucDs, pt.thanh).map((g) => (
              <section key={g.k} aria-label={g.k === 'chua' ? t('Chưa có lịch') : t('Tháng {thang}', { thang: nhanThang(g.k) })}>
                {dauMuc(g.k, g.ds, g.mo, g.tiep)}
                {g.mo && (dienThoai ? g.hien.map(the) : <Bang ten={t('Lịch thi')} cot={cot} hang={g.hien} khoa={(r) => r.studentId} khung={false} the375={false} dinh hangRieng={dongBang} />)}
              </section>
            ))}
          </div>
          <PhanTrang {...pt.thanh} duoi />
        </div>
      )}
      </div>
      </div>
      {panel && (
        <PanelSauThi key={panel.cycleId} cycleId={panel.cycleId} em={{ id: panel.id, ten: panel.ten }} lop={panel.lop} onDong={() => setPanel(null)} onDaLam={() => undefined} onTiep={null} />
      )}
    </div>
  );
}
