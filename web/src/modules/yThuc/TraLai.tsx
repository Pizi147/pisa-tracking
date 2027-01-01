import { MuiChev } from '../../ui/HangNhom.tsx';
import { useEffect, useId, useRef, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { Truong, coPanelDangSua, useNhap } from '../../ui/KhungPanel.tsx';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';
import { NutDichGop, useDichGop } from '../../ui/ChuDich.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { DsLichSu } from '../../ui/LichSuThayDoi.tsx';
import { TepXem } from '../../ui/BangChung.tsx';
import type { TepO } from '../../ui/HangAnh.tsx';
import { CHU_TOI_THIEU, VIOLATION_CATEGORY_LABEL, chuTron, hanTraLai, mucHan, nhanLichSuViPham, ngayNgan, type ViecSinh, type ViolationCategory } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { DongViPham, DsViPham, NhanQuaCu } from './DongViPham.tsx';
import { DauQuaHan, GioHan, LOP_MUC_HAN, NhanChoGv } from '../../ui/Nhan.tsx';
import { lucVn } from '../congViec/gioVn.ts';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';

/**
 * TRẢ LẠI VI PHẠM (TL-2, luật N61; mockup `thiet-ke/v22/tra-lai-vi-pham.html` T1–T3, T6b, T7b, T8b) — phần dùng chung phía TVV:
 * ô Lý do (≥ 8, báo tại ô, nháp không mất) · khối "Trả lại" mở tại chỗ · dải "Chờ GV sửa" (Rút) · dải "✓ Đã …" (Hoàn tác 60 giây) ·
 * danh sách vi phạm của panel Trao đổi với PH (dòng bấm được, MỘT dòng mở một lúc, chi tiết ngay dưới dòng — không panel lồng panel).
 * Máy chủ: `POST /y-thuc/tra-lai`, `…/:id/rut`, `…/:id/hoan-tac` (TL-1). Quyền + luật chặn kiểm ở máy chủ; nút theo cờ máy chủ.
 */

/** Yêu cầu trả lại đang mở (`traLaiDangMo` máy chủ) — panel Trao đổi với PH / chi tiết vi phạm đọc cùng câu. */
export type TraLaiMo = { id: number; violationId: number | null; measureId: number | null; han: string; /** N394: giờ của hạn. */ gio?: string | null; nguoiTra: number; lyDo: string; traLuc: string; nhan?: string; nguoiNhan: string | null; /** Người xem rút được (chi tiết vi phạm). */ coTheRut?: boolean; /** Rút xong gửi lại được: không thì không mời Hoàn tác. */ guiLai?: boolean };
/** `GET /y-thuc/tra-lai/:id` (máy chủ `xemTraLai`). */
export type TraLaiView = {
  id: number; studentId: number; tenEm: string; violationId: number | null; measureId: number | null; nhanXuLy: string | null;
  lyDo: string; nguoiTra: { id: number; ten: string | null }; traLuc: string;
  /** TUYEN-0: tuyến của lần xử lý có việc trả lại này. */
  tuyen?: import('./kieu.ts').Tuyen | null;
  han: string; /** N394: giờ của hạn. */ gio?: string | null; hanMacDinh: string; quaHan: boolean; trangThai: 'mo' | 'xong' | 'rut'; ketQua: string | null; nhanKetQua: string | null;
  traLoi: string | null; xongLuc: string | null; xongBoi: string | null; phuTrach: { id: number; ten: string | null }[];
  viPham: { id: number; ten: string; moTa: string; skill: string | null; /** N82 */ skills?: string[]; occurredOn: string; classCode: string | null; chuongTrinh?: string | null;
    /** N205 A04 */ createdAt: string; updatedAt: string | null }[];
  /** Lần xử lý chứa vi phạm (một vi phạm) / chính lần đó + số vi phạm của lần (T4c "Còn lại n vi phạm trong …"). */
  lanXuLy: { id: number; nhan: string; soViPham: number } | null;
  coTheRut: boolean; hoanTacDuoc: boolean; coTheLam: boolean; coTheXoa: boolean; coTheThuHoi: boolean;
};
export type ViPhamBaoPh = { id: number; ngay: string; ten: string; moTa: string; skill: string | null; /** N82 */ skills?: string[]; /** PR-2b: mã nhóm (`violations.category`; N82: nhiều nhóm cách dấu phẩy). */ nhom?: string | null; nguoiGhi?: string | null; ghiLuc?: string | null; daSua?: boolean; /** N313 ①: số tệp (không có = chưa biết, vẫn hỏi `/attachments` khi mở). */ soTep?: number; /** Đợt 72 (N571): tệp đi cùng việc con (đã trừ tệp GVCN bỏ) — không hỏi `/attachments`. */ tep?: TepO[]; /** N451 */ quaCu?: true };

/** Sau mọi thao tác trả lại: danh sách việc + hồ sơ HV + tab Ý thức + chuông đọc lại. */
const KHOA_TRA_LAI = ['/my-work', '/tong-quan', '/students', '/y-thuc', '/classes', '/violations', '/notifications', '/giao-viec'];
export const lamMoiTraLai = () => { for (const k of KHOA_TRA_LAI) invalidate(k); };
export const HOAN_TAC_MS = 60_000;

export const guiTraLai = async (body: { violationId: number } | { measureId: number }, lyDo: string) => {
  const r = await api.post<TraLaiView>('/y-thuc/tra-lai', { ...body, lyDo });
  lamMoiTraLai();
  return r;
};
export const rutTraLai = async (id: number) => { const r = await api.post<TraLaiView>(`/y-thuc/tra-lai/${id}/rut`); lamMoiTraLai(); return r; };
export const hoanTacTraLai = async (id: number) => { await api.post(`/y-thuc/tra-lai/${id}/hoan-tac`); lamMoiTraLai(); };

export const loiLyDo = (s: string): string | null => {
  const n = s.trim().length;
  return n >= CHU_TOI_THIEU ? null : t('Cần ít nhất {min} ký tự (đang {n})', { min: CHU_TOI_THIEU, n });
};

/** Thẻ chữ nền lam "Chờ GV sửa" (không chỉ màu — có chữ). */
export function TheChoGv({ chu }: { chu?: string }) {
  return <NhanChoGv>{chu ?? t('Chờ GV sửa')}</NhanChoGv>;
}

/**
 * Ô "Lý do" (T1, T2b, T2c): nháp theo việc (`useNhap`, không mất chữ khi đóng / mở lại), bộ đếm, lỗi báo TẠI Ô sau lần bấm đầu. Lỗi máy chủ hiện dưới ô.
 * Hàng nút: "Về {người nhận} · hạn sửa {ngày}" · Huỷ · Trả lại. Enter không gửi (ô nhiều dòng); Ctrl+Enter gửi.
 */
export function KhoiTraLai({ khoa, nhan = t('Lý do trả lại'), goiY, veAi, hn, onHuy, onGui, nutGui = t('Trả lại') }: {
  khoa: string; nhan?: string; goiY?: string; veAi: string | null; hn: string; onHuy: () => void; nutGui?: string;
  /** Gửi lý do đã kiểm ≥ 8 — ném lỗi = giữ chữ, báo lỗi máy chủ. */
  onGui: (lyDo: string) => Promise<void>;
}) {
  const ngayHan = useNgayHan();
  const [lyDo, setLyDo, daGui] = useNhap(`tra-lai-${khoa}`, '');
  const [bam, setBam] = useState(false);
  const [dang, setDang] = useState(false);
  const [loiMay, setLoiMay] = useState<string | null>(null);
  const loi = bam ? loiLyDo(lyDo) : null;
  const han = hn ? ngayHan(hanTraLai(hn)) : null;
  const gui = async () => {
    setBam(true);
    if (loiLyDo(lyDo) || dang) return;
    setDang(true); setLoiMay(null);
    try { await onGui(lyDo.trim()); daGui(lyDo); setLyDo(''); }
    catch (e: any) { setLoiMay(e?.message ?? t('Không lưu được')); } finally { setDang(false); }
  };
  return (
    <div className="grid gap-2.5">
      <Truong nhan={nhan} batBuoc loi={loi ?? loiMay}>
        <textarea className="field w-full" name="ly-do-tra-lai" rows={2} maxLength={500} autoComplete="off" autoFocus value={lyDo} placeholder={goiY ?? t('Ghi rõ cần GV sửa gì — PH sẽ hỏi')}
          onChange={(e) => { setLyDo(e.target.value); if (loiMay) setLoiMay(null); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void gui(); } }} />
      </Truong>
      <div className="flex flex-wrap items-center gap-2">
        {(veAi || han) && <span className="min-w-0 text-xs text-dim">{[veAi && t('Về {ten}', { ten: veAi }), han && t('hạn sửa {ngay}', { ngay: han })].filter(Boolean).join(' · ')}</span>}
        <span className="ml-auto flex gap-2">
          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" disabled={dang} onClick={onHuy}>{t('Đóng')}</button>
          <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-[32px]" disabled={dang || !!loiLyDo(lyDo)} onClick={() => void gui()}>{dang ? t('Đang lưu…') : nutGui}</button>
        </span>
      </div>
    </div>
  );
}

