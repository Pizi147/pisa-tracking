import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError, invalidateDung } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { KhungPanel, Truong, useNhap, useXoaNhap } from '../../ui/KhungPanel.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { LOP_DA_LUU, NutVaTiep, TrangThaiLuu, dauViec } from '../../ui/KhuonViec.tsx';
import { TepCho, taiTepCho, type TepChoMuc } from '../../ui/TepCho.tsx';
import { OKhac } from '../../ui/OKhac.tsx';
import { BoLocDoan, ErrorState, NutChon } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { O_TRONG,
  CHU_TOI_THIEU, KHAC_TOI_THIEU, MEASURE_KIND_LABEL, duongHoSoHocVien, addDaysIso, mondayOfDate, QUY_CHE_KHONG_XU_LY, bacDu, luuRoiTiep, hanBaoPh, hanDuyetNgay, thangCua, dsLoi, hanTheoNgay, kiemGhiRoKhac, ngayNgan, quyCheXuLy,
  TRAN_CHU_DAI, CHU_WL_CAN_BANG_CHUNG, laWl, chuTron, laChoXuLy, dotDaXong, TEN_GHI_NHAN_XU_LY, VI_PHAM_TOI_DA_LAN, moTaDangTich, TEN_KHONG_NANG,
  type ViecSinh,
} from '@shared/domain/index.ts';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { MuiTenGap } from './NhanViPham.tsx';
import { DUONG_LAM_MOI_Y_THUC, duongYThucHv, lamMoiYThucTheo, type VaoLan, type ViPhamV4, type XuLyView, type YThucHocVien } from './kieu.ts';
import { HopLanDangDo } from './HopLanDangDo.tsx';
import { tichSan } from './chonLan.ts';
import { NutKhoiPhucRut } from './DongYt31.tsx';
import { DongViPham, DsViPham, NhanDeXuat, NhanQuaCu, NhomViPham } from './DongViPham.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { KhoiTuyen } from './KhoiTuyen.tsx';
import type { BuocTuyen, Tuyen } from './kieu.ts';
import { TepTuViPham } from './TepTuViPham.tsx';
import { BaoDoiViec, duongGiaoViec, useGiaoViec } from '../congViec/KhoiGiaoViec.tsx';
import { TuyenViec } from '../congViec/MucViecCon.tsx';
import { KhuonThan } from '../congViec/KhuonThan.tsx';
import { ThanViec, chanViec } from '../congViec/KhungViecChung.tsx';
import { kemViecChinh, type MucVuaSinh } from '../congViec/khoVuaSinh.ts';
import { chiXemAi } from '../congViec/KhoiEmBaoPh.tsx';
import { XuLyDaXong } from './XuLyDaXong.tsx';
import { OSoan } from '../../ui/ChuDinhDang.tsx';
import { useAnhO } from '../../ui/HangAnh.tsx';
import { HOAN_TAC_MS, KhoiTraLai, useTraLaiViPham } from './TraLai.tsx';
import { TrangThaiViec } from '../../ui/TrangThaiViec.tsx';

/**
 * TUYEN-1 (mockup v27 T1-375): GVCN chọn cách KHÁC mặc định (chưa lưu) → Tuyến xem trước thêm bước ○ "Head duyệt" (N1) sau bước Xử lý đang ở; các bước sau
 * chờ "sau khi duyệt". Chỉ là bước chưa tới lượt (không việc, không số — N72 ③); người = tên Head máy chủ trả (`tuyen.head`, `headCua` N74) — web không tự đoán.
 * PR-F: bước Xử lý ghi bậc ĐANG CHỌN (`bac`), không phải bậc kế của máy chủ; `soNgay` null = Head / QT áp thẳng (không bước Head duyệt).
 */
function quaHeadDuyet(tuyen: Tuyen | null | undefined, soNgay: number | null, bac: string | null): Tuyen | null | undefined {
  const i = tuyen?.buoc.findIndex((b) => b.khoa === 'xu_ly' && b.trangThai === 'dang') ?? -1;
  if (!tuyen || i < 0) return tuyen;
  const truoc = tuyen.buoc.slice(0, i + 1).map((b, k) => (k === i ? { ...b, chiTiet: bac } : b));
  if (soNgay === null) return { ...tuyen, buoc: [...truoc, ...tuyen.buoc.slice(i + 1)] };
  const head: BuocTuyen = { khoa: 'duyet-du-kien', ten: t('Head duyệt'), trangThai: 'cho', chiTiet: t('{n} ngày sau khi gửi', { n: soNgay }), nguoi: tuyen.head ?? t('Head chi nhánh'), laToi: false,
    ngay: null, han: null, cha: null, cungLuc: false, coNoiDung: false, khongQuyen: false };
  /* N278 ② (PR-70, chủ SP 18/12): Head duyệt = lần xử lý xong — sau đó chỉ còn việc TVV (không "Thực hiện xử lý", không "Cùng lúc"), như máy chủ dựng khi đã gửi. */
  const sau = tuyen.buoc.slice(i + 1).map((b) => (b.trangThai === 'cho' && !b.cha ? { ...b, chiTiet: t('sau khi duyệt') } : b));
  return { ...tuyen, buoc: [...truoc, head, ...sau], tong: tuyen.tong + 1 };
}

/** N524 ⑤, N525: không nâng bậc — Tuyến xem trước không có bước họp (họp chỉ theo bậc kế); `ten` = chữ của cách đang chọn ở bước Xử lý. */
function khongNangBac(tuyen: Tuyen | null | undefined, ten: string): Tuyen | null | undefined {
  if (!tuyen?.buoc.some((b) => b.khoa === 'xu_ly' && b.trangThai === 'dang')) return tuyen;
  const buoc = tuyen.buoc.filter((b) => !(b.khoa.startsWith('meeting:') && !b.viec)).map((b) => (b.khoa === 'xu_ly' ? { ...b, chiTiet: ten } : b));
  return { ...tuyen, buoc, tong: tuyen.tong - (tuyen.buoc.length - buoc.length) };
}

/** N158: vi phạm thuộc cụm "Chờ xử lý" (chưa xử lý, chưa vào Lịch sử, không Dừng). */
const laCho = (v: ViPhamV4) => laChoXuLy({ t: v.trangThai, dung: v.dung });   // K6-01: một hàm với tuyến + khối việc
/**
 * PR-F (N289 F5): ghi nhận + nhắc nhở còn ở "Vi phạm đang chờ" (cờ `dangCho` máy chủ) — tích sẵn cùng cụm chờ quyết. Nhắc nhở không nằm trong `viPham`
 * (ngoài luật) nên lấy từ dòng thời gian; ngoài lộ trình đang học thì máy chủ không nhận → bỏ.
 */
type VpDong = Pick<ViPhamV4, 'id' | 'ten' | 'moTa' | 'skill' | 'skills' | 'occurredOn' | 'reportedByName' | 'categoryLabel' | 'yeuCauXuLy' | 'khongXuLy' | 'ghiNhanBoiName' | 'dung' | 'quaCu' | 'deXuatNangBac'> & { chiNhac?: boolean };
const ghiNhac = (d: YThucHocVien): VpDong[] => d.dongThoiGian.flatMap((x) => (x.loai !== 'vi-pham' || !x.dangCho || x.trangThai !== 'da_ghi_nhan' || x.trongChuoi === false ? []
  : [d.viPham.find((v) => v.id === x.id) ?? { id: x.id, ten: x.viPham, moTa: x.moTa, skill: x.skill, skills: x.skills ?? [], occurredOn: x.ngay, reportedByName: x.nguoiGhi, categoryLabel: x.nhom, ghiNhanBoiName: null, chiNhac: true }]));
/** N386: lần còn dở đang chờ gì — theo việc còn lại, như nhãn nhóm "đang chờ" của hồ sơ (`nhanLanCho`). */
function lanDoCho(d: YThucHocVien): string {
  const x = d.dongThoiGian.find((y) => y.loai === 'xu-ly' && y.id === d.lanDo?.id);
  if (d.lanDo?.choHead) return t('chờ Head duyệt');
  if (d.lanDo?.status === 'da_duyet') return t('Head đã duyệt');
  const bao = x?.loai === 'xu-ly' && (x.baoPh?.trangThai === 'mo' || x.baoLai?.trangThai === 'mo'), hop = x?.loai === 'xu-ly' && x.hopMo;
  return bao ? (hop ? t('TVV chưa báo PH, chờ meeting') : t('TVV chưa báo PH')) : t('chờ meeting');
}


/** Đề xuất 9 (S4): một ngưỡng với máy chủ (`MO_TA_MIN` = `CHU_TOI_THIEU`, xuLy.ts). */
const MO_TA_MIN = CHU_TOI_THIEU;
/** N138 (PTA 03/12): Mô tả xử lý không giới hạn chữ — chỉ trần kỹ thuật, không bộ đếm (máy chủ cùng trần, `moTa` xuLy.ts). */
const MO_TA_TOI_DA = TRAN_CHU_DAI;
/** LG-12: lý do "Không xử lý" — cùng ngưỡng máy chủ (`khongXuLy`). */
const LY_DO_KHONG_TOI_THIEU = CHU_TOI_THIEU;   // N50 (6), cùng máy chủ

/** Loại cần QL duyệt (V4-9): WL 3 chỉ khi là bậc kế (Q11) — thứ tự bày theo độ nặng. */
const LOAI_DE_XUAT = ['wl_3', 'meeting_cx', 'suspension', 'other'] as const;
/** TINH-HINH (mockup v20 D, chủ SP 12/11): bốn cách xử lý chọn tại chỗ — Nâng 1 bậc (mặc định, lưu ngay) · ba cách còn lại gửi QL duyệt (5 ngày, hết hạn giữ quyết định GVCN). */
type Cach = 'nang' | 'giu' | 'vuot' | 'ngoai';

/**
 * XÁC NHẬN XỬ LÝ — MỘT BƯỚC (V4-7, mockup M6) + chế độ ĐỀ XUẤT QL DUYỆT (V4-9, V4-10).
 *
 * Xác nhận xử lý: bậc TỰ ĐIỀN (chỉ đọc — máy chủ quyết, `bacDaThay` lệch → 409), vi phạm tick theo `macDinhTick` (K3-36, nhóm
 * "Cũ hơn" gập), ngày ≤ hôm nay, người thực hiện (nhận tên ngoài), mô tả bắt buộc. Lưu xong ở lại panel để đính kèm tệp (tuỳ chọn).
 * Đề xuất (#6, mockup #1346 — MỘT màn): loại · vi phạm · lý do · bằng chứng (chọn trong form, BẮT BUỘC với loại ngoài thang) → `Gửi QL duyệt`.
 * Đóng panel khi nháp chưa gửi thì xoá nháp (Q10). Bậc kế cần QL (WL 3) hoặc hết thang → mở thẳng chế độ Đề xuất.
 * OV-12e (mockup v3 §8): khuôn panel v3 — đầu "Xác nhận xử lý" + chip hạn / tên em (link) · lớp · Ý thức; MỘT khối Cần làm (Bậc xử lý tự điền · vi phạm đưa vào
 * · Ngày * (ô ngày gõ được) · Người * · Mô tả * · nút chính; "Đề xuất QL duyệt" là nút chữ); Bối cảnh: Lần trước · Bậc tiếp theo; chân trạng thái lưu.
 */
