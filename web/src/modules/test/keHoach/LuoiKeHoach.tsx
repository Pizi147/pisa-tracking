import { NgaySinh } from '../../classes/TenEm.tsx';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { lazyHop } from '../../../ui/lazyHop.tsx';
import { Link } from 'react-router-dom';
import { Empty } from '../../../ui/ui.tsx';
import { duongDotTest, duongHoSoHocVien, type KyNangKH } from '@shared/domain/index.ts';
import { useNgayNghiepVu } from '../../../ui/ngayNghiepVu.ts';
import { fmtDateTime } from '../../../lib/format.ts';
import { NutXepO, ODaXoa, ODotGon, OHuy, OTrong } from './ChipKyNang.tsx';
import { khoiPhucMt } from './xoaMt.ts';
import { useToast } from '../../../ui/Toast.tsx';
import { HopKhoiPhucMt } from './HopKhoiPhucKetQua.tsx';
import { GhiChuTaiCho } from './GhiChuLichThi.tsx';
import { HopSEx } from './HopSEx.tsx';
import { OMtThem, OSEx, sapSEx } from './HangSEx.tsx';
import { HopThemMt } from './HopThemMt.tsx';
import { MenuDong } from '../../../ui/MenuDong.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { addDaysIso, mondayOfDate, oGon, tuanLich, tuanMt0, tuanMt0DienSan } from '@shared/domain/index.ts';
import {
  dotCuaEm, emXongDot, khoaDot, kindDot, laDotMt0, nhanDot,
  type DongSEx, type DotChon, type DotFT, type HangFT, type HangThuong, type KnO, type LuoiFTData, type LuoiThuongData, type SoLoc,
} from './kieu.ts';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const HopKyNang = lazyHop(() => import('./HopKyNang.tsx').then((x) => x.HopKyNang));

type Cot = { key: string; dot: DotChon; tieu: string; phu: string | null; deXuat: string | null; nhanDeXuat: string | null; bo?: true };
type Hop = { anchor: HTMLElement; hang: HangFT | HangThuong; cot: Cot; kyNangDau: KyNangKH | null };

/** Cột tên: 220 (mockup V11 U05), điện thoại 120 — tên dài xuống dòng, không cắt. */
const RONG_TEN = typeof window !== 'undefined' && window.innerWidth < 640 ? 120 : 180;
/** Chủ SP 22/10 (10 mục 6): cột cuối hàng HV (lớp FT) — các lượt S Ex của em theo tuần + nút "+ MT" (MT kế tiếp · S Ex). Kế hoạch Test chỉ
 *  QL / Admin thấy (`plan.week`), máy chủ kiểm lại khi ghi. */
const RONG_SEX = 100;   // chủ SP 25/11: ô MT rộng CỐ ĐỊNH, cột Thêm ngay sau MT cuối; ít MT thì phần trống dồn về phải (không giãn ô)
const HANG_GON = 10;

/**
 * LƯỚI DÙNG CHUNG CHO CẢ LỚP FT VÀ LỚP THƯỜNG (mockup 14 (1), (4)): hàng = học viên, cột = đợt (FT `MT1…MT5[+]`, lớp
 * thường `Giữa khoá` · `Cuối khoá` kèm `đề xuất tuần 4/8`). Bảng `table-layout: fixed` + `colgroup` (G-2), cuộn ngang TRONG
 * thẻ, cột tên dính trái (G-11); trên điện thoại tự cuộn tới đợt đang tới (đợt nhỏ nhất còn em chưa xong). Ô FT: chưa có đợt = `OMt` (`MT3 · chưa xếp`),
 * đã có đợt = `ChipDotFT` (chip theo nhóm kỹ năng, PR-OMT C6); ô lớp thường = `ChipKyNang`; bấm ô mở `HopKyNang` neo cạnh ô.
 */