/** Dải "✓ Đã trả lại cho …" / "✓ Đã rút · …" + Hoàn tác (T3a, T3c) — tự ẩn sau `het`; lỗi Hoàn tác báo trong dải. */
export function DaiDaLam({ chu, het, onHet, onHoanTac }: { chu: string; het: number; onHet: () => void; onHoanTac: (() => Promise<void>) | null }) {
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  useEffect(() => { const h = setTimeout(onHet, Math.max(0, het - Date.now())); return () => clearTimeout(h); }, [het]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* A3-07 (AUDIT-2111): dải nằm đầu thân panel cuộn — lưu xong (ô lý do giữa panel) cuộn dải vào tầm nhìn để thấy "Hoàn tác". */
  const dai = useRef<HTMLDivElement>(null);
  useEffect(() => { dai.current?.scrollIntoView({ block: 'nearest' }); }, [het]);
  return (
    <div ref={dai} role="status" className="flex min-h-[40px] flex-wrap items-center gap-2.5 rounded-lg border border-ok-line bg-ok-bg py-1.5 pl-3 pr-2 text-sm">
      <b className="font-bold text-ok" aria-hidden>✓</b><span className="min-w-0 flex-1">{chu}</span>
      {loi && <span className="w-full text-[13px] text-bad">⚠ {loi}</span>}
      {onHoanTac && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" disabled={dang} onClick={() => {
        setDang(true); setLoi(null);
        onHoanTac().catch((e: any) => setLoi(e?.message ?? t('Không lưu được'))).finally(() => setDang(false));
      }}>{t('Hoàn tác')}</button>}
    </div>
  );
}

