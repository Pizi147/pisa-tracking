import { xoaViPham } from './DeleteViolationConfirm.tsx';
import { Fragment, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { api } from '../../lib/api.ts';
import { lamMoiYThuc, type VaoLan } from './kieu.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Hang2, Khoi, KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { TrangThaiLuu } from '../../ui/KhuonViec.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { BangChung } from '../../ui/BangChung.tsx';
import { TepCho, taiTepCho, type TepChoMuc } from '../../ui/TepCho.tsx';
import { NutChon } from '../../ui/ui.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import {
  GOI_Y_VI_PHAM, VIOLATION_CATEGORIES, VIOLATION_CATEGORY_LABEL, VI_PHAM_TEN_TOI_DA, VI_PHAM_TOI_DA_DONG, LO_GHI_VI_PHAM, TOI_DA_EM_GHI_VI_PHAM,
  batTatCau, coCau, monViPham, tenMon, cauCanhBaoTrung, chiaLo, dsLoiGhiViPham, type LoiTruong, type ViolationCategory,
  quyCheViPham,
  TRAN_CHU_DAI, bacDu, type ViecSinh,
} from '@shared/domain/index.ts';
import { OSoan } from '../../ui/ChuDinhDang.tsx';
import { boAnhVuaDan, useAnhO, type AnhO } from '../../ui/HangAnh.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { xungDotCua } from '../congViec/traLaiNhap.ts';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';
import { GhiVaoLtCu } from '../students/hoSo/loTrinhCu.tsx';
import { NgaySinh, phuHv } from '../classes/TenEm.tsx';
import { useSession } from '../../lib/session.tsx';

/**
 * PANEL `GHI VI PHẠM` (PR-LUI-a1, mockup 06/10) — MỘT bước: nhập, đính bằng chứng, bấm Lưu một lần. Không còn bước "Đã ghi" + Hoàn tác (đã có Sửa / Xoá).
 *
 *   · Mở từ hồ sơ LỚP (`students`): chọn một hoặc nhiều học viên → MỘT vi phạm chung (mô tả riêng từng em: `+ Mô tả riêng`).
 *   · Mở từ hồ sơ học viên: một em, tối đa `VI_PHAM_TOI_DA_DONG` dòng (`+ Thêm vi phạm`), mỗi dòng ngày / môn / nhóm riêng.
 *   · Mỗi vi phạm: `Vi phạm` (ngắn, bắt buộc) + `Mô tả` (không bắt buộc, mở sẵn). Nhóm KHÔNG chọn sẵn (K3-35).
 *   · Bằng chứng chọn ngay trong form (`TepCho`), tải SAU khi vi phạm đã có id — lỗi tải tệp không làm mất vi phạm (panel ở lại chỗ tệp lỗi).
 *   · Lưu gửi lô `LO_GHI_VI_PHAM` em; lỗi giữa chừng giữ phần đã lưu (`Thử lại n học viên` chỉ gửi em còn lại, cùng khoá chống trùng).
 *
 * Cũng dùng để SỬA vi phạm (V09): truyền `violation` → nạp sẵn, PATCH thay vì POST, chân trái `Xoá vi phạm` (viền đỏ), Bằng chứng = `BangChung`.
 */
/** N82: `nhom` / `mon` chọn nhiều (một lần ghi = MỘT vi phạm); `mon` rỗng = để trống. */
type Dong = { key: number; ngay: string; mon: string[]; daChonMon: boolean; nhom: string[]; ten: string; moTa: string };
type Luu = { daXong: number[]; ids: number[]; loi: Record<number, string>; tien: [number, number] | null };
type NguoiChon = { id: number; name: string; code?: string | null; dob?: string | null };

const moiDong = (key: number, ngay: string): Dong => ({ key, ngay, mon: [], daChonMon: false, nhom: [], ten: '', moTa: '' });
/** PR-F (mockup v44 `v44.css` mục 3): Nhóm, Môn cùng một ô chọn — cao 32, bo 8. */
const CHIP = '!whitespace-nowrap !rounded-lg sm:!min-h-[32px]';
const batTat = (ds: readonly string[], x: string) => (ds.includes(x) ? ds.filter((y) => y !== x) : [...ds, x]);

