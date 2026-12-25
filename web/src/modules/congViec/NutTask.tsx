import { useEffect, useRef, useState } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { api, invalidate } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { NUT_DONG } from '../../ui/KhungPanel.tsx';
import { ChonNguoi, type TimXa } from '../../ui/PeoplePicker.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { HopTinhHinh, type ChonEmTinhHinh } from '../yThuc/TinhHinh.tsx';
import { IconNhom } from './DanhSachViec.tsx';
import { phuHv } from '../classes/TenEm.tsx';
import { MUC_TASK, type LoaiTask } from './mucTask.ts';
import { boDau } from '@shared/huongDan/kieu.ts';
import { t } from '@shared/i18n/index.ts';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const QuickReport = lazyHop(() => import('../cases/QuickReport.tsx').then((x) => x.QuickReport));
const RecordViolationPanel = lazyHop(() => import('../yThuc/RecordViolationPanel.tsx').then((x) => x.RecordViolationPanel));
const XacNhanXuLyPanel = lazyHop(() => import('../yThuc/XacNhanXuLyPanel.tsx').then((x) => x.XacNhanXuLyPanel));
const PanelViecNhap = lazyHop(() => import('../worklist/PanelViecNhap.tsx').then((x) => x.PanelViecNhap));

export type EmTask = { id: number; ten: string; lopId: number; lop: string; tvv: string | null; dob?: string | null };
type Em = EmTask;
type Loai = LoaiTask;
/** Em của lớp đã nạp + dòng phụ tình trạng (SOS n / Đạt…). */
export type EmLop = EmTask & { phu?: string };
/** GD-4a (mockup ⑤ F1, [XM-7]): menu giữ biểu tượng mục — cờ Case · khiên Ý thức · bóng lời Tình hình. */
const IC: Record<Loai, string> = { case: 'case-hoc-thuat', 'vi-pham': 'y-thuc', 'tinh-hinh': 'tinh-hinh' };
const TOI_DA_TINH_HINH = 8;

/**
 * "+ TASK" Ở TRANG ĐẦU GV (GD-1, mockup v21 ① K5; `04-thiet-ke.md` 5.4 + mục 12): menu 3 mục → hộp "Chọn em" (gõ tên, em lớp của tôi lên trước,
 * lớp bên cạnh tên; Tình hình học tập chọn nhiều ≤ 8) → ĐÚNG form đang có (QuickReport · RecordViolationPanel · hộp Báo tình hình) — cùng quyền, cùng luật.
 * Tìm em: `/tim/hoc-vien` qua ô chọn có tìm chung (GD-5; một câu mỗi lần gõ, ≥ 2 ký tự, chờ 250 ms). Nút cũ ở hồ sơ lớp / HV giữ nguyên.
 * `noi`: nút ở đầu trang (máy rộng) hoặc nút tròn nổi trên thanh tab dưới (< 640 px, K8a).
 * GD-4a (mockup ⑤ F): MỘT nút cho trang đầu, hồ sơ lớp, hồ sơ HV — `lopId`: mở từ hồ sơ lớp, nhóm "Lớp này" lên đầu; `em`: hồ sơ HV điền sẵn em → bỏ bước chọn.
 * < 640 px menu neo đáy (F4).
 * N458 (chủ SP 25/12): MỘT nút tạo việc cho mọi vai, luôn là nút chính — đầu menu "Việc tuỳ chỉnh" (panel việc nháp), vạch, rồi khung có sẵn; không có khung nào thì bấm mở thẳng.
 */