export function LuoiKeHoach({ loai, data, onReload, onHienDien, loc = null, hvChon = null, chiLich = false }: {
  loai: 'ft' | 'thuong'; data: LuoiFTData | LuoiThuongData; onReload: () => void; onHienDien: (open: boolean) => void;
  /** VAI-1 (N77, chủ SP 26/11 "Ẩn điểm, chỉ lịch"): lớp chi nhánh khác của BPXL — máy chủ không trả điểm; ô xong ghi "Đã có điểm", tên em không link. */
  chiLich?: boolean;
  /** OV-15c (C18): em vừa chọn ở ô tìm — cuộn tới hàng và đánh dấu hàng. */
  hvChon?: number | null;
  /** Số đang lọc: "chua-xep" chỉ còn em lộ trình thiếu MT (`thieuMt`) · "vang" em vắng tuần này (`vangTuan`); "bai" / "luot" chỉ lọc lớp. */
  loc?: SoLoc | null;
}) {
  const [hop, setHop] = useState<Hop | null>(null);
  /** PR-OV4a: ô "Đã huỷ" đang mở hộp Khôi phục (`anchor` giữ để "Xếp MT{n} mới" mở hộp xếp đúng ô). */
  const [huy, setHuy] = useState<{ attemptId: number; anchor: HTMLElement; hang: HangFT | HangThuong; cot: Cot } | null>(null);
  const [hetHang, setHetHang] = useState(false);
  const [sEx, setSEx] = useState<{ hang: HangFT; dong: DongSEx | null } | null>(null);
  /** Đợt 44: hộp xếp MT thêm, neo vào nút "+ MT" của hàng. */
  const [themMt, setThemMt] = useState<HangFT | null>(null), neoThem = useRef<HTMLElement | null>(null);
  /** Ô "Đã xoá" đang Khôi phục (chống bấm đúp). */
  const [dangKhoiPhuc, setDangKhoiPhuc] = useState<number | null>(null);
  const toast = useToast();
  const khoiPhucO = (id: number, nhan: string, tenHv: string) => {
    setDangKhoiPhuc(id);
    void khoiPhucMt(toast, { attemptId: id, nhan, tenHv, onXong: onReload }).finally(() => setDangKhoiPhuc(null));
  };
  const homNay = useNgayNghiepVu().homNay;
  /* Chủ SP 28/10: lớp GV dạy mà không xếp được — chỉ xem: ô mở trang lượt (đổi trang), không hộp xếp / + MT / sửa ghi chú. */
  const chiXem = !!data.chiXem;
  const chiMt0 = loai === 'thuong' && !!(data as LuoiThuongData).chiMt0;
  const cuon = useRef<HTMLDivElement>(null);

  const cots: Cot[] = useMemo(() => {
    if (loai === 'ft') {
      const ds = (data as LuoiFTData).cot;
      return (data.cotMt0 ? [0, ...ds] : ds).map((n) => ({
        key: `mt${n}`, dot: { loai: 'ft', attemptNo: n } as DotChon, tieu: `MT${n}`, phu: null, deXuat: null, nhanDeXuat: null,
      }));
    }
    const mt0 = data.cotMt0 && { ...cotMt(0), dot: { loai: 'thuong', kind: 'mt0' } as DotChon,
      phu: data.cotMt0.deXuat ? t('đề xuất {tuanDeXuat}', { tuanDeXuat: tuanLich(data.cotMt0.deXuat) }) : null };
    return [...(data as LuoiThuongData).cot.map((c): Cot => ({
      key: c.kind, dot: { loai: 'thuong', kind: c.kind, tenBai: c.tenBai } as DotChon, tieu: c.nhan,
      phu: c.nhanDeXuat ? t('đề xuất {tuanDeXuat}', { tuanDeXuat: dich(c.nhanDeXuat) }) : null, deXuat: c.deXuat, nhanDeXuat: c.nhanDeXuat, bo: c.bo,
    })), ...(mt0 ? [mt0] : [])];
  }, [loai, data]);

  const rongDot = loai === 'ft' ? 186 : 220;   // 1440 vừa ≥ 6 MT (180 + 6×186 + 100 ≤ 1400), 1280 vừa ≥ 5; nhiều hơn → cuộn ngang, cột tên dính trái
  // lớp thường: tuần + tuần 4/8 + chữ trạng thái một dòng (ô 220)
  const dotDenLuot = useMemo(() => cots.findIndex((c) => (data.hang as Array<HangFT | HangThuong>).some((h) => (
    !(laDotMt0(c.dot) && (h as HangFT).dot[1]?.attemptId) && !emXongDot(dotCuaEm(loai === 'ft' ? { loai: 'ft', luoi: data as LuoiFTData, hang: h as HangFT } : { loai: 'thuong', luoi: data as LuoiThuongData, hang: h as HangThuong }, c.dot))
  ))), [cots, data, loai]);

  /* C18: chọn em ở ô tìm → cuộn tới hàng em (giữa màn). */
  useEffect(() => {
    if (!hvChon) return;
    document.getElementById(`kht-hv-${data.classId}-${hvChon}`)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [hvChon, data.classId]);

  /* 375px: mở sẵn ở đợt đang tới — MT trước đó nằm bên trái ngoài khung nhìn. */
  useEffect(() => {
    const el = cuon.current;
    if (!el || window.innerWidth >= 640 || dotDenLuot <= 0) return;
    el.scrollLeft = dotDenLuot * rongDot;
  }, [dotDenLuot, rongDot]);

  if (data.hang.length === 0) return <div className="p-3"><Empty title={t('Lớp này chưa có học viên đang học')} /></div>;

  const khaiGiang = loai === 'thuong' ? (data as LuoiThuongData).khaiGiang : null;
  const tongTuan = loai === 'thuong' ? (data as LuoiThuongData).tongTuan : null;
  const vangChuaDoi = (h: HangFT | HangThuong) => Object.values((h as HangFT).dot ?? {}).some((d) => !d.lichSu
    && Object.values(d.kn).some((o) => o?.trangThai === 'vang'));   // vắng chưa dời (dữ liệu trước N38) — huỷ vắng 2 lần / QL tự huỷ không tính
  const chuaXepKeTiep = (h: HangFT | HangThuong) => loai === 'ft' && (data as LuoiFTData).cot.includes((h as HangFT).soKeTiep)
    && !(h as HangFT).dot[(h as HangFT).soKeTiep]?.attemptId && !(h as HangFT).dot[(h as HangFT).soKeTiep]?.huy;
  /* "Chưa đủ lịch MT" (G5, BPXL-2 một tên) — XEP-MT-NHAC (chủ SP 07/11): em có lộ trình thiếu MT (máy chủ `thieuMt`, cùng hàm với số) —
     lọc + ô "Xếp MTn" viền nhấn đậm. "Vắng tuần này": cờ máy chủ `vangTuan` (cùng luật số "Vắng · n em"). */
  const thieu = (h: HangFT | HangThuong) => loai === 'ft' && !!(h as HangFT).thieuMt;
  const locEm = loc === 'chua-xep' ? thieu : loc === 'vang' ? (h: HangFT | HangThuong) => !!h.vangTuan : null;
  const tatCa = (data.hang as Array<HangFT | HangThuong>).filter((h) => !locEm || locEm(h));
  /* UI-CHAM-TEST (mockup khu a): lớp dài hiện HANG_GON em đầu + "Hiện tất cả n"; đang tìm em / lọc em theo số thì hiện hết. */
  /* KHT-GON (critique): lớp dài thu gọn vẫn hiện MỌI em cần chú ý (vắng chưa dời, trễ chấm, MT kế tiếp chưa xếp trong cột đang vẽ) —
     không em nào bị khuất sau "Hiện tất cả". */
  const canChuY = (h: HangFT | HangThuong) => vangChuaDoi(h) || chuaXepKeTiep(h) || (!!homNay && [...Object.values((h as HangFT).dot ?? {}), ...(h.mt0 ? [h.mt0] : []), ...((h as HangFT).mtThem ?? [])]
    .some((d) => oGon(d.kn, homNay)?.tt?.loai === 'tre'));
  const hangs = hetHang || hvChon || locEm || tatCa.length <= HANG_GON + 2 ? tatCa
    : tatCa.filter((h, i) => i < HANG_GON || canChuY(h));
  const o = (h: HangFT | HangThuong, c: Cot): { attemptId: number | null; nhanHv?: string; kn: KnO; lichSu?: boolean; do?: boolean; huy?: number } => dotCuaEm(
    loai === 'ft' ? { loai: 'ft', luoi: data as LuoiFTData, hang: h as HangFT } : { loai: 'thuong', luoi: data as LuoiThuongData, hang: h as HangThuong }, c.dot,
  );

  /* N340: tuần điền sẵn của "+ MT0" — lớp thường theo tuần Final của HV, FT theo tuần trước MT1. */
  const tuanCuaDot = (d?: { kn: KnO }) => Object.values(d?.kn ?? {}).flatMap((x) => (x?.batBuoc && x.tuan ? [x.tuan] : [])).sort();
  const dienSanMt0 = (h: HangFT | HangThuong): string | null => {
    if (!homNay) return null;
    const mt1 = loai === 'ft' ? tuanCuaDot((h as HangFT).dot[1])[0] : undefined;
    return tuanMt0DienSan(loai === 'ft' ? mt1 && addDaysIso(mondayOfDate(mt1.slice(0, 10)), -7)
      : tuanMt0({ tuanFinalLop: data.cotMt0?.tuanFinalLop ?? null, tuanFinalCuoi: tuanCuaDot((h as HangThuong).dot.final).at(-1) ?? null }), mondayOfDate(homNay));
  };
  /** Đợt 44: MT2.1 nằm dưới cột MT2 (0.1 dưới MT1; quá cột cuối thì dưới cột cuối). */
  const cotCuaThem = (so: number) => Math.min(cots.length - 1, Math.max(0, Math.floor(so) - 1) + lechSEx);
  /** S Ex 1 thẳng cột MT1: cột MT0 đứng trước thì lệch một. */
  const lechSEx = loai === 'ft' && data.cotMt0 ? 1 : 0;

  /* GD-11b (mockup ⑦ B7, R7.7 — thay thẻ từng em U05 khu E): 375 cùng lưới 1440, cuộn ngang trong thẻ, cột Học viên dính trái (120), tự cuộn tới
     đợt đang tới. */
  return (
    <div ref={cuon} className="overflow-x-auto bg-[color:var(--surface)]">
      {/* Cột đợt rộng CỐ ĐỊNH (mockup PR 659) — cột "+ MT" / S Ex ngay SAU cột đợt cuối (RA-UI-1, mockup `v7/ke-hoach-test.html`), phần dư dồn vào cột trống cuối hàng. */}
      <table className="text-sm" style={{ tableLayout: 'fixed', width: '100%', minWidth: RONG_TEN + cots.length * rongDot + (loai === 'ft' && !chiXem ? RONG_SEX : 0) }}>
        <colgroup>
          <col style={{ width: RONG_TEN }} />
          {cots.map((c) => <col key={c.key} style={{ width: rongDot }} />)}
          {loai === 'ft' && !chiXem && <col style={{ width: RONG_SEX }} />}
          <col />   {/* cột đệm cuối: ăn phần thừa để đường kẻ dòng chạy hết khung; ô MT / tên / Thêm giữ rộng cố định */}
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className="kh-th sticky-col">{t('Học viên')}</th>
            {cots.map((c) => (
              <th key={c.key} scope="col" className="kh-th">
                <span className="block">{c.tieu}</span>
                {c.phu && <span className="block text-xs font-normal text-faint">{c.phu}</span>}
              </th>
            ))}
            {/* B23 (mockup V11): cột "+ MT ▾" có tiêu đề nhìn thấy "Thêm". */}
            {loai === 'ft' && !chiXem && <th scope="col" className="kh-th kh-cot-them">{t('Thêm')}</th>}
            <th className="kh-th" aria-hidden></th>
          </tr>
        </thead>
        <tbody>
          {hangs.map((h) => (
            <Fragment key={h.studentId}>
            <tr id={`kht-hv-${data.classId}-${h.studentId}`} className={`kh-hang ${loai === 'ft' ? 'kh-hang-co-sex' : ''} ${hvChon === h.studentId ? 'row-active' : ''}`}
              aria-current={hvChon === h.studentId ? 'true' : undefined}>
              {/* Q-d (chủ SP 03/11): bỏ "vào muộn" — lượt không áp dụng đã là "—" trong ô. Tên đủ, xuống dòng (ý 7). */}
              <td className="kh-td kh-td-giua sticky-col">
                {chiLich ? <span className="ten-ho-so">{h.ten}</span> : <Link to={duongHoSoHocVien(h.studentId)} className="ten-ho-so">{h.ten}</Link>}
                <NgaySinh dob={h.dob} />
                {/* N239: lộ trình lệch thứ tự MT từ trước luật chặn — nhắc Head chỉnh một lần (lần chỉnh sau phải theo thứ tự). */}
                {loai === 'ft' && (h as HangFT).lechThuTu && <span className="block text-xs font-semibold text-[color:var(--warn)]">{t('Lệch thứ tự MT')}</span>}
              </td>
              {cots.map((c) => {
                const dot = o(h, c);
                /* GV chỉ xem: ô là link tới trang lượt (đổi trang) — Ctrl / chuột giữa mở tab mới. */
                const trangLuot = chiXem && dot.attemptId !== null ? duongDotTest({ id: dot.attemptId, kind: kindDot(c.dot), classId: data.classId, studentId: h.studentId }) : null;
                const laMt0 = laDotMt0(c.dot);
                const khungMt = loai === 'ft' || laMt0;   // MT0 của lớp thường vẽ như một MT
                const moHop = (el: HTMLElement) => setHop({ anchor: el, hang: h, cot: c, kyNangDau: null });
                return (
                  <td key={c.key} className="kh-td">
                    {!homNay ? <span className="block px-2 text-xs text-faint">…</span> : chiMt0 && !laMt0 ? <OTrong /> : dot.attemptId !== null ? (() => {
                      /* KHT-GON (mockup #659): ô = tuần + kết quả / một chữ; ô kỹ năng, dòng riêng, dòng vắng chỉ khi cần (`oGon`). */
                      const ct = khungMt ? null : (data as LuoiThuongData).chuongTrinh;
                      const g = oGon(dot.kn, homNay, ct);
                      /* Chủ SP 06/11: MT đã xoá (mọi kỹ năng ra khỏi đợt) — ô mờ "Đã xoá" + Khôi phục, không ẩn thành "—". */
                      if (!g && khungMt && dot.attemptId !== null) {
                        const id = dot.attemptId;
                        return (
                          <ODaXoa nhan={nhanDot(c.dot)} onMo={moHop} href={trangLuot} busy={dangKhoiPhuc === id}
                            onKhoiPhuc={chiXem ? undefined : () => khoiPhucO(id, nhanDot(c.dot), h.ten)} />
                        );
                      }
                      if (!g) return <OTrong title={t('Đợt này không có kỹ năng nào')} />;
                      const d = dot as DotFT;
                      const kq = khungMt && d.ovr !== undefined ? { ovr: d.ovr, dat: d.kyVong == null ? null : d.ovr >= d.kyVong, kyVong: d.kyVong ?? null } : null;
                      const tuanChinh = Object.values(dot.kn).map((x) => x?.tuan).filter((w): w is string => !!w).sort()[0] ?? null;
                      const khongDung = laMt0 && !!h.mt0?.khongDung;
                      return (
                        <div className={khongDung ? 'hang-mo' : undefined}><ODotGon o={g} kn={dot.kn} ct={ct} nhan={khongDung ? `MT0, ${t('không dùng')}` : dot.nhanHv ?? nhanDot(c.dot)} ketQua={kq} anDiem={chiLich} onMo={moHop} href={trangLuot}
                          khoa={loai === 'thuong' ? { khaiGiang, tongTuan, tuan: tuanChinh } : null}
                          chon={hop?.hang.studentId === h.studentId && hop.cot.key === c.key} />
                          {dot.nhanHv && <span className="block px-2 text-xs font-normal text-faint">{dot.nhanHv}</span>}</div>
                      );
                    })() : dot.huy ? (
                      /* PR-OV4a: số MT chỉ có lượt đã huỷ — "đã huỷ"; bấm mở hộp Khôi phục (QL). */
                      <OHuy onMo={chiXem ? undefined : (el) => setHuy({ attemptId: dot.huy!, anchor: el, hang: h, cot: c })} />
                    ) : laMt0 ? (
                      <NutXepO lang chu="+ MT0" title={t('Xếp {maDot} cho HV này', { maDot: 'MT0' })} onMo={chiXem ? undefined : moHop} />
                    ) : loai === 'ft' && c.dot.loai === 'ft' ? (
                      c.dot.attemptNo === (h as HangFT).soKeTiep ? (
                        /* K4-08: chỉ MT kế tiếp có "Xếp MTn"; MT sau nữa "–" (mockup #659). GV chỉ xem: chữ mờ "chưa xếp". */
                        <NutXepO chu={t('Xếp MT{n}', { n: c.dot.attemptNo })} title={t('Bấm để xếp {maDot}', { maDot: nhanDot(c.dot) })} ke={thieu(h)} onMo={chiXem ? undefined : moHop} />
                      ) : c.dot.attemptNo === (h as HangFT).soKeTiep + 1 && !chiXem ? (
                        /* GD-11b ([XM-5] PTA): CHỈ cột kế tiếp sau ô "Xếp MTn" có nút mờ + lý do; cột sau nữa "—". */
                        <NutXepO chu={t('Xếp MT{n}', { n: c.dot.attemptNo })} chan={t('Xếp MT{n} trước', { n: (h as HangFT).soKeTiep })} />
                      ) : <OTrong title={t('Xếp MT trước rồi mới tới {maDot}', { maDot: nhanDot(c.dot) })} />
                    ) : c.bo ? <OTrong /> : /^cp\d+$/.test(c.key) && !(data as LuoiThuongData).cpTay ? (
                      /* Bài tự đặt của chương trình (Đợt 50b): HV vào sau không có thì không xếp ở đây. Lớp liên tục (`cpTay`): nút Xếp như Progress / Final. */
                      <OTrong title={t('HV không có Checkpoint này')} />
                    ) : (
                      /* Lớp thường chưa có bài: nút viền đứt "Xếp {tuần đề xuất}" — "đề xuất" ở tooltip. */
                      <NutXepO chu={c.deXuat ? t('Xếp {tuan}', { tuan: tuanLich(c.deXuat) }) : t('chưa xếp')}
                        title={t('Xếp {maDot} cho HV này', { maDot: nhanDot(c.dot) }) + (c.deXuat ? t(' · đề xuất {tuan}', { tuan: tuanLich(c.deXuat) }) + (c.nhanDeXuat ? ` (${dich(c.nhanDeXuat)})` : '') : '')}
                        onMo={chiXem ? undefined : moHop} />
                    )}
                    {/* C21: ghi chú lịch thi một dòng dưới chip — bấm sửa tại chỗ (Enter lưu · Esc huỷ). Chỉ ghi chú, không dời lịch. */}
                    {!chiMt0 && <GhiChuTaiCho khoa={{ classId: data.classId, studentId: h.studentId, dot: khoaDot(c.dot) }} ghiChu={h.ghiChu?.[khoaDot(c.dot)] ?? null}
                      onDoi={onReload} nhan={t('Ghi chú lịch Test {dot}', { dot: nhanDot(c.dot) })} className="px-2 pb-1" chiDoc={chiXem} />}
                  </td>
                );
              })}
              {loai === 'ft' && !chiXem && (
                <td className="kh-td kh-td-giua kh-cot-them">
                  <div className="flex flex-col items-start gap-1">
                    {/* G1-09: hàng đã có ô "Xếp MT{n}" (MT kế tiếp còn trống) → "+ MT" không lặp mục MT{n}, chỉ còn S Ex. */}
                    <NutThemLuot hang={h as HangFT} themMt0={!data.cotMt0} coXep={cots.some((c) => c.dot.loai === 'ft' && c.dot.attemptNo === (h as HangFT).soKeTiep && o(h, c).attemptId === null && !o(h, c).huy)}
                      onThem={(el) => { neoThem.current = el; setThemMt(h as HangFT); }}
                      onMt={(n, el) => setHop({ anchor: el, hang: h, cot: cotMt(n), kyNangDau: null })}
                      onSEx={() => setSEx({ hang: h as HangFT, dong: null })} />
                  </div>
                </td>
              )}
              <td className="kh-td" aria-hidden />
            </tr>
            {/* Chủ SP 06/11: hàng S Ex mảnh ngay dưới hàng MT (thay chip S Ex ở cột "Thêm"); mọi người thấy, chỉ người sửa lịch Test xếp. */}
            {loai === 'ft' && (() => {
              /* Chủ SP 06/11: mỗi S Ex một ô dẹt thẳng cột MT (S Ex 1 dưới MT1…); lượt nhiều hơn số cột → dồn dưới ô cuối. */
              const xep = sapSEx((h as HangFT).sEx ?? []);
              const mo = (x: DongSEx) => setSEx({ hang: h as HangFT, dong: x });
              const them = chiXem ? undefined : () => setSEx({ hang: h as HangFT, dong: null });
              return (
                <tr className={`kh-hang-sex ${hvChon === h.studentId ? 'row-active' : ''}`}>
                  <td className="kh-td sticky-col" aria-hidden />
                  {cots.map((c, ci) => (
                    <td key={c.key} className="kh-td">
                      <div className="flex flex-col gap-1">
                        {!!homNay && ((h as HangFT).mtThem ?? []).filter((x) => cotCuaThem(x.attemptNo) === ci).map((x) => (
                          <OMtThem key={x.attemptId} x={x} homNay={homNay} anDiem={chiLich} href={chiXem ? duongDotTest({ id: x.attemptId, kind: 'mtp', classId: data.classId, studentId: h.studentId }) : undefined}
                            onMo={(el) => setHop({ anchor: el, hang: h, cot: cotMt(x.attemptNo), kyNangDau: null })} />
                        ))}
                        {ci >= lechSEx && <OSEx x={xep[ci - lechSEx] ?? null} so={ci - lechSEx + 1} onMo={mo} onThem={them} soKe={xep.length + 1} />}
                        {ci === cots.length - 1 && xep.slice(cots.length - lechSEx).map((x, k) => <OSEx key={x.id} x={x} so={cots.length - lechSEx + k + 1} onMo={mo} />)}
                      </div>
                    </td>
                  ))}
                  {!chiXem && <td className="kh-td kh-cot-them" aria-hidden />}
                  <td className="kh-td" aria-hidden />
                </tr>
              );
            })()}
            </Fragment>
          ))}
        </tbody>
      </table>
      {/* Chân lớp MỘT hàng (mockup #659): "+ n HV · Hiện tất cả" trái · ghi chú lớp (C21) phải. */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t px-3 py-2 text-xs" style={{ borderColor: 'var(--line)' }}>
        {/* GD-11b (mockup ⑦ B1, G2 "nút là nút"): "n HV khác" + nút nhỏ "Hiện tất cả n". */}
        {hangs.length < tatCa.length && (
          <span className="inline-flex items-center gap-2 text-[13px] text-slate-400">
            {t('{n} HV khác', { n: tatCa.length - hangs.length })}
            <button type="button" className="btn btn-sm max-sm:min-h-[44px]" onClick={() => setHetHang(true)}>{t('Hiện tất cả {n}', { n: tatCa.length })}</button>
          </span>
        )}
        {data.ghiChuLop && <b className="text-slate-300">{t('Ghi chú lớp · {lop}', { lop: data.classCode })}</b>}
        <div className="min-w-0 sm:order-first">   {/* mockup V11 `.hang-cuoi`: "+ Ghi chú lớp" sát trái */}
          <GhiChuTaiCho khoa={{ classId: data.classId }} ghiChu={data.ghiChuLop ?? null} onDoi={onReload}
            nhan={t('Ghi chú lớp · {lop}', { lop: data.classCode })} them={t('+ Ghi chú lớp')} chiDoc={chiXem} />
        </div>
        {data.ghiChuLop && <span className="text-[12px] text-slate-500">{[data.ghiChuLop.ai, fmtDateTime(data.ghiChuLop.luc)].filter(Boolean).join(' · ')}</span>}
      </div>

      {huy && (() => {
        const n = huy.cot.dot.loai === 'ft' ? huy.cot.dot.attemptNo : 0;
        return (
          <HopKhoiPhucMt attemptId={huy.attemptId} attemptNo={n} z="z-50" onDong={() => setHuy(null)} onXong={onReload}
            onXepMoi={n === (huy.hang as HangFT).soKeTiep ? () => { setHop({ anchor: huy.anchor, hang: huy.hang, cot: huy.cot, kyNangDau: null }); setHuy(null); } : undefined} />
        );
      })()}
      {themMt && <HopThemMt neo={neoThem} studentId={themMt.studentId} ten={themMt.ten} chiThem onDong={() => setThemMt(null)} onXong={onReload} />}
      {sEx && <HopSEx studentId={sEx.hang.studentId} ten={sEx.hang.ten} dong={sEx.dong} onDong={() => setSEx(null)} onXong={onReload} />}
      {hop && (() => {
        const dot = o(hop.hang, hop.cot);
        const laMt0 = laDotMt0(hop.cot.dot);
        const dotHv: DotChon = dot.nhanHv && hop.cot.dot.loai === 'thuong' ? { ...hop.cot.dot, tenBai: dot.nhanHv } : hop.cot.dot;   // N564: hộp của một HV gọi tên bài theo số của HV
        return (
          <HopKyNang key={`${hop.hang.studentId}-${hop.cot.key}`} anchor={hop.anchor}
            tieuDe={`${nhanDot(dotHv)} · ${hop.hang.ten}`} tenHv={hop.hang.ten} maLop={data.classCode} ghiChu={hop.hang.ghiChu?.[khoaDot(hop.cot.dot)] ?? null} loai={laMt0 ? 'ft' : loai} classId={data.classId} studentId={hop.hang.studentId} diem={data.diem} huy={data.huy} han={data.han}
            dot={dotHv} attemptId={dot.attemptId} kn={dot.kn} kyNangDau={hop.kyNangDau} lichSu={!!dot.lichSu}
            deXuat={laMt0 ? dienSanMt0(hop.hang) : hop.cot.deXuat} khaiGiang={khaiGiang} tongTuan={tongTuan}
            {...(loai === 'thuong' && !laMt0 ? { ky: (data as LuoiThuongData).boMon, ct: (data as LuoiThuongData).chuongTrinh } : {})}
            onClose={() => setHop(null)} onSaved={onReload} onHienDien={onHienDien} />
        );
      })()}
    </div>
  );
}


/** Cột ảo của MT số `n` (MT kế tiếp có thể vượt số cột đang vẽ — hộp xếp đợt mới vẫn mở được). */
const cotMt = (n: number): Cot => ({ key: `mt${n}`, dot: { loai: 'ft', attemptNo: n }, tieu: `MT${n}`, phu: null, deXuat: null, nhanDeXuat: null });

/**
 * "+ MT" cuối hàng HV (chủ SP 22/10, 10 mục 6): chọn loại — MT kế tiếp (hộp xếp đợt sẵn có `HopKyNang`, đường "Tạo MT" của Kế hoạch Test) · S Ex
 * (`HopSEx`, `/s-expert`). Không trần số MT (N14). Neo hộp xếp đợt vào chính nút.
 */
function NutThemLuot({ hang, coXep, themMt0, onMt, onThem, onSEx }: { hang: HangFT; coXep: boolean;
  /** N340: lớp chưa có cột MT0 → MT0 đầu tiên xếp từ đây, xếp xong thì cột hiện. */
  themMt0: boolean; onMt: (n: number, el: HTMLElement) => void; /** Đợt 44: MT thêm. */ onThem: (el: HTMLElement) => void; onSEx: () => void }) {
  const neo = useRef<HTMLSpanElement>(null);
  /* Không ⋯ / menu một mục: còn mỗi S Ex thì là nút thẳng (HV hết số MT thêm). */
  if (coXep && !themMt0 && !hang.soThem) return <button type="button" className="nut-them self-start" onClick={onSEx}>{t('+ S Ex')}</button>;
  return (
    <span ref={neo} className="flex self-start">
      <MenuDong chu={t('+ MT')} lopNut="nut-them" muc={[
        ...(themMt0 ? [{ key: 'mt0', nhan: t('MT0 · đầu vào'), onChon: () => onMt(0, neo.current!) }] : []),
        ...(coXep ? [] : [{ key: 'mt', nhan: t('MT{n} · MT thường', { n: hang.soKeTiep }), onChon: () => onMt(hang.soKeTiep, neo.current!) }]),
        ...(hang.soThem ? [{ key: 'them', nhan: t('MT{n} · MT thêm', { n: hang.soThem }), onChon: () => onThem(neo.current!) }] : []),
        { key: 'sex', nhan: t('S Ex · Speaking với chuyên gia'), onChon: onSEx },
      ]} />
    </span>
  );
}
