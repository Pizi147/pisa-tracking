import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { api, invalidate } from '../../../lib/api.ts';
import { useKhoaCuoiTuan, useNgayNghiepVu } from '../../../ui/ngayNghiepVu.ts';
import { addDaysStr } from '../../../lib/format.ts';
import { useToast } from '../../../ui/Toast.tsx';
import {
  CAU_TUAN_DA_QUA, CHU_MUC_HOP, NUT_HOP, chipDongKyNang, chuDoiVang, duongDotTest, kiemTuanXep, lyDoKhongXoa, menuHopKyNang, mondayOfDate,
  nhanTuanKhoa, tenMon, tenMonNgan, theoTuanChung, trangThaiTT, tuanDaSo, tuanLich, tuanMacDinhDotMoi, tuanNamChu,
  type BaiXemTruoc, type DongHangLoat, type KyNangKH, type MucHop, type OKyNang, type ThaoTac, type TrangThaiTT,
} from '@shared/domain/index.ts';
import { KY, khoaDot, kindDot, laDotMt0, nhanDot, thanDot, type DotChon, type GhiChuLich, type KnO } from './kieu.ts';
import { GHI_CHU_TOI_DA, chuTacGia, luuGhiChu } from './GhiChuLichThi.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { useBamNgoai } from '../../../ui/useBamNgoai.ts';
import { Nhan } from '../../../ui/Nhan.tsx';
import { Truong, useBaoDangSua } from '../../../ui/KhungPanel.tsx';
import { HopBoChu } from '../../../ui/Drawer.tsx';
import { TuanNho, resolveTuan, type Tuan } from './TuanNho.tsx';
import { MenuDong, NUT_BA_CHAM_DAU } from '../../../ui/MenuDong.tsx';
import { useGiuFocus } from '../../../ui/giuFocus.ts';
import { guiHuyDiem } from '../../cham/huyDiem.ts';
import { HopThaoTacMt } from '../../fasttrack/HopThaoTacMt.tsx';
import { LichSuGap } from '../../../ui/LichSuThayDoi.tsx';
import { DongThoiGianLuot, dongLuot, type DongLuot } from '../../fasttrack/DongThoiGianLuot.tsx';
import { NutLuat } from '../../../ui/NutLuat.tsx';
import { khoiPhucMt, xoaMt } from './xoaMt.ts';
import { baoXepCoHoanTac } from './hoanTacXep.ts';

type Dong = { tick: boolean; periodId: number | null; weekStart: string | null };

/**
 * Đợt 71e: điểm lúc mở của một kỹ năng để ghi vắng hỏi khi người khác vừa chấm. Lưới Kế hoạch Test chỉ có điểm dạng chữ, nên chỉ gửi khi ô CHƯA có điểm (mọi số trống).
 * ponytail: ô đang hiện điểm thì không so; cần thì máy chủ gửi kèm số thô của ô.
 */
export const diemLucMoLich = (loai: 'ft' | 'thuong', k: KyNangKH, o?: Pick<OKyNang, 'khoa'> & { sit?: string | null }): (number | null)[] | Record<string, (number | null)[]> | undefined =>
  (!o || o.khoa === 'đã có điểm' || o.sit === 'cancelled' ? undefined : loai === 'thuong' ? [null, null]
    : Object.fromEntries((k === 'writing' ? ['writing1', 'writing2'] : [k]).map((x) => [x, [null, null, null, null, null, null]])));

/**
 * HỘP MỘT ĐỢT (mockup test-MT 05/10 phần 2; trước là "hộp kỹ năng" mockup 14 (1), Q19) — hộp nhỏ NEO CẠNH chip vừa bấm (portal,
 * `position: fixed`, kẹp trong màn); 375px thì là tấm dưới đáy rộng hết màn. Dùng ở Kế hoạch Test và hồ sơ HV › Lộ trình.
 *   · đầu `{tên em} · MT{n}` + ✕ · hàng "Tuần chung" (đổi một lần cho mọi dòng còn hiệu lực — kể cả có điểm / đã thi, điểm giữ (luật 1, PR-HOP1) — trừ dòng đã "Đổi tuần" riêng, đã huỷ, vắng, chờ duyệt) ·
 *     mỗi môn một dòng `L · tuần / trạng thái · [Dời] [Vắng] [Xoá] · ⋯` (N38, U05 chủ SP 05/11 "nút riêng cho từng môn"; chủ SP 06/11 "Bỏ khỏi đợt" → "Xoá"):
 *       - có điểm → `W3 SEP · 6.5`; chưa điểm → chip tuần + chip trạng thái (`trễ chấm` · `chờ chấm` · `vắng` · `huỷ · vắng 2 lần`, luật `oMt`);
 *       - ba nút + ⋯ (Dời hạn chấm · Huỷ điểm · Nhật ký) theo `menuHopKyNang` (một nguồn `thaoTacKyNang`); nút chưa làm được mờ, tooltip nói vì sao;
 *       - Dời = bộ chọn tuần ngay trên dòng = XẾP LẠI TỪ ĐẦU (L5) ở MỌI trạng thái — vắng, huỷ vắng 2 lần, Không dự thi, bỏ khỏi đợt (đưa lại);
 *         chọn đúng tuần đang có cũng lưu được (gửi `xepLai`). Vắng = "-" (hộp nhỏ). Xoá ⇄ Khôi phục, lưu cùng nút Lưu; lớp thường không có.
 *   · mỗi lần đổi tuần gọi `/ke-hoach-test/dot/kiem` (đợt đã có) hoặc xem trước hàng loạt một em (đợt chưa có) → CHỈ dòng đỏ
 *     `Chặn: …` (Lưu tắt; PR-MTGON: dời vượt lượt sau cũng chặn ở đây) và dòng vàng (cảnh báo → nút đổi thành `Vẫn xếp vào tuần này`;
 *     chip "Tuần đã qua"). Hộp chỉ dành cho Quản lý / Quản trị: chọn được tuần đã qua ở mọi lượt (T4, T20 — rà #212).
 * PR-HOP1: một việc dời lịch một MT chỉ có hộp này và một đường lưu `/ke-hoach-test/dot` (Hồ sơ MT cũng mở nó). FT đợt đã có: ⋯ đầu
 *   hộp `Nhật ký · Mở hồ sơ MT`. `doiTuanDau`: dòng `kyNangDau` mở sẵn bộ chọn tuần (⋯ "Dời lịch thi" một kỹ năng).
 * OV-15c (mục 6, mockup 6 khung 8): lớp thường ⋯ "Xoá lịch" = bỏ tuần (`/attempts/:id/bo-tuan`, đợt về Chưa xếp, lịch sử giữ), xoá thẳng
 *   (S4-GD 20/11: bỏ hộp hỏi), toast Hoàn tác. FT (chủ SP 06/11): ⋯ "Xoá MT{n}" (`xoaMt`, cùng đường hồ sơ MT) — không hỏi lại, ô "Đã xoá" + Khôi phục,
 *   Hoàn tác; MT đã xoá → ⋯ "Khôi phục MT{n}". Đã có điểm / đã thi → mờ + lý do. N38: bỏ `Khôi phục → Chưa xếp` · `Giữ huỷ` (Dời thay).
 *   Ô "Ghi chú lịch thi" (C21) lưu cùng nút Lưu. Tuần luôn kèm năm (C20).
 * Bộ chọn tuần KHỞI TẠO bằng TUẦN HIỆN CÓ (Bổ sung sau rà #87): không để bộ chọn tự phát "tuần này" làm nút Lưu mở ngay.
 * GÓP Ý GV F (03/12): FT đổi "Tuần chung" (dời cả lượt) → tick "Dời các lượt sau cùng số tuần" (để trống sẵn — Đợt 36b N487; hiện khi có lượt sau chưa có điểm, kể cả lúc đang bị chặn —
 *   máy chủ liệt kê qua xem trước). Va chạm N130 / khoá N15 của lượt kéo → dòng "Chặn:" như mọi chặn, không lưu gì. Lưu kèm `hoanTac` → toast Hoàn tác
 *   khôi phục mọi lượt (`baoXepCoHoanTac`).
 */
