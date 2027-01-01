import { Suspense, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { toastDaHuyQd } from '../../lib/huyQuyetDinh.ts';
import { useToast } from '../../ui/Toast.tsx';
import { useKhoaGiay } from '../../ui/khoaGiay.ts';
import { useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { ErrorState, NhanTrangThai, NutChon } from '../../ui/ui.tsx';
import { ChipHan, DauQuaHan } from '../../ui/Nhan.tsx';
import { NguoiAnh } from '../../ui/AnhNguoi.tsx';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { NguoiGiu, ThePhu } from '../congViec/DanhSachViec.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { KhoiDuyetYThuc } from '../yThuc/KhoiDuyetYThuc.tsx';
import { KhoiTuyen } from '../yThuc/KhoiTuyen.tsx';
import type { Tuyen } from '../yThuc/kieu.ts';
import { useApi } from '../../lib/useApi.ts';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';
import { KhungYeuCau, loiKetQua } from './KhungYeuCau.tsx';
import { PhanYeuCau, phanCon, phanYc, type OPhan, type PhanYc } from './PhanYeuCau.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { OKhac } from '../../ui/OKhac.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useSession } from '../../lib/session.tsx';
import {
  CASE_DISMISS_REASONS, CHU_TOI_THIEU, CASE_DISMISS_REASON_LABEL, LOAI_NGUOI_XIN_SUA, mucHan, tenTheYc, kiemGhiRoKhac, nhanThe, reasonNeedsText,
  type TheYeuCauDto, type TruongDeXuat, type ViecSinh,
  kyThiCuaChuongTrinh, laDaXuLy, loiLyDoTuChoi,
} from '@shared/domain/index.ts';
import { lazyTai } from '../../lib/taiLaiManh.ts';
import { dich, t } from '@shared/i18n/index.ts';

/* TAI-NHANH-0611: hai panel chỉ mở khi bấm — Tổng quan (thẻ Chờ duyệt) không kéo Chuyển lớp + Tạo lớp vào lần tải đầu. */
const ChuyenLopPanel = lazyTai(() => import('../students/ChuyenLopPanel.tsx').then((m) => ({ default: m.ChuyenLopPanel })));
const DeXuatSuaPanel = lazyTai(() => import('./DeXuatSuaPanel.tsx').then((m) => ({ default: m.DeXuatSuaPanel })));

/** Một tên cho đường mở Case (Đợt 71c, K7-L19): theo nơi đường dẫn tới, không theo thẻ còn mã Case hay không. */
const nhanMoYc = (mo: string): string => (new URLSearchParams(mo.split('?')[1]).has('case') ? t('Hồ sơ Case ›') : t('Mở ›'));

/** 42c: dòng phụ dưới tên thẻ: chip SOS · lớp · kỹ năng, bài Test · đường tới Case / hồ sơ. Dùng chung cột phải và `PanelDuyet`. */
export const dongPhuYc = (yc: TheYeuCauDto): ReactNode[] => [
  yc.sos && <ChipSos muc={yc.sos.muc} kyNang={yc.sos.kyNang} tam={yc.sos.tam} dot={yc.diemHv?.luot} ten={yc.hocVien} />,
  yc.lop, ...tenTheYc(yc).slice(1).map((x) => dich(x)),
  yc.mo && <Link to={yc.mo} className="link">{nhanMoYc(yc.mo)}</Link>,
].filter(Boolean);

/**
 * MỘT THẺ YÊU CẦU (PR-DUYET; 42c, N495 ⑪: thân mọi dạng là `KhungYeuCau`). Ba dạng:
 *  · `cot` / `panel`: cột phải của trang Duyệt, panel duyệt ở tab Ý thức của lớp. Đầu thẻ là khối `.kgv`: Duyệt, Từ chối | Người gửi | Hạn; ô lý do mở ngay dưới nút.
 *  · `dong`: phần mở dưới một dòng (panel Tổng quan, màn hẹp, Đã xử lý, Yêu cầu của tôi). Nút quyết do DÒNG giữ.
 *  · `gon`: Ngăn Case, hồ sơ HV, trang lượt thi. Một dòng tóm tắt, "Xem thêm" mới ra khung.
 *
 * Từ chối / Trả lời / ghi chú khi Duyệt mở ô NGAY TRONG THẺ; Esc đóng và trả focus về nút, Enter gửi.
 * Thẻ đã bị người khác xử lý → máy chủ trả 400 → báo và làm mới danh sách.
 * OV-7a: NGƯỜI GỬI thẻ còn chờ (loại `LOAI_NGUOI_XIN_SUA`) có `Sửa…` (Đề xuất sửa / chuyển lớp mở lại đúng panel cũ điền sẵn; Không cần theo dõi,
 * Ý thức sửa ngay trong thẻ) và `Rút` (thẻ đóng, không chuông). Quản lý sửa được câu trả lời Xin ý kiến (`Sửa trả lời…`).
 */
type O = { loai: 'tu-choi' | 'tra-loi' | 'ghi-chu' | 'tuan' | 'sua' | 'sua-tra-loi' | 'rut' } | null;

export function TheYeuCau({ yc, onXong, gon, laNguoiXin, onThemPa, panel, cot, khoa, moSan, dong, lenh, onO, onDoiCho, boKetQua }: {
  yc: TheYeuCauDto;
  /** Sau khi thẻ đã được quyết (hoặc phát hiện đã bị người khác xử lý) — nơi gọi làm mới danh sách. `chu` = câu kết quả (chỉ khi chính người dùng vừa quyết).
   *  `huy` = máy chủ báo quyết định vừa rồi còn Huỷ được (Q-RL2c: cờ `coTheHuy` trả về sau Duyệt / Từ chối). */
  onXong: (id: number, chu?: string, huy?: boolean, soLichSu?: number) => void;
  /** Bản gọn (Ngăn Case): không lặp học viên/lớp, không nút Mở. */
  gon?: boolean;
  /** Yêu cầu của tôi: không có nút quyết định. */
  laNguoiXin?: boolean;
  /** Xin ý kiến: "+ Thêm PA cho em" mở Thêm PA của Ngăn Case. */
  onThemPa?: (caseId: number) => void;
  /** Trong `PanelDuyet`: tên thẻ ở đầu panel, thẻ chỉ vẽ khối nút · Người gửi · Hạn và khung. */
  panel?: boolean;
  /** Cột phải của trang Duyệt: như `panel`, tự vẽ tên thẻ. */
  cot?: boolean;
  /** Vừa mở thay thẻ kia: khoá nút quyết một nhịp, bấm đúp không duyệt luôn thẻ này. */
  khoa?: boolean;
  /** V8-CV: mở panel từ nút của dòng — Duyệt… (bước chọn tuần / ghi chú / lệnh chuyển lớp), Từ chối…, Trả lời… mở sẵn ô tương ứng. */
  moSan?: 'duyet' | 'tu-choi' | 'tra-loi';
  /** CHO-DUYET-TAI-CHO (v24 H1): PHẦN MỞ Ở DÒNG của tab Chờ bạn duyệt — chỉ vẽ khung + ô lý do + việc phụ; nút Từ chối / Duyệt do DÒNG giữ,
   *  gửi lệnh qua `lenh` (`n` tăng mỗi lần bấm). */
  dong?: boolean;
  lenh?: { loai: 'duyet' | 'tu-choi' | 'tra-loi'; n: number };
  /** Ô lý do / trả lời hay panel con (Xem phiếu, Sửa…) đang mở — dòng khoá nút và không gập, trang Duyệt giữ nguyên thẻ. */
  onO?: (dang: boolean, /** Đợt 71c (K7-L08): có chữ chưa gửi (hoặc panel con đang mở): nơi gọi chỉ hỏi "Bỏ chữ?" khi có. */ coChu: boolean) => void;
  /** 42c: thẻ vừa rời danh sách chờ (đã quyết, đã rút, người khác xử lý) hoặc vừa về lại (huỷ quyết định): trang Duyệt mở thẻ kế / mở lại đúng thẻ. */
  onDoiCho?: (id: number, ve: boolean) => void;
  /** v26: Yêu cầu của tôi đã hiện phản hồi ở dòng phụ — phần mở không lặp lại hàng "Kết quả". */
  boKetQua?: boolean;
}) {
  const toast = useToast(), moVuaSinh = useViecVuaSinh();
  const { homNay, ngan } = useNgayNghiepVu();
  const ngayHan = useNgayHan();
  const uid = useId();
  const [o, setO] = useState<O>(null);
  const [chu, setChu] = useState('');
  const [chuGiu, setChuGiu] = useState<{ loai: NonNullable<O>['loai']; chu: string } | null>(null);   // Đợt 71c (K7-L09): Esc đóng ô mà giữ chữ, bấm lại cùng nút thì thấy
  /* 6c (lỗi 5): ô Từ chối / Trả lời / Sửa… đang gõ dở → panel chứa thẻ (Tổng quan "Chờ bạn duyệt") hỏi trước khi đóng. */
  const [oPhan, setOPhan] = useState<OPhan>(null);   // Đợt 62b: ô lý do từ chối của một phần
  const [phanGiu, setPhanGiu] = useState<Readonly<Record<string, string>>>({});   // Đợt 71c: Esc ở ô của một phần cũng giữ chữ
  const datPhan = (n: OPhan, giu = false) => {
    const ma = (n ?? oPhan)?.ma;
    if (ma) setPhanGiu(({ [ma]: _bo, ...con }) => (!n && giu && oPhan?.chu.trim() ? { ...con, [ma]: oPhan.chu } : con));
    setOPhan(n);
  };
  const chuGoc = (loai: NonNullable<O>['loai']): string => (loai !== 'sua' ? loai === 'sua-tra-loi' ? yc.traLoi ?? '' : ''
    : yc.loai === 'khong_theo_doi' ? (typeof yc.duLieu?.reasonText === 'string' ? yc.duLieu.reasonText : '') : yc.lyDo ?? '').trim();
  const coChu = (!!o && chu.trim() !== chuGoc(o.loai)) || !!chuGiu || !!oPhan?.chu.trim() || Object.keys(phanGiu).length > 0;
  useBaoDangSua(coChu);
  const [tuan, setTuan] = useState<string>(typeof yc.duLieu?.tuanDeNghi === 'string' ? (yc.duLieu.tuanDeNghi as string) : '');
  const [daBam, setDaBam] = useState(false);
  const [loiMay, setLoiMay] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /* YT-BAO-PH: thẻ Thu hồi Ý thức — ô "Nhờ TVV báo lại PH" (mặc định bật; máy chủ cũng mặc định bật khi Duyệt nhanh ở dòng). */
  const [baoLai, setBaoLai] = useState(true);
  const giaoBaoLai = yc.loai === 'thu_hoi_y_thuc' && yc.trangThai === 'cho' && yc.duLieu?.daBaoPh === true && baoLai;
  const conKhoa = useKhoaGiay(giaoBaoLai);
  const [moHet, setMoHet] = useState(yc.loai === 'ket_thuc_pa' || yc.loai === 'ket_thuc_case');   // trong Case: Head đọc đủ lý do trước khi bấm
  /* PR-CT: Duyệt thẻ Đề xuất chuyển lớp = mở panel ra lệnh điền sẵn (Quản lý sửa lớp, tuần rồi `Duyệt và quyết định`). */
  const [moChuyenLop, setMoChuyenLop] = useState(false);
  const nutMo = useRef<HTMLButtonElement | null>(null);
  const nutChu = useRef<string | null>(null);
  const oNhap = useRef<HTMLTextAreaElement | null>(null);
  const cho = yc.trangThai === 'cho';
  const coNut = cho && !laNguoiXin;
  /* Q-D: QL tự gửi thì tự duyệt được — nói trước khi bấm (nhật ký ghi "tự duyệt", Quản trị được báo). */
  const { session } = useSession();
  const tuDuyetDuoc = coNut && yc.kieuNut === 'duyet-tu-choi' && yc.nguoiXinId != null && yc.nguoiXinId === session?.user?.id;
  /* OV-7a: người gửi Sửa / Rút thẻ còn chờ; Quản lý sửa câu trả lời đã gửi. Máy chủ kiểm lại quyền. */
  const nguoiGuiSua = cho && yc.nguoiXinId != null && yc.nguoiXinId === session?.user?.id && LOAI_NGUOI_XIN_SUA.includes(yc.loai);
  /* N37: thẻ xin xoá Case / PA — người gửi chỉ Rút (lý do tuỳ chọn, không có gì để sửa). */
  const chiRut = cho && yc.nguoiXinId != null && yc.nguoiXinId === session?.user?.id && (yc.loai === 'xin_xoa' || yc.loai === 'sua_khai_bac' || yc.loai === 'bo_buoc_sos' || yc.loai === 'ket_thuc_pa' || yc.loai === 'ket_thuc_case' || yc.loai === 'de_xuat_pa');   // C-3 (bảng kê 25/11): thẻ Sửa cấp bậc (N70) — người gửi Rút ngay trên thẻ (máy chủ khiRut đã cho); không vào LOAI_NGUOI_XIN_SUA vì không có khiSua
  const suaTraLoiDuoc = !!yc.suaTraLoiDuoc && !laNguoiXin;
  const [moPanelSua, setMoPanelSua] = useState(false);
  const [lyDoKtd, setLyDoKtd] = useState<string>('');

  useEffect(() => {
    if (!o || o.loai === 'tuan' || o.loai === 'rut') return;
    oNhap.current?.focus();
  }, [o]);   // eslint-disable-line react-hooks/exhaustive-deps

  const datLaiO = (loai: NonNullable<O>['loai'], chuDau = '') => { setO({ loai }); setChu(chuGiu?.loai === loai ? chuGiu.chu : chuDau); setChuGiu(null); setDaBam(false); setLoiMay(null); };
  const moO = (loai: NonNullable<O>['loai'], nut: HTMLButtonElement | null, chuDau = '') => {
    nutMo.current = nut; nutChu.current = nut?.textContent ?? nutChu.current; datLaiO(loai, chuDau);
  };
  /* OV-7a: Sửa… — Đề xuất sửa / chuyển lớp mở lại đúng panel cũ; Không cần theo dõi / Ý thức sửa ngay trong thẻ (điền sẵn). */
  const moSua = (nut: HTMLButtonElement) => {
    if (yc.loai === 'sua_thong_tin' || yc.loai === 'de_xuat_chuyen_lop') return setMoPanelSua(true);
    if (yc.loai === 'khong_theo_doi') {
      setLyDoKtd(typeof yc.duLieu?.reasonCode === 'string' ? yc.duLieu.reasonCode : '');
      return moO('sua', nut, typeof yc.duLieu?.reasonText === 'string' ? yc.duLieu.reasonText : '');
    }
    moO('sua', nut, yc.lyDo ?? '');
  };
  const rut = (nut: HTMLButtonElement) => {
    /* Rút đề xuất Ý thức xoá cả tệp bằng chứng — hỏi một dòng; loại khác rút ngay (gửi lại được). */
    if (yc.loai === 'y_thuc') return moO('rut', nut);
    void gui(`/yeu-cau/${yc.id}/rut`, {}, t('Đã rút — Head không còn thấy yêu cầu này'));
  };
  /* Đóng ô: nút gốc vẫn trong DOM (chỉ mờ khi ô mở) — đợi React bỏ `disabled` rồi mới trả focus. Nút gốc đã mất (thẻ đổi trạng thái / gỡ khỏi
     danh sách sau khi gửi) → nút đầu của thẻ này, hết thẻ thì nút đầu của thẻ còn lại trên trang: focus không rơi về <body> (TAB-A11Y). */
  const traFocus = () => setTimeout(() => {
    const nut = nutMo.current;
    if (nut?.isConnected && !nut.disabled) return nut.focus();
    /* Nút quyết của dòng nằm ngoài thẻ → tìm lại đúng nút theo chữ, không có thì nút đầu. */
    const nut2 = Array.from(document.querySelector(dong ? `[data-yc-nut="${yc.id}"]` : `[data-the-id="${yc.id}"]`)?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? []);
    (nut2.find((x) => x.textContent === nutChu.current) ?? nut2[0]
      ?? document.querySelector<HTMLElement>('[data-the-id] button:not(:disabled)'))?.focus();
  }, 0);
  const dongO = (giu = false) => { setChuGiu(giu && o && chu.trim() !== chuGoc(o.loai) ? { loai: o.loai, chu } : null); setO(null); setLoiMay(null); traFocus(); };

  const gui = async (duongDan: string, than: Record<string, unknown>, xongChu: string, /** Sửa đề xuất (PUT): nội dung trước khi sửa, để Hoàn tác. */ cu?: Record<string, unknown>, phan?: PhanYc) => {
    if (busy) return;
    setBusy(true); setLoiMay(null);
    try {
      type Kq = { /** Đợt 62b: số phần còn chờ sau khi quyết một phần. */ con?: number; coTheHuy?: boolean; coTheHoanTac?: boolean; soLichSu?: number; viecSinh?: ViecSinh[] };
      const kq = cu ? await api.put<Kq>(duongDan, than) : await api.post<Kq>(duongDan, than);
      invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/cases'); invalidate('/tong-quan');
      /* UI-CON-LAI k3: quyết định CỦA CHÍNH MÌNH vừa bấm → Hoàn tác 5 s (đường "Huỷ quyết định" sẵn có — máy chủ kiểm lại quyền + trong ngày).
         Q-RL2c: theo cờ `coTheHuy` máy chủ trả về sau Duyệt / Từ chối (không danh sách loại cứng ở web). Sau 5 s: "Huỷ quyết định" ở Đã xử lý. */
      const huyDuoc = !!kq?.coTheHuy && /\/(duyet|tu-choi|tra-loi|phan)$/.test(duongDan);
      /* Rà Hoàn tác 25/11: Rút → Hoàn tác ngắn theo cờ `coTheHoanTac` của máy chủ (thẻ về Chờ duyệt như trước). */
      /* 43c: duyệt mà có việc giao đi → khung việc đó thay tin; danh sách ở dưới vẫn sang thẻ kế như trước. */
      if (moVuaSinh(kq?.viecSinh, { chu: xongChu, hoan: huyDuoc ? huy : undefined, tai: true, dong: true })) { /* khung thay tin */ }
      else if (phan && kq?.con) toast.hoanTac(xongChu, () => { void hoanPhan(phan); }, { key: `yc-${yc.id}-${phan.ma}` });
      else if (huyDuoc) toast.hoanTac(xongChu, () => { void huy(); }, { key: `yc-${yc.id}` });
      else if (kq?.coTheHoanTac && /\/rut$/.test(duongDan)) toast.hoanTac(xongChu, () => { void boRut(); }, { key: `yc-rut-${yc.id}` });
      else if (cu) toast.hoanTac(xongChu, () => { void veCu(duongDan, cu); }, { key: `yc-sua-${yc.id}` });
      else toast.push('ok', xongChu);
      setO(null); setOPhan(null); setChuGiu(null);
      setPhanGiu(({ [phan?.ma ?? '']: _bo, ...con }) => (phan ? con : {}));
      if (o) traFocus();
      if (phan && kq?.con) return onXong(yc.id);   // thẻ còn phần chờ: ở lại, chỉ tải lại
      if (/\/(duyet|tu-choi|tra-loi|rut|phan)$/.test(duongDan)) onDoiCho?.(yc.id, false);
      onXong(yc.id, xongChu, huyDuoc, kq?.soLichSu);
    } catch (e: any) {
      /* Người khác đã xử lý / thẻ tự đóng: nói rõ rồi làm mới — không để người dùng bấm lại vào một thẻ đã chết. */
      /* Chủ SP 07/11 (mục 7): báo trung tính, không đỏ — thẻ chết đã được máy chủ đóng (`dongNeuChet`). */
      if (laDaXuLy(e)) { toast.push('info', e.message); setO(null); setOPhan(null); setChuGiu(null); setPhanGiu({}); onDoiCho?.(yc.id, false); onXong(yc.id); return; }   // PR-05 (B1-16): câu máy chủ ghi ai đã quyết, quyết gì, lúc nào
      /* Lỗi mạng (không phải câu của máy chủ): nói bằng tiếng Việt, chữ đang gõ giữ nguyên để bấm lại. */
      setLoiMay(e instanceof ApiError ? e.message : t('Mất kết nối, chưa lưu gì. Kiểm tra mạng rồi bấm lại — chữ bạn gõ vẫn còn.'));
    } finally { setBusy(false); }
  };

  const canGhiChu = !!yc.duLieu?.canGhiChu;
  /* Đầu thẻ có khối nút: chọn tuần ngay ở ô Đề nghị của khung nên Duyệt là quyết luôn. */
  const coDau = !!panel || !!cot;
  const guiTuan = () => void gui(`/yeu-cau/${yc.id}/duyet`, { duLieu: tuan ? { tuan } : undefined }, t('Đã duyệt: {tieuDe}', { tieuDe: yc.tieuDe }));
  const duyet = (nut: HTMLButtonElement | null) => {
    if (yc.duLieu?.moPanelChuyenLop) return setMoChuyenLop(true);
    if (yc.loai === 'lich_thi') { if (coDau) return guiTuan(); return moO('tuan', nut); }
    if (canGhiChu) return moO('ghi-chu', nut);
    void gui(`/yeu-cau/${yc.id}/duyet`, yc.loai === 'thu_hoi_y_thuc' && yc.duLieu?.daBaoPh === true ? { duLieu: { baoLai } } : {}, t('Đã duyệt: {tieuDe}', { tieuDe: yc.tieuDe }));
  };
  const daMoSan = useRef(false);
  useEffect(() => {
    if (!moSan || daMoSan.current || !cho) return;
    daMoSan.current = true;
    if (moSan === 'tu-choi' || moSan === 'tra-loi') setO({ loai: moSan });
    else if (yc.duLieu?.moPanelChuyenLop) setMoChuyenLop(true);
    else if (yc.loai === 'lich_thi') { if (!coDau) setO({ loai: 'tuan' }); }
    else if (canGhiChu) setO({ loai: 'ghi-chu' });
  }, [moSan]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* v24 H1: nút của DÒNG (Từ chối / Duyệt / Trả lời) gửi lệnh xuống — cùng đường với nút ở đầu thẻ. */
  useEffect(() => {
    if (!lenh || !cho) return;
    nutChu.current = lenh.loai === 'tu-choi' ? t('Từ chối') : lenh.loai === 'tra-loi' ? t('Trả lời') : t('Duyệt');
    if (lenh.loai === 'duyet') return duyet(null);
    datLaiO(lenh.loai);
  }, [lenh?.n]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onO?.(!!o || !!oPhan || moChuyenLop || moPanelSua, coChu || moChuyenLop || moPanelSua); }, [o, !!oPhan, moChuyenLop, moPanelSua, coChu]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onO?.(false, false), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const guiO = () => {
    setDaBam(true);
    if (!o) return;
    if (o.loai === 'tuan') return guiTuan();
    if (o.loai === 'rut') return void gui(`/yeu-cau/${yc.id}/rut`, {}, t('Đã rút đề xuất'));
    if (o.loai === 'sua' && yc.loai === 'khong_theo_doi') {
      if (!lyDoKtd || (reasonNeedsText(lyDoKtd) && kiemGhiRoKhac(chu))) return;
      return void gui(`/yeu-cau/${yc.id}`, { reasonCode: lyDoKtd, reasonText: reasonNeedsText(lyDoKtd) ? chu.trim() : undefined }, t('Đã lưu'), { reasonCode: yc.duLieu?.reasonCode, reasonText: yc.duLieu?.reasonText ?? undefined });
    }
    if (loiO(o)) return;   // K7-L16: thiếu chữ thì báo tại ô, không gửi lên
    if (o.loai === 'sua') return void gui(`/yeu-cau/${yc.id}`, { note: chu.trim() }, t('Đã lưu'), { note: chuGoc('sua') });
    if (o.loai === 'sua-tra-loi') return void gui(`/yeu-cau/${yc.id}/sua-tra-loi`, { traLoi: chu.trim() }, t('Đã sửa câu trả lời — giáo viên được báo'));
    if (o.loai === 'tu-choi') return void gui(`/yeu-cau/${yc.id}/tu-choi`, { lyDo: chu.trim() }, t('Đã từ chối — người gửi nhận lý do'));
    if (o.loai === 'tra-loi') return void gui(`/yeu-cau/${yc.id}/tra-loi`, { traLoi: chu.trim() }, t('Đã trả lời — giáo viên nhận câu trả lời'));
    void gui(`/yeu-cau/${yc.id}/duyet`, { ghiChu: chu.trim() }, t('Đã duyệt: {tieuDe}', { tieuDe: yc.tieuDe }));
  };
  const phim = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dongO(true); }
    if (e.key === 'Enter' && !e.shiftKey && o?.loai !== 'tuan' && (e.target as HTMLElement).tagName !== 'BUTTON') { e.preventDefault(); guiO(); }
  };
  /* PR-LUI-a2: Huỷ quyết định bấm nhầm (Đề xuất PA quyết hôm nay, PA chưa ghi kết quả) — thẻ về Chờ duyệt, PA về như lúc gửi. */
  /* Gọi từ nút ở thẻ hoặc từ toast Hoàn tác (thẻ có thể đã rời danh sách) — lỗi thì báo ở thẻ và qua toast. */
  async function huy() {
    setBusy(true); setLoiMay(null);
    try {
      await api.post(`/yeu-cau/${yc.id}/huy-quyet-dinh`);
      invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/cases'); invalidate('/tong-quan');
      toastDaHuyQd(toast, yc.id, () => onXong(yc.id));
      onDoiCho?.(yc.id, true);
      onXong(yc.id);
      return true;
    } catch (e: any) {
      const loi = e instanceof ApiError ? e.message : t('Mất kết nối, chưa huỷ được. Kiểm tra mạng rồi bấm lại.');
      setLoiMay(loi); toast.push('error', loi);
      return false;
    } finally { setBusy(false); }
  }

  /* Đợt 62b: trả một phần đã quyết về chờ (từ dòng của phần đó hoặc từ toast). */
  async function hoanPhan(x: PhanYc) {
    setBusy(true); setLoiMay(null);
    try {
      await api.post(`/yeu-cau/${yc.id}/phan/hoan-tac`, { phan: x.ma });
      invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/cases'); invalidate('/tong-quan');
      toast.push('ok', t('Đã hoàn tác'), { key: `yc-${yc.id}-${x.ma}` });
      onXong(yc.id);
    } catch (e: any) {
      const loi = e instanceof ApiError ? e.message : t('Mất kết nối, chưa hoàn tác được. Kiểm tra mạng rồi bấm lại.');
      setLoiMay(loi); toast.push('error', loi);
    } finally { setBusy(false); }
  }

  /* Rà Hoàn tác 25/11: gọi từ toast sau Rút (thẻ đã rời danh sách) — lỗi báo qua toast. */
  async function boRut() {
    try {
      await api.post(`/yeu-cau/${yc.id}/rut/hoan-tac`);
      invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/cases'); invalidate('/tong-quan');
      toast.push('ok', t('Đã hoàn tác · yêu cầu về Chờ duyệt'));
    } catch (e: any) {
      toast.push('error', e instanceof ApiError ? e.message : t('Mất kết nối, chưa hoàn tác được. Kiểm tra mạng rồi bấm lại.'));
    }
  }

  /* Đợt 83b: hoàn tác lần sửa đề xuất, ghi lại nội dung trước khi sửa. */
  async function veCu(duongDan: string, cu: Record<string, unknown>) {
    const key = `yc-sua-${yc.id}`;
    try {
      await api.put(duongDan, cu);
      invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/cases'); invalidate('/tong-quan');
      toast.push('ok', t('Đã hoàn tác'), { key });
      onXong(yc.id);
    } catch (e: any) { toast.push('error', e instanceof ApiError ? e.message : t('Mất kết nối, chưa hoàn tác được. Kiểm tra mạng rồi bấm lại.'), { key }); }
  }

  const tt = nhanThe(yc);
  /* LUAT-5: thẻ Thu hồi — ô Sửa là "Lý do" (không tối thiểu ký tự). */
  const thuHoi = yc.loai === 'thu_hoi_y_thuc';
  const nhanO = o?.loai === 'tu-choi' ? (dong || coDau ? t('Lý do từ chối') : t('Lý do từ chối (người gửi sẽ đọc)')) : o?.loai === 'tra-loi' || o?.loai === 'sua-tra-loi' ? t('Câu trả lời cho giáo viên')
    : o?.loai === 'sua' ? (thuHoi ? t('Lý do') : t('Mô tả đề xuất')) : t('Ghi chú việc đã xử lý ở màn gốc');
  const suaKtd = o?.loai === 'sua' && yc.loai === 'khong_theo_doi';
  /* Nút mở thêm một bước (chọn tuần / ghi chú) có dấu "…", như Từ chối… — Duyệt trơn là quyết ngay. */
  const duyetCoBuoc = yc.loai === 'lich_thi' || canGhiChu || !!yc.duLieu?.moPanelChuyenLop;
  const loiChu = !daBam || !o || o.loai === 'tuan' || o.loai === 'rut' ? null : loiO(o);
  function loiO(o: NonNullable<O>): string | null {
    return suaKtd ? (!lyDoKtd ? t('Chọn một lý do') : reasonNeedsText(lyDoKtd) ? kiemGhiRoKhac(chu) : null)
    : o.loai === 'tu-choi' ? loiLyDoTuChoi(chu)   // PR-05 (B1-09): N50 (6) — thay T7 (PR-MTa) "không tối thiểu"
    : !chu.trim() ? t('Chưa điền')
    : o.loai === 'sua' && !thuHoi && chu.trim().length < CHU_TOI_THIEU ? t('Mô tả cần ít nhất {n} ký tự', { n: CHU_TOI_THIEU }) : null;
  }
  const btnO = dong || coDau ? 'btn min-h-[44px] sm:min-h-0' : 'btn btn-sm min-h-[44px] sm:min-h-0';
  const con = phanCon(yc);
  /* N367: duyệt thu hồi kèm việc Báo lại PH → nút chờ 5 giây; bỏ tích thì mở ngay. */
  const nutQuyet = !coNut || yc.kieuNut === 'nhac' ? null : yc.kieuNut === 'duyet-tu-choi' ? <>
    <button type="button" className={`${btnO} btn-primary ${giaoBaoLai ? 'nut-khoa-giay' : ''}`} disabled={busy || khoa || !!o || !!oPhan || conKhoa > 0} title={yc.neuDuyet && !coDau ? t('Nếu duyệt: {neuDuyet}', { neuDuyet: dich(yc.neuDuyet) }) : undefined}
      aria-expanded={o?.loai === 'tuan' || o?.loai === 'ghi-chu'}
      onClick={(e) => duyet(e.currentTarget)}>{busy && !o && con < 2 ? t('Đang lưu…') : giaoBaoLai ? `${t('Thu hồi và giao việc')}${conKhoa > 0 ? ` · ${conKhoa}s` : ''}`
        : con > 1 ? t('Đồng ý cả {n}', { n: con }) : coDau ? (yc.duLieu?.moPanelChuyenLop ? t('Xem phiếu') : t('Duyệt')) : duyetCoBuoc ? t('Duyệt…') : t('Duyệt')}</button>
    <button type="button" className={btnO} disabled={busy || khoa || !!o || !!oPhan} aria-expanded={o?.loai === 'tu-choi'}
      onClick={(e) => moO('tu-choi', e.currentTarget)}>{con > 1 ? t('Từ chối cả {n}', { n: con }) : coDau ? t('Từ chối') : t('Từ chối…')}</button>
  </> : (
    <button type="button" className={`${btnO} btn-primary`} disabled={busy || khoa || !!o} aria-expanded={o?.loai === 'tra-loi'}
      onClick={(e) => moO('tra-loi', e.currentTarget)}>{coDau ? t('Trả lời') : t('Trả lời…')}</button>
  );
  const nutO = o && <>
    <button type="button" className={btnO} onClick={() => dongO()} disabled={busy}>{dong || coDau || o.loai === 'rut' ? t('Huỷ') : o.loai !== 'tuan' && chu.trim() ? t('Huỷ thay đổi') : t('Đóng')}</button>
    <button type="button" className={`${btnO} ${o.loai === 'rut' ? 'btn-danger' : 'btn-primary'}`} onClick={guiO} disabled={busy}>
      {busy ? t('Đang gửi…') : o.loai === 'tu-choi' ? t('Gửi từ chối') : o.loai === 'tra-loi' ? t('Gửi trả lời') : o.loai === 'tuan' ? t('Trả lời đề nghị dời')
        : o.loai === 'rut' ? t('Rút đề xuất') : o.loai === 'sua' || o.loai === 'sua-tra-loi' ? t('Lưu') : t('Duyệt')}
    </button>
  </>;

  /* Nội dung ô đang mở (Từ chối / Trả lời / Sửa… / Rút) — dùng chung thẻ và phần mở ở dòng. */
  const noiO = o && (
    <>
      {o.loai === 'rut' ? (
        /* Rà 25/11 (7b): nêu đúng đối tượng sẽ mất — lần xử lý (ngày gửi) + số tệp bằng chứng. */
        <p className="m-0 text-[13px] text-slate-300">{Number(yc.duLieu?.soTep ?? 0) ? t('Rút đề xuất · mất lần xử lý ngày {ngay} và {n} tệp bằng chứng · vi phạm về chưa xử lý.', { ngay: ngan(yc.taoLuc), n: Number(yc.duLieu?.soTep ?? 0) }) : t('Rút đề xuất · mất lần xử lý ngày {ngay} · vi phạm về chưa xử lý.', { ngay: ngan(yc.taoLuc) })}</p>
      ) : suaKtd ? (
        <div className="space-y-1.5">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Lý do không cần theo dõi')}>
            {CASE_DISMISS_REASONS.map((r) => <NutChon dau={null} key={r} nho chon={lyDoKtd === r} onClick={() => setLyDoKtd(r)}>{CASE_DISMISS_REASON_LABEL[r]}</NutChon>)}
          </div>
          <OKhac hien={reasonNeedsText(lyDoKtd)} value={chu} onChange={setChu} goiY={t('Ví dụ: HV ốm cả tuần Test')} loi={daBam ? loiChu : null} />
          {daBam && !lyDoKtd && <p className="m-0 text-[12px] text-late">{loiChu}</p>}
        </div>
      ) : o.loai === 'tuan' ? (
        <div>
          <label className="mb-1 block text-[12px] text-slate-400" htmlFor={`${uid}-tuan`}>{t('Tuần Test mới')}</label>
          <ONgay id={`${uid}-tuan`} kieu="tuan" value={tuan || null} onChange={setTuan} toiThieu={homNay} ariaLabel={t('Tuần Test mới')} />
        </div>
      ) : (
        <div>
          <label className={dong || coDau ? 'mb-1.5 block text-[13px] font-semibold text-[color:var(--text)]' : 'mb-1 block text-[12px] text-slate-400'} htmlFor={`${uid}-o`}
            title={(dong || coDau) && o.loai === 'tu-choi' ? t('Người gửi sẽ đọc lý do này') : undefined}>
            {nhanO} <span className="text-late">*</span>
          </label>
          <textarea ref={oNhap} id={`${uid}-o`} rows={dong || coDau ? 3 : 2} className="field w-full" value={chu} aria-invalid={!!loiChu}
            aria-describedby={loiChu ? `${uid}-loi` : undefined} onChange={(e) => setChu(e.target.value)}
            placeholder={o.loai === 'ghi-chu' ? t('Ví dụ: Đã chuyển sang lớp MB FT 102') : undefined} />
          {loiChu && <p id={`${uid}-loi`} className="m-0 text-[12px] text-late">{loiChu}</p>}
        </div>
      )}
      {loiMay && <p role="alert" className="m-0 text-[12px] text-late">{loiMay}</p>}
    </>
  );

  const yThuc = (yc.loai === 'y_thuc' || thuHoi) && yc.doiTuongId != null;
  /* Thẻ đã xử lý và người gửi xem lại: chỉ đọc. Lời của người duyệt là ô cuối, trừ khi dòng đã ghi (`boKetQua`). */
  const chiDoc = !cho || !!laNguoiXin;
  const khung = (
    <KhungYeuCau yc={yc} chiDoc={chiDoc} cuoi={boKetQua ? null : loiKetQua(yc)}
      phan={phanYc(yc).length > 1 ? <PhanYeuCau ds={phanYc(yc)} lam={chiDoc ? undefined : { khoa: busy || !!khoa || !!o, o: oPhan, datO: datPhan, giu: phanGiu, hoanTac: (x) => void hoanPhan(x),
        quyet: (x, dongY, lyDo) => void gui(`/yeu-cau/${yc.id}/phan`, { phan: x.ma, dongY, lyDo }, dongY ? t('Đồng ý bỏ: {ten}', { ten: x.ten }) : t('Từ chối: {ten}', { ten: x.ten }), undefined, x) }} /> : undefined}
      canCu={yThuc && !chiDoc ? <KhoiDuyetYThuc measureId={yc.doiTuongId as number} /> : undefined}
      dn={coDau && coNut && yc.loai === 'lich_thi' ? <ONgay id={`${uid}-tuan`} kieu="tuan" value={tuan || null} onChange={setTuan} toiThieu={homNay} ariaLabel={t('Tuần Test mới')} /> : undefined}
      them={coNut && thuHoi && yc.duLieu?.daBaoPh === true ? (
        /* YT-BAO-PH ([XM 1], chủ SP 11/11): PH đã nghe biện pháp sắp thu hồi → mặc định nhờ TVV báo lại; QL bỏ tick khi không cần. */
        <label className="mt-1 flex min-h-[44px] items-center gap-2 sm:min-h-0">
          <input type="checkbox" className="h-[18px] w-[18px] accent-[color:var(--accent)]" checked={baoLai} disabled={busy} onChange={(e) => setBaoLai(e.target.checked)} />
          {t('Nhờ TVV báo lại PH')}
        </label>
      ) : undefined} />
  );
  /* TUYEN-3 (N72 ②): Tuyến của lần xử lý, yêu cầu sửa bậc; 42c: thêm tuyến SOS của thẻ bỏ bước. */
  const attemptId = yc.duLieu?.attemptId;
  const tuyen = yThuc ? <MucTuyen loai="vi_pham" khoa={yc.doiTuongId as number} /> : yc.loai === 'sua_khai_bac' ? <MucTuyen loai="cap_bac" khoa={yc.id} />
    : (yc.loai === 'bo_phoi_hop' || yc.loai === 'bo_buoc_sos') && typeof attemptId === 'number' ? <MucTuyen loai="phoi_hop" khoa={attemptId} /> : null;
  /* Việc phụ: người gửi Sửa · Rút, quản lý sửa câu trả lời, huỷ quyết định, thêm PA khi trả lời Xin ý kiến. */
  const themPa = coNut && yc.kieuNut === 'tra-loi' && onThemPa && typeof yc.duLieu?.caseId === 'number';
  const huyDuoc = !cho && !laNguoiXin && yc.coTheHuy;
  const coViecPhu = nguoiGuiSua || chiRut || suaTraLoiDuoc || huyDuoc || tuDuyetDuoc || themPa;
  const viecPhu = coViecPhu && <>
    {tuDuyetDuoc && <span className="text-[13px] text-muted" title={t('Bạn tự gửi yêu cầu này. Duyệt được — nhật ký ghi \'tự duyệt\' và Quản trị được báo.')}>{t('Bạn tự gửi · tự duyệt được')}</span>}
    {themPa && <button type="button" className="btn btn-sm" onClick={() => onThemPa!(yc.duLieu!.caseId as number)}>{t('+ Thêm PA')}</button>}
    {nguoiGuiSua && <button type="button" className="btn btn-sm" disabled={busy || !!o} aria-expanded={o?.loai === 'sua' || moPanelSua} onClick={(e) => moSua(e.currentTarget)}>{t('Sửa…')}</button>}
    {(nguoiGuiSua || chiRut) && <button type="button" className="btn btn-sm" disabled={busy || !!o} onClick={(e) => rut(e.currentTarget)}>{busy && !o ? t('Đang rút…') : t('Rút')}</button>}
    {suaTraLoiDuoc && <button type="button" className="btn btn-sm" disabled={busy || !!o} aria-expanded={o?.loai === 'sua-tra-loi'} onClick={(e) => moO('sua-tra-loi', e.currentTarget, yc.traLoi ?? '')}>{t('Sửa trả lời…')}</button>}
    {huyDuoc && <button type="button" className="btn btn-sm" disabled={busy} onClick={() => void huy()}>{busy ? t('Đang huỷ…') : yc.trangThai === 'da_tra_loi' ? t('Hoàn tác') : t('Huỷ quyết định')}</button>}
  </>;
  const loiNgoai = !o && loiMay;
  const panelCon = (
    <Suspense fallback={null}>
      {moPanelSua && yc.hocVienId != null && yc.loai === 'sua_thong_tin' && (
        <DeXuatSuaPanel studentId={yc.hocVienId} studentName={yc.hocVien ?? ''} lop={yc.lop}
          hienTai={{ kyThi: kyThiCuaChuongTrinh(yc.duLieu?.kyThi as string | undefined) }}
          sua={{ id: yc.id, truong: yc.duLieu?.truong as TruongDeXuat, moi: yc.duLieu?.moi == null ? '' : String(yc.duLieu.moi), lyDo: yc.lyDo ?? '' }}
          onClose={() => setMoPanelSua(false)} onDone={() => onXong(yc.id)} />
      )}
      {moPanelSua && yc.hocVienId != null && yc.loai === 'de_xuat_chuyen_lop' && (
        <ChuyenLopPanel open cheDo="de-xuat" studentId={yc.hocVienId} studentName={yc.hocVien ?? undefined} lop={yc.lop}
          duyet={{ id: yc.id, lopDichId: (yc.duLieu?.lopDichId as number | null) ?? null, tuan: (yc.duLieu?.tuan as string | null) ?? null, lyDo: yc.lyDo, resetBac: yc.duLieu?.resetBac === true }}
          onClose={() => setMoPanelSua(false)} onDone={() => onXong(yc.id)} />
      )}
      {moChuyenLop && yc.hocVienId != null && (
        <ChuyenLopPanel open cheDo="lenh" studentId={yc.hocVienId} studentName={yc.hocVien ?? undefined} lop={yc.lop}
          duyet={{ id: yc.id, lopDichId: (yc.duLieu?.lopDichId as number | null) ?? null, tuan: (yc.duLieu?.tuan as string | null) ?? null, lyDo: yc.lyDo, resetBac: yc.duLieu?.resetBac === true }}
          onClose={() => setMoChuyenLop(false)} onDone={() => { onDoiCho?.(yc.id, false); onXong(yc.id, t('Đã duyệt: {tieuDe}', { tieuDe: yc.tieuDe })); }} />
      )}
    </Suspense>
  );

  if (dong) {
    return (
      <>
        <div className="dyc-ct" id={`the-ct-${yc.id}`} data-the-id={yc.id} role="region" aria-label={`${dich(yc.nhanPhanLoai)}: ${dich(yc.tieuDe)}`}>
          {khung}
          {tuyen}
          {(viecPhu || yc.mo) && (
            <div className="dyc-hang items-center">
              {viecPhu}
              {yc.mo && <Link to={yc.mo} className="link text-[14px] font-semibold">{nhanMoYc(yc.mo)}</Link>}
            </div>
          )}
        </div>
        {o && (
          <div className="dyc-tc" onKeyDown={phim}>
            <div className="dyc-o space-y-1.5">{noiO}</div>
            <div className="dyc-hang">{nutO}</div>
          </div>
        )}
        {loiNgoai && <p role="alert" className="dyc-tc m-0 text-[12px] text-late">{loiMay}</p>}
        {panelCon}
      </>
    );
  }

  /* 42c (khung v75 màn 5): đầu thẻ = đầu khung việc. Nút quyết | Người gửi | Hạn; thẻ đã xử lý thì ô trái ghi kết quả. */
  if (coDau) {
    const muc = cho && yc.hanDuyet ? mucHan(yc.hanDuyet, homNay) : null;
    return (
      <article className={cot ? 'dyc2-ct' : 'dyc2-pn'} data-the-id={yc.id} aria-label={`${dich(yc.nhanPhanLoai)}: ${dich(yc.tieuDe)}`}>
        {cot && (
          <header>
            <h2>{dich(tenTheYc(yc)[0])}{yc.hocVien && <> · {yc.hocVienId != null ? <Link className="ten-ho-so" to={`/hoc-vien/${yc.hocVienId}`}>{yc.hocVien}</Link> : yc.hocVien}</>}</h2>
            <p>{dongPhuYc(yc).map((x, i) => <span key={i}>{x}</span>)}</p>
          </header>
        )}
        <div role="group" aria-label={t('Người gửi, hạn')} className="kgv co-ht mot-hang">
          <span className="kgv-ht">{nutQuyet ?? <NhanTrangThai t={cho ? 'cho-duyet' : tt.t} chu={cho ? undefined : `${dich(tt.chu)}${yc.xuLyLuc ? ` · ${ngan(yc.xuLyLuc)}` : ''}`} />}</span>
          <span className="kgv-o kgv-pt"><span className="kgv-nhan">{t('Người gửi')}</span>
            <span className="kgv-gt"><NguoiAnh id={yc.nguoiXinId} ten={yc.nguoiXin ?? t('Hệ thống')} />{yc.vaiNguoiXin && <span className="text-dim">{dich(yc.vaiNguoiXin)}</span>}</span></span>
          {yc.hanDuyet && (
            <span className="kgv-o kgv-han"><span className="kgv-nhan">{t('Hạn')}</span>
              <span className="kgv-gt"><span className="dyc-hn" data-muc={muc ?? undefined}>{muc === 'qua' && <DauQuaHan />}{ngayHan(yc.hanDuyet)}</span></span></span>
          )}
        </div>
        {o && (
          <div className="dyc2-o" onKeyDown={phim}>
            <div className="space-y-1.5">{noiO}</div>
            <div className="dyc-hang">{nutO}</div>
          </div>
        )}
        {loiNgoai && <p role="alert" className="m-0 text-[13px] text-late">{loiMay}</p>}
        {khung}
        {viecPhu && <div className="dyc-hang items-center">{viecPhu}</div>}
        {tuyen}
        {panelCon}
      </article>
    );
  }

  return (
    <article id={`the-${yc.id}`} data-the-id={yc.id} aria-label={`${dich(yc.nhanPhanLoai)}: ${dich(yc.tieuDe)}`} className="rounded-lg border p-3"
      style={{ borderColor: cho && yc.hanDuyet && yc.hanDuyet < homNay ? 'rgb(var(--late-line-rgb))' : 'var(--line)', background: 'var(--surface)' }}>
      <div className="grid gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          {/* CD-GON (M1, M10): tên yêu cầu · lượt = chip nhạt · người gửi + vai chữ mờ (thẻ mình gửi không cần). */}
          <p className="m-0 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-snug">
            <span className="font-medium text-[color:var(--text)]">{dich(yc.tieuDe)}</span>
            <ThePhu ds={yc.phu ? [dich(yc.phu)] : []} />
            {cho && yc.nguoiXin && yc.nguoiXinId !== session?.user?.id && <NguoiGiu ten={yc.nguoiXin} vai={yc.vaiNguoiXin} />}
          </p>
          <div className="mt-1 flex flex-wrap items-start gap-x-2 text-[13px] leading-snug text-slate-300">
            {!moHet && <div className="line-clamp-1 min-w-0">{yc.dong.map((d, i) => <p key={i} className="m-0 whitespace-pre-line">{dich(d)}</p>)}</div>}
            <button type="button" className="tai-cho order-last shrink-0 min-h-[44px] text-[12px] text-[color:var(--accent-strong)] sm:min-h-0" onClick={() => setMoHet(!moHet)}
              aria-expanded={moHet}>{moHet ? t('Thu gọn') : t('Xem thêm')}</button>
          </div>
        </div>
        <div className="flex flex-col gap-1.5 sm:items-end sm:text-right">
          {cho ? yc.hanDuyet && <div><ChipHan vien loai="duyet" han={yc.hanDuyet} /></div> : (
            <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
              <NhanTrangThai t={tt.t} />
              <span className="text-[12px] text-slate-400">{dich(tt.chu)}{yc.xuLyLuc ? ` · ${ngan(yc.xuLyLuc)}` : ''}</span>
            </div>
          )}
          {nutQuyet && <div className="flex flex-wrap gap-1.5 sm:justify-end">{nutQuyet}</div>}
          {viecPhu && <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">{viecPhu}</div>}
        </div>
      </div>
      {moHet && <div className="mt-2 grid gap-3">{khung}{tuyen}</div>}
      {o && (
        <div className="mt-2 space-y-1.5 border-t pt-2" style={{ borderColor: 'var(--line)' }} onKeyDown={phim}>
          {noiO}
          <div className="flex flex-wrap justify-end gap-1.5">{nutO}</div>
        </div>
      )}
      {loiNgoai && <p role="alert" className="m-0 mt-2 text-[12px] text-late">{loiMay}</p>}
      {panelCon}
    </article>
  );
}

/** 42c: mục Tuyến gập ở cuối thẻ, bấm mở mới gọi máy chủ (GET /tuyen). */
function MucTuyen(p: { loai: string; khoa: number }) {
  const [mo, setMo] = useState(false);
  return (
    <section className="dyk-tuyen">
      <button type="button" aria-expanded={mo} onClick={() => setMo(!mo)}><b>{t('Tuyến')}</b><MuiChev noi mo={mo} /></button>
      {mo && <TuyenDuyet {...p} />}
    </section>
  );
}
function TuyenDuyet({ loai, khoa }: { loai: string; khoa: number }) {
  const { data, error, reload } = useApi<Tuyen>(`/tuyen/${loai}/${khoa}`, [loai, khoa]);
  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  return <KhoiTuyen tuyen={data} className="max-w-[880px]" anCha anTen chiXem />;
}