/**
 * Dải "Chờ GV sửa" (T3a; T7b khi GV quá hạn: viền đỏ + "GV quá hạn n ngày") — vi phạm nào · ai sửa · hạn sửa · «lý do» · Rút (phía TVV, một bấm + Hoàn tác).
 */
export function DaiChoGvSua({ y, moTa, hn, onRut }: { y: TraLaiMo; moTa: string; hn: string; onRut: (() => Promise<void>) | null }) {
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const { gioNay } = useNgayNghiepVu();
  const muc = hn ? mucHan(y.han, hn, y.gio, gioNay) : 'xa', qua = muc === 'qua';
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-khung border px-3 py-2.5 text-sm ${qua ? 'border-late-line bg-late-bg' : 'bg-doing-bg'}`}
      style={qua ? undefined : { borderColor: 'var(--line-strong)' }}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <b className="font-bold">{y.nhan ?? t('Chờ GV sửa')}</b>
        <span className="text-dim">{[moTa, y.nguoiNhan].filter(Boolean).join(' · ')}</span>
        {/* Chủ SP 24/11: hạn sửa = NGÀY tô màu (đỏ khi GV quá hạn), không "GV quá hạn n ngày". */}
        <span className={`inline-flex whitespace-nowrap text-[13px] tabular-nums ${LOP_MUC_HAN[muc]}`}>{qua && <DauQuaHan />}<span>{ngayNgan(y.han)}<GioHan gio={y.gio} /></span></span>
      </div>
      {onRut ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" disabled={dang} onClick={() => {
        setDang(true); setLoi(null);
        onRut().catch((e: any) => setLoi(e?.message ?? t('Không lưu được'))).finally(() => setDang(false));
      }}>{t('Rút')}</button> : <span />}
      <p className="col-span-2 m-0 whitespace-pre-line break-words text-slate-200">«{y.lyDo}»</p>
      {loi && <p role="alert" className="col-span-2 m-0 text-[13px] text-bad">⚠ {loi}</p>}
    </div>
  );
}

/** Chi tiết vi phạm: lịch sử (cũ → mới) — MỘT request khi mở (`/violations/:id`), chỉ khi người dùng mở "Lịch sử vi phạm". */
export function LichSuViPham({ id, hn }: { id: number; hn: string }) {
  const [mo, setMo] = useState(false);
  const { data } = useApi<{ history: { id: number; field: string; oldValue: string | null; newValue: string | null; actorUserId: number | null; actorName: string | null; createdAt: string }[] }>(mo ? `/violations/${id}` : null, [id, mo]);
  const ma = useId();
  return (
    <div>
      <button type="button" aria-expanded={mo} aria-controls={ma} onClick={() => setMo((x) => !x)}
        className="inline-flex min-h-[44px] items-center gap-1.5 border-0 bg-transparent p-0 text-[13px] font-semibold text-dim hover:text-[color:var(--accent)] sm:min-h-0">
        <MuiChev noi nho mo={mo} />{t('Lịch sử vi phạm')}{data ? ` · ${data.history.length}` : ''}
      </button>
      {mo && <div id={ma} className="pt-1.5">
        {!data ? <span className="text-[13px] text-dim">{t('Đang tải…')}</span>
          : <DsLichSu dong={[...data.history].reverse().map((h) => {
            const n = nhanLichSuViPham(h, hn);
            return { key: h.id, gio: lucVn(h.createdAt), ai: h.actorName, viec: n.truong ? `${n.truong}` : n.moi, phu: n.truong ? [`${n.cu} → ${n.moi}`] : [] };
          })} />}
      </div>}
    </div>
  );
}

/**
 * DANH SÁCH VI PHẠM của panel Trao đổi với PH (T1, T3a, T6b, T8b): dòng bấm được (ngày · môn · tên · người ghi · ›), MỘT dòng mở một lúc, chi tiết ngay dưới dòng —
 * Ghi lúc (ngày giờ · người ghi · buổi) · Nội dung (+ Dịch) · Lịch sử vi phạm · "Trả lại" ngay trên dòng (phía TVV, việc còn mở, vi phạm chưa đang chờ), ô lý do mở dưới dòng.
 * Dữ liệu dòng = dữ liệu panel đã nạp (không request thêm khi mở dòng).
 */
export function DsViPhamBaoPh({ viPham, mo: dsMo, coTheTraLai, hn, onTraLai, moSan = false }: {
  /** L61: cờ chung (panel Trao đổi với PH) hoặc theo từng vi phạm (`coTheTraLai` máy chủ của khối giao việc). */
  viPham: ViPhamBaoPh[]; mo: TraLaiMo[]; coTheTraLai: boolean | ((id: number) => boolean); hn: string;
  onTraLai: (vid: number, lyDo: string) => Promise<void>;
  /** N313 ①: việc đang mở — dòng có lời GV hoặc có tệp mở sẵn (bản gọn); mỗi dòng tự gập / mở. */ moSan?: boolean;
}) {
  /* Dòng người dùng đã bấm (giữ khi dữ liệu tải lại); chưa bấm thì theo `moSan`. */
  const [tay, setTay] = useState<ReadonlyMap<number, boolean>>(new Map());
  const dangMo = (x: ViPhamBaoPh) => tay.get(x.id) ?? (moSan && (!!x.moTa.trim() || !!x.tep?.length));
  const [nhap, setNhap] = useState<number | null>(null);
  return (
    <DsViPham>
      {viPham.map((x) => (
        <DongVp key={x.id} x={x} mo={dangMo(x)} cho={dsMo.find((y) => y.violationId === x.id) ?? null} hn={hn}
          traLaiDuoc={(typeof coTheTraLai === 'function' ? coTheTraLai(x.id) : coTheTraLai) && !dsMo.some((y) => y.violationId === x.id)} dangNhap={nhap === x.id}
          onBam={() => setTay((m) => new Map(m).set(x.id, !dangMo(x)))} onNhap={(b) => setNhap(b ? x.id : null)}
          onTraLai={async (lyDo) => { await onTraLai(x.id, lyDo); setNhap(null); }} />
      ))}
    </DsViPham>
  );
}

/** L61: Trả lại một vi phạm (lý do đã kiểm ở `KhoiTraLai`) → đọc lại nơi gọi + Hoàn tác trên thông báo (cùng câu với panel Trao đổi với PH). */
export function useTraLaiViPham(onDoi: () => void) {
  const toast = useToast(), moSua = useMoViecSua(onDoi);
  return async (vid: number, lyDo: string) => {
    const r = await guiTraLai({ violationId: vid }, lyDo);
    onDoi();
    moSua(r, (chu, hoan) => toast.hoanTac(chu, () => void hoan()));
  };
}
/**
 * Đợt 42e: vừa trả lại → mở việc Sửa của người ghi tại chỗ ("‹" về việc đang làm). Khung đang có chữ chưa lưu ở ô khác thì không rời đi: `giu` báo như trước, có Hoàn tác.
 */
export function useMoViecSua(onDoi: () => void) {
  const toast = useToast(), moVuaSinh = useViecVuaSinh();
  return (r: TraLaiView, giu: (chu: string, hoan: () => Promise<boolean>) => void) => {
    const ten = r.phuTrach.map((x) => x.ten).filter(Boolean).join(', '), chu = t('Đã trả lại cho {ten}', { ten: ten || t('GV') }), het = Date.now() + HOAN_TAC_MS;
    const hoan = () => hoanTacTraLai(r.id).then(() => { onDoi(); toast.push('ok', t('Đã hoàn tác')); return true; }, (e: any) => { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); return false; });
    const b = r.tuyen?.buoc.find((x) => x.viec?.loai === 'tra_lai' && x.viec.id === r.id);
    const v: ViecSinh = { loai: 'tra_lai', id: r.id, ten: b?.ten ?? t(r.violationId ? 'Vi phạm bị trả lại' : 'Lần xử lý bị trả lại'), nguoi: ten || null, laToi: !!b?.laToi, han: r.han, gio: r.gio, xem: b?.viec?.xem,
      em: { id: r.studentId, ten: r.tenEm, lop: r.viPham[0]?.classCode ?? null } };
    /* Ô Lý do vừa gửi được dọn ngay sau lời gọi này: chờ một nhịp rồi mới xem khung còn chữ dở không. */
    setTimeout(() => { if (coPanelDangSua() || !moVuaSinh([v], { chu, tai: true, het, hoan })) giu(chu, hoan); }, 100);
  };
}
/** L61: một vi phạm của việc Ý thức (khối giao việc) — chữ như panel Trao đổi với PH + yêu cầu trả lại đang mở + người xem trả lại được không. */
export type ViPhamCuaViecDong = ViPhamBaoPh & { traLai: TraLaiMo | null; coTheTraLai: boolean };
/**
 * L61 (luật công việc: "việc chính lẫn việc con đều cho xem HV có những vi phạm nào … người có quyền bấm được Trả lại ngay ở đó"): danh sách vi phạm của việc
 * (dữ liệu đi cùng khối giao việc, không request thêm) — cùng dòng mở tại chỗ của panel Trao đổi với PH; Trả lại → Hoàn tác trên thông báo.
 */
export function ViPhamCuaViec({ ds, hn, onDoi, moSan }: { ds: ViPhamCuaViecDong[]; hn: string; onDoi: () => void; moSan?: boolean }) {
  const traLai = useTraLaiViPham(onDoi);
  return <DsViPhamBaoPh viPham={ds} mo={ds.flatMap((x) => (x.traLai ? [x.traLai] : []))} coTheTraLai={(id) => !!ds.find((x) => x.id === id)?.coTheTraLai} hn={hn} onTraLai={traLai} moSan={moSan} />;
}

/** PR-2b (góp ý 4 "chữ dài cần đậm / tách dòng"): tách mô tả thành câu ngắn (theo dấu chấm / xuống dòng). */
const cauVa = (chu: string) => chu.split(/(?<=[.!?…])\s+|\n+/).map((c) => c.trim()).filter(Boolean);
/** Đậm các con số (8:20, 20 phút, lần thứ 2…) trong chữ dài — chữ còn lại giữ thường. */
function DamSo({ chu }: { chu: string }) {
  return <>{chu.split(/(\d+(?:[:.,/]\d+)*)/).map((p, i) => (i % 2 ? <b key={i} className="font-semibold">{p}</b> : p))}</>;
}
/**
 * TỆP CỦA MỘT VI PHẠM (PR-2b, mockup v23 P1 `.vpd-ct .tep`) — chỉ gắn khi dòng đang mở → một GET `/attachments` mỗi lần người dùng mở (đường sẵn có,
 * quyền = quyền xem bản ghi chủ ở máy chủ). Không có tệp thì không vẽ gì.
 */
function TepViPham({ id }: { id: number }) {
  const { data, error, reload } = useApi<{ rows: { id: number; kind: 'file' | 'link'; displayName: string; href: string }[] }>(`/attachments?ownerType=violation&ownerId=${id}`, [id]);
  if (!error && (!data || !data.rows.length)) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">{error
      ? <span className="text-[13px] text-dim">{t('Không tải được tệp')} · <button type="button" className="link appearance-none border-0 bg-transparent p-0 font-semibold" onClick={reload}>{t('Thử lại')}</button></span>
      : data!.rows.map((r) => r.kind === 'link'
        ? <a key={r.id} className="link break-all" href={r.href} target="_blank" rel="noopener noreferrer">{r.displayName}</a>
        : <a key={r.id} className="link break-all" href={r.href} download>{r.displayName}</a>)}</div>
  );
}

function DongVp({ x, mo, cho, hn, traLaiDuoc, dangNhap, onBam, onNhap, onTraLai }: {
  x: ViPhamBaoPh; mo: boolean; cho: TraLaiMo | null; hn: string; traLaiDuoc: boolean; dangNhap: boolean;
  onBam: () => void; onNhap: (b: boolean) => void; onTraLai: (lyDo: string) => Promise<void>;
}) {
  const ngayHan = useNgayHan();
  const nut = traLaiDuoc && <button type="button" className="btn btn-sm min-h-[44px] shrink-0 sm:min-h-[30px]" aria-expanded={dangNhap} onClick={() => onNhap(!dangNhap)}>{t('Trả lại')}</button>;
  const the = cho ? <TheChoGv chu={cho.nhan} /> : x.daSua ? t('đã sửa') : undefined;
  return (
    <DongViPham v={x} ngay={ngayHan(x.ngay)} gioGhi={x.ghiLuc ? lucVn(x.ghiLuc) : undefined} tienTo={x.nhom?.split(',').map((c) => dich(VIOLATION_CATEGORY_LABEL[c as ViolationCategory] ?? c)).join(' · ')}
      nguoi={x.nguoiGhi} nhan={x.quaCu ? <><NhanQuaCu /> {the}</> : the} nut={nut} dangMo={mo} onMo={onBam} chiTiet={<ChiTietVp x={x} cho={cho} hn={hn} />}>
      {dangNhap && <KhoiTraLai khoa={String(x.id)} veAi={x.nguoiGhi ?? null} hn={hn} onHuy={() => onNhap(false)} onGui={onTraLai} />}
    </DongViPham>
  );
}
/** Phần mở của dòng: Mô tả (tách câu, đậm số), Tệp, Lịch sử. Không nhãn, không nhắc lại ngày và người ghi (N412: dòng đã có, giờ ghi hiện khi rê vào ngày). */
function ChiTietVp({ x, cho, hn }: { x: ViPhamBaoPh; cho: TraLaiMo | null; hn: string }) {
  const d = useDichGop([
    { chu: x.ten, nguon: { bang: 'violations', id: x.id, cot: 'ten' } },
    { chu: x.moTa, nguon: { bang: 'violations', id: x.id, cot: 'mo_ta' } },
  ]);
  return <>
    {x.moTa.trim() && <div className="grid gap-1 break-words">{chuTron(d.chu(1)) === d.chu(1) ? cauVa(d.chu(1)).map((c, i) => <span key={i}><DamSo chu={c} /></span>) : <span><ChuNhe chu={d.chu(1)} /></span>/* N174: có định dạng → hiện như mọi Mô tả */}<span><NutDichGop d={d} /></span></div>}
    {x.tep ? <TepXem tep={x.tep} tenO={x.ten} /> : x.soTep !== 0 && <TepViPham id={x.id} />}
    {(x.daSua || cho) && <LichSuViPham id={x.id} hn={hn} />}
  </>;
}