export function HopKyNang({ anchor, tieuDe, tenHv = tieuDe.split(' · ')[0], maLop = null, ghiChu, loai, classId, studentId, diem, huy, han, dot, attemptId, kn, kyNangDau, deXuat, khaiGiang, tongTuan, onClose, onSaved, onHienDien, ky = KY, ct = null, lichSu = false, doiTuanDau = false }: {
  /** U05 (mockup khu C): mã lớp ở góc phải đầu hộp. */
  maLop?: string | null;
  anchor: HTMLElement; tieuDe: string; loai: 'ft' | 'thuong'; classId: number; studentId: number; dot: DotChon;
  /** RA-2511 (N57): cờ máy chủ theo lớp — false = chỉ xếp lịch (BPXL): không Vắng / Huỷ điểm / thi lại / xoá MT có điểm. */
  diem: boolean;
  /** Cờ máy chủ theo lớp: Xoá kỹ năng · Dời hạn chấm (BPXL chưa điểm tự thêm Xoá ở `menuCua`). */
  huy: boolean; han: boolean;
  /** OV-15c: tên em cho câu hỏi Xoá ("Xoá lịch MT4 của Đỗ Trọng Tiến?") và ghi chú lịch thi hiện tại của em × đợt (C21). */
  tenHv?: string;
  /** Không truyền (hồ sơ MT, Lộ trình) = không có ô ghi chú — ô trống không được đè ghi chú đang có mà nơi đó không tải. */
  ghiChu?: GhiChuLich | null;
  /** Lớp thường: bộ môn của chương trình (Pre FOU một dòng Tổng hợp — PF6); FT: 4 kỹ năng. `ct` = mã chương trình (tên FOU G+V/P). */
  ky?: readonly KyNangKH[]; ct?: string | null;
  attemptId: number | null; kn: KnO; kyNangDau: KyNangKH | null;
  /** PR-XLMT: MT lịch sử — menu thao tác theo trạng thái `lich-su`. */
  lichSu?: boolean;
  doiTuanDau?: boolean;
  deXuat?: string | null; khaiGiang?: string | null; tongTuan?: number | null;
  onClose: () => void; onSaved: () => void; onHienDien: (open: boolean) => void;
}) {
  const toast = useToast();
  const moi = attemptId === null;
  const nghiepVu = useNgayNghiepVu().homNay;
  const khoaCt = useKhoaCuoiTuan();
  const homNay = nghiepVu ? mondayOfDate(nghiepVu) : null;
  const ngayNghiepVu = nghiepVu || null;
  const [thaoTac, setThaoTac] = useState<{ t: ThaoTac; k: KyNangKH; neo?: HTMLElement } | null>(null);
  /** `ca-luot` = nhật ký cả lượt (⋯ đầu hộp). */
  const chiXepLich = !diem;   // BPXL-1 (N57) · RA-2511: cờ máy chủ theo lớp (vai kép GV + BPXL không bị tắt nhầm)

  /* Menu ⋯ từng dòng theo `thaoTacKyNang` qua `menuHopKyNang` (T38; mockup phần 2). Hộp là màn của Quản lý. */
  const quyen = { nhapDiem: !chiXepLich, quanLy: true, gvcn: false, laFt: loai === 'ft', dotHoanTat: false,
    huy, han, diem: !chiXepLich };
  const ttCua = (k: KyNangKH): TrangThaiTT => {
    const o = kn[k];
    if (moi) return 'chua-xep';
    if (!o || !ngayNghiepVu) return 'khong-yeu-cau';
    return trangThaiTT({ batBuoc: o.batBuoc, tuanBatDau: o.tuan, coDiem: o.khoa === 'đã có điểm', sit: o.sit, choDuyet: o.choDuyet, lichSu, homNay: ngayNghiepVu, huyVang: o.huyVang, huyQuaHan: o.huyQuaHan });
  };
  /* RA-2511 Q5 (N63 ②): BPXL Xoá / Khôi phục kỹ năng CHƯA có điểm (máy chủ `setSkillScope` chặn cả điểm đang cất). */
  const menuCua = (k: KyNangKH) => menuHopKyNang(ttCua(k), { ...quyen, chuaCham: kn[k]?.huyQuaHan, ...(chiXepLich && ttCua(k) !== 'co-diem' ? { huy: true } : {}) }, moi);
  /** Dòng đổi tuần thường (không đã huỷ / vắng / chờ duyệt / bỏ khỏi đợt) — theo "Tuần chung", kể cả có điểm (điểm giữ, luật 1). */
  const theoChungDau = (k: KyNangKH) => theoTuanChung(ttCua(k), { ...quyen, chuaCham: kn[k]?.huyQuaHan }, moi);
  /** N38 L5: dòng có gì để xếp lại (vắng, huỷ, chờ thẻ cũ, đã dời do vắng, Không dự thi) — Dời chọn đúng tuần cũ vẫn là một lần lưu. */
  const coXepLai = (k: KyNangKH) => loai === 'ft' && !moi && !!kn[k] && (kn[k]!.sit === 'absent' || kn[k]!.sit === 'cancelled' || kn[k]!.choDuyet || !!kn[k]!.doiTu || !!kn[k]!.khongDuThi);

  const khoiTao = (): Record<KyNangKH, Dong> => {
    const o = {} as Record<KyNangKH, Dong>;
    for (const k of ky) o[k] = moi ? { tick: true, periodId: null, weekStart: null } : { tick: kn[k]?.batBuoc ?? false, periodId: kn[k]?.periodId ?? null, weekStart: kn[k]?.tuan ?? null };
    return o;
  };
  /** Giá trị đầu của "Tuần chung" = tuần nhiều dòng nhất trong các dòng đã tích, chưa điểm, không khoá (`tuanDaSo`). */
  const chungKhoiTao = (): Tuan | null => {
    if (moi) return null;
    const nhom = ky.filter((k) => (kn[k]?.batBuoc ?? false) && theoChungDau(k));
    const { tuan } = tuanDaSo(nhom.map((k) => kn[k]?.tuan ?? null));
    const o = nhom.map((k) => kn[k]).find((x) => x?.tuan === tuan);
    return tuan && o?.periodId ? { periodId: o.periodId, weekStart: tuan } : null;
  };

  const [rows, setRows] = useState<Record<KyNangKH, Dong>>(khoiTao);
  const [chung, setChung] = useState<Tuan | null>(chungKhoiTao);
  const [chungGoc] = useState<Tuan | null>(chungKhoiTao);
  /* GÓP Ý GV F: số tuần "Tuần chung" vừa dời (FT, đợt đã có) — tick kéo lượt sau gửi số này (`doiSau`). */
  const soTuan = loai === 'ft' && kindDot(dot) === 'mock' && !moi && chung?.weekStart && chungGoc?.weekStart && chung.periodId !== chungGoc.periodId
    ? Math.round((Date.parse(chung.weekStart.slice(0, 10)) - Date.parse(chungGoc.weekStart.slice(0, 10))) / 6048e5) : 0;
  const [keoSau, setKeoSau] = useState(false);
  const doiSau = keoSau ? soTuan : 0;
  /** Lượt sau sẽ dời theo + câu chặn của chúng (xem trước lần gần nhất có `doiSau`). */
  const [sau, setSau] = useState<{ nhan: string[]; chan: string[] } | null>(null);
  /** Đợt 36b: lượt SẼ dời nếu tích + thứ Hai các tuần đang xếp (xem trước trả mọi lần, tích hay không). */
  const [luotSau, setLuotSau] = useState<{ no: number; tu: string[] }[]>([]);
  /** Dòng đã bấm "Đổi tuần" riêng: bộ chọn tuần hiện ngay trên dòng và không theo "Tuần chung" nữa. */
  const [rieng, setRieng] = useState<Partial<Record<KyNangKH, boolean>>>(() => (doiTuanDau && kyNangDau ? { [kyNangDau]: true } : {}));
  const [daChinh, setDaChinh] = useState(false);
  const macDinhMoi = useRef<{ rows: Record<KyNangKH, Dong>; chung: Tuan } | null>(null);
  const [force, setForce] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lyDo, setLyDo] = useState('');
  /* C21: ghi chú lịch thi — sửa trong hộp, lưu cùng nút Lưu (chỉ ghi chú, không dời lịch). */
  const [ghi, setGhi] = useState(ghiChu?.noiDung ?? '');
  const doiGhi = ghiChu !== undefined && ghi.trim() !== (ghiChu?.noiDung ?? '');
  /* GD-11b (mockup ⑦ B2, [XM-3] PTA): MỘT khối "Lịch sử · n" của cả lượt — việc lịch / điểm (mọi môn, dòng ghi tên môn) + lịch sử ghi chú lịch Test;
     đọc khi mở (như "Nhật ký" cũ: `/attempts/:id` + lịch sử ghi chú), không đọc thêm lúc mở hộp. */
  const [lichSuLuot, setLichSuLuot] = useState<DongLuot[] | null>(null);
  const [bai, setBai] = useState<BaiXemTruoc[] | null>(null);
  const seq = useRef(0);

  useEffect(() => { onHienDien(true); return () => onHienDien(false); }, []);   // eslint-disable-line react-hooks/exhaustive-deps


  /* Đợt CHƯA CÓ: đặt sẵn tuần mặc định — FT: cả 4 kỹ năng CÙNG tuần tới (K4-14, M9 `tuanMacDinhDotMoi`); lớp thường: tuần đề xuất. */
  useEffect(() => {
    if (!moi) return;
    let huy = false;
    const lam = async () => {
      const goc = deXuat || loai === 'thuong' ? (deXuat ?? homNay) : ngayNghiepVu ? tuanMacDinhDotMoi(ngayNghiepVu) : null;
      if (!goc) return;
      const t = await resolveTuan(goc);
      if (huy) return;
      const r = Object.fromEntries(ky.map((k) => [k, { tick: true, periodId: t.periodId, weekStart: t.weekStart }])) as Record<KyNangKH, Dong>;
      macDinhMoi.current = { rows: r, chung: t };
      setRows(r); setChung(t);
    };
    void lam().catch(() => { /* người dùng vẫn chọn tay được */ });
    return () => { huy = true; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const daDoi = (k: KyNangKH) => {
    const o = kn[k];
    if (moi) return true;
    const batBuoc = o?.batBuoc ?? false;
    if (batBuoc !== rows[k].tick) return true;
    if (!rows[k].tick || rows[k].periodId === null) return false;
    return rows[k].periodId !== (o?.periodId ?? null) || (!!rieng[k] && coXepLai(k));
  };
  const coDoi = ky.some(daDoi);
  const daSua = moi ? daChinh : coDoi;   // OV-15c: ghi chú đổi tính riêng ở nút (`doiGhi`) — khai báo sau
  const bo = ky.filter((k) => !moi && (kn[k]?.batBuoc ?? false) && !rows[k].tick);
  const coTuan = ky.filter((k) => rows[k].tick && rows[k].periodId);
  const dungKy = ky.filter((k) => rows[k].tick);
  const thieuTuan = moi && dungKy.some((k) => !rows[k].periodId);

  /* Kiểm mỗi lần đổi tuần (trễ nhẹ, bỏ kết quả lượt cũ). */
  const khoaKiem = JSON.stringify([coTuan.map((k) => [k, rows[k].periodId, daDoi(k)]), doiSau]);
  useEffect(() => {
    setForce(false);
    const mySeq = ++seq.current;
    if (moi) {
      if (thieuTuan || !dungKy.length) { setBai(null); return; }
      const t = setTimeout(() => {
        const tuan: Record<string, number> = {};
        for (const k of dungKy) tuan[k] = rows[k].periodId!;
        api.post<{ dong: DongHangLoat[] }>('/ke-hoach-test/hang-loat', {
          classId, ...thanDot(dot), studentIds: [studentId], tuan, xemTruoc: true, ...(loai === 'ft' ? { kyNang: dungKy } : {}),
        }).then((r) => {
          if (mySeq !== seq.current) return;
          const d0 = r.dong[0];
          /* Em lỗi không có bài chặn cụ thể (vd chưa có lộ trình) → hiện câu lỗi như một bài chặn. */
          setBai(d0 && d0.hanhDong === 'loi' && d0.loi && !d0.bai.some((b) => b.ghiChu === 'chan')
            ? [{ skill: 'listening', tu: null, den: null, ghiChu: 'chan', cau: d0.loi }] : d0?.bai ?? []);
        })
          .catch(() => { if (mySeq === seq.current) setBai(null); });
      }, 250);
      return () => clearTimeout(t);
    }
    const doi = coTuan.filter(daDoi);
    if (!doi.length) { setBai([]); return; }
    api.post<{ bai: BaiXemTruoc[]; luotSau?: { no: number; tu: string[] }[]; sau?: { nhan: string[]; chan: string[] } }>('/ke-hoach-test/dot/kiem', {
      attemptId, kyNang: doi.map((k) => ({ skill: k, periodId: rows[k].periodId })), ...(doiSau ? { doiSau } : {}),
    }).then((r) => { if (mySeq === seq.current) { setBai(r.bai); setLuotSau(r.luotSau ?? []); if (r.sau) setSau(r.sau); } })
      .catch(() => { if (mySeq === seq.current) setBai(null); });
  }, [khoaKiem, moi]);   // eslint-disable-line react-hooks/exhaustive-deps

  const chan = (bai ?? []).filter((b) => b.ghiChu === 'chan');
  const canhBao = !chan.length ? (bai ?? []).filter((b) => b.ghiChu === 'canh-bao') : [];
  /* P6 N15: FT T6 → CN — tuần đợt thuộc 3 tuần khoá → chip; bỏ kỹ năng khỏi đợt (huỷ lịch) chặn ngay (dời: máy chủ báo qua xem trước). */
  const khoaDotNay = loai === 'ft' && !moi ? khoaCt(...ky.map((k) => kn[k]?.tuan)) : null;
  const khoaBo = loai === 'ft' ? khoaCt(...bo.map((k) => kn[k]?.tuan)) : null;
  const chanSau = doiSau ? sau?.chan ?? [] : [];
  const coSau = soTuan !== 0 && luotSau.length > 0;
  const chuTuan = (tu: string[], them: number) => tu.map((w) => tuanLich(addDaysStr(w, them * 7), ngayNghiepVu)).join('/');
  const cauChan = chan.length || chanSau.length ? t('Chặn: {cau}', { cau: [...new Set([...chan.map((b) => (b.cau ? dich(b.cau) : '')), ...chanSau.map((c) => dich(c))])].join(' ') })
    : khoaBo ? t('Chặn: {cau}', { cau: khoaBo }) : '';
  const cauCanhBao = canhBao.length ? [...new Set(canhBao.map((b) => (b.cau ? dich(b.cau) : '')))].join(' ') : '';

  const luuLich = !chan.length && !chanSau.length && !khoaBo && (moi ? !thieuTuan && dungKy.length > 0 && !!bai : coDoi);
  const luuDuoc = !busy && (luuLich || (doiGhi && !coDoi && !(moi && daChinh)));
  /* T4: Quản lý chọn tuần đã qua cho kỹ năng chưa thi → chip vàng (không chặn). Chỉ tính dòng vừa đổi — tuần cũ giữ nguyên không phải "chọn". */
  const quaTuan = !!nghiepVu && coTuan.some((k) => daDoi(k) && !!rows[k].weekStart && (moi || kn[k]?.khoa == null)
    && kiemTuanXep({ ketThuc: [addDaysStr(rows[k].weekStart.slice(0, 10), 6)], homNay: nghiepVu, quanLy: true }).quaTuan);

  const luu = async () => {
    if (!luuDuoc) return;
    setBusy(true);
    const dungForce = force || canhBao.length > 0;
    /* OV-15h2 (ý 5): ghi chú đi CÙNG lần lưu lịch (một giao dịch máy chủ) — lỗi ghi chú thì lịch cũng chưa lưu, bấm Lưu lại không gửi lịch hai lần. */
    const ghiChu = doiGhi ? { classId, studentId, dot: khoaDot(dot), noiDung: ghi } : undefined;
    /* K5-13 (memory "Không khoá cứng"): mọi lần lưu lịch có Hoàn tác — máy chủ chụp lịch của em (`hoanTac: true`), toast có nút Hoàn tác. */
    let dao: number | undefined;
    try {
      if (!luuLich) {
        await luuGhiChu({ classId, studentId, dot: khoaDot(dot) }, ghi);   // chỉ đổi ghi chú: không gọi đường lịch
      } else if (moi) {
        const tuan: Record<string, number> = {};
        for (const k of dungKy) tuan[k] = rows[k].periodId!;
        const boMoi = ky.filter((k) => !rows[k].tick);   // lớp thường không bỏ được môn, trừ MT0
        const r = dot.loai === 'ft'
          ? await api.post<{ dao?: number }>('/ke-hoach-test/xep-moi', { studentId, attemptNo: dot.attemptNo, tuan, bo: boMoi, lyDoBo: null, force: dungForce, ghiChu, hoanTac: true })
          : await api.post<{ dao?: number }>('/ke-hoach-test/xep-moi', { classId, studentId, kind: dot.kind, tuan, bo: boMoi, lyDoBo: null, force: dungForce, ghiChu, hoanTac: true });
        dao = r?.dao;
      } else {
        const kyNang = ky.filter(daDoi).map((k) => (
          !rows[k].tick ? { skill: k, bo: true }
            : !(kn[k]?.batBuoc ?? false) ? { skill: k, bo: false, periodId: rows[k].periodId }
              /* N38 L5: Dời chọn đúng tuần đang có = xếp lại từ đầu (máy chủ không coi là "giữ nguyên"). */
              : { skill: k, periodId: rows[k].periodId, ...(rows[k].periodId === (kn[k]?.periodId ?? null) ? { xepLai: true } : {}) }
        ));
        /* GÓP Ý GV F: kéo lượt sau → một bản chụp Hoàn tác cho cả lần lưu (mọi lượt về như cũ). */
        const keo = doiSau && coSau ? { doiSau } : {};
        const r = await api.post<{ dao?: number; keoTheo?: string[] }>('/ke-hoach-test/dot', { attemptId, kyNang, lyDoBo: null, reason: lyDo.trim() || null, force: dungForce, ghiChu, hoanTac: true, ...keo });
        if (r?.keoTheo?.length) {
          baoXepCoHoanTac(toast, [r.dao], 'ok', t('Đã lưu lịch · dời theo {ds}', { ds: r.keoTheo.join(', ') }), onSaved);
          invalidate('/ke-hoach-test'); invalidate('/attempts'); invalidate('/cham'); invalidate('/cycles');
          onSaved(); onClose();
          return;
        }
        dao = r?.dao;
      }
      baoXepCoHoanTac(toast, [dao], 'ok', luuLich ? t('Đã lưu lịch.') : t('Đã lưu ghi chú.'), onSaved);
      invalidate('/ke-hoach-test'); invalidate('/attempts'); invalidate('/cham');
      onSaved(); onClose();
    } catch (e: any) {
      toast.push('error', e.message ?? t('Không lưu được — thử lại.'));
    } finally {
      setBusy(false);
    }
  };

  /* Tuần chung: dòng theo chung = đã tích, chưa điểm / chưa thi, không "Đổi tuần" riêng. */
  const trongChung = (k: KyNangKH) => rows[k].tick && !rieng[k] && theoChungDau(k);
  const nhomChung = ky.filter(trongChung);
  const datChung = (t: Tuan) => {
    setChung(t); setDaChinh(true);
    setRows((s) => Object.fromEntries(ky.map((k) => [k, trongChung(k) ? { ...s[k], periodId: t.periodId, weekStart: t.weekStart } : s[k]])) as Record<KyNangKH, Dong>);
  };
  const datTuanDong = (k: KyNangKH, t: Tuan) => { setDaChinh(true); setRows((s) => ({ ...s, [k]: { ...s[k], periodId: t.periodId, weekStart: t.weekStart } })); };
  const datTick = (k: KyNangKH, v: boolean) => {
    setDaChinh(true);
    /* Đưa lại vào đợt (Dời trên dòng đang bỏ — L6): chưa có tuần thì lấy "Tuần chung" (máy chủ cần tuần cho kỹ năng được đưa lại). */
    setRows((s) => ({ ...s, [k]: { tick: v, periodId: v && !s[k].periodId && chung ? chung.periodId : s[k].periodId, weekStart: v && !s[k].periodId && chung ? chung.weekStart : s[k].weekStart } }));
  };
  /* Dời (L5): mở bộ chọn tuần trên dòng (dòng đang bỏ → đưa lại); bấm lần nữa = thôi, dòng về như lúc mở hộp. */
  const doiDong = (k: KyNangKH) => {
    if (rieng[k]) {
      setRieng((s) => ({ ...s, [k]: false }));
      setRows((s) => ({ ...s, [k]: moi ? { tick: true, periodId: chung?.periodId ?? null, weekStart: chung?.weekStart ?? null } : khoiTao()[k] }));
      return;
    }
    setDaChinh(true);
    setRieng((s) => ({ ...s, [k]: true }));
    if (!rows[k].tick) datTick(k, true);
  };
  const huyDoi = () => {
    setRows(moi ? (macDinhMoi.current?.rows ?? khoiTao()) : khoiTao());
    setChung(moi ? (macDinhMoi.current?.chung ?? null) : chungKhoiTao());
    setRieng({}); setDaChinh(false); setForce(false); setLyDo(''); setGhi(ghiChu?.noiDung ?? ''); setKeoSau(false);
  };

  /* Lớp thường — Xoá lịch (mục 6): bỏ tuần mọi kỹ năng chưa thi — máy chủ chặn có điểm / đã thi / đề nghị dời chờ duyệt. Hoàn tác = đặt lại đúng tuần cũ.
     S4-GD (Tutor 20/11, đề xuất 3): xoá THẲNG, không hộp hỏi — như xoá MT (`xoaMt`); toast Hoàn tác trả đúng lịch cũ. Lỗi → toast, lịch giữ nguyên. */
  const lyDoXoa = attemptId === null ? null : lyDoKhongXoa(kn);
  const xoa = async () => {
    if (attemptId === null || busy) return;
    setBusy(true);
    const cu = ky.filter((k) => kn[k]?.batBuoc && kn[k]?.periodId && kn[k]?.sit === 'scheduled').map((k) => ({ skill: k, periodId: kn[k]!.periodId }));
    try {
      await api.post(`/attempts/${attemptId}/bo-tuan`, { lyDo: t('Xoá lịch') });
      invalidate('/ke-hoach-test'); invalidate('/attempts'); invalidate('/cham'); invalidate('/cycles');
      toast.hoanTac(t('Đã xoá lịch {dot} · {ten}', { dot: nhanDot(dot), ten: tenHv }), () => {
        void api.post('/ke-hoach-test/dot', { attemptId, kyNang: cu, lyDoBo: null, reason: t('Hoàn tác xoá lịch'), force: true })
          .then(() => { invalidate('/ke-hoach-test'); invalidate('/attempts'); invalidate('/cham'); invalidate('/cycles'); onSaved(); })
          .catch((e: any) => toast.push('error', e.message ?? t('Chưa hoàn tác được — thử lại.')));
      });
      onSaved(); onClose();
    } catch (e: any) {
      toast.push('error', t('Chưa xoá được — {loi} Lịch giữ nguyên.', { loi: e.message ?? '' }));
    } finally {
      setBusy(false);
    }
  };
  const moLichSu = (mo: boolean) => {
    if (!mo || lichSuLuot) return;   // gập rồi mở lại: dùng bản đã đọc, không gọi lại
    const ghiP = ghiChu ? api.get<{ dong: GhiChuLich[] }>(`/ke-hoach-test/ghi-chu/lich-su?classId=${classId}&studentId=${studentId}&dot=${khoaDot(dot)}`).then((r) => r.dong).catch(() => [] as GhiChuLich[])
      : Promise.resolve([] as GhiChuLich[]);
    const luotP = attemptId !== null ? api.get<{ history: any[]; scoreHistory: any[] }>(`/attempts/${attemptId}`).catch(() => ({ history: [], scoreHistory: [] }))
      : Promise.resolve({ history: [], scoreHistory: [] });
    void Promise.all([luotP, ghiP]).then(([l, g]) => setLichSuLuot([
      ...dongLuot({ history: l.history, scoreHistory: l.scoreHistory, ct, homNay: ngayNghiepVu ?? '' }),
      ...g.map((x, i): DongLuot => ({ key: `g${i}`, at: x.luc, loai: 'lich', viec: t('Ghi chú lịch Test'), mon: null, cu: null, moi: x.noiDung || t('(đã xoá)'), ai: x.ai, lyDo: null })),
    ].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))));
  };
  const chonMuc = (k: KyNangKH, muc: MucHop, nut?: HTMLElement) => {
    if (muc === 'doi-tuan') doiDong(k);
    else if (muc === 'bo-ky-nang') datTick(k, !rows[k].tick);   // lưu cùng nút Lưu, bấm lại = thôi
    /* NHAP-DIEM-b: Huỷ điểm một bấm + Hoàn tác (không hộp) — cùng hàm với hồ sơ Mock. */
    else if (muc === 'huy-diem' && attemptId !== null) void guiHuyDiem(toast, { attemptId, skill: k, mon: tenMon(ct, k), tenHv, huy: true, onDone: onSaved });
    else if (muc !== 'nhat-ky') setThaoTac({ t: muc, k, neo: nut });
  };

  /* Vị trí: neo dưới chip, kẹp trong màn; hết chỗ thì lật lên. < 640px → tấm dưới đáy. */
  const box = useRef<HTMLDivElement>(null);
  /* Bàn phím: hộp nằm cuối `body` (portal) nên Tab từ ô MT không tới được — mở là đưa focus vào hộp, Tab vòng trong hộp, đóng thì trả focus về ô đã mở nó. */
  useGiuFocus(box);
  const dienThoai = typeof window !== 'undefined' && window.innerWidth < 640;
  /* Hotfix 19/10 (như `KhungHop` hộp điểm): vị trí ghi thẳng vào style, không setState trong layout effect mỗi lần vẽ (vòng lặp vô hạn). */
  const dat = () => {
    if (dienThoai || !box.current) return;
    const r = anchor.getBoundingClientRect();
    const rong = Math.min(520, window.innerWidth - 32);
    const cao = box.current?.offsetHeight ?? 360;
    const left = Math.min(Math.max(8, r.left), window.innerWidth - rong - 8);
    const duoi = r.bottom + 4;
    const top = duoi + cao > window.innerHeight - 8 ? Math.max(8, r.top - cao - 4) : duoi;
    box.current.style.top = `${top}px`;
    box.current.style.left = `${left}px`;
  };
  useLayoutEffect(() => { dat(); });   // eslint-disable-line react-hooks/exhaustive-deps
  const neo = useRef<Element>(anchor);
  neo.current = anchor;
  /* Hộp / menu nổi khác (kể cả không phải con React của hộp) vẫn không tính là ngoài — giữ luật cũ. */
  /* 6c (bảng kê lỗi 5): bấm ngoài / Esc / ✕ khi còn thay đổi chưa lưu → hỏi MỘT lần (cùng hộp `HopBoChu` của panel), không mất âm thầm. */
  const [hoiDong, setHoiDong] = useState(false);
  useBaoDangSua(daSua || doiGhi, !doiGhi);   // Đợt 61 ý 46: mở từ phiếu MT thì ✕ › của phiếu cũng hỏi
  const dongHop = useRef(onClose);
  dongHop.current = () => { if (daSua || doiGhi) setHoiDong(true); else onClose(); };
  /* Đợt 26: hộp "Ghi vắng" nhỏ đang mở thì bấm ngoài là việc của hộp đó (giữ Lý do đang gõ), hộp này đứng yên. */
  useBamNgoai(true, (e) => { if (thaoTac?.t !== 'bao-vang' && !(e.target as HTMLElement).closest('[role="dialog"], [role="menu"]')) dongHop.current(); }, box, neo);
  useEffect(() => {
    /* Esc chỉ đóng lớp TRÊN CÙNG: có hộp / panel modal mở SAU hộp này (trong hộp, hoặc vẽ ra `body` sau nó) thì để lớp đó tự đóng. Panel mở
       TRƯỚC hộp (Lộ trình hồ sơ HV) không chặn — trước đây chặn nên Esc không đóng được hộp ở đó. */
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || !box.current) return;
      const phiaTren = [...document.querySelectorAll('[aria-modal="true"]')].some((m) => box.current!.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (!phiaTren) dongHop.current();
    };
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', dat);
    window.addEventListener('scroll', dat, true);   // rà 25/11 (việc 8): máy tính — hộp đi theo ô neo khi cuộn (như `KhungHop`)
    return () => { document.removeEventListener('keydown', esc); window.removeEventListener('resize', dat); window.removeEventListener('scroll', dat, true); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  /* ⋯ đầu hộp (PR-HOP1): chữ y như nơi khác — "Nhật ký" (⋯ dòng), "Mở hồ sơ MT" (Lộ trình). OV-15c: bỏ "Huỷ MT{n}".
     SUA-NHO-UI U3 (critique 30/10): "Xoá lịch" ít dùng, rời chân hộp (tránh bấm nhầm cạnh Lưu) vào ⋯ — FT + lớp thường; mục mờ, lý do ở `title`. */
  /* Chủ SP 06/11: FT ⋯ "Xoá MT{n}" (mọi kỹ năng ra khỏi đợt, tuần giữ) — cùng đường, cùng chữ hồ sơ MT; MT đã xoá → "Khôi phục MT{n}". */
  const daXoaHet = loai === 'ft' && !moi && ky.every((k) => !kn[k]?.batBuoc);
  /* RKC: MT có điểm / đã làm bài vẫn Xoá — máy chủ hỏi "huỷ điểm rồi xoá?". */
  const lyDoXoaFt = khoaCt(...ky.map((k) => (kn[k]?.batBuoc ? kn[k]?.tuan : null)))
    ?? (chiXepLich && ky.some((k) => kn[k]?.khoa === 'đã có điểm') ? t('{nhan} đã có điểm — nhờ Head xoá.', { nhan: nhanDot(dot) }) : null);   // BPXL-1
  const mtNay = { attemptId: attemptId ?? 0, nhan: nhanDot(dot), tenHv, onXong: () => { onSaved(); onClose(); } };
  const chanFt = (lyDo: string | null) => ({ tat: !!(lyDo || daSua || doiGhi || busy), title: lyDo ?? (daSua || doiGhi ? t('Lưu hoặc huỷ thay đổi trước') : undefined) });
  const mucDau = attemptId === null ? [] : loai === 'thuong' ? [
    { key: 'xoa', nhan: t('Xoá lịch'), nguyHiem: true, tat: !!(lyDoXoa || daSua || doiGhi || busy),
      title: lyDoXoa ?? (daSua || doiGhi ? t('Lưu hoặc huỷ thay đổi trước') : undefined), onChon: () => void xoa() },
  ] : daXoaHet ? [
    { key: 'khoi-phuc', nhan: t('Khôi phục {dot}', { dot: nhanDot(dot) }), ...chanFt(null), onChon: () => { setBusy(true); void khoiPhucMt(toast, mtNay).finally(() => setBusy(false)); } },
  ] : [
    { key: 'xoa', nhan: t('Xoá {dot}', { dot: nhanDot(dot) }), nguyHiem: true, ...chanFt(lyDoXoaFt), onChon: () => { setBusy(true); void xoaMt(toast, mtNay).finally(() => setBusy(false)); } },
  ];
  const nutLuu = canhBao.length && !force ? t('Vẫn xếp vào tuần này') : t('Lưu');
  const nhanChung = loai === 'thuong' && chung?.weekStart ? nhanTuanKhoa(chung.weekStart, khaiGiang ?? null, tongTuan ?? null) : null;
  const coDongDuoi = !!cauChan || !!cauCanhBao || quaTuan || !!khoaDotNay;
  return createPortal(
    <div ref={box} role="dialog" aria-label={t('Lịch {ten}', { ten: tieuDe })} tabIndex={-1}
      className={`surface-2 z-[60] border shadow-2xl outline-none ${dienThoai ? 'fixed inset-x-0 flex flex-col rounded-t-xl' : 'fixed w-[min(520px,calc(100vw-32px))] rounded-lg'}`}
      /* Rà 25/11 (việc 8): điện thoại — tấm bám trên bàn phím ảo (`--ban-phim`), đầu + chân cố định, chỉ thân cuộn (như `KhungHop` hộp điểm). */
      style={{ borderColor: 'var(--line-strong)',
        ...(dienThoai ? { bottom: 'var(--ban-phim, 0px)', maxHeight: 'min(85dvh, calc(100dvh - var(--ban-phim, 0px) - 8px))' } : {}) }}>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2" style={{ borderColor: 'var(--line)' }}>
        {/* Đợt đã có → tên là liên kết tới hồ sơ đợt (`duongDotTest`, một đường dẫn ở mọi màn); bấm thì đóng hộp. Đợt mới: chữ. */}
        <div className="min-w-0 flex-1 text-[16px] font-bold text-slate-100" title={tieuDe}>
          {attemptId !== null
            ? <Link to={duongDotTest({ id: attemptId, kind: kindDot(dot), classId }, null)} onClick={onClose}
                className="ten-ho-so flex min-h-[44px] items-center gap-1 sm:min-h-0"><span className="ten-hv">{tieuDe}</span><span aria-hidden>›</span></Link>
            : <span className="ten-hv block">{tieuDe}</span>}
        </div>
        {maLop && <span className="shrink-0 text-[13px] text-dim">{maLop}</span>}
        {/* G1-12: một mục thì nút thẳng ở đầu hộp (vẫn xa nút Lưu — U3 30/10), không ⋯ một mục. */}
        {mucDau.length === 1 ? (
          <button type="button" className={`btn btn-sm min-h-[44px] shrink-0 sm:min-h-[28px] ${'nguyHiem' in mucDau[0] && mucDau[0].nguyHiem ? 'border-late-line text-late' : ''}`} disabled={mucDau[0].tat} title={mucDau[0].title}
            onClick={mucDau[0].onChon}>{mucDau[0].nhan}</button>
        ) : mucDau.length > 0 && <MenuDong nhan={t('Thao tác khác · {skillLabel}', { skillLabel: tieuDe })} muc={mucDau} />}
        <button type="button" className="btn btn-sm btn-ghost min-h-[44px] min-w-[44px] justify-center sm:min-h-[28px] sm:min-w-[28px]" onClick={() => dongHop.current()} aria-label={t('Đóng')}>✕</button>
      </div>
      <div className={`space-y-2 overflow-y-auto px-3 py-2.5 ${dienThoai ? 'min-h-0 flex-1 overscroll-contain' : 'max-h-[70vh]'}`}>
        {/* U05 (mockup khu C, nghiệm thu): thao tác CẢ LƯỢT tách khỏi thao tác TỪNG MÔN — không nhầm dời / huỷ cả lượt với một môn. */}
        {nhomChung.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-[13px] font-semibold text-dim">{t('Cả lượt {dot}', { dot: nhanDot(dot) })} · {t('Tuần chung')}</span>
            <div className="min-w-[220px] flex-1">
              <TuanNho nam d={{ periodId: chung?.periodId ?? null, weekStart: chung?.weekStart ?? null }} goc={homNay} onTuan={datChung} nhanKhoa={nhanChung} />
            </div>
            {coSau && (
              <label className="flex min-h-[44px] w-full items-center gap-2 text-[13px] text-slate-200 sm:min-h-0">
                <input type="checkbox" className="accent-sky-400" checked={keoSau} onChange={(e) => setKeoSau(e.target.checked)} />
                <span>{t('Dời các lượt sau cùng số tuần')}{keoSau && <span className="text-dim"> · {luotSau.map((l) => `MT${l.no} ${chuTuan(l.tu, 0)} → ${chuTuan(l.tu, soTuan)}`).join(', ')}</span>}</span>
              </label>
            )}
          </div>
        )}
        <div className={nhomChung.length > 0 ? 'border-t pt-2' : ''} style={{ borderColor: 'var(--line)' }}>
          <span className="text-[13px] font-semibold text-dim">{t('Từng môn')}</span>
          {ky.map((k) => (
            <DongKyNangHop key={k} k={k} o={kn[k]} moi={moi} loai={loai} d={rows[k]} ct={ct} homNay={ngayNghiepVu} lichSu={lichSu}
              muc={menuCua(k)} riengTuan={!!rieng[k]} noiBat={k === kyNangDau} khaiGiang={khaiGiang} tongTuan={tongTuan} coSua={daSua || doiGhi}
              onTuan={(t) => datTuanDong(k, t)} onMuc={(muc, nut) => chonMuc(k, muc, nut)} goc={homNay} busy={busy} />
          ))}
        </div>
        {!moi && coDoi && (
          <Truong nhan={t('Lý do')} tuyChon>
            <input className="field w-full" maxLength={500} value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder={t('Ví dụ: trùng lịch phòng')} />
          </Truong>
        )}
        {attemptId !== null && (
          <LichSuGap so={lichSuLuot ? lichSuLuot.length || null : null} onMo={moLichSu}>
            {lichSuLuot ? <DongThoiGianLuot history={[]} scoreHistory={[]} dong={lichSuLuot} gioiHan={5} /> : <p className="ls-rong">{t('Đang tải…')}</p>}
          </LichSuGap>
        )}
        {/* C21 (mockup 4): ghi chú lịch thi — chỉ là ghi chú, không dời lịch; lưu cùng nút Lưu. */}
        {ghiChu !== undefined && <div className="border-t pt-2" style={{ borderColor: 'var(--line)' }}>
          <label className="block">
            <span className="text-[12px] font-bold text-slate-400">{t('Ghi chú lịch Test')}</span>
            <input className="field mt-1 w-full" maxLength={GHI_CHU_TOI_DA} value={ghi} onChange={(e) => setGhi(e.target.value)} placeholder={t('Thêm ghi chú…')} />
          </label>
          {ghiChu && <div className="mt-1 text-[12px] text-slate-500">{chuTacGia(ghiChu)}</div>}
        </div>}
        {coDongDuoi && (
          <div className="space-y-1.5" role="status">
            {cauChan && <div className="text-xs leading-relaxed text-bad">{cauChan}</div>}
            {cauCanhBao && <div className="text-xs leading-relaxed text-soon">{cauCanhBao}</div>}
            {(quaTuan || khoaDotNay) && (
              <div className="flex flex-wrap gap-1.5">
                {quaTuan && <Nhan tone="soon" title={CAU_TUAN_DA_QUA}>{t('Tuần đã qua')}</Nhan>}
                {khoaDotNay && <Nhan tone="soon" title={khoaDotNay}>{t('Khoá đổi lịch T6 – CN')}</Nhan>}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="shrink-0 border-t px-3 py-2" style={{ borderColor: 'var(--line)' }}>
        {/* GD-11b (mockup ⑦ B2): MỘT chân "Đóng · Lưu" — "Nhật ký" thành khối Lịch sử trong thân hộp, "Mở hồ sơ MT ›" gộp vào tên lượt ở đầu hộp. */}
        <div className="flex items-center gap-2">
          <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={daSua || doiGhi ? huyDoi : onClose} disabled={busy}>{daSua || doiGhi ? t('Huỷ thay đổi') : t('Đóng')}</button>
          <span className="flex-1" />
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => { if (canhBao.length) setForce(true); void luu(); }} disabled={!luuDuoc}>
            {busy ? t('Đang lưu…') : nutLuu}
          </button>
        </div>
      </div>
      {thaoTac && attemptId !== null && (
        <HopThaoTacMt key={`${thaoTac.t}:${thaoTac.k}`} thaoTac={thaoTac.t} attemptId={attemptId} skill={thaoTac.k} ct={ct} laThuong={loai === 'thuong'}
          quanLy row={{ periodId: kn[thaoTac.k]?.periodId ?? null, weekStart: kn[thaoTac.k]?.tuan ?? null, vangRa: kn[thaoTac.k]?.vangRa, sit: kn[thaoTac.k]?.sit, diemLucMo: diemLucMoLich(loai, thaoTac.k, kn[thaoTac.k]) }}
          trongHop neo={thaoTac.neo} hocVien={tieuDe}
          onClose={() => setThaoTac(null)} onDone={() => { onSaved(); onClose(); }} />
      )}
      {hoiDong && <HopBoChu viec={tieuDe} nut={t('Bỏ chữ, đóng')} onO={() => setHoiDong(false)} onBo={onClose} />}
    </div>,
    document.body,
  );
}

function DongKyNangHop({ k, o, moi, loai, d, noiBat, khaiGiang, tongTuan, onTuan, onMuc, goc, homNay, ct = null, muc: muc0, riengTuan, lichSu, busy, coSua }: {
  /** Hộp còn thay đổi chưa lưu: Vắng / Dời hạn chấm / Huỷ điểm lưu NGAY rồi đóng hộp — chặn để không mất phần đang sửa (như Xoá lịch). */
  coSua: boolean;
  /** MT lịch sử: chip "chờ chấm" tím như mọi "chờ" (C2); tooltip không hạn. */
  lichSu: boolean;
  ct?: string | null; muc: ReturnType<typeof menuHopKyNang>; onMuc: (m: MucHop, nut?: HTMLElement) => void;
  /** Đã bấm Dời → bộ chọn tuần ngay trên dòng. */
  riengTuan: boolean;
  k: KyNangKH; o?: OKyNang; moi: boolean; loai: 'ft' | 'thuong'; d: Dong; noiBat: boolean; homNay: string | null; busy: boolean;
  khaiGiang?: string | null; tongTuan?: number | null; onTuan: (t: Tuan) => void; goc: string | null;
}) {
  /* Lớp thường luôn đủ bộ môn — không có "Xoá" môn (Q3). Đợt 35d: Admin xoá được như Head; người khác thấy nút mờ "Chỉ Head, Admin" (máy chủ 403). */
  const bo = !d.tick;
  const nhanTuan = loai === 'thuong' && d.weekStart ? nhanTuanKhoa(d.weekStart, khaiGiang ?? null, tongTuan ?? null) : null;
  const coDiem = !moi && o?.khoa === 'đã có điểm';
  /* Tuần đã đổi (chưa lưu) thì trạng thái cũ (vắng, trễ chấm …) không còn đúng — chỉ hiện chip tuần mới. */
  const daDoiTuan = !moi && d.periodId !== (o?.periodId ?? null);
  const chip = !moi && o && !daDoiTuan && homNay ? chipDongKyNang(o, homNay, ct, lichSu) : null;
  const chuTuan = (iso: string) => tuanNamChu(iso);   // C20: hộp lịch luôn kèm năm
  const ten = tenMon(ct, k);
  const muc = muc0.map((m) => (coSua && m.duoc && (m.muc === 'bao-vang' || m.muc === 'doi-han' || m.muc === 'huy-diem')
    ? { ...m, duoc: false, viSao: t('Lưu hoặc huỷ thay đổi trước') } : m));
  /* N38 (U05): ba nút trên dòng; ⋯ giữ Dời hạn chấm · Huỷ điểm · Nhật ký. Nút mờ vẫn nhận focus + tooltip vì sao (aria-disabled).
     Chủ SP 06/11: môn đã xoá (hoặc vừa bấm Xoá, chưa lưu) — nút thứ ba đổi chữ "Khôi phục" (bấm lại = thôi xoá). */
  const nut = muc.filter((m) => NUT_HOP.includes(m.muc) && (m.muc !== 'bo-ky-nang' || loai === 'ft'));
  /* GD-11b (mockup ⑦ B2): ⋯ môn = Dời hạn chấm · Huỷ điểm — "Nhật ký" bỏ (lịch sử ở khối "Lịch sử · n" của hộp, [XM-3]). */
  const muc3 = muc.filter((m) => !NUT_HOP.includes(m.muc) && m.muc !== 'nhat-ky');
  const dangBat = (m: MucHop) => m === 'doi-tuan' && riengTuan;
  const chuNut = (m: MucHop) => (m === 'bo-ky-nang' && bo ? t('Khôi phục') : CHU_MUC_HOP[m]);
  return (
    <div className={`grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 border-t py-1.5 first:border-t-0 max-sm:grid-cols-[44px_minmax(0,1fr)] ${noiBat ? 'rounded bg-white/5' : ''}`} style={{ borderColor: 'var(--line)' }}>
      <div className="break-words text-[14px] text-slate-100">
        <b title={ten}>{tenMonNgan(ct, k)}</b>
        {loai === 'ft' && k === 'writing' && <span className="ml-1 inline-flex align-middle"><NutLuat label="Writing">{t('W = chấm cả W1 và W2')}</NutLuat></span>}
      </div>
      <div className="min-w-0 text-xs">
        {bo ? (
          <span className="text-slate-500">{t('Đã xoá')}</span>
        ) : riengTuan ? (
          /* Rà #212 (T4/T20): hộp chỉ mở cho Quản lý / Quản trị (PLAN_WEEK) — chọn được cả tuần đã qua, máy chủ đã cho. */
          <TuanNho nam d={d} goc={goc} onTuan={onTuan} nhanKhoa={nhanTuan} />
        ) : coDiem && (d.weekStart ?? o?.tuan) ? (
          <span className="text-slate-400">{chuTuan((d.weekStart ?? o!.tuan)!)} · <b className="tabular-nums text-slate-100">{o.diem ?? t('có điểm')}</b></span>
        ) : (
          <span className="flex flex-wrap items-center gap-1">
            {d.weekStart && <Nhan tone="doing">{chuTuan(d.weekStart)}</Nhan>}
            {chip && !(chip.chu === t('chưa xếp') && d.weekStart) && <Nhan tone={chip.tone}>{chip.chu}</Nhan>}
            {!d.weekStart && !chip && <span className="text-slate-500">{t('chưa xếp')}</span>}
            {/* Đợt 26 (N410): đang ở tuần thi bù — nói tuần đã vắng, như ô Nhập điểm. */}
            {o?.doiTu && !daDoiTuan && <span className="basis-full pl-[22px] text-dim">{chuDoiVang(o.doiTu, homNay)}</span>}
          </span>
        )}
      </div>
      <div className="flex items-center justify-end gap-1.5 max-sm:col-span-2">
        {nut.map((m) => (
          /* GD-11b (mockup ⑦ B2): nút mờ nói lý do TẠI NÚT — bong nhỏ nổi trên nút khi rê / focus / chạm (không làm hàng cao thêm, đọc được ở 375). */
          <span key={m.muc} className="bong-nut">
            <button type="button" aria-disabled={!m.duoc || busy || undefined} aria-pressed={m.muc === 'doi-tuan' ? dangBat(m.muc) : undefined}
              aria-label={`${chuNut(m.muc)} · ${ten}`} aria-describedby={!m.duoc && m.viSao ? `ly-do-${k}-${m.muc}` : undefined}
              className={`btn btn-sm min-h-[44px] sm:min-h-0 ${!m.duoc ? 'cursor-not-allowed opacity-50' : ''} ${dangBat(m.muc) ? 'border-[color:var(--accent)] text-[color:var(--accent)]' : ''}`}
              onClick={(e) => { if (m.duoc && !busy) onMuc(m.muc, e.currentTarget); }}>{chuNut(m.muc)}</button>
            {!m.duoc && m.viSao && <span id={`ly-do-${k}-${m.muc}`} role="tooltip" className="bong-nut-chu">{m.viSao}</span>}
          </span>
        ))}
        <MenuDong luonHien lopNut={`${NUT_BA_CHAM_DAU} h-7 w-9 max-sm:h-11 max-sm:w-11`} nhan={t('Thao tác khác · {skillLabel}', { skillLabel: ten })} muc={muc3.map((m) => ({
          key: m.muc, nhan: CHU_MUC_HOP[m.muc], nguyHiem: m.muc === 'huy-diem', tat: !m.duoc, title: m.viSao ?? undefined, onChon: () => onMuc(m.muc),
        }))} />
      </div>
    </div>
  );
}