export function NutTask({ noi, lopId, em: emSan, muc: chiMuc, hoi, onXong, cycleId, onMoCase, dauHoSo = false, dsHoi, dsEm, ca375 = false, maLop, onViecRieng, caChiNhanh }: {
  noi: 'dau' | 'noi'; lopId?: number; em?: EmTask;
  /** N458: mã lớp của `lopId` — Liên quan điền sẵn của "Việc tuỳ chỉnh" mở từ hồ sơ lớp (mở từ HV thì điền HV). */
  maLop?: string;
  /** N458: trang tự mở "Việc tuỳ chỉnh" (Công việc: panel nháp ở cột phải); vắng → panel mở ngay trang đang đứng. */
  onViecRieng?: () => void;
  /** N458: mục tìm HV cả phạm vi người xem; mục khác chỉ tìm trong lớp mình dạy. */
  caChiNhanh?: readonly Loai[];
  /** HAI-BEN (chủ SP 25/11): trang Công việc 375 — nút ở hàng đầu trang cạnh "Lọc thêm" (chia đôi hàng), KHÔNG nút nổi che chữ dòng việc. */
  ca375?: boolean;
  /** GD-7 (③ K6, [XM-6]): chỉ các mục người xem làm được (máy chủ quyết: `canReport` · `canRecord` · `coTheBao` / `coTheHoi`); bỏ trống = đủ 3 mục. */
  muc?: readonly Loai[];
  /** GD-7 ([XM-6]): TVV — mục Tình hình là "Hỏi tình hình học tập" (gửi GVCN), không "Báo". */
  hoi?: { gvcn: string | null };
  /** GD-7: nơi gọi tải lại sau khi lưu (hồ sơ HV: hồ sơ + mở Case vừa tạo). */
  onXong?: (caseId?: number) => void;
  /** GD-7: giữ thao tác cũ của "+ Case" hồ sơ HV — Case vào lộ trình đang xem · "Thêm PA" / Case trùng mở Case ngay tại hồ sơ. */
  cycleId?: number | null; onMoCase?: (caseId: number, viec: 'xac-nhan' | 'them-pa') => void;
  /** GD-7: nút ở hàng nút đầu hồ sơ — cao 36 như "⋯" (`NUT_DAU_HO_SO`), không 34. */
  dauHoSo?: boolean;
  /** GD-6 ([XM-7] mockup ②): hồ sơ lớp truyền em của lớp đã nạp (`/roster`) — chọn em tìm tại chỗ, chỉ nhóm "Lớp này", không request. */
  dsEm?: EmLop[];
  /** GD-8 (④ R4.5, [XM-7]): TVV ở trang đầu — Hỏi tình hình chọn em trong danh sách em của mình đã nạp (không tìm `lop=toi`). */
  /** `phu`: lớp đang học — dòng phụ trong ô chọn (chủ SP 22/11 ý 3: không chỉ tên). */
  dsHoi?: { id: number; ten: string; phu?: string }[];
}) {
  const neo = useRef<HTMLSpanElement>(null);
  const [loai, setLoai] = useState<Loai | null>(null);
  /* AU-GON A1-10 (rà #1786): hồ sơ HV 375 — nút nổi không che hàng tab ở đầu trang: chỉ hiện khi đã cuộn qua đầu (hoặc trang ngắn, không cuộn được). */
  const [daCuon, setDaCuon] = useState(true);
  useEffect(() => {
    const m = document.getElementById('noi-dung');
    if (!dauHoSo || noi !== 'noi' || !m) return undefined;
    const f = () => setDaCuon(m.scrollTop > 160 || m.scrollHeight - m.clientHeight <= 160);
    f();
    m.addEventListener('scroll', f, { passive: true });
    const ro = new ResizeObserver(f);
    if (m.firstElementChild) ro.observe(m.firstElementChild);
    return () => { m.removeEventListener('scroll', f); ro.disconnect(); };
  }, [dauHoSo, noi]);
  /* RA-ANH-CUOI (NH9, chủ SP 24/11): nút nổi 375 KHÔNG che hàng tab / hàng chip lọc ở bất kỳ vị trí cuộn nào — chạm `[role=tablist]` hoặc `[data-khong-che]` thì ẩn (vẫn giữ chỗ), hết chạm thì hiện lại. */
  const [che, setChe] = useState(false);
  useEffect(() => {
    const m = document.getElementById('noi-dung');
    if (noi !== 'noi' || !m) return undefined;
    const f = () => {
      const n = neo.current; if (!n) return;
      const r = n.getBoundingClientRect();
      setChe([...document.querySelectorAll('[role=tablist], [data-khong-che]')].some((e) => { const x = e.getBoundingClientRect(); return x.width > 0 && x.right > r.left && x.left < r.right && x.bottom > r.top && x.top < r.bottom; }));
    };
    f();
    m.addEventListener('scroll', f, { passive: true });
    window.addEventListener('resize', f);
    const ro = new ResizeObserver(f);
    if (m.firstElementChild) ro.observe(m.firstElementChild);
    return () => { m.removeEventListener('scroll', f); window.removeEventListener('resize', f); ro.disconnect(); };
  }, [noi]);
  const [em, setEm] = useState<Em[] | null>(null);
  /** PR-F: "Lưu và xử lý" — form Xử lý mở tiếp sau form ghi, vi phạm vừa ghi tích sẵn. */
  const [xuLy, setXuLy] = useState<{ id: number; lop: string; tick: number[]; vaoLan?: { id: number; nhan: string } } | null>(null);
  const { homNay } = useNgayNghiepVu();
  const [rieng, setRieng] = useState(false);
  const moRieng = onViecRieng ?? (() => setRieng(true));
  const timEm = useTimEm(lopId, dsEm, !!loai && !!caChiNhanh?.includes(loai));
  /* Hỏi tình hình không có sẵn danh sách HV của mình (CX ở Công việc) → chọn HV trước như Case. */
  const chonTruoc = (k: Loai) => k !== 'tinh-hinh' || (!!hoi && !dsHoi);
  /* Hộp Tình hình một bước: HopNeo focus nút đầu (✕) — đưa focus về ô gõ tên em (người dùng gõ ngay), như bước chọn em. */
  useEffect(() => {
    if (loai !== 'tinh-hinh' || emSan) return undefined;
    const h = setTimeout(() => document.getElementById(O_TIM_EM)?.focus());
    return () => clearTimeout(h);
  }, [loai, emSan]);
  const dong = () => { setLoai(null); setEm(null); };
  const xong = (caseId?: number) => { invalidate('/my-work'); dong(); onXong?.(caseId); };
  const daDoi = () => { invalidate('/my-work'); onXong?.(); };
  const dsMuc = MUC_TASK.filter(([k]) => !chiMuc || chiMuc.includes(k)).map(([k, nhan]) => [k, k === 'tinh-hinh' && hoi ? t('Hỏi tình hình học tập') : nhan] as const);
  const lopNut = noi === 'dau' ? 'btn btn-primary h-9 px-3.5 text-[14px] font-semibold max-sm:h-11' : 'btn btn-primary !rounded-full !p-0 shadow-lg';
  const mat = noi === 'dau' ? t('+ Task')
    : <span className="grid h-[60px] w-[60px] min-w-fit place-items-center whitespace-nowrap px-2 text-sm font-bold">   {/* AU-GON A3-05: chữ dài (EN) nới nút, không cắt */}{t('+ Task')}</span>;
  return (
    <>
      <span ref={neo} className={noi === 'noi' ? `fixed bottom-[80px] right-4 z-[35] sm:hidden${daCuon ? '' : ' !hidden'}${che ? ' pointer-events-none invisible' : ''}` : ca375 ? 'max-sm:[&>*]:w-full max-sm:[&_button]:min-h-[44px] max-sm:[&_button]:w-full' : 'max-sm:hidden'} data-fab-task={noi === 'noi' && daCuon ? '' : undefined} data-hd={onViecRieng && 'cv-giao-viec'}>
        {!dsMuc.length ? <button type="button" className={lopNut} onClick={moRieng}>{mat}</button>
        : <MenuDong nhan={t('Task: {ds}', { ds: [t('Việc tuỳ chỉnh'), ...dsMuc.map(([, nhan]) => nhan)].join(', ') })} mat={mat}   /* AUDIT-1611 A3-04: tên đọc màn = đúng các mục đang có */ tieuDeDay={t('+ Task')}
          lopNut={lopNut}
          muc={[{ key: 'viec-rieng', nhan: t('Việc tuỳ chỉnh'), bieuTuong: <IconNhom k="van-hanh" />, onChon: moRieng },
            ...dsMuc.map(([k, nhan], i) => ({ key: k, nhan, keTruoc: i === 0, bieuTuong: <IconNhom k={IC[k]} />, onChon: () => { setEm(emSan ? [emSan] : chonTruoc(k) ? null : []); setLoai(k); } }))]} />}
      </span>
      {/* Lớp: id âm trong ô Liên quan của panel nháp. */}
      {rieng && <PanelViecNhap onDong={() => setRieng(false)} onDone={() => invalidate('/my-work')} lienQuan={emSan ? [{ id: emSan.id, ten: emSan.ten }] : lopId && maLop ? [{ id: -lopId, ten: maLop }] : undefined} />}
      {loai && !em && <HopChonEm neo={neo} tieuDe={dsMuc.find(([k]) => k === loai)![1]} timEm={timEm} onDong={dong} onChon={setEm} />}
      {loai === 'case' && em?.[0] && <QuickReport open onClose={dong} cycleId={cycleId} onMoCase={onMoCase} studentId={em[0].id} studentName={em[0].ten} lop={em[0].lop} onDone={(cid) => xong(cid)} />}
      {loai === 'vi-pham' && em?.[0] && <RecordViolationPanel open onClose={dong} studentId={em[0].id} studentName={em[0].ten} lop={em[0].lop} onDone={daDoi}
        onXuLy={({ studentId, ids, vaoLan }) => setXuLy({ id: studentId, lop: em[0].lop, tick: ids, vaoLan })} />}
      {xuLy && <XacNhanXuLyPanel studentId={xuLy.id} tickThem={xuLy.tick} vuaGhi vaoLan={xuLy.vaoLan} lop={xuLy.lop} onClose={() => setXuLy(null)} onDone={daDoi} />}
      {/* GD-4d (⓪ 40d, ⑤ F3 / ① K5c): Tình hình học tập = MỘT hộp — chọn em (ô chọn có tìm chung, ≤ 8) ngay trong hộp gửi; hồ sơ HV: em cố định. */}
      {loai === 'tinh-hinh' && em && (
        <HopTinhHinh neo={neo} homNay={homNay} onDong={dong} onXong={daDoi}
          che={hoi ? { loai: 'hoi', em: em[0] ? { id: em[0].id, ten: em[0].ten } : null, ds: em[0] ? undefined : dsHoi ?? [], gvcn: hoi.gvcn }
            : { loai: 'bao', em: em.map((e) => ({ id: e.id, ten: e.ten, tvv: e.tvv })), chonEm: emSan ? undefined : chonEmTinhHinh(timEm) }} />
      )}
    </>
  );
}