export function RecordViolationPanel({
  open, onClose, studentId, studentName, lop, classId, cycleId, onDone, onXuLy, students, violation, onDelete,
}: {
  open: boolean; onClose: () => void;
  studentId: number; studentName?: string;
  /** N363: ghi vào lộ trình cũ này (hồ sơ HV đang mở ở nó) — chỉ ghi, không xử lý. */ cycleId?: number | null;
  /** Mã lớp hiện ở đầu ngăn (`Ghi vi phạm · Tên HV · MB FOU 12`). */
  lop?: string | null;
  /** S5: lớp của các em (nơi gọi biết) — lưu xong chỉ làm mới phần Ý thức của lớp đó; không truyền = mọi `/classes`. */
  classId?: number | null;
  onDone?: () => void;
  /** PR-F (N289 F1, F5): có = GVCN của em thấy nút "Lưu và xử lý"; lưu xong nơi gọi mở form Xử lý với các vi phạm vừa ghi tích sẵn. */
  onXuLy?: (x: { studentId: number; ids: number[]; /** N384: đã tự vào lần này → mở thẳng lần. */ vaoLan?: VaoLan }) => void;
  /** Mở từ trang lớp: danh sách lớp — chọn một hoặc nhiều học viên ngay trong form. Không truyền = một học viên (`studentId`). */
  students?: NguoiChon[];
  /** Có giá trị = đang SỬA vi phạm này, không phải ghi mới. */
  violation?: {
    id: number; category: string; skill: string | null; categories?: string[]; skills?: string[]; occurredOn: string; ten: string; moTa: string; chiNhac?: boolean; reportedBy: number; deXuatNangBac?: boolean;
    /** N205 A04: phiên bản lúc mở — gửi kèm PATCH, lệch → 409. */ createdAt: string; updatedAt: string | null;
  } | null;
  /** Xoá vi phạm đang SỬA (PR-HV, spec §4.3: xoá nằm trong form sửa) — nơi gọi mở hộp xác nhận một dòng. Chỉ hiện khi đang sửa. */
  onDelete?: (violationId: number) => void;
}) {
  const toast = useToast();
  const { homNay: today } = useNgayNghiepVu();
  const editing = !!violation;
  const chonNhieu = !!students && !editing;
  const lf = useLoiForm();
  const [hocVien, setHocVien] = useState<number[]>([]);
  const lamMoiCache = () => lamMoiYThuc({ classId, studentIds: hocVien });
  const [moTaRieng, setMoTaRieng] = useState<Record<number, string>>({});
  const [dong, setDong] = useState<Dong[]>([moiDong(1, today)]);
  const [tep, setTep] = useState<TepChoMuc[]>([]);
  const [busy, setBusy] = useState(false);
  /** Lưu dở giữa các lô: ô nhập khoá, hiện em chưa lưu + `Thử lại n học viên`. */
  const [luu, setLuu] = useState<Luu | null>(null);
  /** Vi phạm đã lưu xong nhưng tệp lỗi: panel ở lại, chỉ còn khối `Đã ghi` + tệp. */
  const [daGhi, setDaGhi] = useState<{ ids: number[]; cau: string } | null>(null);
  /** N479: ghi mới chỉ còn vi phạm; đang sửa một nhắc nhở CŨ thì form gọi đúng tên "nhắc nhở", loại không đổi. */
  const chiNhac = !!violation?.chiNhac;
  /** N205 A04: phiên bản vi phạm đang sửa (lúc mở; sau 409 = bản người dùng vừa được xem). */
  const [ban, setBan] = useState<string | null>(null);
  /** Nội dung đang lưu ngay TRƯỚC lần Lưu này (lúc mở; sau 409 = bản của người vừa sửa) — Hoàn tác trả đúng nó. */
  const nen = useRef<Record<string, unknown>>({});
  /** Đợt 40b: ô "Đề xuất nâng bậc", một ô cho cả lượt ghi. */
  const [deXuat, setDeXuat] = useState(false);
  const toi = useSession().session?.user?.id;
  /** N244: hàng ảnh ô Mô tả — mỗi dòng một hook (trong `DongViPham`), đăng ký theo `key` dòng. `anhDo[key]`: ghi mới = có ảnh · sửa = còn ảnh đang tải / lỗi. */
  const anhO = useRef(new Map<number, AnhO>());
  const [anhDo, setAnhDo] = useState<Record<number, boolean>>({});
  const baoAnh = (k: number, v: boolean) => setAnhDo((m) => (!!m[k] === v ? m : { ...m, [k]: v }));
  /** N384: HV → lần xử lý mà mục vừa ghi đã tự vào (gộp qua các lô, cả khi Thử lại). */
  const vaoLan = useRef(new Map<number, VaoLan>());
  /** Đợt 42e: việc Xử lý vi phạm vừa sinh, gộp qua các lô. */
  const sinh = useRef<ViecSinh[]>([]), moVuaSinh = useViecVuaSinh();
  useEffect(() => { if (open) { vaoLan.current.clear(); sinh.current = []; } }, [open, violation?.id]);

  const idempotencyKey = useMemo(() => `violation:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`, [open]);

  const reset = () => {
    setHocVien(studentId ? [studentId] : []); setMoTaRieng({}); setDong([moiDong(1, today)]); setTep([]); setDeXuat(false);
    setLuu(null); setDaGhi(null); lf.datLai();
  };

  useEffect(() => {
    if (!open) return;
    if (violation) {
      setHocVien([studentId]); setMoTaRieng({}); setTep([]); setLuu(null); setDaGhi(null); setBan(violation.updatedAt ?? violation.createdAt); setDeXuat(!!violation.deXuatNangBac);
      nen.current = { categories: violation.categories ?? [violation.category], skills: violation.skills ?? (violation.skill ? [violation.skill] : []), occurredOn: violation.occurredOn, ten: violation.ten, description: violation.moTa };
      setDong([{ key: 1, ngay: violation.occurredOn, mon: violation.skills ?? (violation.skill ? [violation.skill] : []), daChonMon: true, nhom: violation.categories ?? [violation.category], ten: violation.ten, moTa: violation.moTa }]);
    } else {
      reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, violation?.id]);

  /* Môn tự điền (V04) + danh sách môn theo chương trình lớp (K5-47): hỏi theo em ĐẦU TIÊN (cả lớp cùng chương trình). */
  const sid0 = hocVien[0] ?? 0;
  const similar = useApi<{ defaultSkill: string | null; chuongTrinh: string | null; laGvcn: boolean; deXuatDuoc?: boolean; boMon?: string[] }>(
    open && sid0 ? `/violations/similar?studentId=${sid0}&category=${dong[0]?.nhom[0] || 'attendance'}` : null, [sid0, dong[0]?.nhom[0], open]);
  const defaultSkill = editing ? null : (similar.data?.defaultSkill ?? null);
  const ct = similar.data?.chuongTrinh ?? null;
  const dxCu = !!violation?.deXuatNangBac, doiDx = editing && deXuat !== dxCu;
  /* Chỉ người ghi mà không tự quyết được bậc; sửa: đúng người đã ghi (máy chủ kiểm lại). */
  const hienDx = !chiNhac && (editing ? violation!.reportedBy === toi && (dxCu || !!similar.data?.deXuatDuoc) : !!similar.data?.deXuatDuoc);
  /* G3-19 (Môn bắt buộc) bỏ — N82 (chủ SP 29/11): Môn chọn nhiều hoặc để trống. */

  const loi: LoiTruong[] = [
    ...dsLoiGhiViPham({ hocVien, dong }),
    ...(tep.some((m) => m.loi && !m.daGui) ? [{ khoa: 'tep', nhan: t('Tệp'), lyDo: t('Bỏ tệp lỗi') }] : []),
  ];

  const tenCua = (id: number) => students?.find((s) => s.id === id)?.name ?? (id === studentId ? studentName : undefined) ?? t('học viên');
  const tenChon = hocVien.length === 1 ? tenCua(hocVien[0]) : hocVien.length > 1 ? t('{length} học viên', { length: hocVien.length }) : undefined;
  const nDong = dong.length;
  const tomTat = hocVien.length === 1
    ? t('Đã ghi {x} cho {tenCua}', { x: nDong > 1 ? t('{nDong} vi phạm', { nDong }) : t('vi phạm'), tenCua: tenCua(hocVien[0]) })
    : t('Đã ghi vi phạm cho {length} học viên', { length: hocVien.length });

  const suaDong = (key: number, v: Partial<Dong>) => setDong((ds) => ds.map((d) => (d.key === key ? { ...d, ...v } : d)));
  const themDong = () => setDong((ds) => [...ds, moiDong(Math.max(...ds.map((d) => d.key)) + 1, ds[ds.length - 1].ngay)]);

  /** NT-SUA (luật chủ SP 21/10 "luôn Hoàn tác ngắn"): Hoàn tác = xoá đúng các vi phạm vừa tạo bằng MỘT đường xoá chung (`xoaViPham`: người ghi xoá được, thùng rác 30 ngày, chỉ báo "Đã hoàn tác", không toast xoá thứ hai). */
  const hoanTacGhi = async (ids: number[]): Promise<boolean> => {
    let hong = 0;
    for (const id of ids) { try { await xoaViPham(toast, id, true); } catch { hong++; } }
    onDone?.();
    toast.push(hong ? 'error' : 'ok', hong ? t('Chưa rút được {n} vi phạm', { n: hong }) : t('Đã hoàn tác'), { key: 'ghi-vi-pham' });
    return !hong;
  };
  /** Hoàn tác một lần SỬA: gửi lại nội dung cũ kèm phiên bản vừa lưu — người khác đã sửa tiếp thì máy chủ từ chối (409), không ghi đè. */
  const hoanTacSua = async (id: number, cu: Record<string, unknown>, banVuaLuu: string, anhVua: number[]) => {
    try {
      await api.patch(`/violations/${id}`, { ...cu, capNhatLuc: banVuaLuu });
      await boAnhVuaDan(anhVua);
      toast.push('ok', t('Đã hoàn tác'), { key: 'ghi-vi-pham' });
    } catch (e: any) {
      toast.push('error', xungDotCua(e) ? t('Không hoàn tác được: người khác vừa sửa vi phạm này') : e.message, { key: 'ghi-vi-pham' });
    }
    lamMoiCache(); onDone?.();
  };
  /** Đợt 42e: ghi xong mà có việc cho GVCN → khung việc đó thay tin. Tin sau khi ghi. N384: mục đã tự vào lần còn dở → nói vào lần nào, mở được lần đó ngay trên tin. */
  const baoDaGhi = (cau: string, ids: number[], mo = true) => {
    const vao = [...vaoLan.current], mot = hocVien.length === 1 ? vao[0] : undefined;
    if (mo && moVuaSinh(sinh.current, { chu: cau, hoan: () => hoanTacGhi(ids), them: vao.length ? t('{n} HV vào lần đang có', { n: vao.length }) : undefined })) return;
    toast.hoanTac(mot ? t('Đã ghi · vào {nhan}', { nhan: bacDu(dich(mot[1].nhan)) }) : vao.length ? t('{cau} · {n} HV vào lần đang có', { cau, n: vao.length }) : cau, () => void hoanTacGhi(ids),
      { key: 'ghi-vi-pham', phu: mot && mo && onXuLy ? { nhan: t('Mở lần'), onBam: () => onXuLy({ studentId: mot[0], ids, vaoLan: mot[1] }) } : undefined });
  };
  const xongHan = (cau: string, ids: number[]) => {
    lamMoiCache(); reset(); onClose(); onDone?.();
    baoDaGhi(cau, ids);
  };

  /** Tải tệp chờ vào các vi phạm vừa tạo; xong hết thì đóng + toast, lỗi thì ở lại chỗ tệp lỗi. */
  const taiTep = async (ids: number[], cau: string, ds: TepChoMuc[]) => {
    const kq = ds.some((m) => !m.xong) ? await taiTepCho(ds, { ownerType: 'violation', ownerIds: ids }) : ds;
    setTep(kq);
    if (kq.every((m) => m.xong)) xongHan(cau, ids);
    else { lamMoiCache(); setLuu(null); setDaGhi({ ids, cau }); }
  };

  /** PR-F (F5): vi phạm đã lưu → sang form Xử lý; tệp hỏng không giữ lại form (ghi lại là trùng), báo + Thử lại ngay trên thông báo. */
  const sangXuLy = async (ids: number[]) => {
    const sid = hocVien[0];
    const guiTep = async (ds: TepChoMuc[]) => {
      const kq = await taiTepCho(ds, { ownerType: 'violation', ownerIds: ids });
      lamMoiYThuc({ classId, studentIds: [sid] });
      const hong = kq.filter((m) => !m.xong).length;
      if (hong) toast.push('error', t('Đã lưu vi phạm — {n} tệp chưa tải được', { n: hong }), { key: 'tep-vi-pham', ms: 60_000, hanhDong: { nhan: t('Thử lại'), onBam: () => void guiTep(kq) } });
    };
    if (tep.length) await guiTep(tep); else lamMoiCache();
    reset(); onClose(); onXuLy!({ studentId: sid, ids, vaoLan: vaoLan.current.get(sid) }); onDone?.();
    baoDaGhi(t('Đã lưu vi phạm'), ids, false);
  };

  /** N244: ảnh chờ của từng dòng → vi phạm của dòng đó. `ids` phẳng theo em, mỗi em đủ `nDong` id theo thứ tự dòng (máy chủ `recordViolations`; nhiều em thì một dòng)
   *  → dòng k = id thứ k, k + nDong… Chỉ gọi SAU khi vi phạm đã lưu; ảnh lỗi không làm mất vi phạm — báo riêng. */
  const taiAnh = async (ids: number[]) => {
    let loiAnh = 0;
    for (const [k, d] of dong.entries()) {
      const o = anhO.current.get(d.key);
      const cua = ids.filter((_, i) => i % dong.length === k);
      if (o && cua.length) loiAnh += await o.taiLen(cua.length === 1 ? cua[0] : cua);
    }
    if (loiAnh) toast.push('error', t('Đã ghi; {n} ảnh chưa tải được — mở vi phạm, dán lại ảnh.', { n: loiAnh }), { key: 'anh-vi-pham' });
  };

  const guiLo = async (): Promise<{ daXong: number[]; ids: number[]; loi: Record<number, string> }> => {
    const daXong = [...(luu?.daXong ?? [])]; const ids = [...(luu?.ids ?? [])]; const loiMoi: Record<number, string> = {};
    const lines = dong.map((d) => ({ categories: d.nhom, occurredOn: d.ngay || undefined, ten: d.ten.trim(), moTa: d.moTa.trim(),
      /* YT-4: chưa đụng ô Môn thì không gửi trường này — máy chủ tự điền. Đã đụng thì gửi đúng giá trị, kể cả rỗng (chủ ý để trống). */
      ...(d.daChonMon ? { skills: d.mon } : {}) }));
    const con = hocVien.filter((s) => !daXong.includes(s));
    if (hocVien.length === 1 && lines.length === 1) {
      const { moTa, ...l } = lines[0];
      const res = await api.post<{ violation: { id: number }; vaoLan?: VaoLan; viecSinh?: ViecSinh[] }>('/violations', { studentId: con[0], ...l, description: moTa, idempotencyKey, cycleId, deXuatNangBac: deXuat });
      sinh.current.push(...res.viecSinh ?? []);
      if (res.vaoLan) vaoLan.current.set(con[0], res.vaoLan);
      return { daXong: [con[0]], ids: [res.violation.id], loi: {} };
    }
    let loiChung: string | null = null;
    for (const lo of chiaLo(con, LO_GHI_VI_PHAM)) {
      setLuu({ daXong, ids, loi: {}, tien: [daXong.length, hocVien.length] });
      try {
        const r = await api.post<{ ok: { studentId: number; ids: number[]; vaoLan?: VaoLan }[]; loi: { studentId: number; loi: string }[]; viecSinh?: ViecSinh[] }>('/violations/nhieu', {
          studentIds: lo, lines, idempotencyKey, cycleId, deXuatNangBac: deXuat,
          moTaRieng: Object.fromEntries(lo.filter((s) => moTaRieng[s]?.trim()).map((s) => [s, moTaRieng[s].trim()])),
        });
        sinh.current.push(...r.viecSinh ?? []);
        for (const o of r.ok) { daXong.push(o.studentId); ids.push(...o.ids); if (o.vaoLan) vaoLan.current.set(o.studentId, o.vaoLan); }
        for (const l of r.loi) loiMoi[l.studentId] = l.loi;
      } catch (e: any) {
        /* Lỗi 4xx khi CHƯA lưu được em nào (nội dung bị từ chối): báo toast, ô vẫn sửa được — không vào "lưu dở" (Thử lại sẽ lặp mãi). */
        if (daXong.length === 0 && e?.status >= 400 && e.status < 500) throw e;
        loiChung = e.message; break;
      }
    }
    for (const s of con) if (!daXong.includes(s) && !loiMoi[s]) loiMoi[s] = loiChung ?? t('Chưa lưu học viên này.');
    return { daXong, ids, loi: loiMoi };
  };

  const submit = async (xuLy = false) => {
    lf.bam();
    if (loi.length > 0) return;
    setBusy(true);
    try {
      if (editing && violation) {
        const d = dong[0];
        const moi = await api.patch<{ createdAt: string; updatedAt: string | null }>(`/violations/${violation.id}`, { categories: d.nhom, skills: d.mon, occurredOn: d.ngay || undefined, ten: d.ten.trim(), description: d.moTa.trim(),
          capNhatLuc: ban ?? undefined, ...(doiDx ? { deXuatNangBac: deXuat } : {}) });
        const anhVua = [...anhO.current.values()].flatMap((o) => o.chot()), cu = { ...nen.current, ...(doiDx ? { deXuatNangBac: dxCu } : {}) }, banMoi = moi.updatedAt ?? moi.createdAt;
        lamMoiCache();
        if (banMoi === ban && !anhVua.length) toast.push('ok', t('Đã lưu vi phạm'));   // không đổi gì → không có gì để hoàn tác
        else toast.hoanTac(t('Đã lưu vi phạm'), () => void hoanTacSua(violation.id, cu, banMoi, anhVua), { key: 'ghi-vi-pham' });
        onDone?.(); onClose();
        return;
      }
      const kq = await guiLo();
      if (Object.keys(kq.loi).length) { lamMoiCache(); setLuu({ ...kq, tien: null }); return; }
      await taiAnh(kq.ids);
      if (xuLy) await sangXuLy(kq.ids); else await taiTep(kq.ids, tomTat, tep);
    } catch (e: any) {
      /* N205 A04: người khác vừa sửa — form giữ nguyên chữ, báo bản mới; Lưu lần nữa (theo phiên bản vừa xem) = ghi bản của bạn. */
      const x = xungDotCua(e);
      if (x) { setBan(x.capNhatLuc); nen.current = { categories: x.categories, skills: x.skills, occurredOn: x.occurredOn, ten: x.ten, description: x.moTa }; lamMoiCache(); toast.push('error', t('Vừa có người sửa thành «{ten}» — chữ của bạn còn nguyên; bấm Lưu lần nữa để ghi bản của bạn', { ten: x.ten })); }
      else toast.push('error', e.message);
      setLuu(null);
    } finally { setBusy(false); }
  };

  const thuLaiTep = async () => {
    if (!daGhi) return;
    setBusy(true);
    try { await taiTep(daGhi.ids, daGhi.cau, tep); } finally { setBusy(false); }
  };

  /* ✕ / Esc / nền / `Xong`: đã lưu (dở hoặc tệp lỗi) thì làm mới danh sách; đã ghi mà tệp lỗi thì báo kết quả. */
  const dongPanel = () => {
    if (daGhi) { lamMoiCache(); onClose(); onDone?.(); baoDaGhi(daGhi.cau, daGhi.ids); return; }
    /* Lưu dở rồi đóng: ảnh chờ vẫn gửi vào các vi phạm ĐÃ lưu (em chưa lưu thì không có gì để gắn). */
    if (luu?.daXong.length) { void taiAnh(luu.ids); lamMoiCache(); onClose(); onDone?.(); return; }
    /* Sửa mà đóng không lưu: bỏ ảnh mới dán trong lượt sửa (có Hoàn tác). */
    if (editing) for (const o of anhO.current.values()) void o.huyMoi();
    onClose();
  };

  if (!open) return null;

  /* NT-SUA: ghi mới = cùng tên mục menu / nút "+ Vi phạm" (một khái niệm một tên); sửa giữ "Sửa vi phạm" / "Sửa nhắc nhở". */
  const tieuDe = editing ? (chiNhac ? t('Sửa nhắc nhở') : t('Sửa vi phạm')) : t('Vi phạm');

  if (daGhi) {
    return (
      <KhungPanel hd="vi-pham" tieuDe={tieuDe} hocVien={tenChon} lop={lop} onDong={dongPanel}
        chan={{ huy: { nhan: t('Xong'), onClick: dongPanel } }}>
        <Khoi tieuDe={t('Đã ghi')}><p className="m-0 text-sm text-slate-200">✓ {daGhi.cau}</p></Khoi>
        <Khoi tieuDe={t('Bằng chứng')}><TepCho value={tep} onChange={setTep} khoa={busy} onThuLai={() => void thuLaiTep()} /></Khoi>
      </KhungPanel>
    );
  }

  const chuaLuu = luu ? hocVien.filter((s) => !luu.daXong.includes(s)) : [];
  const khoa = busy || !!luu;
  const nhan = busy ? (luu?.tien ? t('Đang lưu {x}/{x2}…', { x: luu.tien[0], x2: luu.tien[1] }) : t('Đang lưu…')) : chiNhac ? t('Lưu nhắc nhở') : t('Lưu vi phạm');
  const coXuLy = !!onXuLy && !cycleId && !editing && hocVien.length === 1 && !!similar.data?.laGvcn;
  const coAnhDo = dong.some((d) => anhDo[d.key]);
  const daSua = editing && violation
    ? !luu && (coAnhDo || doiDx || dong[0].ten !== violation.ten || dong[0].moTa !== violation.moTa || dong[0].nhom.join() !== (violation.categories ?? [violation.category]).join() || dong[0].ngay !== violation.occurredOn || dong[0].mon.join() !== (violation.skills ?? (violation.skill ? [violation.skill] : [])).join())
    : coAnhDo || deXuat || dong.some((d) => d.ten || d.moTa || d.nhom.length) || tep.length > 0;
  /* GD-3 (mockup v21 K5d): đầu "Ý thức" · tiêu đề · "{em} · {lớp}" (chọn nhiều: "{lớp} · n học viên"). */
  const dau = { loai: t('Ý thức'), dong2: (chonNhieu ? [lop, hocVien.length ? t('{n} học viên', { n: hocVien.length }) : null] : [tenChon, lop]).filter(Boolean) as string[] };

  return (
    /* GD-3 (mockup v21 K5d / K5e): bỏ dòng "* = bắt buộc" (mockup không có — dấu * đỏ ở nhãn đã đủ), thân phẳng không tiêu đề khối, chân "Chưa lưu" · Đóng · Lưu vi phạm. */
    <KhungPanel hd="vi-pham" tieuDe={tieuDe} dau={dau} onDong={dongPanel} quyChe={quyCheViPham(chiNhac)}
      chan={{
        /* Sửa: chân trái là `Xoá vi phạm` (viền đỏ). Nơi gọi tự đóng form này và quyết định lúc nào mở lại panel trước đó. */
        xoa: editing && violation && onDelete ? { nhan: t('Xoá vi phạm'), onClick: () => onDelete(violation.id) } : undefined,
        daSua, huyPhai: true,
        huy: { nhan: t('Đóng'), onClick: dongPanel, disabled: busy },
        trai: !luu && daSua ? <TrangThaiLuu tt="nhap" /> : undefined,
        conThieu: lf.conThieu(loi),
        phu: luu && !luu.tien ? <span className="text-xs text-slate-400">{t('Đã lưu {length} học viên · {length2} học viên chưa lưu', { length: luu.daXong.length, length2: chuaLuu.length })}</span>
          : coXuLy ? <button type="button" data-nut-luu className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void submit(true)}>{t('Lưu và xử lý')}</button> : undefined,
        chinh: luu && !busy
          ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void submit()}>{t('Thử lại {length} học viên', { length: chuaLuu.length })}</button>
          : <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void submit()}>{nhan}</button>,
      }}>
      {!!cycleId && <GhiVaoLtCu />}
      {luu && !luu.tien && chuaLuu.length > 0 && (
        <Khoi tieuDe={t('Chưa lưu · {length}', { length: chuaLuu.length })}>
          <ul className="m-0 list-none space-y-1.5 p-0 text-sm">
            {chuaLuu.slice(0, 3).map((s) => (
              <li key={s}><span className="text-slate-200">{tenCua(s)}</span><span className="block text-xs text-late">{luu.loi[s]}</span></li>
            ))}
            {chuaLuu.length > 3 && <li className="text-xs text-slate-400">{t('và {x} học viên khác', { x: chuaLuu.length - 3 })}</li>}
          </ul>
        </Khoi>
      )}

      <fieldset disabled={khoa} className="m-0 min-w-0 space-y-3.5 border-0 p-0 pt-3">
        {chonNhieu && !luu && (
          <ChonHocVien ds={students!} chon={hocVien} onChange={setHocVien} loi={lf.loiCua(loi, 'hoc-vien')} lf={lf} loiList={loi}
            rieng={moTaRieng} onRieng={setMoTaRieng} />
        )}

        <div className="space-y-3.5">
          {dong.map((d, k) => (
            <DongViPham key={d.key} d={d} k={k} nhieu={nDong > 1} today={today} ct={ct} boMon={similar.data?.boMon ?? null} defaultSkill={defaultSkill} editing={editing}
              sid={hocVien.length === 1 ? hocVien[0] : 0} loi={loi} lf={lf} chiNhac={chiNhac} onSua={(v) => suaDong(d.key, v)}
              vpId={violation?.id ?? null} anhO={anhO} baoAnh={baoAnh}
              onXoa={() => setDong((ds) => ds.filter((x) => x.key !== d.key))} />
          ))}
          {!editing && hocVien.length <= 1 && nDong < VI_PHAM_TOI_DA_DONG && (
            <button type="button" className="btn btn-sm btn-ghost self-start" onClick={themDong}>{t('+ Thêm vi phạm')}</button>
          )}
        </div>

        {/* Mockup K5d: "Bằng chứng  + Tệp  + Liên kết" một hàng, không tiêu đề khối. */}
        {!luu && (editing && violation ? (
          <BangChung ownerType="violation" ownerId={violation.id} canEdit />
        ) : (
          <div id={lf.oId('tep')} tabIndex={-1} className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-[13px] font-semibold text-slate-200">{t('Bằng chứng')}</span>
            <div className="min-w-0 flex-1"><TepCho value={tep} onChange={setTep} /></div>
          </div>
        ))}
        {hienDx && (
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-slate-200">
            <input type="checkbox" className="h-4 w-4 accent-[color:var(--accent)]" checked={deXuat} onChange={(e) => setDeXuat(e.target.checked)} />
            {t('Đề xuất nâng bậc')}<span className="text-[13px] text-dim">{t('GVCN quyết định')}</span>
          </label>
        )}
      </fieldset>
    </KhungPanel>
  );
}

