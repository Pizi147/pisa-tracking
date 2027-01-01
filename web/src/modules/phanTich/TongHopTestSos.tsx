import { chuNhanSos, ngayTep } from '@shared/domain/index.ts';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useTapUrl } from '../../lib/quayLai.ts';
import { useSession } from '../../lib/session.tsx';
import { useChiNhanhPhanTich } from '../../ui/chiNhanhMacDinh.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useToast } from '../../ui/Toast.tsx';
import { xuatExcelMock } from './xuatMock.ts';
import { Card, ErrorState, SCORE_CHIP, Skeleton, Th } from '../../ui/ui.tsx';
import { CHIP_VUONG } from '../../ui/Nhan.tsx';
import { MenuDong, type MucMenu } from '../../ui/MenuDong.tsx';
import { HangCon, HangNhom, MuiChev } from '../../ui/HangNhom.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { DaiChiSo, DauThe, DINH_TRAI, DOAN, doanNut, NutXemToanBo, NutXuat, RongDau, SO_TRONG_CHIP, SoO as OSo, VaoHangLoc, type ChiSo } from './dungChung.tsx';
import { NganXuatTest } from '../test/NganXuatTest.tsx';
import { PhanTrang, usePhanTrang } from '../../ui/PhanTrang.tsx';
import { KyNangPhuongAn } from './KyNangPhuongAn.tsx';
import { napDanhSach, ptX, sheetDanhSachHoacLoi, sheetTuBangCu, soX, xuatBaoCao } from './xuatV2.ts';
import type { SheetDep } from '../../lib/xlsxDep.ts';
import { NGON_NGU, dich, t } from '@shared/i18n/index.ts';
import {
  CHUONG_TRINH_LABEL, GOI_Y_XU_LY, THEO_DONG, THEO_DONG_COT_DAU, THEO_DONG_DANH_TU,
  NHAN_NHOM_CON, NHOM_COT, bangXuatTongHop, cotHienDaLuu, cotSoLieu, cotTheoDuLieu, cotTongHopFor, mauOKetQua, mauDuDiem, tyLeDuDiem, mondayOfDate, ngay, nhanKhoang, nhomCotHien, nhomCotLabel, nhomCotNhanNgan, oKhongApDung, bangXuatKyNangPa,
  type ChuongTrinh, type CotTongHop, type KyNangPaKq, type DongTongHop, type KhoangNgay, type MauOKetQua, type NhomCot, type TheoDong, type TongHopKetQua,
} from '@shared/domain/index.ts';

const KHOA_LUU_COT_HIEN = 'pisa.phan-tich.tong-hop.cot-hien';
const KHOA_LUU_COT_HIEN_2 = `${KHOA_LUU_COT_HIEN}.2`;   // N426: khoá mới từ khi có nhóm "So với MT trước"; khoá cũ chỉ đọc

function docCotHien(): Set<NhomCot> {
  try { return cotHienDaLuu(localStorage.getItem(KHOA_LUU_COT_HIEN_2), localStorage.getItem(KHOA_LUU_COT_HIEN)); } catch { return new Set(NHOM_COT); }
}
function luuCotHien(s: Set<NhomCot>) {
  try { localStorage.setItem(KHOA_LUU_COT_HIEN_2, JSON.stringify([...s])); } catch { /* lỗi thì hiện đủ nhóm, không chặn */ }
}

/** Cột cần chú ý — chỉ đổi màu chữ (G-4: không badge). Thiếu điểm xám đậm (PR-HK2: thay cột Tạm thời cũ). */
/* PT-b (mockup v19 khung 5a): Thiếu điểm, Chưa chốt PA = "đang chờ" → hộp vàng (`text-soon`, CSS `.o-so-hop`). */
/* N426 (mockup v68): Tiến bộ xanh, Kém đi đỏ; Giữ nguyên màu số đếm thường. */
const MAU_COT: Partial<Record<string, string>> = { chuaDu: 'text-soon', choDuyet: 'text-soon', 'st-tien': 'text-kq-vuot', 'st-kem': 'text-kq-duoi' };

/**
 * MÀU Ô KẾT QUẢ TEST (N-1b, Q23; PR-HK2 Q1): số Đạt / SOS 1–3 là BADGE VUÔNG (`CHIP_VUONG`, dáng chip SOS: chữ + nền nhạt + viền) khi có số —
 * Đạt xanh lá · SOS 1 vàng · SOS 2 cam · SOS 3 đỏ (cùng `SCORE_CHIP`, không màu mới); ô 0 xám `text-faint`, không badge.
 * Màu đặt trên MỘT `<span>` trong ô (CSS hàng lớn/hàng con đã tô nền cho `<td>`).
 */
const MAU_O: Record<MauOKetQua, string> = {
  dat: SCORE_CHIP.emerald, sos1: SCORE_CHIP.sos1, sos2: SCORE_CHIP.sos2, sos3: SCORE_CHIP.sos3, xam: 'text-faint',
};
const CHIP_SO = `${CHIP_VUONG} min-w-[30px] justify-center text-[13px]`;

/** Tuần con của "Theo tuần" mở theo lớp; "Theo lớp" mở theo đợt; "Theo đợt"/"Theo chi nhánh" mở theo lớp. */
const NHAN_MO_CON: Record<TheoDong, string> = { tuan: t('Mở theo lớp'), lop: t('Mở theo đợt'), dot: t('Mở theo lớp'), cn: t('Mở theo lớp') };
/** N426 (khung v68): ô đoạn "Xem theo" ở đầu thẻ bảng, thứ tự theo khung. */
const XEM_THEO: [TheoDong, string][] = [['tuan', t('Tuần')], ['dot', t('Đợt Test')], ['lop', t('Lớp')], ['cn', t('Chi nhánh')]];
const demTheo = (theo: TheoDong, n: number) =>
  theo === 'tuan' ? t('{n} tuần', { n }) : theo === 'lop' ? t('{n} lớp', { n }) : theo === 'dot' ? t('{n} đợt', { n }) : t('{n} chi nhánh', { n });