export function XacNhanXuLyPanel({ studentId, cheDo: cheDoMo = 'xu-ly', tickThem, vuaGhi = false, vaoLan, lop, dau: dauTai, classId, onClose, onDone, onKhai, onTiep }: {
  studentId: number | null; cheDo?: 'xu-ly' | 'de-xuat';
  /** Rà 11/11 G3-6: mở từ dòng Đã xem — vi phạm đó tick sẵn (cùng tick mặc định), nằm ở "Cũ hơn" thì mở sẵn nhóm đó. */
  tickThem?: readonly number[];
  /** PR-F (F5): `tickThem` là vi phạm vừa lưu bằng "Lưu và xử lý" → chip "Vừa ghi". */
  vuaGhi?: boolean;
  /** N384: vi phạm vừa lưu đã tự vào lần này → mở thẳng lần, không form. */
  vaoLan?: VaoLan;
  /** Mã lớp ở dòng 2 đầu panel (nơi gọi biết). */
  lop?: string | null;
  /** R4 P10: đầu panel dựng từ dòng việc cho lúc tải / lỗi (đầu không trống). */
  dau?: Parameters<typeof KhungPanel>[0]['dau'];
  /** S5: lớp của em (nơi gọi biết) — lưu xong chỉ làm mới phần Ý thức của lớp đó; không truyền = mọi `/classes`. */
  classId?: number | null;
  onClose: () => void; onDone?: () => void;
  /** Mở panel Xác nhận cấp bậc vi phạm (Q7): chuỗi chưa có lần xử lý nào và em chưa từng xác nhận. */
  onKhai?: (studentId: number) => void;
  /** GD-4d (lời 36, ⑤ D1a): mở từ danh sách còn việc kế — chân "Đóng · {nút việc} · Lưu · việc tiếp ›" (chính); lưu xong gọi `onDone` rồi `onTiep`. */
  onTiep?: (() => void) | null;
}) {
  const toast = useToast();
  const baoDoi = useContext(BaoDoiViec);
  const { homNay } = useNgayNghiepVu();
  const { data: d, error: loiTai, reload } = useApi<YThucHocVien>(studentId && !vaoLan ? duongYThucHv(studentId) : null, [studentId]);   // ㉖b: cùng URL hồ sơ
  /* TUYEN-1 (N72 ⑥, 4.6): khối Phụ trách · Hạn · Theo dõi của việc Xử lý vi phạm (id = em) — một GET song song; tuyến đi cùng `/students/:id/y-thuc`. */
  const gv = useGiaoViec('xu_ly', vaoLan ? null : studentId);
  /* K9-L18: khung sau khi lưu (`XuLyDaXong`) đọc cùng khối việc — bản cũ còn "mở" thì mất Phụ trách, Hạn. */
  const lamMoi = () => { lamMoiYThucTheo(DUONG_LAM_MOI_Y_THUC, { classId, studentIds: [studentId] }); if (studentId) invalidateDung(duongGiaoViec('xu_ly', studentId)); };
  const traLai = useTraLaiViPham(() => { gv.reload(); lamMoi(); onDone?.(); });
  /* Một form (bỏ chế độ "Đề xuất QL duyệt" riêng): `cheDo` suy từ cách — Nâng 1 bậc = Xác nhận xử lý, cách khác = Đề xuất.
     N524 ⑤: HV chưa đủ 3 vi phạm / 2 tuần thì "Báo PH, không nâng bậc" cũng lưu ngay, không qua Head (máy chủ kiểm lại lúc lưu). */
  const [cach, setCach] = useState<Cach>(cheDoMo === 'de-xuat' ? 'ngoai' : 'nang');
  const cheDo: 'xu-ly' | 'de-xuat' = cach === 'nang' || (cach === 'giu' && !!d && !d.duBa) ? 'xu-ly' : 'de-xuat';
  const [chon, setChon] = useState<Set<number>>(new Set());
  /** N158 (mockup v35 v3c): nhóm gập "Lịch sử" của khối vi phạm. */
  const [moLs, setMoLs] = useState(false);
  /** N158 (mockup v35 v1 → v2): chế độ xử lý — ô tích trên dòng + form + chân lưu. Mở thẳng khi panel mở để đề xuất / giữ bậc hoặc từ một vi phạm. */
  const [xlMo, setXl] = useState(cheDoMo !== 'xu-ly' || !!tickThem?.length);
  /** N386: đã chọn "Tạo lần mới" ở hộp hỏi → vào form, gửi kèm `taoMoi`. */
  const [taoMoi, setTaoMoi] = useState(false);
  /** N386: đang xem lần còn dở, mở từ hộp hỏi — Đóng thì về lại hộp. */
  const [xemLan, setXemLan] = useState(false);
  /** L61 (mockup v35 w5): dòng đang mở hộp lý do Trả lại. */
  const [traMo, setTraMo] = useState<number | null>(null);
  const [moTa, setMoTa] = useNhap('xu-ly-mo-ta', '');
  const xoaNhap = useXoaNhap();
  const daNapEm = useRef<number | null>(null);
  const vuaVe = useRef<number | null>(null);
  const nutXl = useRef<HTMLButtonElement>(null);
  const [loai, setLoai] = useState<string>('');
  const [tenKhac, setTenKhac] = useState('');
  const [busy, setBusy] = useState(false);
  const [bam, setBam] = useState<'luu' | 'tiep' | null>(null);
  /** [XM 5] (chủ SP 11/11): tệp chọn NGAY trong form (như Ghi vi phạm), tải sau khi lưu — không tệp / tải xong thì panel tự đóng, không bước "Xong". */
  const [tep, setTep] = useState<TepChoMuc[]>([]);
  /** TEP-XU-LY (N116 ③, mockup v31 a3c): tệp các vi phạm trong đợt TỰ GỘP vào lần xử lý — `tepBo` = id tệp người dùng bỏ (✕), gửi cùng lúc lưu. */
  const [tepBo, setTepBo] = useState<ReadonlySet<number>>(new Set());
  const [loiLuu, setLoiLuu] = useState<string | null>(null);
  /** Sau khi lưu xử lý mà tệp tải lỗi: lần xử lý vừa tạo (ở lại để Thử lại tệp). */
  const [daLuu, setDaLuu] = useState<{ id: number; loai: 'xu-ly'; nhan: string } | null>(null);
  /** K6-02 (N150 L20): vừa lưu xong (tệp tải xong) → panel GIỮ MỞ, hiện lần vừa lưu bằng CÙNG khung việc đã xong (`XuLyDaXong`); "Không xử lý" = `lan` null + vi phạm. Hoàn tác → về form. */
  const [vua, setVua] = useState<{ lan: number | null; vpIds: number[]; /** Đợt 42e: việc lần này vừa sinh. */ sinh?: MucVuaSinh | null } | null>(null);
  /** #6: nháp đề xuất đã tạo nhưng chưa gửi (tệp lỗi) — đóng panel thì xoá. */
  const nhapDo = useRef<number | null>(null);
  const lf = useLoiForm();
  /** GD-19 (mockup ⑪ K6): vi phạm ĐƯỢC YÊU CẦU → hai lối "Xác nhận xử lý │ Không xử lý"; lối Không xử lý chỉ cần lý do ≥ 8 ký tự (gửi người ghi). */
  const [loiDi, setLoiDi] = useState<'xac-nhan' | 'khong'>('xac-nhan');
  const [lyDo, setLyDo] = useState('');
  /* N244: ảnh dán vào Mô tả cho TVV / Lý do — lần xử lý chưa có (nháp): chờ, tải lên ngay sau khi máy chủ nhận lần xử lý (đề xuất: sau khi gửi). */
  const anh = useAnhO({ ownerType: 'discipline_measure', ownerId: null, khoi: 'noi_dung', tenO: cheDo === 'xu-ly' ? t('Mô tả cho TVV') : t('Lý do') });
  const taiAnh = async (id: number) => {
    const n = await anh.taiLen(id);
    if (n) toast.push('error', t('Đã lưu; {n} ảnh chưa tải được — mở lần xử lý, dán lại ảnh.', { n }), { key: 'anh-xu-ly' });
  };
  const idempotencyKey = useMemo(() => `xu-ly:${studentId}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`, [studentId]);
  /* N159: mốc nạp danh sách vi phạm (lúc mở / tải lại) — vi phạm ghi SAU mốc này không tính là bị lần xử lý bỏ ra (máy chủ `kiemMoLuc`).
     ponytail: giờ máy người dùng (máy chủ chặn mốc tương lai) — lệch giờ thì vi phạm vừa ghi có thể bị tính sai phía; lấy giờ máy chủ khi cần chính xác hơn. */
  const moLuc = useRef<string | undefined>(undefined);
  useEffect(() => { if (d) moLuc.current = new Date().toISOString(); }, [d]);

  useEffect(() => {
    if (!d) return;
    /* N158 (mockup v35 v2): vào chế độ xử lý = tích sẵn CẢ CỤM chờ; vi phạm mở panel (`tickThem`) ở Lịch sử thì tích thêm + mở sẵn nhóm. */
    const con = d.viPham.filter((v) => !v.dung);
    const gn = ghiNhac(d).map((v) => v.id);
    const them = (tickThem ?? []).filter((id) => con.some((v) => v.id === id));
    setChon(new Set(tichSan([...con.filter(laCho), ...ghiNhac(d), ...con.filter((v) => them.includes(v.id) && !laCho(v) && !gn.includes(v.id))], them, VI_PHAM_TOI_DA_LAN)));   // N384: tối đa 8
    if (daNapEm.current !== null) { setMoTa(''); void anh.huyMoi(); }   // N244: ảnh chờ của em trước không theo sang em sau · NEN-PANEL: lần nạp đầu giữ nháp (K12); đổi em thì bỏ chữ của em trước
    daNapEm.current = d.studentId;
    setTep([]); setLoai(''); setTenKhac(''); setDaLuu(null); setVua(null); setTaoMoi(false); setXemLan(false); setMoLs(them.some((id) => !gn.includes(id) && con.find((v) => v.id === id)?.trangThai === 'da_ghi_nhan')); lf.datLai();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d?.studentId]);

  /* PR-F: vi phạm bị xoá khi form đang mở (Hoàn tác "Lưu và xử lý", người khác xoá) → rời ô tích; mở từ vi phạm đó mà không còn gì để xử lý thì đóng. */
  useEffect(() => {
    if (!d || daNapEm.current !== d.studentId) return;
    const con = new Set([...d.viPham, ...ghiNhac(d)].map((v) => v.id));
    /* Đợt 40b: vi phạm vừa khôi phục được tích sẵn, chữ và ô tích đang dở giữ nguyên. */
    const ve = vuaVe.current;
    if (d.duBa && !d.bac && cach === 'giu') setCach('nang');   // N524 ⑤: vừa đủ 3 vi phạm mà chưa có bậc để giữ
    if (ve && d.viPham.some((v) => v.id === ve && laCho(v))) { vuaVe.current = null; setChon((c) => (c.size < VI_PHAM_TOI_DA_LAN ? new Set([...c, ve]) : c)); return; }
    if ([...chon].some((id) => !con.has(id))) { setChon(new Set([...chon].filter((id) => con.has(id)))); gv.reload(); }   // Mô tả lập sẵn đếm vi phạm → đọc lại
    if (tickThem?.length && !vua && !daLuu && !tickThem.some((id) => con.has(id)) && !d.viPham.some(laCho) && !ghiNhac(d).length) onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);

  /** Đóng: đề xuất dở (tệp tải lỗi, chưa gửi) thì xoá nháp máy chủ — chữ đang gõ vẫn ở nháp của panel. */
  const dong = async () => {
    if (nhapDo.current) {
      try { await api.del(`/y-thuc/xu-ly/${nhapDo.current}`); } catch { /* nháp đã gửi hoặc đã xoá — không có gì để dọn */ }
    }
    onClose();
  };

  if (!studentId) return null;
  if (vaoLan) return <XuLyDaXong studentId={studentId} lan={vaoLan.id} lop={lop ?? null} dau={dauTai} goiGop={tickThem} onClose={onClose} onDone={onDone} onTiep={onTiep} />;
  /* TUYEN-1 (N72 · 4.4, mockup v27 T1): một khái niệm một tên — đầu panel = tên nhóm việc / tên bước trong Tuyến. */
  const tieuDe = t('Vi phạm');
  if (loiTai) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} dau={dauTai} onDong={onClose}><ErrorState message={loiTai.message} hint={loiTai.hint} status={loiTai.status} onRetry={reload} /></KhungPanel>;
  if (!d) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} dau={dauTai} onDong={onClose}><p className="mt-3 text-sm text-slate-400">{t('Đang tải…')}</p></KhungPanel>;
  /* K6-02 (N150 L20): vừa lưu → ở lại, lần vừa lưu trong cùng khung việc đã xong. */
  if (vua) return <XuLyDaXong studentId={studentId} lan={vua.lan} vpIds={vua.vpIds} vuaSinh={vua.sinh} lop={lop ?? null} dau={dauTai} onClose={onClose} onDone={onDone} onTiep={onTiep} />;
  /* PR-20b (N242, ca HV đã xong đợt): mở như VIỆC (không tick thêm, không đề xuất / giữ bậc) mà đợt đã xong — dòng ✓ vừa xong trong lô vẫn mang khoá việc mở
     `yt_xu_ly:{em}` — thì không vẽ form rỗng "Chờ xử lý 0": mở CÙNG khung việc đã xong (N238) của lần mới nhất / đợt "Không xử lý"; không có gì thì nói việc đã đóng. */
  const moViec = cheDoMo === 'xu-ly' && !tickThem?.length && !daLuu;
  /* N386: còn lần đang đi mà không còn gì chờ quyết → mở lần đó; còn mục chờ thì ở danh sách như mọi HV, bấm xử lý mới hỏi. */
  if (moViec && d.lanDangDi && !d.viPham.some(laCho)) return <XuLyDaXong studentId={studentId} lan={d.lanDangDi.id} lop={lop ?? null} dau={dauTai} onClose={onClose} onDone={onDone} onTiep={onTiep} />;
  const daXong = moViec ? dotDaXong(d) : null;
  /* N251 (chủ SP 16/12): việc đã xong / đã đóng vẫn là CHÍNH panel này, đủ nội dung + một dòng trạng thái, vẫn đổi quyết định trong quyền —
     "Chỉ ghi nhận" (`ghiNhan`) và "đã đóng" (`dong`: vi phạm trả lại / xoá / dừng) ở lại đây; lần xử lý / "Không xử lý" mở khung đã xong của đợt (N238). */
  if (daXong && !daXong.dong && !daXong.ghiNhan) return <XuLyDaXong studentId={studentId} lan={daXong.lan} vpIds={daXong.vpIds} lop={lop ?? null} dau={dauTai} onClose={onClose} onDone={onDone} onTiep={onTiep} />;
  const dotGn = daXong?.ghiNhan ? d.viPham.filter((v) => daXong.vpIds.includes(v.id)) : null;
  const daDong = !!daXong?.dong;
  const gnTatCa = ghiNhac(d);
  /* N386: mọi mục đưa vào xử lý được lúc này (đang chờ, vừa bấm ở Lịch sử, đợt vừa ghi nhận), mới → cũ. */
  const mucHop = [...new Map<number, VpDong>([...d.viPham.filter((v) => laCho(v) || (!v.dung && v.trangThai === 'da_ghi_nhan' && tickThem?.includes(v.id))), ...gnTatCa, ...(dotGn ?? [])].map((v) => [v.id, v])).values()]
    .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn) || b.id - a.id);
  /* Mở từ vi phạm mà vi phạm đó đã ở trong lần còn dở (người khác vừa đưa vào), không còn gì chờ → lần đó. */
  if (d.lanDo && !daLuu && (xemLan || (!!tickThem?.length && !mucHop.length))) {
    return <XuLyDaXong studentId={studentId} lan={d.lanDo.id} lop={lop ?? null} dau={dauTai} goiGop={tickThem} onDone={onDone} onTiep={onTiep} onClose={() => { if (mucHop.length) setXemLan(false); else void dong(); }} />;
  }
  /* N386: HV có lần còn dở → hỏi trước khi vào form; đang hỏi thì phía sau là danh sách, chữ và tệp đã nhập vẫn giữ. */
  const hoiLan = xlMo && !!d.lanDo && !taoMoi && !daLuu && mucHop.length > 0;
  const xl = xlMo && !hoiLan;
  /* Mockup v20 D1: dòng loại "Việc · Ý thức & Phối hợp"; dòng 2 tên em · lớp · chip hạn (chỉ khi Xác nhận — việc có hạn). */
  const dau = (han: boolean) => {
    const x = dauViec({ em: { id: d.studentId, ten: d.ten }, lop });
    /* TUYEN-1 (mockup v27 khung base): hạn chỉ ở khối Phụ trách · Hạn — đầu panel không lặp ngày (còn chip khi khối không tải được). */
    /* CV-6 (mockup v30 d7): tiêu đề "Xử lý · {HV}" (tên là link hồ sơ — giữ lối mở hồ sơ), dòng phụ chỉ lớp. */
    /* N246 · mockup v42 c1 (chủ SP duyệt 16/12): MỘT việc mỗi em "Vi phạm · {em}" — cả chờ quyết lẫn bắt buộc. */
    const lienKet = <Link className="text-inherit di-trang" to={duongHoSoHocVien(d.studentId)}>{d.ten}</Link>;
    return { ...x, loai: t('Việc · Ý thức & Phối hợp'), tieu: <span>{xl ? t('Xử lý') : t('Vi phạm')} · {lienKet}</span>, ten: xl ? t('Xử lý') : t('Vi phạm'), duoiTen: <span>· {lienKet}</span>,
      dong2: [lop ?? null, han && d.han && !gv.g ? <ChipHan loai="xu-ly-vi-pham" han={d.han} /> : null] };
  };

  const theoId = new Map<number, VpDong>([...d.viPham, ...gnTatCa].map((v) => [v.id, v]));
  /* GD-19: vi phạm được yêu cầu, còn bắt buộc (chưa "Không xử lý", chưa xử lý) — có thì panel là "Xử lý vi phạm" hai lối. */
  const yc = d.viPham.filter((v) => v.yeuCauXuLy && !v.khongXuLy && (v.trangThai === 'can_xu_ly' || v.lyDoQuaHan === 'xu-ly'));
  const tuHai = addDaysIso(mondayOfDate(homNay), -7);
  const soHaiTuan = d.viPham.filter((v) => !v.dung && v.occurredOn >= tuHai && v.trangThai !== 'da_xu_ly' && v.trangThai !== 'cho_duyet').length;   // Lưu trữ (26/11): bỏ vi phạm Dừng
  const nguoiYc = [...new Set(yc.map((v) => v.reportedByName).filter(Boolean))].join(', ');
  const khoiYc = yc.length > 0 && (
    <div className="flex flex-col gap-1.5 rounded-khung px-3.5 py-3 text-[13px]" style={{ background: 'var(--surface-2)' }}>
      {yc.map((v) => (
        <div key={v.id} className="grid gap-1">
          <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-400">
            {/* PR-39 (N230): bỏ chip "Yêu cầu xử lý" — vi phạm cũ đã bật vẫn ở khối này (việc đã sinh giữ), không nhãn yêu cầu. */}
            {v.reportedByName && <span><b className="font-semibold text-slate-100">{v.reportedByName}</b> · {ngayNgan(v.reportedOn)}</span>}{/* N126 ④: bỏ chữ "ghi" */}
            <span className="ml-auto tabular-nums">{t('Trong 2 tuần:')} <b className="font-semibold text-slate-100">{soHaiTuan}</b> / 3 {t('vi phạm')}</span>
          </p>
          <DsViPham><DongViPham v={v} ngay={ngayNgan(v.occurredOn)} tienTo={dich(v.categoryLabel)} moSan /></DsViPham>
        </div>
      ))}
    </div>
  );
  const chonLoi = yc.length > 0 && (
    <BoLocDoan v8 ariaLabel={t('Cách xử lý')} value={loiDi} onChange={(k) => { setLoiDi(k); lf.datLai(); }}
      muc={[{ key: 'xac-nhan', nhan: t('Xác nhận xử lý') }, { key: 'khong', nhan: t('Không xử lý') }]} />
  );
  /* N246: Chờ xử lý = chờ GVCN quyết / bắt buộc · Lịch sử = Đã ghi nhận (Chỉ ghi nhận / GVCN tự ghi / bị bỏ ra / "Đã xem" cũ) / Không xử lý. Vi phạm Dừng (Lưu trữ) không hiện. */
  const cho = d.viPham.filter(laCho);
  /* N251: vi phạm của việc đã xong (đợt Chỉ ghi nhận) / đã đóng (Dừng) — hiện ngay trong khối như lúc đang làm, không chỉ ở Lịch sử. */
  const dauKhoi = dotGn ?? (daDong ? d.viPham.filter((v) => v.dung) : null);
  const ghiCho = gnTatCa.filter((v) => !dauKhoi?.some((x) => x.id === v.id));
  const lichSu = d.viPham.filter((v) => !v.dung && v.trangThai === 'da_ghi_nhan' && ![...(dauKhoi ?? []), ...ghiCho].some((x) => x.id === v.id));
  const daRut = d.dongThoiGian.flatMap((v) => (v.loai === 'vi-pham' && v.rutLuc && v.coTheKhoiPhuc ? [v] : []));   // Đợt 40b: không có trong `d.viPham`
  /** PR-F: form Xử lý của HV không còn vi phạm chờ quyết, chỉ còn vi phạm đã ghi nhận. */
  const chiGhi = xl && !dauKhoi && !cho.length && ghiCho.length > 0;
  const coVpThat = d.viPham.some((v) => chon.has(v.id));   // nhắc nhở chỉ đi kèm (máy chủ `viPhamChon`)

  /* N146: chỉ bước NÂNG bậc có WL (Nâng 1 bậc · Vượt bậc · WL 3) — "Không nâng" giữ N117, tệp tuỳ chọn (máy chủ `deXuatNangWl`). */
  const canBangChung = cach !== 'giu' && laWl(cheDo === 'xu-ly' ? d.keTiep.kind : loai);
  const loi = dsLoi([
    { khoa: 'vi-pham', nhan: t('Vi phạm'), chon: true },
    ...(cheDo === 'de-xuat' ? [{ khoa: 'loai', nhan: t('Loại'), chon: true }] : []),
    ...(cheDo === 'de-xuat' && loai === 'other' ? [{ khoa: 'ghi-ro', nhan: t('Ghi rõ'), toiThieu: KHAC_TOI_THIEU }] : []),
    /* N56 ③ (chủ SP 20/11): xử lý ĐÚNG BẬC KẾ — Mô tả để trống được (máy ghi "{BẬC} · {vi phạm}"), ngắn mấy cũng lưu (K9-L11). Đề xuất (khác mặc định) giữ bắt buộc. */
    { khoa: 'mo-ta', nhan: cheDo === 'xu-ly' ? t('Mô tả cho TVV') : t('Lý do'), toiThieu: cheDo === 'xu-ly' ? undefined : MO_TA_MIN, toiDa: MO_TA_TOI_DA },
  ], { 'vi-pham': coVpThat ? 'co' : '', loai, 'ghi-ro': tenKhac, 'mo-ta': moTa }).concat(
    /* N117 (chủ SP 02/12): tệp không bắt buộc — chỉ chặn tệp tải lỗi chưa bỏ. N146 (chủ SP 07/12): WL cần ≥ 1 tệp / liên kết RIÊNG (thư cảnh cáo) — tệp gộp từ vi phạm không tính. */
    tep.some((m) => m.loi && !m.daGui) ? [{ khoa: 'tep', nhan: t('Tệp'), lyDo: t('Bỏ tệp lỗi') }]
      : canBangChung && !tep.length ? [{ khoa: 'tep', nhan: t('Tệp'), lyDo: CHU_WL_CAN_BANG_CHUNG }] : []);

  /** `diTiep`: lưu xong sang việc kế (nơi gọi thay nội dung panel) — không tự đóng. Trả `false` khi chưa xong (lỗi / tệp lỗi) để `luuRoiTiep` ở lại. */
  const luuXuLy = async (diTiep = false): Promise<boolean> => {
    lf.bam();
    if (loi.length) return false;
    setBusy(true);
    setLoiLuu(null);
    try {
      /* N146: WL có tệp riêng → tải lên NHÁP trước (máy chủ kiểm bằng chứng lúc chốt); tệp lỗi → chưa lưu, ở lại, chữ + tệp giữ. */
      let dsTep = tep; let nhapId: number | undefined;
      if (canBangChung && tep.length) {
        const n = await api.post<{ id: number }>(`/students/${studentId}/y-thuc/xu-ly/nhap`);
        nhapDo.current = n.id;
        dsTep = await taiTepCho(tep.map((x) => ({ ...x, xong: undefined, tuId: undefined, loi: undefined, daGui: undefined })), { ownerType: 'discipline_measure', ownerIds: [n.id] });
        setTep(dsTep);
        const loiTep = dsTep.filter((x) => !x.xong).length;
        if (loiTep) { setLoiLuu(t('Chưa lưu — {n} tệp tải lỗi', { n: loiTep })); return false; }
        nhapId = n.id;
      }
      const het = Date.now() + HOAN_TAC_MS;
      const m = await api.post<XuLyView & { viecSinh?: ViecSinh[] }>(`/students/${studentId}/y-thuc/xu-ly`, {
        violationIds: [...chon], note: moTa.trim(), idempotencyKey, bacDaThay: d.bac,
        tepBo: [...tepBo], nhapId, moLuc: moLuc.current, taoMoi, khongNang: cach === 'giu' || undefined,
      });
      nhapDo.current = null;
      await taiAnh(m.id);
      /* OV-11c (CV-7): báo nơi gọi TRƯỚC khi làm mới — Công việc giữ chỗ dòng (mờ + gạch) và panel ở lại bước "Đã lưu · Tệp hoặc liên kết". */
      const traNhap = xoaNhap();
      onDone?.();
      lamMoi();
      return await xongTep(m.id, m.nhan, dsTep, traNhap, diTiep, { ds: m.viecSinh ?? [], het });
    } catch (e: any) {
      /* N386: vừa có lần khác đang đi (người khác lưu / gửi) → tải lại = hiện hộp hỏi, chữ và tệp giữ, không báo lỗi suông. */
      if (e instanceof ApiError && e.status === 409 && e.details?.lanDangDi) { setTaoMoi(false); reload(); }
      else if (e instanceof ApiError && e.status === 409 && e.details?.duBa) { toast.push('error', e.message); reload(); }   // N524 ⑤: vi phạm thứ ba vừa ghi → form thành "gửi Head", chữ và tệp giữ
      else if (e instanceof ApiError && e.status === 409) {
        toast.push('error', t('Bậc vừa đổi — đã mở lại với bậc mới.'));
        reload();
      } else { setLoiLuu(e.message); if (e?.status === 400 && chon.size > 1) reload(); }   // vi phạm vừa bị người khác xoá → danh sách cập nhật, chữ giữ; chỉ có một vi phạm thì không nạp lại (hết vi phạm là form tự đóng, mất chữ)
      return false;
    } finally { setBusy(false); }
  };

  const cauXong = (nhan: string) => t('Đã xác nhận {nhan} cho {ten}.', { nhan: bacDu(dich(nhan)), ten: d.ten });
  /** Tải tệp chờ vào lần xử lý vừa lưu; xong hết (hoặc không có tệp) → toast + đóng panel. Tệp lỗi → ở lại chỗ tệp, `Thử lại` (lần xử lý đã lưu). */
  /** [XM 5] (PTA 11/11 duyệt): Hoàn tác ở toast = xoá hẳn lần vừa lưu (máy chủ chỉ nhận khi người vừa lưu, TVV chưa ghi, chưa có lần sau); chữ Mô tả trả lại nháp. */
  const hoanTac = async (id: number, traNhap?: () => void): Promise<boolean> => {
    try {
      await api.post(`/y-thuc/xu-ly/${id}/hoan-tac`);
      traNhap?.(); setVua(null); lamMoi(); onDone?.();
      baoDoi?.({ loai: 'xu_ly', id: studentId, han: null, taiLai: true });   // PR-48 ④: sau `onDone` (nó giữ dòng "✓") — việc mở lại, danh sách tải lại một lần
      toast.push('ok', t('Đã hoàn tác — vi phạm về như trước.'));
      return true;
    } catch (e: any) { toast.push('error', e.message); return false; }
  };
  const xongTep = async (id: number, nhan: string, ds: TepChoMuc[], traNhap?: () => void, diTiep = false, sinh: Pick<MucVuaSinh, 'ds' | 'het'> = { ds: [] }): Promise<boolean> => {
    const kq = ds.some((x) => !x.xong) ? await taiTepCho(ds, { ownerType: 'discipline_measure', ownerIds: [id] }) : ds;
    setTep(kq);
    if (kq.every((x) => x.xong)) {
      /* Đợt 42e: ở lại thì việc vừa giao (TVV báo PH, Meeting) và Hoàn tác nằm ngay đầu khung; sang việc kế thì chỉ thông báo. */
      const taiCho = !diTiep && sinh.ds.length > 0;
      if (!taiCho) toast.hoanTac(cauXong(nhan), () => void hoanTac(id, traNhap));
      /* Chữ đã lưu — xoá khỏi ô. Sang việc kế: nơi gọi thay panel; không thì ở lại, hiện lần vừa lưu (K6-02). */
      setMoTa(''); if (!diTiep) setVua({ lan: id, vpIds: [], sinh: taiCho ? { ...sinh, hoan: kemViecChinh(() => hoanTac(id, traNhap)) } : null });
      return true;
    }
    setDaLuu({ id, loai: 'xu-ly', nhan });
    return false;
  };

  /**
   * #6 (mockup #1346 K1–K2): MỘT nút "Gửi QL duyệt" = tạo nháp (chủ của tệp) → tải tệp chờ → gửi. Tệp lỗi → chưa gửi (QL chưa thấy gì), ở lại, chữ giữ;
   * Thử lại = làm lại từ đầu (máy chủ dọn nháp cũ của cùng người · cùng em, tải lại mọi tệp) — form có thể đã sửa giữa hai lần.
   */
  const guiDeXuat = async (diTiep = false): Promise<boolean> => {
    lf.bam();
    if (loi.length) return false;
    setBusy(true); setLoiLuu(null);
    try {
      const m = await api.post<{ id: number; nhan: string }>(`/students/${studentId}/y-thuc/de-xuat`, {
        kind: loai, customName: loai === 'other' ? tenKhac.trim() : undefined, violationIds: [...chon], note: moTa.trim(), moLuc: moLuc.current, taoMoi,
      });
      nhapDo.current = m.id;
      const kq = await taiTepCho(tep.map((x) => ({ ...x, xong: undefined, tuId: undefined, loi: undefined, daGui: undefined })), { ownerType: 'discipline_measure', ownerIds: [m.id] });
      setTep(kq);
      const loiTep = kq.filter((x) => !x.xong).length;
      if (loiTep) { setLoiLuu(t('Chưa gửi — {n} tệp tải lỗi', { n: loiTep })); return false; }
      const sinh = (await api.post<{ viecSinh?: ViecSinh[] }>(`/y-thuc/xu-ly/${m.id}/gui`, { taoMoi })).viecSinh ?? [];
      nhapDo.current = null;
      /* Ảnh sau khi gửi (không vào nháp): tệp lỗi → Thử lại tạo nháp MỚI, ảnh đã vào nháp cũ sẽ mất theo nháp bị dọn. */
      await taiAnh(m.id);
      xoaNhap(); setMoTa(''); lamMoi(); onDone?.();
      /* MA-QL-VIEC: QL / Quản trị áp thẳng (máy chủ chốt ngay) — sai thì Thu hồi ở lần xử lý. */
      if (diTiep || !sinh.length) toast.push('ok', d.qlApThang ? cauXong(m.nhan) : t('Đã gửi Head duyệt {nhan} cho {ten}. Head trả lời trong {n} ngày.', { nhan: bacDu(dich(m.nhan)), ten: d.ten, n: hanDuyetNgay(homNay) }));
      if (!diTiep) setVua({ lan: m.id, vpIds: [], sinh: sinh.length ? { ds: sinh } : null });   // K6-02: ở lại, khung lần vừa gửi
      return true;
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 409 && e.details?.lanDangDi) { setTaoMoi(false); reload(); }   // N386: như `luuXuLy`
      else setLoiLuu(e.message);
      return false;
    } finally { setBusy(false); }
  };

  /* ---------------------------------------------------------------- bước 2: đã lưu */
  if (daLuu?.loai === 'xu-ly') {
    /* [XM 5]: chỉ còn khi tệp tải lỗi — lần xử lý ĐÃ lưu; Thử lại tải phần dở, Đóng = bỏ tệp lỗi (thêm sau ở panel lần xử lý). */
    const thuLai = async () => { setBusy(true); try { await xongTep(daLuu.id, daLuu.nhan, tep); } finally { setBusy(false); } };
    const xong = <button type="button" className="btn btn-primary min-h-[40px] px-4 font-bold" disabled={busy} onClick={() => void thuLai()}>{t('Thử lại')}</button>;
    return (
      <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} hocVien={d.ten} onDong={() => { toast.push('ok', cauXong(daLuu.nhan)); onClose(); }} dau={dau(false)}
        chan={{ v3: true, chinh: xong, dongTren: <span className={`font-semibold ${LOP_DA_LUU}`}>✓ {t('Đã lưu')}</span> }}>
        <div className="flex flex-col gap-5 pt-4">
          <div className="flex flex-col gap-2 rounded-khung border px-4 py-3.5" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
            <span className="text-sm font-bold text-ok">✓ {t('Đã xác nhận')}</span>
            <p className="m-0 text-sm text-slate-200">{bacDu(dich(daLuu.nhan))} · {t('{n} vi phạm', { n: chon.size })} · {ngayNgan(homNay)}</p>
            <TepCho value={tep} onChange={setTep} khoa={busy} onThuLai={() => void thuLai()} />
          </div>
          <div className="max-sm:hidden">{xong}</div>
        </div>
      </KhungPanel>
    );
  }
  /* ---------------------------------------------------------------- GD-19: lối "Không xử lý" (mockup ⑪ K6a–c) */
  if (yc.length > 0 && loiDi === 'khong') {
    const loiKx = lyDo.trim().length < LY_DO_KHONG_TOI_THIEU ? [{ khoa: 'ly-do', nhan: t('Lý do'), lyDo: t('Ít nhất {n} ký tự', { n: LY_DO_KHONG_TOI_THIEU }) }] : [];
    const hoanTacKx = async (ids: number[]) => {
      let hong = 0;
      for (const id of ids) { try { await api.post(`/violations/${id}/khong-xu-ly/hoan-tac`); } catch { hong++; } }
      if (!hong) setVua(null);
      lamMoi(); onDone?.();
      toast.push(hong ? 'error' : 'ok', hong ? t('Chưa hoàn tác được — thử lại.') : t('Đã hoàn tác'), { key: 'khong-xu-ly' });
    };
    const luuKx = async (diTiep: boolean): Promise<boolean> => {
      lf.bam();
      if (loiKx.length) return false;
      setBusy(true); setLoiLuu(null);
      const da: number[] = [];
      try {
        for (const v of yc) { await api.post(`/violations/${v.id}/khong-xu-ly`, { lyDo: lyDo.trim() }); da.push(v.id); }
        lamMoi(); onDone?.(); setLyDo('');
        toast.hoanTac(t('Đã lưu · Không xử lý · {ten}', { ten: d.ten }), () => void hoanTacKx(da), { key: 'khong-xu-ly' });
        if (!diTiep) setVua({ lan: null, vpIds: da });
        return true;
      } catch (e: any) {
        if (da.length) { lamMoi(); onDone?.(); }
        setLoiLuu(e.message); return false;
      } finally { setBusy(false); }
    };
    const luuK = (diTiep: boolean) => { setBam(diTiep ? 'tiep' : 'luu'); void (diTiep && onTiep ? luuRoiTiep(() => luuKx(true), onTiep) : luuKx(false)); };
    return (
      <KhungPanel hd="xu-ly-vi-pham" tieuDe={t('Xử lý vi phạm')} hocVien={d.ten} onDong={() => onClose()} dau={dau(true)}
        quyChe={QUY_CHE_KHONG_XU_LY}
        chan={{
          daSua: !!lyDo.trim(), conThieu: lf.conThieu(loiKx),
          chinh: <NutVaTiep coDong={false} busy={busy} bam={bam} luu={luuK} tiep={onTiep ? { ten: null, lam: () => {} } : undefined} chuTiep={t('Lưu · việc tiếp ›')} chu={t('Lưu không xử lý')} />,
          trai: busy || loiLuu ? <TrangThaiLuu tt={busy ? 'dang' : 'loi'} loi={loiLuu} onThuLai={() => void luuKx(false)} /> : <span className="text-slate-400">{t('Chưa lưu')}</span>,
        }}>
        <div className="flex flex-col gap-4 pt-4">
          {khoiYc}
          <div>{chonLoi}</div>
          <Truong nhan={t('Lý do')} phuNhan={t('gửi {x}', { x: nguoiYc || t('người ghi') })} batBuoc loi={lf.loiCua(loiKx, 'ly-do')}>
            <textarea className="field w-full" {...lf.o(loiKx, 'ly-do')} rows={3} value={lyDo} readOnly={busy} maxLength={500} onChange={(e) => setLyDo(e.target.value)} />
          </Truong>
        </div>
      </KhungPanel>
    );
  }

  /* ---------------------------------------------------------------- bước 1 */
  const bacKe = d.keTiep;
  /* "Chèn" và chữ máy tự ghi khi Mô tả trống (N56 ③, `moTaTuDong` máy chủ) — cùng một câu: bậc kế · các vi phạm đang chọn. */
  const khongNang = cach === 'giu' && cheDo === 'xu-ly';
  const cauChen = chon.size ? [khongNang ? `**${dich(TEN_KHONG_NANG)}**` : bacKe ? `**${dich(bacKe.nhan)}**` : null,   // N156: ĐÚNG câu máy ghi (`xuLy.ts` moTaTuDong) — bậc đậm
    [...new Set([...chon].map((id) => theoId.get(id)?.ten).filter(Boolean))].join(', ')].filter(Boolean).join(' · ') : '';
  /* Mô tả lập sẵn của máy chủ đếm MỌI mục đang chờ; đang tích thì đếm đúng số mục sẽ vào lần này (cùng hàm, cùng câu). N524: theo cách đang chọn. */
  const [bacTich, kindTich] = khongNang ? [TEN_KHONG_NANG, 'other'] : cach === 'nang' ? [bacKe?.nhan ?? null, bacKe?.kind ?? null]
    : [loai ? (loai === 'other' && tenKhac.trim()) || MEASURE_KIND_LABEL[loai as keyof typeof MEASURE_KIND_LABEL] : null, loai || null];
  const moTaTich = xl && chon.size ? moTaDangTich([...chon].flatMap((id) => theoId.get(id)?.occurredOn ?? []), bacTich, kindTich, cach === 'nang' ? null : cach) : null;
  const gvTich = moTaTich && gv.g?.moTaTuDong ? { ...gv, g: { ...gv.g, moTaTuDong: moTaTich } } : gv;
  const du = chon.size >= VI_PHAM_TOI_DA_LAN;   // N384: đủ 8 mục → ô chưa tích mờ đi
  const doi = (id: number) => setChon((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else if (n.size < VI_PHAM_TOI_DA_LAN) n.add(id); return n; });
  /** L61: cờ Trả lại + yêu cầu đang mở của từng vi phạm — đi cùng khối giao việc (không request thêm). */
  const traCua = new Map((gv.g?.viPham ?? []).map((x) => [x.id, x]));
  /* audit: nút bấm biến mất khi đổi chế độ → đưa focus tới ô tích đầu / lại nút Xử lý, người dùng bàn phím không rơi về đầu trang. */
  const vaoForm = (ids: number[]) => { setChon(new Set(ids)); setXl(true); setTraMo(null); lf.datLai();
    requestAnimationFrame(() => document.getElementById(lf.oId('vi-pham'))?.querySelector<HTMLInputElement>('input[type=checkbox]')?.focus()); };
  const moXl = () => vaoForm(tichSan([...cho, ...ghiCho], [], VI_PHAM_TOI_DA_LAN));
  /** N386: "Đưa vào lần đang có" → mở lần đó, Hoàn tác trên thông báo (như `GopViPham`). Lỗi ném lại cho hộp; số chỗ có thể vừa đổi nên tải lại. */
  const vaoLanDo = async (ids: number[]) => {
    const l = d.lanDo!;
    const dat = (body: { them?: number[]; bo?: number[]; hoanTac?: true }) => api.patch(`/discipline-measures/${l.id}/vi-pham`, body);
    try { await dat({ them: ids }); } catch (e) { if (e instanceof ApiError && e.status) reload(); throw e; }
    setVua({ lan: l.id, vpIds: [] }); setXl(false); lamMoi(); onDone?.();
    toast.hoanTac(t('Đã thêm {n} mục vào {nhan}', { n: ids.length, nhan: bacDu(dich(l.nhan)) }), () => void dat({ bo: ids, hoanTac: true })
      .then(() => { setVua(null); lamMoi(); gv.reload(); onDone?.(); }).catch((e) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'))));
  };
  const thoiXl = () => { setXl(false); setTaoMoi(false); setLoiLuu(null); lf.datLai(); requestAnimationFrame(() => nutXl.current?.focus()); };
  /** N246 (2): "Chỉ ghi nhận" — mọi vi phạm chờ quyết của em → Đã ghi nhận, việc xong; Hoàn tác 60 s trên thông báo (máy chủ `chiGhiNhan` / `hoanTacGhiNhan`). */
  const chiGhiNhan = async () => {
    const doc = () => { lamMoi(); gv.reload(); onDone?.(); };
    setBusy(true);
    try {
      const r = await api.post<{ ids: number[] }>(`/students/${studentId}/y-thuc/ghi-nhan`);
      doc(); setMoLs(true);   // N251: panel ở lại — vi phạm vừa ghi nhận hiện ngay ở Lịch sử
      toast.hoanTac(t('Đã ghi nhận · {n} vi phạm · {ten}', { n: r.ids.length, ten: d.ten }),
        () => void api.post(`/students/${studentId}/y-thuc/ghi-nhan/hoan-tac`).then(doc, (e) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'))), { key: 'ghi-nhan' });
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  /** N158 ④ · N246: Khôi phục vi phạm Đã ghi nhận về Chờ GVCN quyết (việc sinh lại) — Hoàn tác trên thông báo. */
  const khoiPhuc = async (v: { id: number }) => {
    const doc = () => { lamMoi(); gv.reload(); onDone?.(); };
    try {
      await api.post(`/violations/${v.id}/khoi-phuc`);
      doc();
      toast.hoanTac(t('Đã khôi phục về Chờ xử lý'), () => void api.post(`/violations/${v.id}/khoi-phuc/hoan-tac`).then(doc, (e) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'))));
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); }
  };
  const lucGn = dotGn?.map((v) => v.ghiNhanLuc!).sort().pop() ?? null;
  const boiGn = dotGn?.find((v) => v.ghiNhanLuc === lucGn)?.ghiNhanBoiName ?? null;
  /** N251: bỏ Hoàn thành = đổi ý "Chỉ ghi nhận" — Hoàn tác (60 s, máy chủ kiểm); quá hạn (409) thì Khôi phục từng vi phạm về Chờ GVCN quyết. Việc sinh lại, panel về chờ quyết. */
  const boGhiNhan = async () => {
    if (!dotGn || busy) return;
    setBusy(true);
    try {
      try { await api.post(`/students/${studentId}/y-thuc/ghi-nhan/hoan-tac`); } catch (e) {
        if (!(e instanceof ApiError && e.status === 409)) throw e;
        for (const v of dotGn) await api.post(`/violations/${v.id}/khoi-phuc`);
      }
      lamMoi(); gv.reload(); onDone?.();
    } catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); reload(); } finally { setBusy(false); }
  };
  /** N251: đổi "Chỉ ghi nhận" → Xử lý: chế độ xử lý, tích sẵn vi phạm của đợt (đưa lại vào lần này — máy chủ nhận vi phạm Đã ghi nhận). */
  const xuLyLai = () => { if (dotGn) vaoForm(tichSan([...dotGn, ...ghiCho], dotGn.map((v) => v.id), VI_PHAM_TOI_DA_LAN)); };
  /* N292 ③: thành phần chung `TrangThaiViec`. */
  const oHt = !dotGn ? undefined : <TrangThaiViec xong dang={busy} title={t('Bấm để bỏ hoàn thành')} onClick={d.canManage ? () => void boGhiNhan() : undefined} />;
  /* N251: việc đã xong / đã đóng không còn tuyến máy chủ (tuyến chỉ có khi còn chờ / có lần) — dựng từ chính vi phạm, cùng tên bước máy chủ (`tuyen.ts dungChoXuLy`). */
  const tuyenDot: Tuyen | null = !d.tuyen && dauKhoi?.length ? {
    loai: 'vi_pham', khoa: `dot${studentId}`, tieuDe: dotGn ? t('Vi phạm · đã ghi nhận') : t('Vi phạm · đã đóng'), em: { id: studentId, ten: d.ten, lop: lop ?? null },
    xong: dotGn ? 2 : 1, tong: 2, soDang: 0, ketThuc: true,
    buoc: [
      { khoa: 'ghi', ten: t('GV ghi {n} vi phạm', { n: dauKhoi.length }), trangThai: 'xong', chiTiet: null, laToi: false, han: null, cha: null, cungLuc: false, khongQuyen: false,
        nguoi: [...new Set(dauKhoi.map((v) => v.reportedByName).filter(Boolean))].join(', ') || null, ngay: dauKhoi.map((v) => v.occurredOn).sort().pop() ?? null,
        coNoiDung: true, nhanNd: 'vi_pham', noiDung: dauKhoi.map((v) => `${ngayNgan(v.occurredOn)} · ${v.ten}${v.reportedByName ? ` · ${v.reportedByName}` : ''}`).join('\n') },
      { khoa: 'xu_ly', ten: TEN_GHI_NHAN_XU_LY, trangThai: dotGn ? 'xong' : 'bo', chiTiet: dotGn ? t('Chỉ ghi nhận') : t('Đã đóng'), nguoi: boiGn, laToi: false, ngay: lucGn,
        han: null, cha: null, cungLuc: false, coNoiDung: false, khongQuyen: false },
    ],
  } : null;
  /* PR-F: xử lý vi phạm đã ghi nhận — máy chủ chưa có tuyến (chỉ có khi còn chờ quyết / có lần) → dựng trước các bước sẽ sinh, cùng tên bước máy chủ. */
  const vpTich = d.viPham.filter((v) => chon.has(v.id));
  const buocCho = { trangThai: 'cho', laToi: false, ngay: null, han: null, cha: null, cungLuc: false, coNoiDung: false, khongQuyen: false } as const;
  const tuyenXl: Tuyen | null = xl && !d.tuyen && vpTich.length ? {
    loai: 'vi_pham', khoa: `em${studentId}`, tieuDe: t('Vi phạm'), em: { id: studentId, ten: d.ten, lop: lop ?? null }, xong: 1, tong: 3, soDang: 1, ketThuc: false,
    buoc: [
      { ...buocCho, khoa: 'ghi', ten: t('GV ghi {n} vi phạm', { n: vpTich.length }), trangThai: 'xong', chiTiet: null, ngay: vpTich.map((v) => v.occurredOn).sort().pop() ?? null,
        nguoi: [...new Set(vpTich.map((v) => v.reportedByName).filter(Boolean))].join(', ') || null },
      { ...buocCho, khoa: 'xu_ly', ten: t('GVCN xử lý'), trangThai: 'dang', chiTiet: bacKe ? bacDu(dich(bacKe.nhan)) : null, nguoi: d.gvcn ?? null, laToi: true, viec: { loai: 'xu_ly', id: studentId } },
      { ...buocCho, khoa: 'bao_ph', ten: t('TVV trao đổi với PH'), chiTiet: null, nguoi: d.tvv ?? t('TVV') },
    ],
  } : null;
  const tuyenPanel = d.tuyen ?? tuyenXl ?? tuyenDot;
  /** Chữ nhỏ + chấm sau người ghi (chủ SP 08/12: không hộp nhãn, không nền dòng — có chữ, không chỉ màu). */
  const nhanNho = (chu: string, loai: 'cho' | 'tra' | 'ok') => (
    <span className="whitespace-nowrap"><span aria-hidden className={`mb-px mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle ${loai === 'tra' ? 'bg-bad' : loai === 'cho' ? 'bg-soon' : 'bg-ok'}`} />{chu}</span>
  );
  const dongVp = (v: VpDong, ls = false, gn = false) => {
    const trong = chon.has(v.id);
    const bb = !!v.yeuCauXuLy && !v.khongXuLy;
    const tl = traCua.get(v.id);
    /* mockup v35 `dongVp`: bỏ tích → đi đâu (N246: Đã ghi nhận ngay) · đã trả lại · bắt buộc (RC03 (b): không lặp tên người ghi). Lịch sử: Đã ghi nhận · người / Không xử lý. */
    /* N302 ①: loại trạng thái đứng trước loại vi phạm, "Vừa ghi" sau tên, câu dài xuống dưới tên. */
    const vua = xl && vuaGhi && tickThem?.includes(v.id);
    const nhan = vua || v.quaCu || v.deXuatNangBac ? <>{vua ? <span className="vp-moi">{t('Vừa ghi')}</span> : v.quaCu && <NhanQuaCu />} {v.deXuatNangBac && <NhanDeXuat />}</> : null;
    const loaiTt = ls ? (xl ? null : v.dung ? t('Đã dừng (Lưu trữ)') : v.khongXuLy ? t('Không xử lý') : t('Đã ghi nhận')) : gn ? (v.chiNhac ? t('Nhắc nhở') : t('Đã ghi nhận')) : null;
    const nhom = dich(v.categoryLabel);
    const cau = ls ? (xl ? (trong ? nhanNho(t('đưa lại vào lần này'), 'ok') : null) : !v.dung && !v.khongXuLy && v.ghiNhanBoiName && v.ghiNhanBoiName !== v.reportedByName ? t('Đã ghi nhận · {ten}', { ten: v.ghiNhanBoiName }) : null)
      : gn ? null
      : xl && !trong ? nhanNho(bb ? t('bắt buộc · ở lại Chờ xử lý') : taoMoi ? t('ở lại Chờ xử lý') : t('→ Đã ghi nhận'), 'cho')
      : tl?.traLai ? nhanNho(t('đã trả lại · chờ {ten} sửa', { ten: tl.traLai.nguoiNhan ?? v.reportedByName ?? t('GV') }), 'tra')
      : bb ? nhanNho(t('bắt buộc'), 'cho') : null;
    const nut = xl ? null
      : ls || gn ? (!v.khongXuLy && !v.dung && !v.chiNhac && d.canManage ? <button type="button" className="btn btn-sm min-h-[44px] shrink-0 sm:min-h-[30px]" onClick={() => void khoiPhuc(v)}>{t('Khôi phục')}</button> : null)
      : tl?.coTheTraLai && !tl.traLai && traMo !== v.id ? <button type="button" className="btn btn-sm min-h-[44px] shrink-0 sm:min-h-[30px]" onClick={() => setTraMo(v.id)}>{t('Trả lại')}</button> : null;
    const ten = tl?.nguoiGhi ?? v.reportedByName;
    /* N313 ①: nhóm Chờ xử lý — dòng có lời GV mở sẵn (`moSan`); Đã ghi nhận / lịch sử không. */
    return (
      <DongViPham key={v.id} v={v} ngay={ngayNgan(v.occurredOn)} bo={xl && !trong && !ls} nhat={gn} nguoi={v.reportedByName} moSan={!ls && !gn && !!v.moTa?.trim()}
        truoc={xl ? <label className="-m-3 block cursor-pointer p-3"><input type="checkbox" className="block h-[18px] w-[18px] accent-[color:var(--accent)]" checked={trong} disabled={!trong && du} onChange={() => doi(v.id)}
          aria-label={t('Đưa vào xử lý: {ten} {ngay}', { ten: v.ten, ngay: ngayNgan(v.occurredOn) })} /></label> : undefined}
        tienTo={loaiTt ? [loaiTt, nhom !== v.ten && nhom].filter(Boolean).join(' · ') : nhom} nhan={nhan} nut={nut} duoi={cau}>
        {traMo === v.id && (
          <div>
            <KhoiTraLai khoa={`vp-${v.id}`} veAi={ten ?? null} hn={homNay ?? ''} nutGui={ten ? t('Trả lại {ten}', { ten }) : t('Trả lại')} onHuy={() => setTraMo(null)}
              onGui={async (lyDo) => { await traLai(v.id, lyDo); setTraMo(null); }} />
          </div>
        )}
      </DongViPham>
    );
  };

  /* GD-4d (lời 36, ⑤ D1a / D1b): chân = nút việc · "Lưu · việc tiếp ›" (chính, khi còn việc kế) — dùng lại `NutVaTiep` + `luuRoiTiep`
     (chỉ sang việc kế khi máy chủ đã nhận và tệp tải xong). N305 ④: bỏ "Thôi", ra bằng "Đóng" / ✕ (chữ đang gõ còn ở nháp). */
  const hanh = (diTiep: boolean) => (cheDo === 'xu-ly' ? luuXuLy(diTiep) : guiDeXuat(diTiep));
  const luu = (diTiep: boolean) => { setBam(diTiep ? 'tiep' : 'luu'); void (diTiep && onTiep ? luuRoiTiep(() => hanh(true), onTiep) : hanh(false)); };
  const nutChinh = <NutVaTiep coDong={false} busy={busy} bam={bam} luu={luu} tat={!coVpThat} tiep={onTiep ? { ten: null, lam: () => {} } : undefined} chuTiep={cheDo === 'xu-ly' || d.qlApThang ? t('Lưu · việc tiếp ›') : t('Gửi Head duyệt · việc tiếp ›')}
    chu={cheDo === 'xu-ly' || d.qlApThang ? t('Lưu xử lý · {n} vi phạm', { n: chon.size }) : t('Gửi Head duyệt · {n} vi phạm', { n: chon.size })} />;
  /* Lựa chọn bậc của từng cách (máy chủ kiểm lại `deXuatHopLe`). */
  const thangHv = thangCua(d.rf);   // N568: RF thang riêng
  const bacGiu = thangHv.filter((x) => x.bac <= d.bac).map((x) => x.kind).reverse();
  const bacVuot = thangHv.filter((x) => x.bac > d.keTiep.bac).map((x) => x.kind);
  const chipCua: Record<Exclude<Cach, 'nang'>, string[]> = { giu: bacGiu, vuot: bacVuot, ngoai: [...LOAI_DE_XUAT] };
  const chonCach = (c: Cach) => { setCach(c); setLoai(c === 'nang' || c === 'ngoai' ? '' : chipCua[c][0] ?? ''); lf.datLai(); };   // K9-L15: ngoài thang thì người bấm tự chọn loại
  /* N126 ③: nút chọn bậc / Bậc kế — nhãn ngắn ("WL1"). */
  const tenBac = (k: string) => bacDu(dich(MEASURE_KIND_LABEL[k as keyof typeof MEASURE_KIND_LABEL] ?? k));
  const soNgayQl = hanDuyetNgay(homNay);   // Hạn mặc định › QL trả lời Chờ duyệt — cùng số máy chủ dùng (`hanDuyetMacDinh`)
  const hanQl = hanTheoNgay(homNay, soNgayQl);
  const tuyenVe = xl && khongNang ? khongNangBac(tuyenPanel, TEN_KHONG_NANG) : xl && cheDo === 'de-xuat' ? quaHeadDuyet(cach === 'giu' ? khongNangBac(tuyenPanel, '') : tuyenPanel, d.qlApThang ? null : soNgayQl, loai === 'other' ? tenKhac.trim() || tenBac(loai) : loai ? tenBac(loai) : null) : tuyenPanel;
  const CACH: { k: Cach; ten: string; phu: string; tat?: boolean }[] = [
    { k: 'nang', ten: t('Nâng 1 bậc'), phu: bacKe ? `${d.bacNhan ? bacDu(dich(d.bacNhan)) : t('Chưa có')} → ${bacDu(dich(bacKe.nhan))}` : '' },
    { k: 'giu', ten: d.duBa ? t('Không nâng bậc VP') : t('Báo PH, không nâng bậc'), phu: d.bacNhan ? t('Giữ {nhan}', { nhan: bacDu(dich(d.bacNhan)) }) : t('Chưa có bậc'), tat: d.duBa && !bacGiu.length },
    { k: 'vuot', ten: t('Vượt bậc'), phu: bacVuot.length ? t('Lên {nhan} trở lên', { nhan: tenBac(bacVuot[0]) }) : O_TRONG, tat: !bacVuot.length },
    { k: 'ngoai', ten: t('Ngoài thang'), phu: t('WL3 · Meeting · Đình chỉ · Khác') },
  ];
  /* N126 ⑲: lối "Không xử lý" chỉ có với vi phạm ĐƯỢC YÊU CẦU (máy chủ `khongXuLy`) — không có thì không chỉ tới nó. */
  const lyDoKhongGiu = yc.length ? t('HV chưa có bậc — dùng Không xử lý') : t('HV chưa có bậc để giữ');
  const onDong = () => void dong();
  const so = (n: number) => <span className="inline-grid h-5 min-w-[22px] place-items-center rounded-khung border px-1.5 text-xs font-semibold tabular-nums" style={{ background: 'var(--surface)', borderColor: 'var(--line-strong)' }}>{n}</span>;

  /* N158 · L61 (mockup v35 v1–v4, v9): KHỐI VI PHẠM nổi ngay dưới Mô tả — "Chờ xử lý · n" + nút "Xử lý vi phạm · n" → ô tích trên dòng (tích sẵn cả cụm) + form;
     nhóm gập "Lịch sử" (Khôi phục · trong chế độ xử lý: tích lại = đưa vào lần này). Trả lại trên dòng (người có quyền, ngoài chế độ xử lý). */
  const coLoai = cach !== 'nang' && cheDo === 'de-xuat' && (cach !== 'giu' || chipCua.giu.length > 1);
  /* Hậu quả đặt ngay dưới lựa chọn (chủ SP 12/11) — không chỉ bằng màu: có ⚠ + chữ. */
  const quaHead = cheDo === 'de-xuat' && (
    <p role="note" className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 rounded-lg border border-soon-line bg-soon-bg px-3 py-2.5 text-sm leading-snug text-slate-100">
      <span aria-hidden className="font-bold text-soon">⚠</span>
      <span><b className="font-semibold">{t('Khác mặc định → sẽ gửi Head duyệt.')}</b> {t('Head duyệt trong {n} ngày (tới {ngay}); quá hạn giữ: {nhan}.', { n: soNgayQl, ngay: ngayNgan(hanQl), nhan: loai ? (loai === 'other' && tenKhac.trim() ? tenKhac.trim() : tenBac(loai)) : O_TRONG })}</span>
    </p>
  );
  const form = xl && (
    <section aria-label={t('Xử lý')} className="muc-pn">
      <DauMuc chu={t('Xử lý')} />
      <div className="xl-the">
        {chonLoi && <Truong nhan={t('Cách xử lý')} as="div">{chonLoi}</Truong>}
        {/* CV-6 (mockup v30 d7): "Bậc xử lý" là MỘT nút đoạn — mục đầu "{bậc kế} · kế tiếp". L15: không ⓘ — bậc hiện tại ở Mô tả, TVV ở Tuyến. Cách không dùng được ẩn. */}
        <Truong nhan={t('Bậc xử lý')} as="div">
          <div className="grid gap-2">
            <div><BoLocDoan v8 ariaLabel={t('Bậc xử lý')} value={cach} onChange={(k) => { if (!busy) chonCach(k); }}
              /* N126 ⑲ (chủ SP chọn A): "Không nâng" LUÔN hiện; đủ 3 vi phạm mà HV chưa có bậc → mờ + lý do (không ẩn). Vượt bậc không có thì vẫn ẩn. */
              muc={CACH.filter((c) => c.k === 'giu' || !c.tat).map((c) => ({ key: c.k, title: c.phu ? bacDu(c.phu) : undefined, tat: c.k === 'giu' && c.tat ? lyDoKhongGiu : undefined,
                nhan: c.k === 'nang' ? (bacKe ? t('{nhan} · kế tiếp', { nhan: bacDu(dich(bacKe.nhan)) }) : c.ten) : c.ten }))} /></div>
            {d.chuoi.soXuLy === 0 && !d.khai && d.coTheKhai && onKhai && (
              <p className="m-0 text-xs text-slate-300">
                <button type="button" title={t('Đã có mức độ vi phạm từ trước?')} className="link inline-flex min-h-[44px] items-center appearance-none border-0 bg-transparent p-0 sm:min-h-0" onClick={() => onKhai(d.studentId)}>{t('Xác nhận cấp bậc')}</button>
              </p>
            )}
            {!coLoai && quaHead}
          </div>
        </Truong>
        {coLoai && (
          <Truong nhan={cach === 'vuot' ? t('Lên bậc') : cach === 'giu' ? t('Giữ bậc') : t('Loại')} batBuoc as="div" loi={lf.loiCua(loi, 'loai')}>
            <div className="grid gap-2">
              <div className="flex flex-wrap gap-1.5" id={lf.oId('loai')}>
                {chipCua[cach].map((k) => <NutChon dau={null} key={k} chon={loai === k} onClick={() => setLoai(k)}>{tenBac(k)}</NutChon>)}
              </div>
              <OKhac hien={loai === 'other'} value={tenKhac} onChange={setTenKhac} goiY={t('Ví dụ: Gặp phụ huynh tại trung tâm')}
                id={lf.oId('ghi-ro')} onBlur={lf.roi('ghi-ro')} loi={lf.hien('ghi-ro') ? kiemGhiRoKhac(tenKhac) : null} />
              {quaHead}
            </div>
          </Truong>
        )}
        <Truong nhan={cheDo === 'xu-ly' ? t('Mô tả cho TVV') : t('Lý do')} batBuoc={cheDo !== 'xu-ly'} tuyChon={cheDo === 'xu-ly'} as="div" loi={lf.loiCua(loi, 'mo-ta')}>
          {/* NT-SUA P1-3 (PTA chốt): ghi nhận việc đã làm (đầu ra của xử lý) → nói lý do ngay tại ô, không điền sẵn chữ mẫu. */}
          <div className="min-w-0"><OSoan id={lf.oId('mo-ta')} invalid={!!lf.loiCua(loi, 'mo-ta')} onBlur={lf.roi('mo-ta')} thap value={moTa} readOnly={busy} onChange={setMoTa} ariaLabel={cheDo === 'xu-ly' ? t('Mô tả cho TVV') : t('Lý do')}
            placeholder={cheDo === 'xu-ly' ? (cauChen ? t('Để trống: hệ thống ghi "{cau}"', { cau: chuTron(cauChen) }) : t('Ghi việc đã làm, vd đã nhắc HV trước lớp, đã báo PH')) : undefined}
            anh={{ o: anh, coTheGo: () => true }}
            /* AUDIT-1611 B3-06: "Chèn" — điền bậc + các vi phạm đang chọn vào ô, sửa được; không điền sẵn (NT-SUA P1-3 giữ). */
            cuoiThanh={cheDo === 'xu-ly' && chon.size > 0 && !busy && (
              <button type="button" className="btn btn-sm" aria-label={t('Chèn bậc và vi phạm vào Mô tả')} onClick={() => setMoTa(moTa.trim() ? `${moTa.trimEnd()} ${cauChen}` : cauChen)}>{t('Chèn')}</button>
            )} /></div>
        </Truong>
        {/* TEP-XU-LY (mockup v31 a3c): "Từ vi phạm · n" (tệp các vi phạm đang tick, tự gộp, ✕ bỏ / ↺ lấy lại) · tệp riêng, tải sau khi lưu. Tuỳ chọn (N117). */}
        <Truong nhan={t('Tệp đính kèm')} batBuoc={canBangChung} tuyChon={!canBangChung} as="div" loi={lf.loiCua(loi, 'tep')}>
          <div id={lf.oId('tep')} tabIndex={-1} className="grid min-w-0 gap-2">
            {cheDo === 'xu-ly' && <TepTuViPham studentId={studentId} ids={[...chon]} bo={tepBo} onBo={setTepBo} khoa={busy} />}
            {cheDo === 'xu-ly' && canBangChung && <span className="text-[13px] font-semibold text-dim">{t('Thư WL')}</span>}
            <TepCho value={tep} onChange={setTep} khoa={busy} />
          </div>
        </Truong>
      </div>
    </section>
  );
  const tc = d.hang.tuChoi;
  const khoiVp = (<>
    <section aria-label={t('Vi phạm')} className="muc-pn grid grid-cols-[minmax(0,1fr)] gap-2.5 [&>.muc-h]:mb-0">
      {/* N251: việc đã xong / đã đóng — đầu khối là dòng trạng thái (có chữ, không chỉ màu), danh sách vi phạm vẫn hiện như lúc đang làm. */}
      <DauMuc chu={dotGn ? <span className="inline-flex gap-1.5"><span aria-hidden className="text-ok">✓</span>{t('Đã ghi nhận')}</span> : daDong ? t('Việc đã đóng') : t('Vi phạm')} so={dauKhoi?.length} phai={
        xl ? <span aria-live="polite" className="vp-phai">{t('Đưa vào xử lý')} <b className="so">{chon.size}</b>/{du ? VI_PHAM_TOI_DA_LAN : cho.length + ghiCho.length + [...lichSu, ...(dotGn ?? [])].filter((v) => chon.has(v.id)).length}</span>
          : dotGn ? (
            <span className="flex flex-wrap items-center justify-end gap-2">
              <span className="vp-phai">{[t('Chỉ ghi nhận'), ngayNgan(lucGn), boiGn].filter(Boolean).join(' · ')}</span>
              {!gv.g && oHt}
              {d.canManage && <button ref={nutXl} type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" onClick={xuLyLai}>{t('Xử lý vi phạm · {n}', { n: dotGn.length })}</button>}
            </span>
          )
          /* PTA rà #3047 (K8 / B37 · K6): việc đã đóng có MỘT dòng trạng thái như lần đã xong (lý do · ngày), không chú thích tĩnh — mỗi dòng vi phạm tự ghi lý do. */
          : daDong ? <span className="vp-phai">{d.luuTru ? [t('Đã dừng'), d.luuTru.ketThuc ? t('HV kết thúc học') : t('HV tạm dừng'), ngayNgan(d.luuTru.luc)].join(' · ')
            : dauKhoi?.length ? t('Đã dừng') : t('Vi phạm đã trả lại hoặc xoá')}</span>
          : d.canManage && cho.length > 0 && (
            /* N246 (2): hai đường ngay trong panel — "Chỉ ghi nhận" (một bấm, Hoàn tác) cạnh "Xử lý vi phạm"; em đang bắt buộc thì không có, lý do đặt tại chỗ. */
            <span className="flex flex-wrap items-center justify-end gap-2">
              {d.soBatBuoc === 0
                ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" disabled={busy} onClick={() => void chiGhiNhan()}>{t('Chỉ ghi nhận')}</button>
                /* N386: có lần còn dở thì form đứng sau hộp hỏi — "Không xử lý" bấm được ngay ở đây. */
                : d.lanDo && yc.length > 0 ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" disabled={busy} onClick={() => { setLoiDi('khong'); lf.datLai(); }}>{t('Không xử lý')}</button>
                : soHaiTuan >= 3 && !yc.length && <span className="vp-phai">{t('3 vi phạm trong 2 tuần, phải xử lý')}</span>}
              <button ref={nutXl} type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-[32px]" onClick={moXl}>{t('Xử lý vi phạm · {n}', { n: cho.length })}</button>
            </span>
          )} />
      {/* N279 ⑤: Head từ chối → lý do ngay chỗ GVCN sửa và gửi lại (mẫu dải từ chối của Case); gửi lại thì hết. */}
      {tc && !dauKhoi && (
        <p className="m-0 break-words rounded-lg bg-late-bg px-3 py-2 text-[13px] text-slate-200" role="status">
          <b className="font-semibold text-late">{t('Head từ chối')} {bacDu(dich(tc.nhan))}</b>{tc.lyDo ? ` · “${tc.lyDo}”` : ''}
          <span className="text-dim">{[tc.nguoi, tc.luc && ngayNgan(tc.luc)].filter(Boolean).map((x) => ` · ${x}`).join('')}</span>
        </p>
      )}
      {dauKhoi ? !dauKhoi.length && <p className="m-0 text-[13px] text-dim">{t('Không còn vi phạm chờ xử lý')}</p>
        : !cho.length && !chiGhi && (
        <div className="grid gap-0.5 rounded-lg border border-dashed px-3 py-3 text-sm" style={{ borderColor: 'var(--line-strong)' }}>
          <b className="font-semibold">{t('Không còn vi phạm chờ xử lý')}</b><span className="text-[13px] text-dim">{t('Vi phạm GV ghi mới sẽ hiện ở đây')}</span>
        </div>
      )}
      {/* N302 ①: hai nhóm chung MỘT khung, cùng cột. PR-F (mockup v44 F5): ghi nhận còn ở Vi phạm đang chờ → tích sẵn, bỏ tích được. */}
      {(dauKhoi ?? cho).length + ghiCho.length > 0 && (
        <DsViPham id={lf.oId('vi-pham')}>
          {!dauKhoi && cho.length > 0 && <NhomViPham ten={t('Chờ xử lý')} so={cho.length} cho />}
          {dauKhoi ? dauKhoi.map((v) => dongVp(v, true)) : cho.map((v) => dongVp(v))}
          {ghiCho.length > 0 && <NhomViPham ten={ghiCho.some((v) => v.chiNhac) ? t('Đã ghi nhận, nhắc nhở') : t('Đã ghi nhận')} so={ghiCho.length} />}
          {ghiCho.map((v) => dongVp(v, false, true))}
        </DsViPham>
      )}
      {xl && !coVpThat && <p role="alert" className="m-0 text-[13px] text-bad">{t('Tích ít nhất 1 vi phạm để lưu')}</p>}
      {lichSu.length + daRut.length > 0 && (
        <>
          <button type="button" className="flex min-h-[44px] items-center gap-1.5 appearance-none border-0 border-t bg-transparent px-1 text-left text-sm font-semibold text-[color:var(--text)] sm:min-h-9"
            style={{ borderColor: 'var(--line)' }} aria-expanded={moLs} onClick={() => setMoLs((x) => !x)}>
            {xl ? t('Lịch sử') : t('Lịch sử vi phạm')}{so(lichSu.length + daRut.length)}<span className="ml-auto"><MuiTenGap mo={moLs} /></span>
          </button>
          {moLs && <DsViPham>{lichSu.map((v) => dongVp(v, true))}{daRut.map((v) => (
            <DongViPham key={v.id} v={{ ...v, ten: v.viPham }} ngay={ngayNgan(v.ngay)} nhat nguoi={v.nguoiGhi} tienTo={dich(v.nhom)} duoi={`${t('Đã rút · GV không phản hồi')} ${ngayNgan(v.rutLuc!)}`}
              nut={<NutKhoiPhucRut id={v.id} ten={v.viPham} onXong={() => { vuaVe.current = v.id; lamMoi(); gv.reload(); onDone?.(); }} />} />
          ))}</DsViPham>}
        </>
      )}
    </section>
    {form}
  </>);
  return (<>
    {/* Chủ SP duyệt v42 16/12: bỏ "?" nổi mép panel — trợ giúp chỉ ở "?" đầu trang (bỏ cả web: KhungPanel thuộc PR-38a). */}
    <KhungPanel hd="xu-ly-vi-pham" rong="rong" tieuDe={tieuDe} hocVien={d.ten} onDong={onDong}
      daSua={!!moTa.trim() || anh.coAnh}   /* K5: Đóng khi còn chữ chưa lưu thì hỏi */
      dau={dau(yc.length > 0 || cheDo === 'xu-ly')}   /* RC03 (b) · N230: bỏ "{người} yêu cầu" ở đầu — tên người ghi đã ở khối yêu cầu */
      /* TUYEN-1: bước sau (TVV báo PH · Head duyệt) nay ở khối Tuyến — chỉ giữ câu hậu quả khi Head / Quản trị áp thẳng. */
      quyChe={xl && d.qlApThang && cheDo === 'de-xuat' ? quyCheXuLy(cach, { tvv: d.tvv ?? null, han: ngayNgan(hanBaoPh(homNay, 'vi_pham')), soNgay: soNgayQl, qlAp: true }) : null}
      chan={xl ? {
        huy: { nhan: t('Đóng'), onClick: onDong, disabled: busy }, chinh: nutChinh,
        /* mockup v42 c1: chân form xử lý vẫn có "Chỉ ghi nhận · n vi phạm" (HV chưa bắt buộc). N305 ④: không nút "Thôi" — chỉ "Đóng". */
        phu: d.canManage && d.soBatBuoc === 0 && cho.length > 0 && !dotGn
            && <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => { thoiXl(); void chiGhiNhan(); }}>{t('Chỉ ghi nhận · {n} vi phạm', { n: cho.length })}</button>,
        /* Đợt 34: mức WL mà chưa có tệp — chân nói thẳng thiếu gì, không chỉ "Còn 1 ô cần sửa". */
        conThieu: lf.conThieu(loi)?.map((m) => (canBangChung && !tep.length && m.oId === lf.oId('tep') ? { ...m, noiRo: t('Thiếu tệp thư WL') } : m)),
        /* CV-6 (chân lưu CV-2): trống → Nháp (đã gõ) → Đang lưu… / lỗi giữ chữ — không chữ "Chưa lưu" thường trực. */
        trai: busy || loiLuu ? <TrangThaiLuu tt={busy ? 'dang' : 'loi'} loi={loiLuu} onThuLai={() => void (cheDo === 'xu-ly' ? luuXuLy() : guiDeXuat())} />
          : moTa.trim() || anh.coAnh ? <TrangThaiLuu tt="nhap" /> : null,
      } : chanViec({ onDong, onTiep, xem: d.canManage ? null : chiXemAi(gv.g) })}>
      {/* N293: khuôn chung; phần riêng = khối vi phạm (ngay dưới Mô tả) + form xử lý. */}
      <div className="pt-4">
        {gv.g ? <ThanViec gv={gvTich} tuyen={tuyenVe} onDaDoi={onDone} tenHv={d.ten} rieng={khoiVp} oHt={oHt} /> : <KhuonThan rieng={khoiVp} tuyen={<TuyenViec g={null} tuyen={tuyenVe} />} />}
      </div>
    </KhungPanel>
    {hoiLan && <HopLanDangDo lan={d.lanDo!} trangThai={lanDoCho(d)} muc={mucHop} tick={tickThem ?? dotGn?.map((v) => v.id) ?? []} onVao={vaoLanDo} onTaoMoi={(ids) => { setTaoMoi(true); vaoForm(ids); }} onMoLan={() => setXemLan(true)} onDong={thoiXl} />}
    </>
  );
}