/** Một dòng vi phạm: Ngày · Môn · Nhóm · Vi phạm (đếm n/60) · Mô tả (mở sẵn). Nhiều dòng: tiêu đề `Vi phạm n` + `Xoá dòng`. */
function DongViPham({ d, k, nhieu, today, ct, boMon, defaultSkill, editing, sid, loi, lf, onSua, onXoa, chiNhac = false, vpId, anhO, baoAnh }: {
  d: Dong; k: number; nhieu: boolean; today: string; ct: string | null; /** Môn của chương trình có môn tự đặt (Đợt 50a). */ boMon: readonly string[] | null; defaultSkill: string | null; editing: boolean;
  /** N244: vi phạm đang sửa (ảnh tải ngay) · null = ghi mới (ảnh chờ, cha gọi `taiLen` sau khi lưu). */ vpId: number | null;
  anhO: MutableRefObject<Map<number, AnhO>>; baoAnh: (key: number, v: boolean) => void;
  /** Đang sửa nhắc nhở cũ: nhãn ô "Nhắc nhở". */ chiNhac?: boolean;
  /** Một học viên (không sửa): hỏi cảnh báo trùng theo nhóm + ngày của DÒNG này. 0 = nhiều học viên, không hỏi. */
  sid: number; loi: readonly LoiTruong[]; lf: ReturnType<typeof useLoiForm>;
  onSua: (v: Partial<Dong>) => void; onXoa: () => void;
}) {
  const [xemTrung, setXemTrung] = useState(false);
  const anh = useAnhO({ ownerType: 'violation', ownerId: vpId, khoi: 'mo_ta', tenO: t('Mô tả') });
  useEffect(() => { anhO.current.set(d.key, anh); });
  useEffect(() => baoAnh(d.key, vpId ? anh.conDo : anh.coAnh), [anh.coAnh, anh.conDo]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { anhO.current.delete(d.key); baoAnh(d.key, false); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const n = k + 1;
  const nhomDs = d.nhom.join(',');   // N82: cảnh báo trùng theo MỌI nhóm đã chọn (máy chủ: chung ít nhất một nhóm)
  const trung = useApi<{ rows: any[] }>(!editing && sid && nhomDs ? `/violations/similar?studentId=${sid}&category=${nhomDs}${d.ngay ? `&occurredOn=${d.ngay}` : ''}` : null, [sid, nhomDs, d.ngay, editing]);
  useEffect(() => { setXemTrung(false); }, [nhomDs, d.ngay, sid]);
  const trungRows = !editing && sid ? (trung.data?.rows ?? []) : [];
  const cauTrung = cauCanhBaoTrung(trungRows, today, d.nhom);

  const mon = monViPham(ct, boMon);
  const monHien = d.daChonMon ? d.mon : (defaultSkill ? [defaultSkill] : d.mon);
  /* Dữ liệu cũ (vd. `pronunciation`, W1 ở lớp thường) vẫn hiện đúng tên khi sửa, dù không còn trong danh sách chọn. */
  const dsMon = [...mon, ...monHien.filter((s) => !mon.includes(s))];
  /* AUDIT-1611 B3-07, Đợt 40b: câu hay dùng, mỗi nhóm đã chọn một hàng. */
  const goiY = VIOLATION_CATEGORIES.filter((c) => d.nhom.includes(c) && GOI_Y_VI_PHAM[c].length);

  return (
    <div className="space-y-3">
      {nhieu && (
        <div className="flex items-center justify-between gap-2">
          <h4 className="m-0 text-xs font-bold text-slate-200">{t('Vi phạm {n}', { n })}</h4>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onXoa}>{t('Xoá dòng')}</button>
        </div>
      )}
      {/* Năm nhóm: danh sách hai hàng (≤ 4 nút/hàng), nút cao 44px ở điện thoại. B' 5 (chủ SP 10/11): ngoại lệ K2 — tên nhóm không xuống dòng, tên giữ. */}
      <Truong nhan={t('Nhóm')} batBuoc as="div" loi={lf.loiCua(loi, `nhom-${n}`)}>
        {/* PR-F (mockup v44 F1): cùng chip với ô Môn. */}
        <div className="flex flex-wrap gap-1.5" {...lf.o(loi, `nhom-${n}`)}>
          {VIOLATION_CATEGORIES.map((c) => (
            <NutChon key={c} nho className={CHIP} chon={d.nhom.includes(c)} onClick={() => onSua({ nhom: batTat(d.nhom, c) })}>{VIOLATION_CATEGORY_LABEL[c as ViolationCategory]}</NutChon>
          ))}
        </div>
      </Truong>

      <Truong nhan={chiNhac ? t('Nhắc nhở') : t('Vi phạm')} batBuoc loi={lf.loiCua(loi, `ten-${n}`)} dem={{ co: d.ten.trim().length, toiDa: VI_PHAM_TEN_TOI_DA }}>
        <input className="field w-full" {...lf.o(loi, `ten-${n}`)} maxLength={VI_PHAM_TEN_TOI_DA} value={d.ten} onChange={(e) => onSua({ ten: e.target.value })}
          placeholder={t('Ví dụ: Không nộp BTVN Reading')} />
      </Truong>
      {/* AUDIT-1611 B3-07, Đợt 40b: bấm là thêm vào ô trên, bấm lại là gỡ; chữ đã gõ giữ. */}
      {!!goiY.length && (
        <div className="-mt-1 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5" role="group" aria-label={t('Câu hay dùng')}>
          {goiY.map((nhom) => (
            <Fragment key={nhom}>
              <span className="text-[13px] text-dim">{VIOLATION_CATEGORY_LABEL[nhom]}</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={VIOLATION_CATEGORY_LABEL[nhom]}>
                {GOI_Y_VI_PHAM[nhom].map((c) => {
                  const sau = batTatCau(d.ten, dich(c)), chon = coCau(d.ten, dich(c)), dai = !chon && sau.length > VI_PHAM_TEN_TOI_DA;
                  return <NutChon dau="✓" key={c} nho className={CHIP} chon={chon} disabled={dai} title={dai ? t('Tối đa {n} ký tự', { n: VI_PHAM_TEN_TOI_DA }) : undefined} onClick={() => onSua({ ten: sau })}>{dich(c)}</NutChon>;
                })}
              </div>
            </Fragment>
          ))}
        </div>
      )}

      <Hang2>
        {/* Pre FOU không chia môn → ẩn ô Môn (K5-47). */}
        {dsMon.length > 0 && (
          <Truong nhan={t('Môn')} tuyChon as="div">
            {/* A1-09: chip môn một bấm, cùng dáng panel "Vi phạm bị trả lại" (danh sách ngắn cố định — N45). */}
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Môn')}>
              {dsMon.map((s) => <NutChon key={s} nho className={CHIP} chon={monHien.includes(s)} onClick={() => onSua({ mon: batTat(monHien, s), daChonMon: true })}>{tenMon(ct, s)}</NutChon>)}
            </div>
          </Truong>
        )}

        <Truong nhan={t('Ngày')} batBuoc>
          <ONgay kieu="ngay" value={d.ngay} onChange={(v) => onSua({ ngay: v })} toiDa={today} />
        </Truong>
      </Hang2>

      <Truong nhan={t('Mô tả')} tuyChon>
        {/* N174 ②: ô soạn có định dạng như mọi Mô tả (N126 ②) — dữ liệu cũ (chữ trơn) đọc được. */}
        <OSoan thap toiDa={TRAN_CHU_DAI} ariaLabel={t('Mô tả')} value={d.moTa} onChange={(v) => onSua({ moTa: v })} placeholder={t('Chi tiết nếu cần')} anh={{ o: anh, coTheGo: () => true }} />
      </Truong>

      {/* K2-6b (Q6): MỘT dòng vàng, không chặn Lưu — "Xem" mở ngay dưới dòng, không mở panel thứ hai. */}
      {cauTrung && (
        <div className="text-xs text-soon">
          <span>{cauTrung}</span>{' · '}
          <button type="button" className="link appearance-none border-0 bg-transparent p-0 align-baseline max-sm:-my-3 max-sm:py-3" aria-expanded={xemTrung} onClick={() => setXemTrung((v) => !v)}>{t('Xem')}</button>
          {xemTrung && (
            <ul className="m-0 mt-1.5 list-none space-y-0.5 p-0 text-xs text-slate-400">
              {trungRows.map((r) => <li key={r.id}>{r.ten} · {r.reportedByName ?? t('một giáo viên')} · {dich(r.nhanTrangThai)}</li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Chọn một hoặc nhiều học viên của lớp: ô bấm `n học viên ▾` mở danh sách (ô tìm · `Cả lớp · n` · ô chọn từng em). Dưới ô, mỗi em một dòng
 * `Tên · + Mô tả riêng · ✕` — chỉ khi 2…`LO_GHI_VI_PHAM` em (chọn cả lớp thì không liệt kê). ponytail: > 8 em không có Mô tả riêng; bỏ bớt em để chỉnh.
 */
function ChonHocVien({ ds, chon, onChange, loi, lf, loiList, rieng, onRieng }: {
  ds: NguoiChon[]; chon: number[]; onChange: (v: number[]) => void; loi: string | null;
  lf: ReturnType<typeof useLoiForm>; loiList: readonly LoiTruong[];
  rieng: Record<number, string>; onRieng: (v: Record<number, string>) => void;
}) {
  const tatCa = ds.length > 0 && ds.slice(0, TOI_DA_EM_GHI_VI_PHAM).every((s) => chon.includes(s.id));
  const bo = (id: number) => { onChange(chon.filter((x) => x !== id)); const { [id]: _b, ...con } = rieng; onRieng(con); };
  const o = lf.o(loiList, 'hoc-vien');
  const dsO = ds.map((s) => ({ id: s.id, ten: s.name, phu: phuHv(s.code, s.dob), nhom: t('Lớp này') }));

  return (
    <div className="space-y-2">
      <Truong nhan={t('Học viên')} batBuoc as="div" loi={loi}>
        {/* GD-5 (R5.2 #61, mockup ⑤ A4): ô chọn nhiều có tìm — chip ✕ + "n / trần" trong ô; "Cả lớp · n" là mục đầu nhóm "Lớp này". */}
        <ChonNguoi value={null} onChange={() => {}} nhom="nhan_vien" choToi={false} choNgoai={false} id={o.id} onBlur={o.onBlur} invalid={o['aria-invalid']}
          ariaLabel={t('Tìm học viên')} tieuDe={t('Học viên')} placeholder={t('Gõ tên…')} ds={dsO}
          dau={{ nhan: t('Cả lớp · {length}', { length: ds.length }), bat: tatCa, nhom: t('Lớp này'), onChon: () => onChange(tatCa ? [] : ds.slice(0, TOI_DA_EM_GHI_VI_PHAM).map((s) => s.id)) }}
          nhieu={{ chon: chon.map((id) => dsO.find((x) => x.id === id) ?? { id, ten: String(id) }), toiDa: TOI_DA_EM_GHI_VI_PHAM, donVi: t('HV'),
            onDoi: (v) => { const ids = v.map((x) => x.id); const con = { ...rieng }; for (const id of chon) if (!ids.includes(id)) delete con[id]; onRieng(con); onChange(ids); } }} />
      </Truong>
      {chon.length > 1 && chon.length <= LO_GHI_VI_PHAM && (
        <ul className="m-0 list-none space-y-1.5 p-0">
          {chon.map((id) => (
            <li key={id} className="rounded-md border px-2.5 py-1.5" style={{ borderColor: 'var(--line)' }}>
              <div className="flex items-center gap-2 text-sm">
                <span className="ten-hv min-w-0 flex-1 text-slate-200">{ds.find((s) => s.id === id)?.name}<NgaySinh dob={ds.find((s) => s.id === id)?.dob} /></span>
                {rieng[id] === undefined && <button type="button" className="link appearance-none border-0 bg-transparent p-0" onClick={() => onRieng({ ...rieng, [id]: '' })}>{t('+ Mô tả riêng')}</button>}
                <button type="button" className="appearance-none border-0 bg-transparent p-0 text-slate-500 hover:text-bad max-sm:grid max-sm:min-h-[44px] max-sm:min-w-[44px] max-sm:place-items-center" aria-label={t('Bỏ {name}', { name: String(ds.find((s) => s.id === id)?.name) })} onClick={() => bo(id)}>✕</button>
              </div>
              {rieng[id] !== undefined && (
                <div className="mt-1.5 space-y-1">
                  <Truong nhan={t('Mô tả riêng')}>
                    <textarea className="field w-full" rows={2} value={rieng[id]} onChange={(e) => onRieng({ ...rieng, [id]: e.target.value })} />
                  </Truong>
                  <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-xs" onClick={() => { const { [id]: _b, ...con } = rieng; onRieng(con); }}>{t('Bỏ')}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