/**
 * GD-4a (mockup ⑤ F2) · GD-5: tìm em = ô chọn có tìm chung (`ChonNguoi tim`, mẫu ⑤ A) — nhóm có nhãn + số: "Lớp này" (mở từ hồ sơ lớp) → từng lớp của tôi
 * ("· chủ nhiệm") → "Lớp khác"; tô chữ khớp. Tìm: `/tim/hoc-vien?lop=toi` (một câu, LIMIT 40, ≥ 2 ký tự). Dùng chung cho bước chọn em (Case · Vi phạm)
 * và hộp Tình hình học tập một bước (GD-4d).
 */
type TimEm = { tim: TimXa; emCua: Map<number, Em> };
function useTimEm(lopId?: number, dsEm?: EmLop[], caChiNhanh = false): TimEm {
  const { session } = useSession();
  const pc = session?.assignments ?? [];
  const lopToi = new Set(pc.map((a) => a.classId));
  const chuNhiem = new Set(pc.filter((a) => a.isCore).map((a) => a.classId));
  /** Em đã thấy trong kết quả tìm (id → lớp, TVV) — form sau cần đủ thông tin, ô chọn chỉ giữ tên + dòng phụ. */
  const emCua = useRef(new Map<number, Em>()).current;
  /* Thứ tự nhóm: lớp này → lớp của tôi (theo mã) → lớp khác; giữ thứ tự tên máy chủ trong mỗi nhóm. */
  const hang = (e: Em) => (e.lopId === lopId ? 0 : lopToi.has(e.lopId) ? 1 : 2);
  const tenNhom = (e: Em) => (hang(e) === 0 ? `${t('Lớp này')} · ${e.lop}` : hang(e) === 1 ? (chuNhiem.has(e.lopId) ? `${e.lop} · ${t('chủ nhiệm')}` : e.lop) : t('Lớp khác'));
  /* GD-6: em của lớp đã nạp → lọc tại chỗ (không dấu, từ một chữ), dòng phụ = tình trạng em. */
  /* PR-18 (B3-13): ô trống → cả lớp hiện sẵn (chọn bằng một bấm, không phải gõ tên); gõ thì lọc, tối đa 12 dòng. */
  const timTaiCho: TimXa | null = dsEm ? {
    toiThieu: 0, goiY: t('Gõ tên HV'),
    goi: async (q) => {
      const kim = boDau(q).toLowerCase().trim();
      return dsEm.filter((e) => boDau(e.ten).toLowerCase().includes(kim)).slice(0, kim ? 12 : undefined)
        .map((e) => { emCua.set(e.id, e); return { id: e.id, ten: e.ten, phu: phuHv(e.phu ?? e.lop, e.dob), nhom: `${t('Lớp này')} · ${e.lop}` }; });
    },
  } : null;
  const tim: TimXa = timTaiCho ?? {
    toiThieu: 2, goiY: t('Gõ ít nhất 2 chữ của tên HV'),
    goi: async (q) => {
      const r = await api.get<Em[]>(`/tim/hoc-vien?q=${encodeURIComponent(q)}${caChiNhanh ? '' : '&lop=toi'}`);
      for (const e of r) emCua.set(e.id, e);
      return [...r].sort((a, b) => hang(a) - hang(b) || (hang(a) === 1 ? a.lop.localeCompare(b.lop) : 0)).slice(0, 12)
        .map((e) => ({ id: e.id, ten: e.ten, phu: phuHv(e.lop, e.dob), nhom: lopToi.size ? tenNhom(e) : undefined }));
    },
  };
  return { tim, emCua };
}