/** Thẻ 375 (FT): Kết quả xếp lưới 3 × 2 như mockup — Lượt MT · Đạt · Thiếu điểm / SOS 1 · SOS 2 · SOS 3. */
const DAU_THE_KQ = ['luot', 'dat', 'chuaDu'];

/** Dòng phụ tuần dạng ngắn: "14/09/2026-20/09/2026 · tuần này" → "14/09/26 – 20/09/26 · tuần này" (đủ chữ ở title; không cắt "…").
 *  Đợt 79b: cột hẹp thì chỉ xuống dòng ở sau "·" (khoảng ngày và "tuần này" không bị tách giữa), không tràn sang ô số. */
const ngayNganTuan = (x: string) => x.replace(/(\d\d\/\d\d\/)(?:20)?(\d\d)\s*[-–]\s*(\d\d\/\d\d\/)(?:20)?(\d\d)/, '$1$2 – $3$4')
  .split(' · ').map((p) => p.replaceAll(' ', '\u00a0')).join('\u00a0· ');

export function TongHopTestSos({ branchId, ct, khoang, classId, tenLop }: {
  branchId: number | null; ct: ChuongTrinh; khoang: KhoangNgay; classId: number | null; tenLop: string | null;
}) {
  const nhanKy = nhanKhoang(khoang).chinh;
  const { session } = useSession();
  const demoDate = useNgayNghiepVu().homNay || null;
  const toast = useToast();
  const dienThoai = useDienThoai();
  const [params, setParams] = useSearchParams();
  const theo: TheoDong = (THEO_DONG as readonly string[]).includes(params.get('theo') ?? '') ? (params.get('theo') as TheoDong) : 'tuan';
  const setTheo = (v: TheoDong) => {
    const next = new URLSearchParams(params);
    if (v === 'tuan') next.delete('theo'); else next.set('theo', v);
    setParams(next, { replace: false });
  };
  /* PR-OV5b: hàng đang mở nằm trên URL (`?mo-hang=`) — Quay lại từ hồ sơ về đúng tuần đang mở. */
  const [open, setOpen] = useTapUrl('mo-hang');
  const [cotHien, setCotHien] = useState<Set<NhomCot>>(() => docCotHien());
  const [moXuat, setMoXuat] = useState(false);
  const [moTong, setMoTong] = useState(false);
  /* Mặc định thu gọn; hàng lớn đầu tiên (theo tuần: tuần trước) mở sẵn, một lần cho mỗi cách xếp dòng. */
  const daMoSan = useRef<string | null>(open.size ? theo : null);   // URL đã có hàng mở (vừa quay lại) → không mở sẵn đè lên
  const theoTruoc = useRef(theo);
  useEffect(() => {
    if (theoTruoc.current === theo) return;
    theoTruoc.current = theo;
    setOpen(new Set()); daMoSan.current = null;
  }, [theo]); // eslint-disable-line react-hooks/exhaustive-deps

  const branches = useApi<any[]>('/ref/branches');
  /* PR-5: bảng PA đã nạp ở khối cuối trang — Excel dùng lại, không gọi thêm. */
  const paRef = useRef<KyNangPaKq | null>(null);
  const nhanPa = useRef((d: KyNangPaKq | null) => { paRef.current = d; }).current;
  /* N218: Chuyên viên Xếp lịch — ô Lớp mọi chi nhánh; số Case chỉ đọc (không mở danh sách Case), không khối PA. */
  const { anPhanRieng } = useChiNhanhPhanTich();
  const anCotChiNhanh = !!branchId || (branches.data?.length ?? 0) <= 1;

  const qs = new URLSearchParams();
  if (branchId) qs.set('branchId', String(branchId));
  qs.set('ct', ct);
  qs.set('kieu', khoang.kieu); qs.set('tu', khoang.tu); qs.set('den', khoang.den);
  if (classId) qs.set('lop', String(classId));
  qs.set('theo', theo);
  const query = qs.toString();
  const { data: goc, loading, error, reload } = useApi<TongHopKetQua>(`/phan-tich/tong-hop?${query}`, [query]);
  /* PT-LOP-THUONG: dòng chỉ có bài Checkpoint (Bài = 0) chỉ để Excel giữ nhóm Checkpoint — màn không vẽ. */
  const coBai = (h: DongTongHop) => (h.o.luot ?? 0) > 0;
  const data = goc && goc.ct === 'thuong'
    ? { ...goc, hang: goc.hang.filter(coBai).map((h) => (h.con ? { ...h, con: h.con.filter(coBai) } : h)) } : goc;
  const pt = usePhanTrang(data?.hang.length ?? 0, query, dich(THEO_DONG_DANH_TU[theo]));

  useEffect(() => {
    if (!data || data.theo !== theo || daMoSan.current === theo) return;
    daMoSan.current = theo;
    if (dienThoai) return;   // V8-PT (C1): thẻ tuần 375 mặc định gập — "3 lớp ▾" mở khi cần
    /* PR-OV1a (7.2): theo tuần mở sẵn tuần TRƯỚC (tuần này còn đang chấm) — hàng có dòng con mới nhất không phải tuần này. */
    const dau = data.theo === 'tuan' ? data.hang.find((h) => h.con?.length && !h.tuanNay) ?? data.hang[0] : data.hang[0];
    if (dau?.con?.length) setOpen(new Set([dau.khoa]));
  }, [data, theo]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Phân tích V2 (đặc tả 4, 11; mockup #1400 B1–B2): SOS không có "Đạt" (Đạt kỳ vọng ở Chi nhánh) — FT bỏ cột Đạt; lớp thường giữ phần chưa đạt + Thiếu điểm
     (bỏ Progress "Đạt hết" và nhóm Final Test → Đạt Test / Cuối khoá ở Chi nhánh). Excel Test + SOS giữ cột cũ tới PR Excel (XM-4). */
  const BO_SOS = new Set(['dat', 'gk-dat', 'ck-dat', 'ck-60', 'ck-50', 'ck-duoi50']);
  /* PT-b (mockup v19 khung 5a): cột ghép "HV - Case" tách thành hai cột có sẵn HV có Case · Case (mỗi ô một số). Excel giữ cột cũ (`bangXuatTongHop`). */
  const allCols = cotTheoDuLieu(cotTongHopFor(ct), data?.tongCoDot).filter((c) => !BO_SOS.has(c.khoa))
    .flatMap((c) => (c.gop ? cotSoLieu(ct).filter((x) => c.gop!.includes(x.khoa)) : [c]));   // OV-11h: nhóm Checkpoint chỉ khi bảng có PET / KET
  const hien = nhomCotHien(ct, cotHien);   // màn và Excel cùng một bộ cột
  const cols = allCols.filter((c) => hien.has(c.nhom));
  /*
   * Tầng đầu đề trên: FT theo nhóm cột (Kết quả · Dưới kỳ vọng · HV · Xử lý). Lớp thường (PR-Pb2-a, P4) theo nhóm con — Giữa khoá (theo môn) ·
   * Cuối khoá (% tổng) · Mini Test; cột Kết quả đứng riêng (Bài, Chưa đủ điểm) chiếm cả hai tầng.
   */
  const laThuong = ct === 'thuong';
  const nhanNhom = (c: CotTongHop) => (c.nhomCon && laThuong ? dich(NHAN_NHOM_CON[c.nhomCon])
    : c.nhom === 'ky-nang' && !laThuong ? t('Dưới kỳ vọng · HV') : dich(nhomCotNhanNgan(c.nhom, ct)));
  const khoaNhom = (c: CotTongHop) => (laThuong && c.nhom === 'ket-qua' ? c.nhomCon ?? `don:${c.khoa}` : c.nhom);
  const nhomChay: { khoa: string; nhan: string; cols: CotTongHop[] }[] = [];
  for (const c of cols) {
    const k = khoaNhom(c);
    const last = nhomChay[nhomChay.length - 1];
    if (last && last.khoa === k) last.cols.push(c);
    else nhomChay.push({ khoa: k, nhan: nhanNhom(c), cols: [c] });
  }
  const donCot = (k: string) => k.startsWith('don:');
  /** Cột đầu mỗi nhóm có vạch trái đậm (mockup `.ke-trai`) — ở cả đầu cột và thân bảng. */
  const dauNhom = new Set(nhomChay.map((g) => g.cols[0].khoa));
  const KE_TRAI = 'border-l border-[color:var(--line-strong)]';
  /** Bề rộng cột (px, bảng cố định bề ngang). FT theo mockup V8: Kết quả 84 · kỹ năng 62 · Xử lý 117. Lớp thường giữ 68 / 96 (22 cột ≤ 1398 px). */
  /* V2 ("cân đối cột hàng"): cột cùng nhóm cùng rộng — Kết quả 84 · Dưới kỳ vọng 72 · Xử lý 116; lớp thường mọi cột số 120. */
  /* PT-b (mockup v19): Xử lý 4 cột (HV có Case · Case tách). NH9 24/11: tổng cột FT ≤ 1238 px (khung 1280 không cuộn ngang) — Xử lý 100 · Kết quả 82 · kỹ năng 48 · cột đầu 184. */
  /* NH9: MỌI cột số FT rộng BẰNG NHAU. N426 (mockup v68): 17 cột × 62 + cột đầu 170; khung 1280 chia lại theo bề dài nhãn (tổng ≤ 1238, không cuộn ngang). */
  const rongCot = (c: CotTongHop) => (laThuong ? 'w-[120px]' : `w-[62px] ${c.nhom === 'so-truoc' ? 'max-[1399px]:w-[78px]' : c.khoa === 'choDuyet' ? 'max-[1399px]:w-[76px]'
    : c.nhom === 'ky-nang' ? 'max-[1399px]:w-[50px]' : 'max-[1399px]:w-[60px]'}`);
  /* PT-b (XM-7): chip SOS ở tiêu đề cột (ô dưới là hộp số trung tính). */
  const nhanCot = (c: CotTongHop) => (!laThuong && (c.khoa === 'sos1' || c.khoa === 'sos2' || c.khoa === 'sos3')
    ? <span className={`${CHIP_VUONG} px-1.5 ${MAU_O[c.khoa]}`}>{chuNhanSos(Number(c.khoa.slice(3)))}</span> : dich(c.nhan(ct)));

  /* Thẻ 375: một khối mỗi nhóm (lớp thường: theo nhóm con; Bài + Thiếu điểm chung khối Kết quả). */
  const nhomThe: { nhan: string; cols: CotTongHop[] }[] = [];
  /* PT-LOP-THUONG (mockup v13 Bm): thẻ lớp thường — số Bài ở đầu thẻ ("14 bài · 3 lớp"), Thiếu điểm khối riêng cuối thẻ. */
  const cotLuot = cols.find((c) => c.khoa === 'luot');
  for (const c of cols) {
    if (laThuong && c.khoa === 'luot') continue;
    const nhan = laThuong && c.khoa === 'chuaDu' ? dich(c.nhan(ct)) : laThuong && c.nhom === 'ket-qua' && !c.nhomCon ? dich(nhomCotNhanNgan('ket-qua', ct)) : nhanNhom(c);
    const g = nhomThe.find((x) => x.nhan === nhan);
    if (g) g.cols.push(c); else nhomThe.push({ nhan, cols: [c] });
  }
  if (!laThuong) for (const g of nhomThe) g.cols.sort((a, b) => (DAU_THE_KQ.indexOf(a.khoa) + 1 || 9) - (DAU_THE_KQ.indexOf(b.khoa) + 1 || 9));

  const toggleCotHien = (nhom: NhomCot) => {
    const next = new Set(cotHien);
    if (next.has(nhom)) { if (next.size === 1) return; next.delete(nhom); } else next.add(nhom);
    setCotHien(next);
    luuCotHien(next);
  };

  const toggleOpen = (khoa: string) => {
    const next = new Set(open);
    if (next.has(khoa)) next.delete(khoa); else next.add(khoa);
    setOpen(next);
  };

  const branchName = branchId ? branches.data?.find((b) => b.id === branchId)?.name ?? null : null;
  const className = tenLop;   // K7-06: trang đã nạp `/ref/classes`

  /*
   * PR-5 Excel (đặc tả 7): sheet Test + SOS = ĐỦ cột Excel cũ (`bangXuatTongHop`, giữ "Cột hiện") có định dạng · Kỹ năng và phương án (dữ liệu khối cuối trang
   * đã nạp) · Danh sách = lượt của hàng Tổng (panel `cot=luot`, gọi lúc bấm Xuất).
   */
  async function xuatExcel() {
    if (!data || !demoDate) return;
    const moTa = [
      branchName ?? t('Tất cả chi nhánh'), CHUONG_TRINH_LABEL[ct], nhanKy,
      className, t('dữ liệu đến {ngay}', { ngay: ngayTep(demoDate) }),
    ].filter(Boolean).join(' · ');
    const aoa = bangXuatTongHop(goc!, hien, moTa);   // Excel: dữ liệu đủ (kể cả dòng chỉ Checkpoint)
    const pa = anPhanRieng ? null : paRef.current;
    const bangPa = (d: KyNangPaKq): SheetDep => { const [dau, ...hang] = bangXuatKyNangPa(d); return { ten: ct === 'thuong' ? t('Môn và bổ trợ') : t('Kỹ năng và phương án'), dau: [dau.map(String)], hang }; };
    const ds = await napDanhSach(`/phan-tich/tong-hop/o?${query}&khoa=tong&cot=luot`);
    xuatBaoCao({ bao: ct === 'thuong' ? t('Test') : 'SOS', cn: branchName, ct, khoang, homNay: demoDate }, [
      sheetTuBangCu(ct === 'thuong' ? t('Test') : t('Test + SOS'), aoa),
      ...(pa ? [bangPa(pa)] : []),
      sheetDanhSachHoacLoi(ds),
    ]);
  }

  /**
   * Một SỐ bấm được: `nguon` = `/phan-tich/tong-hop/o` cùng khoá dòng + khoá cột số liệu → số = số dòng khi bấm (G-10). Ô 0: "0" xám, không bấm.
   * `vung`: cùng số ở thẻ chỉ số và dòng Tổng → mỗi vùng một khoá panel (SL1). `lop` / `nhan`: số trong chip (không gạch) · chữ thay số ("SOS 1 · 2").
   */
  const soBam = (row: DongTongHop, col: CotTongHop, vung?: string, lop?: string, nhan?: string) => {
    const v = row.o[col.khoa] ?? 0;
    if (v <= 0) return <span className="tabular-nums font-medium text-faint">0</span>;
    if (row.khongCase && (col.donVi === 'case' || col.khoa === 'hvCoCase')) return <span className={`tabular-nums font-medium ${lop ?? ''}`}>{nhan ?? v}</span>;
    const nguon = `/phan-tich/tong-hop/o?${query}&khoa=${encodeURIComponent(row.khoa)}&cot=${encodeURIComponent(col.khoa)}`;
    return <OSo giaTri={v} nguon={nguon} vung={vung} className={lop} nhan={nhan} tieuDe={`${col.nhomCon ? `${dich(NHAN_NHOM_CON[col.nhomCon])} · ` : ''}${col.nhom === 'ky-nang' ? `${dich(nhomCotNhanNgan('ky-nang', ct))} · ` : ''}${dich(col.nhan(ct))} · ${row.khoa === 'tong' && data ? demTheo(theo, data.hang.length) : row.nhan}`} />;   /* U08-2: ô Tổng → "SOS 2 · 2 tuần"; PT-PANEL (A1m): ô kỹ năng → "Dưới kỳ vọng · L · W5 OCT" */
  };
  const oCell = (row: DongTongHop, col: CotTongHop) => {
    if (oKhongApDung(col, row.coDot, row.chiMt1)) return <span className="text-faint">–<span className="sr-only"> {col.nhom === 'so-truoc' ? t('MT1, chưa có MT trước') : t('Dòng này không có bài loại này')}</span></span>;
    /* Cột ghép "HV - Case" (PR-HK2 Q1): hai số, mỗi số một nguồn danh sách riêng; màu nhẹ theo token — HV xanh dương, Case xám, "-" mờ. */
    if (col.gop) {
      const [hv, cs] = cotSoLieu(ct).filter((c) => col.gop!.includes(c.khoa));
      return (
        <span>
          <span className="font-semibold text-doing">{soBam(row, hv)}</span> <span className="text-faint">-</span> <span className="text-muted">{soBam(row, cs)}</span>
        </span>
      );
    }
    const v = row.o[col.khoa] ?? 0;
    const mau = mauOKetQua(col.khoa, v);
    if (v <= 0) return soBam(row, col);
    /* OV-12d: Chờ duyệt kèm "· n" quá hạn — V22: chỉ màu đỏ cam, chữ đầy đủ ở title + sr-only. */
    const quaHan = col.khoa === 'choDuyet' ? row.o.choDuyetQuaHan ?? 0 : 0;
    /* Chủ SP rà #1490 (bỏ XM-7): FT ô SOS 1 · 2 · 3 là hộp tô màu theo mức (CSS `.so-m1…3`), cùng cỡ hộp số khác; lớp thường giữ chip. */
    if (mau && !laThuong && (col.khoa === 'sos1' || col.khoa === 'sos2' || col.khoa === 'sos3')) return soBam(row, col, undefined, `so-m${col.khoa.slice(3)}`);
    if (!mau || !laThuong) return <span className="relative inline-block">{soBam(row, col, undefined, MAU_COT[col.khoa])}{quaHan > 0 && <span className="absolute left-[calc(100%+1px)] top-1/2 -translate-y-1/2 whitespace-nowrap font-bold text-late">· {quaHan}<span className="sr-only"> {t('quá hạn')}</span></span>}</span>;
    return <span className={`${CHIP_SO} ${MAU_O[mau]}`}>{soBam(row, col, undefined, SO_TRONG_CHIP)}</span>;
  };

  /* PR-HK2 (Q1) → V8-PT: "Xuất Excel" thành nút riêng cuối hàng lọc; ⋯ giữ Cột hiện + Xuất kết quả từng lượt. 375: ⋯ gánh cả Xuất bảng này (mockup C1 chỉ có ⋯). */
  const khongXuat = !data || data.hang.length === 0 || !demoDate;
  const lyDoKhongXuat = khongXuat ? t('Chưa có dữ liệu để xuất') : undefined;
  const nhomCo = NHOM_COT.filter((n) => allCols.some((c) => c.nhom === n));
  const mucMenu: MucMenu[] = [
    /* PT-LOP-THUONG: lớp thường chỉ còn nhóm Kết quả → không mục "Cột hiện" (một nhóm, tắt là trống bảng). */
    ...(nhomCo.length > 1 ? [
      { key: 'cot-hien', nhan: t('Cột hiện'), tieuDe: true, onChon: () => {} },
      ...nhomCo.map((n) => ({ key: n, nhan: dich(nhomCotNhanNgan(n, ct)), chon: cotHien.has(n), onChon: () => toggleCotHien(n) })),
    ] : []),
    ...(dienThoai ? [{ key: 'xuat', nhan: t('⤓ Xuất bảng này'), keTruoc: true, onChon: xuatExcel, tat: khongXuat, title: lyDoKhongXuat }] : []),
    /* THI-THAT (XM-3): Excel Mock Test của tab "Kết quả Test" cũ về đây — vai có `xuatMt` mở hộp xuất đầy đủ; vai khác (từng thấy nút cũ) xuất tệp như nút cũ. */
    ...(anPhanRieng ? [] : session?.nav?.xuatMt ? [{ key: 'xuat-mt', nhan: t('Xuất kết quả từng lượt'), keTruoc: !dienThoai, onChon: () => setMoXuat(true) }]
      : !laThuong && demoDate ? [{ key: 'xuat-mt', nhan: t('Xuất kết quả từng lượt'), keTruoc: !dienThoai,
        onChon: () => { xuatExcelMock({ branchId, ct, khoang, classId }, demoDate).catch((e: Error) => toast.push('error', e.message || t('Không xuất được tệp.'))); } }] : []),
  ];

  const oSo = (row: DongTongHop) => cols.map((c) => <td key={c.khoa} className={`whitespace-nowrap px-2.5 text-center tabular-nums ${dauNhom.has(c.khoa) ? KE_TRAI : ''}`}>{oCell(row, c)}</td>);
  /** Hàng lớn: tên + dòng phụ (khoảng ngày của tuần) cùng một dòng, chữ phụ mờ (mockup `.phu-o` inline).
   *  RA-GD-0711c: thiếu chỗ thì phần phụ xuống dòng; dài hơn cả cột (tuần này) thì cắt "…" một dòng, đủ chữ ở title — không đè ô số.
   *  N426: FT có thêm ba cột nên dưới 1400 phần phụ xuống dòng ở MỌI hàng (không hàng một dòng, hàng hai dòng). */
  const tenDong = (row: DongTongHop) => (
    <span className="block min-w-0 [overflow-wrap:anywhere]">
      {row.nhan}
      {row.phu && <>{' '}<span className={`inline-block max-w-full align-bottom text-xs font-normal text-[color:var(--text-faint)] ${laThuong ? '' : 'max-[1399px]:block'}`} title={row.phu}>{ngayNganTuan(row.phu)}</span></>}
    </span>
  );

  /** Hàng lớn có con → `HangNhom` (mũi tên ▸/▾); hàng lớn không con → cùng dáng, ô mũi tên để trống 16px cho thẳng cột. */
  const dongLon = (row: DongTongHop) => {
    if (row.con?.length) {
      return (
        <HangNhom key={row.khoa} mo={open.has(row.khoa)} onMo={() => toggleOpen(row.khoa)} nhan={`${row.nhan} — ${NHAN_MO_CON[theo]}`}
          tieuDe={tenDong(row)} className={`${DINH_TRAI} [&>td]:h-[52px]`}>
          {oSo(row)}
        </HangNhom>
      );
    }
    return (
      <tr key={row.khoa} className={`hang-lon dong ${DINH_TRAI} [&>td]:h-[52px]`}>
        <td className="px-3"><span className="flex min-w-0 items-center gap-2"><span className="inline-block w-[26px] shrink-0" aria-hidden />{tenDong(row)}</span></td>
        {oSo(row)}
      </tr>
    );
  };
  const dongCon = (row: DongTongHop) => (
    <HangCon key={row.khoa} className={`${DINH_TRAI} [&>td]:h-[46px]`}>
      <td><span className="block truncate">{row.nhan}</span></td>
      {oSo(row)}
    </HangCon>
  );

  /* ---------------- 375 (mockup C1, C1b): bảng 14 cột → MỘT THẺ MỖI DÒNG, mỗi nhóm cột một lưới "nhãn trên · số dưới". */
  /* LECH-BANG (mockup v21 `phan-tich.html` thẻ tuần 375): Kết quả FT xếp 3 × 2 — Lượt MT · Thiếu điểm · (trống) / SOS 1 · 2 · 3; nhãn một dòng, không cắt "…". */
  const kq32 = (g: { cols: CotTongHop[] }) => !laThuong && g.cols.length === 5 && g.cols[1]?.khoa === 'chuaDu';
  const laXuLy = (g: { cols: CotTongHop[] }) => g.cols.every((c) => c.nhom === 'xu-ly');
  const phanThe = (row: DongTongHop, vach = true) => nhomThe.map((g) => (
    <div key={g.nhan} className={`px-3 pb-2.5 pt-2 ${vach ? 'border-t border-[color:var(--line)]' : ''}`}>
      <div className="mb-1 text-xs font-semibold text-[color:var(--text-faint)]">{g.nhan}</div>
      {/* Xử lý (4 nhãn dài, "Chưa chốt PA" > ¼ thẻ): cột theo bề rộng nhãn, phần dư chia đều; thiếu chỗ (EN) thì nhãn xuống dòng — không chồng chữ. */}
      <div className="grid gap-x-2 gap-y-1.5" style={{ gridTemplateColumns: `repeat(${kq32(g) ? 3 : g.cols.length <= 5 ? g.cols.length : 3}, ${laXuLy(g) ? 'auto' : 'minmax(0, 1fr)'})` }}>
        {g.cols.map((c) => (
          <Fragment key={c.khoa}>
            <span className="grid min-w-0 content-start gap-px">
              <span className={`${laXuLy(g) ? 'leading-tight' : 'whitespace-nowrap'} text-xs font-medium text-[color:var(--text-dim)]`}>{nhanCot(c)}</span>
              <span className="text-[14px] font-bold tabular-nums">{oCell(row, c)}</span>
            </span>
            {kq32(g) && c.khoa === 'chuaDu' && <span aria-hidden />}
          </Fragment>
        ))}
      </div>
    </div>
  ));
  const THE = 'overflow-hidden rounded-xl border border-[color:var(--line)] bg-[color:var(--surface)]';
  const DAU_THE = 'flex min-h-[44px] items-center gap-2 bg-[color:var(--hang-lon-bg)] px-3 py-2 font-bold';
  const theDong = (row: DongTongHop) => {
    const mo = open.has(row.khoa);
    return (
      <article key={row.khoa} className={THE}>
        <div className={DAU_THE}>
          <span className="min-w-0">{row.nhan}{row.phu && <span className="ml-1.5 text-[13px] font-normal text-[color:var(--text-faint)]">{row.phu}</span>}</span>
          {laThuong && cotLuot && <span className="ml-auto whitespace-nowrap text-[13px] font-normal text-[color:var(--text-dim)]"><span className="text-[14px] font-bold">{soBam(row, cotLuot)}</span> {t('bài')}</span>}
          {!!row.con?.length && (
            <button type="button" aria-expanded={mo} aria-label={`${row.nhan} — ${NHAN_MO_CON[theo]}`} onClick={() => toggleOpen(row.khoa)}
              className={`-my-2 ${laThuong ? 'ml-1' : 'ml-auto'} inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[13px] font-medium text-[color:var(--accent)]`}>
              {theo === 'lop' ? t('{n} đợt', { n: row.con.length }) : t('{n} lớp', { n: row.con.length })}<MuiChev noi nho mo={mo} />
            </button>
          )}
        </div>
        {phanThe(row)}
        {mo && row.con?.map((c) => (
          <section key={c.khoa} className="border-t border-[color:var(--line)] bg-[color:var(--hang-con-bg)]">
            <h3 className="m-0 px-3 pt-2 text-sm font-semibold text-[color:var(--hang-con-chu)]">{c.nhan}</h3>
            {phanThe(c, false)}
          </section>
        ))}
      </article>
    );
  };

  /* ---------------- thẻ chỉ số (G7: cùng số với dòng Tổng — cùng `data.tong`, cùng nguồn panel `khoa=tong`) */
  const tongDong: DongTongHop | null = data ? { khoa: 'tong', nhan: t('Tổng'), o: data.tong, coDot: data.tongCoDot, chiMt1: data.tongChiMt1, khongCase: data.tongKhongCase } : null;
  const cotSo = (k: string) => cotSoLieu(ct).find((c) => c.khoa === k);
  const soTong = (k: string, lop?: string, nhan?: string) => {
    const c = cotSo(k);
    return tongDong && c ? soBam(tongDong, c, 'chi-so', lop, nhan) : null;
  };
  const tong = data?.tong ?? {};
  const luot = tong.luot ?? 0;
  const duDiem = mauDuDiem(tong);
  const phanTram = (k: string) => { const p = tyLeDuDiem(tong[k] ?? 0, tong); return p == null ? undefined : `${p}\u00a0%`; };
  const quaHanTong = tong.choDuyetQuaHan ?? 0;
  /* PT-GON (M4): mức SOS bằng 0 không thành chip "SOS 3 · 0"; không mức nào → "0". */
  const chipSos = (['sos1', 'sos2', 'sos3'] as const).filter((k) => (tong[k] ?? 0) > 0).map((k): ReactNode => (
    <span key={k} className={`${CHIP_VUONG} px-1.5 ${MAU_O[k]}`}>{soTong(k, SO_TRONG_CHIP, `${chuNhanSos(Number(k.slice(3)))} · ${tong[k]}`)}</span>
  ));
  const chiSo: ChiSo[] = !data ? [] : [
    { ten: laThuong ? t('Bài kiểm tra') : t('Lượt MT'), ky: t('trong kỳ'), gt: soTong('luot'), mau: t('{n} HV', { n: data.soHv }) },   // PT-GON (M3): số tuần / lớp đã ở chip đầu bảng
    /* V2 (đặc tả 9.7): mỗi mức SOS một ô — "n · x %" trên lượt đủ điểm (G30); tên ô là chip SOS (dáng V5), số bấm → panel đúng mức. Lớp thường: phần chưa đạt của Progress. */
    ...(laThuong ? (['gk-1', 'gk-2'] as const).map((k): ChiSo => ({ ten: `Progress · ${dich(cotSo(k)?.nhan(ct) ?? k)}`, gt: soTong(k), nho: phanTram(k), mau: t('trên {n} bài đủ điểm', { n: duDiem }) }))
      : (['sos1', 'sos2', 'sos3'] as const).map((k, i): ChiSo => ({
        ten: <span className={`${CHIP_VUONG} px-1.5 ${MAU_O[k]}`}>{chuNhanSos(i + 1)}</span>, gt: soTong(k), nho: phanTram(k), mau: t('trên {n} lượt đủ điểm', { n: duDiem }),
      }))),
    { ten: t('Thiếu điểm'), gt: soTong('chuaDu', 'text-soon'), mau: laThuong ? undefined : t('gồm SOS tạm') },
    /* PT-LOP-THUONG (mockup v13 B): lớp thường bỏ thẻ "Chưa chốt PA" — PA xem ở tab Hiệu quả PA. */
    ...(laThuong ? [] : [{ ten: t('Chưa chốt PA'), ky: t('hôm nay'), gt: soTong('choDuyet', 'text-soon'),
      nho: quaHanTong > 0 ? t('{n} quá hạn', { n: quaHanTong }) : undefined, mau: t('trên {n} Case', { n: tong.case ?? 0 }) }]),
  ];
  const SKEL_SO = Array.from({ length: laThuong ? 4 : 6 }, (): ChiSo => ({
    ten: <span className="skel inline-block h-3 w-1/2 align-middle" />, gt: <span className="skel mt-1.5 inline-block h-6 w-2/5" />,
  }));

  /* ⓘ Cách tính đầu thẻ (G9) — thay ⓘ trong `th` nhóm Xử lý và chú giải màu Đạt / SOS: chú giải từng cột (kỹ năng gộp một dòng) + nhóm Xử lý. */
  const kn = allCols.filter((c) => c.nhom === 'ky-nang');
  const st = allCols.find((c) => c.nhom === 'so-truoc');
  const cachTinh = (
    <dl className="m-0 space-y-1.5">
      {allCols.filter((c) => c.goiY && c.nhom === 'ket-qua').map((c) => (
        <div key={c.khoa}><dt className="inline font-semibold text-slate-200">{c.nhomCon ? `${dich(NHAN_NHOM_CON[c.nhomCon])} · ` : ''}{dich(c.nhan(ct))}: </dt><dd className="m-0 inline">{dich(c.goiY ?? '')}</dd></div>
      ))}
      {st && <div><dt className="inline font-semibold text-slate-200">{dich(nhomCotLabel('so-truoc', ct))}: </dt><dd className="m-0 inline">{dich(st.goiY ?? '')}</dd></div>}
      {kn[0]?.goiY && (
        <div><dt className="inline font-semibold text-slate-200">{dich(nhomCotLabel('ky-nang', ct))}: </dt><dd className="m-0 inline">{dich(kn[0].goiY.slice(kn[0].goiY.indexOf('—') + 2))}</dd></div>
      )}
      {!laThuong && <div><dt className="inline font-semibold text-slate-200">{t('Xử lý')}: </dt><dd className="m-0 inline">{GOI_Y_XU_LY}</dd></div>}
      {/* GD-12a (⑨ B5, R9.2): câu trước đây ở `title` của ô / tiêu đề cột. */}
      <div><dt className="inline font-semibold text-slate-200">{t('HV - Case')}: </dt><dd className="m-0 inline">{t('số học viên có Case · số Case — mỗi số mở danh sách riêng.')}</dd></div>
      <div><dt className="inline font-semibold text-slate-200">{t('Chờ duyệt · n')}: </dt><dd className="m-0 inline">{t('số sau dấu chấm (màu đỏ) là phần đã quá hạn duyệt.')}</dd></div>
      <div><dt className="inline font-semibold text-slate-200">–: </dt><dd className="m-0 inline">{t('Dòng này không có bài loại này')}.</dd></div>
    </dl>
  );

  const tongNhan = `${t('Tổng')} ${demTheo(theo, data?.hang.length ?? 0)}`;
  const coBang = !!data && !data.scopeEmpty && data.hang.length > 0;
  const rong = data && !coBang ? (
    data.scopeEmpty ? <RongDau chu={t('Bạn chưa được cấp phạm vi nào')} />
      : <RongDau chu={khoang.kieu === 'toan-bo' ? t('Chưa có lượt nào có điểm') : `${t('Chưa có lượt nào có điểm')} ${t('trong {ky}', { ky: nhanKy })}`} nut={<NutXemToanBo />} />
  ) : null;

  /* N426: đầu thẻ (ô "Xem theo") đứng yên khi đang tải / rỗng / lỗi, chỉ ruột thẻ đổi — đổi cách xếp không mất focus bàn phím. */
  const tai = !error && (loading || !data);
  const ruot = error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
    : tai ? <div className="p-4"><Skeleton rows={dienThoai ? 4 : 8} /></div> : rong;
  const dauBang = (
    <DauThe ten={t('Xem theo')} dem={!ruot && data ? data.hang.length : undefined} cachTinh={cachTinh} doan={(
      <div role="group" aria-label={t('Xem theo')} className={DOAN}>
        {XEM_THEO.filter(([k]) => k !== 'cn' || !anCotChiNhanh || theo === 'cn').map(([k, nhan]) => (
          <button key={k} type="button" aria-pressed={theo === k} className={doanNut(theo === k)} onClick={() => theo !== k && setTheo(k)}>{nhan}</button>
        ))}
      </div>
    )} />
  );

  return (
    <>
    <VaoHangLoc o="phai">
      {/* GD-12a (⑨ L1): ⋯ trước, Xuất Excel luôn cuối hàng (như các tab khác). */}
      {mucMenu.length > 0 && <MenuDong nhan={anPhanRieng ? t('Cột hiện') : t('Cột hiện · Xuất kết quả từng lượt')} muc={mucMenu} mat="⋯" lopNut="btn h-9 min-w-9 justify-center px-0 text-sm font-semibold max-sm:h-11 max-sm:w-11" />}
      {!dienThoai && <NutXuat nhan={t('Xuất Excel')} onClick={xuatExcel} tat={khongXuat} title={lyDoKhongXuat} />}
    </VaoHangLoc>

    <div className="space-y-3">
      {(tai || (coBang && !error)) && <DaiChiSo ds={tai ? SKEL_SO : chiSo} cot={laThuong ? 4 : 6} />}
      {dienThoai ? (
            <div className="space-y-3">
              {/* GD-12a (⑨ B3): 375 cũng có đầu thẻ + ⓘ (dải giải thích hết bề ngang). */}
              <section className="card overflow-clip">{dauBang}{ruot}</section>
              {!ruot && data && <>
              <div ref={pt.thanh.dauBang} />
              {pt.cat(data.hang).map(theDong)}
              <article className={THE}>
                <button type="button" aria-expanded={moTong} onClick={() => setMoTong((v) => !v)} className={`${DAU_THE} w-full cursor-pointer border-0 text-left text-[color:var(--text)]`}>
                  {tongNhan}
                  <span className="ml-auto text-[13px] font-medium">{laThuong ? t('{n} bài', { n: luot }) : t('{n} lượt', { n: luot })} <MuiChev noi nho mo={moTong} /></span>
                </button>
                {moTong && tongDong && phanThe(tongDong)}
              </article>
              <PhanTrang {...pt.thanh} duoi />
              </>}
            </div>
          ) : (
            <Card bodyClass="p-0">
              {/* PT-GON (M3): bỏ dòng phụ "16 lượt MT · Fast Track" — số lượt ở ô chỉ số, chương trình ở hàng lọc. */}
              {dauBang}
              {ruot}
              {!ruot && data && <>
              {/* V8-PT: phân trang chỉ dưới bảng (bỏ lặp); neo đầu bảng giữ để lật ở thanh dưới cuộn về đây. */}
              <div ref={pt.thanh.dauBang} />
              <div className="table-scroll bang-dinh bang-dinh-1440">
                <table className="w-full text-[14px]" style={{ tableLayout: 'fixed' }}>
                  <colgroup>
                    {/* PR-HK2 / OV-14b: lớp thường 22 cột — cột đầu 158 px để cả bảng ≤ 1398 px. FT theo mockup V8: 190 px. */}
                    <col className={ct === 'thuong' ? 'w-[158px]' : 'w-[178px] max-[1399px]:w-[204px]'} />
                    {cols.map((c) => <col key={c.khoa} className={rongCot(c)} />)}
                  </colgroup>
                  <thead>
                    <tr>
                      <th rowSpan={2} className="th sticky-col text-left align-bottom">{dich(THEO_DONG_COT_DAU[theo])}</th>
                      {nhomChay.map((g, i) => (donCot(g.khoa)
                        ? <th key={g.khoa} rowSpan={2} className={`th text-center align-bottom whitespace-normal leading-tight ${KE_TRAI}`}>{dich(g.cols[0].nhan(ct))}</th>
                        : <th key={g.khoa + i} colSpan={g.cols.length} className={`th h-[30px] py-0 text-center text-[color:var(--text)] ${KE_TRAI}`}>{g.nhan}</th>
                      ))}
                    </tr>
                    <tr>
                      {cols.filter((c) => !donCot(khoaNhom(c))).map((c) => (
                        <Th key={c.khoa} align="center" className={`h-11 ${laThuong ? 'px-2.5' : 'px-1.5'} py-0 whitespace-normal align-middle leading-tight text-balance ${dauNhom.has(c.khoa) ? KE_TRAI : ''}`}>
                          {nhanCot(c)}
                        </Th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pt.cat(data.hang).map((r) => (
                      <Fragment key={r.khoa}>
                        {dongLon(r)}
                        {open.has(r.khoa) && r.con?.map((c) => dongCon(c))}
                      </Fragment>
                    ))}
                    <tr className="border-t [&>td]:h-[52px]" style={{ borderColor: 'var(--line-strong)' }}>
                      <td className="td sticky-col font-bold text-[color:var(--text)] sm:whitespace-nowrap">{tongNhan}</td>
                      {cols.map((c) => (
                        <td key={c.khoa} className={`td whitespace-nowrap text-center tabular-nums font-bold ${dauNhom.has(c.khoa) ? KE_TRAI : ''}`}>{tongDong && oCell(tongDong, c)}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="px-2"><PhanTrang {...pt.thanh} duoi /></div>
              </>}
            </Card>
          )}
    </div>
    {/* V2 (đặc tả 4, 9.6): khối "Kỹ năng và phương án" (39c, thay "PA nào hiệu quả") cùng trang, dưới bảng; link cũ `goc=hieu-qua-pa` cuộn tới `#khoi-pa`. */}
    {!anPhanRieng && <div className="mt-3"><KyNangPhuongAn branchId={branchId} ct={ct} khoang={khoang} classId={classId} kyNang={goc?.kyNang ?? null} onData={nhanPa} /></div>}
        {moXuat && demoDate && (
      <NganXuatTest onDong={() => setMoXuat(false)} lich={ct === 'thuong' ? null : { branchId, classIds: classId ? [classId] : [] }}
        diem={{ khung: ct === 'thuong' ? 'thuong' : 'ft', chiNhanh: branchId, lop: classId ? { id: classId, ma: className ?? `#${classId}` } : null,
          thoiGianMacDinh: { kieu: 'tuan', tu: mondayOfDate(khoang.tu), den: mondayOfDate(khoang.den) } }} />
    )}
    </>
  );
}