/** GD-4d (⓪ 40d): ô chọn em trong hộp Tình hình học tập — chọn nhiều ≤ 8 (chip + "n / 8"); em kèm TVV cho khối "Gửi tới". */
const chonEmTinhHinh = (timEm: TimEm): ChonEmTinhHinh => ({ em, setEm, luu }) => (
  <ChonNguoi id={O_TIM_EM} value={null} onChange={() => {}} nhom="nhan_vien" choToi={false} choNgoai={false} tim={timEm.tim} disabled={luu}
    ariaLabel={t('Gõ tên HV')} tieuDe={t('Học viên')} placeholder={t('Gõ tên HV…')}
    nhieu={{ chon: em.map((e) => ({ id: e.id, ten: e.ten })), toiDa: TOI_DA_TINH_HINH, donVi: t('HV'),
      onDoi: (ds) => setEm(ds.flatMap((x) => {
        const co = em.find((e) => e.id === x.id); if (co) return [co];
        const m = timEm.emCua.get(x.id); return m ? [{ id: m.id, ten: m.ten, tvv: m.tvv }] : [];
      })) }} />
);

/** Bước "Chọn em" của Case · Vi phạm / Nhắc nhở (một em) → form panel. */
function HopChonEm({ neo, tieuDe, timEm, onDong, onChon }: {
  neo: React.RefObject<HTMLElement | null>; tieuDe: string; timEm: TimEm; onDong: () => void; onChon: (em: Em[]) => void;
}) {
  /* HopNeo focus phần tử bấm được đầu tiên (nút ✕) sau khi vẽ — đưa focus về ô gõ ở lượt kế (người dùng gõ tên ngay). */
  useEffect(() => { const h = setTimeout(() => document.getElementById(O_TIM_EM)?.focus()); return () => clearTimeout(h); }, []);
  return (
    <HopNeo neo={neo} nhan={tieuDe} rong={440} onNgoai={onDong}>
      {/* ⑤ F2 `.h-dau`: tiêu đề 15 + ✕ CÙNG HÀNG (tâm ✕ = tâm dòng tiêu đề), dòng phụ "Chọn em" dưới; ✕ cách mép phải hộp 12 px (đệm 16 − 4). */}
      <div className="-mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-b pb-2.5" style={{ borderColor: 'var(--line)' }}>
        <b className="min-w-0 text-[14px] font-bold text-slate-100">{tieuDe}</b>
        <button type="button" className={`${NUT_DONG} -mr-1`} aria-label={t('Đóng')} onClick={onDong}>✕</button>
        <span className="text-[13px] text-dim">{t('Chọn HV')}</span>
      </div>
      <ChonNguoi id={O_TIM_EM} value={null} nhom="nhan_vien" choToi={false} choNgoai={false} tim={timEm.tim} tuMo tinh
        ariaLabel={t('Gõ tên HV')} tieuDe={t('Học viên')} placeholder={t('Gõ tên HV…')}
        onChange={(v) => { const e = v?.kieu === 'tai_khoan' ? timEm.emCua.get(v.id) : undefined; if (e) onChon([e]); }} />
    </HopNeo>
  );
}
const O_TIM_EM = 'tim-em-task';
