import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { HangAnh, laAnh, laTepDong, useAnhO, type TepO } from './HangAnh.tsx';
import { CHIP_NGUOI, NUT_X_CHIP } from './Nhan.tsx';
import { ApiError, api, invalidate } from '../lib/api.ts';
import { hoanTacXoa } from '../lib/thungRac.ts';
import { useToast } from './Toast.tsx';
import { useApi } from '../lib/useApi.ts';
import { fmtDate } from '../lib/format.ts';
import { ATTACHMENT_EXTENSIONS, ATTACHMENT_MAX_BYTES, CHU_KHOI_BANG_CHUNG, laLienKet, tenAnhDan } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

type Row = {
  id: number; kind: 'file' | 'link'; displayName: string; href: string;
  sizeBytes: number | null; uploadedByName: string | null; createdAt: string; mimeType: string | null; uploadedBy: number; khoi?: string | null;
};

/** Một lần tải tệp ĐANG CHỜ hoặc BỊ LỖI. Giữ cả tệp để bấm "Thử lại" mà không phải chọn lại. */
type Upload = { key: number; file: File; state: 'uploading' | 'error'; message?: string };

const fmtSize = (n: number | null) => (n === null ? '' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`);
const ACCEPT = ATTACHMENT_EXTENSIONS.map((e) => `.${e}`).join(',');

/** Chip một tệp (📎, tải về) / liên kết (🔗, thẻ mới); `onGo` = nút ✕ gỡ. */
function ChipTep({ r, onGo }: { r: TepO & { sizeBytes?: number | null }; onGo?: () => void }) {
  return (
    <li className={`${CHIP_NGUOI} max-w-full ${onGo ? 'pr-[3px]' : 'pr-2.5'}`} style={{ borderColor: 'var(--line-strong)', background: 'var(--surface-2)' }}
      title={[r.kind === 'file' ? fmtSize(r.sizeBytes ?? null) : t('liên kết'), r.uploadedByName, fmtDate(r.createdAt)].filter(Boolean).join(' · ')}>
      <span aria-hidden>{r.kind === 'link' ? '🔗' : '📎'}</span>
      <a className="link min-w-0 truncate" href={r.href} {...(r.kind === 'link' ? { target: '_blank', rel: 'noopener noreferrer' } : { download: true })}>{r.displayName}</a>
      {onGo && <button type="button" className={NUT_X_CHIP} aria-label={t('Gỡ {ten}', { ten: r.displayName })} onClick={onGo}>✕</button>}
    </li>
  );
}
/** Đợt 72 (N571): tệp của việc chính đọc ở việc con — chỉ xem: ảnh nhỏ bấm xem to, tệp và liên kết là chip. Tệp đi cùng khối, không tải thêm. */
export function TepXem({ tep, tenO }: { tep?: readonly TepO[]; /** Tên ô trong khung xem to. */ tenO: string }) {
  const anh = useAnhO({ ownerType: '', ownerId: 0, khoi: 'mo_ta', tenO, tep: (tep ?? []).filter(laAnh).map((r) => ({ ...r, khoi: 'mo_ta' })) });
  const chip = (tep ?? []).filter((r) => !laAnh(r));
  if (!tep?.length) return null;
  return (
    <div className="grid gap-2">
      <HangAnh o={anh} coTheGo={() => false} />
      {chip.length > 0 && <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label={t('Tệp và liên kết')}>{chip.map((r) => <ChipTep key={r.id} r={r} />)}</ul>}
    </div>
  );
}

/**
 * KHỐI "BẰNG CHỨNG" DÙNG CHUNG (PR-N N6, thiet-ke/Y_THUC_VI_PHAM_VA_BIEN_PHAP.md §4.5) — một khối cho mọi chỗ cần tệp hoặc
 * liên kết: Case học thuật, phương án, và (PR-J) vi phạm, biện pháp xử lý.
 *
 *   + Tệp   ·   + Liên kết   →   danh sách: tên đọc được · người tải · ngày
 *
 * BA LUẬT (đặc tả §4.5):
 *   1. LỖI TẢI TỆP KHÔNG LÀM MẤT NỘI DUNG ĐANG NHẬP. Khối này chỉ giữ trạng thái CỦA MÌNH và tải tệp bằng một request
 *      riêng — không nằm trong form nào, không gửi kèm ô nào, không làm cha vẽ lại. Lỗi hiện ngay tại dòng tệp đó, kèm
 *      "Thử lại"; mô tả người dùng đang gõ ở ô bên cạnh còn nguyên.
 *   2. Quyền xem tệp là quyền xem bản ghi chủ — máy chủ kiểm ở mọi đường; nút ở đây chỉ ẩn cho gọn mắt.
 *   3. Gỡ tệp là hành động có xác nhận và có audit, không phải một dấu X im lặng.
 */
export function BangChung({ ownerType, ownerId, canEdit, tieuDe = t('Bằng chứng'), onChanged, kieu = 'dong', moTep }: {
  ownerType: 'sos_case' | 'case_intervention' | 'violation' | 'discipline_measure' | 'sos_coordination_action' | 'unit_report' | /** VH-2: việc Vận hành. */ 'task' | /** Đợt 98: việc của một việc lặp. */ 'khung_viec';
  ownerId: number;
  /** Được thêm/gỡ không (máy chủ vẫn kiểm lại). */
  canEdit: boolean;
  /** Nhãn 72px đầu dòng (U10.8 — dòng tệp thụt cùng cột với nút). Rỗng = không nhãn (nơi cha đã có nhãn "Bằng chứng (n)" — PR-HV). */
  tieuDe?: string;
  /** Gọi sau khi thêm/gỡ thành công — nơi cha cập nhật số đếm của mình (PR-HV). */
  onChanged?: () => void;
  /** `chip` (chủ SP 03/12, panel việc): không nhãn / không "+ Tệp · + Liên kết" — chỉ chip tệp / link đã đính (✕ gỡ + Hoàn tác) ngay dưới ô Kết quả; đính tệp bằng 📎 trên thanh định dạng (`moTep`). */
  kieu?: 'dong' | 'chip';
  /** `chip`: nơi dùng gọi để mở hộp chọn tệp (nút 📎 trên thanh định dạng của ô soạn). */
  moTep?: MutableRefObject<(() => void) | null>;
}) {
  const { data, loading, error, reload } = useApi<{ rows: Row[] }>(
    `/attachments?ownerType=${ownerType}&ownerId=${ownerId}`, [ownerType, ownerId],
  );
  const toast = useToast();
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [rowError, setRowError] = useState<{ id: number; message: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  useEffect(() => { if (!moTep) return undefined; moTep.current = () => fileRef.current?.click(); return () => { moTep.current = null; }; }, [moTep]);

  const patchUpload = (key: number, p: Partial<Upload>) =>
    setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...p } : u)));

  const send = async (key: number, file: File) => {
    patchUpload(key, { state: 'uploading', message: undefined });
    const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '';
    /* Báo lỗi SỚM ở máy người dùng cho hai lỗi chắc chắn — khỏi gửi cả tệp rồi mới bị từ chối. */
    if (!ATTACHMENT_EXTENSIONS.includes(ext)) {
      patchUpload(key, { state: 'error', message: t('Không nhận loại tệp này. Chỉ nhận: {ds}.', { ds: ATTACHMENT_EXTENSIONS.join(', ') }) });
      return;
    }
    if (file.size > ATTACHMENT_MAX_BYTES) { patchUpload(key, { state: 'error', message: t('Tệp quá lớn: tối đa 4 MB.') }); return; }
    try {
      const form = new FormData();
      form.append('ownerType', ownerType);
      form.append('ownerId', String(ownerId));
      form.append('file', file);
      await api.upload('/attachments/file', form);
      setUploads((list) => list.filter((u) => u.key !== key));
      invalidate('/attachments');
      onChanged?.();
    } catch (e) {
      patchUpload(key, { state: 'error', message: e instanceof ApiError ? e.message : t('Không tải được tệp — kiểm tra kết nối rồi thử lại.') });
    }
  };

  /** Bắt đầu tải một tệp — dùng chung cho chọn tệp, kéo thả, và dán ảnh (Ctrl+V). */
  const upload1 = (file: File) => {
    const key = (seq.current += 1);
    setUploads((list) => [...list, { key, file, state: 'uploading' }]);
    void send(key, file);
  };

  /** Chọn tệp / kéo thả: tải MỌI tệp, không chỉ tệp đầu (G-9). */
  const pick = (files: FileList | Iterable<File> | null) => {
    if (!files) return;
    const list = Array.from(files);
    if (!list.length) return;
    for (const f of list) upload1(f);
    if (fileRef.current) fileRef.current.value = '';
  };

  /** Ảnh dán từ clipboard không có tên rõ nghĩa ("image.png" mặc định của trình duyệt) → đặt tên có ngày giờ. */
  const renameIfPastedImage = (file: File): File => {
    if (!file.type.startsWith('image/')) return file;
    if (file.name && file.name !== 'image.png') return file;
    return new File([file], tenAnhDan(new Date(), file.type), { type: file.type });
  };

  /**
   * Q11: chỉ bắt Ctrl+V khi khối này (hay con của nó) đang được chọn — không bắt dán toàn trang, và không cướp việc dán
   * chữ bình thường vào hai ô "Địa chỉ liên kết" / "Tên hiển thị" bên dưới.
   */
  const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    if ((e.target as HTMLElement).closest('input, textarea')) return;
    const fromFiles = Array.from(e.clipboardData.files);
    const fromItems = fromFiles.length ? [] : Array.from(e.clipboardData.items)
      .filter((it) => it.kind === 'file' && it.type.startsWith('image/'))
      .map((it) => it.getAsFile())
      .filter((f): f is File => !!f);
    const files = fromFiles.length ? fromFiles : fromItems;
    if (files.length) {
      e.preventDefault();
      for (const f of files) upload1(renameIfPastedImage(f));
      return;
    }
    /* Không có tệp mà chữ dán là một liên kết → mở ô liên kết, điền sẵn (không tự lưu). Chữ thường → bỏ qua, không preventDefault. */
    const text = e.clipboardData.getData('text/plain');
    if (text && laLienKet(text)) {
      e.preventDefault();
      setLinkOpen(true);
      setUrl(text.trim());
    }
  };

  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    e.preventDefault();
    setIsDragging(true);
  };
  /* Rê qua phần tử CON cũng bắn dragleave ở khung — chỉ tắt khi con trỏ ra hẳn khỏi khung ngoài (không nhấp nháy viền). */
  const onDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDragging(false);
  };
  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (!canEdit) return;
    e.preventDefault();
    setIsDragging(false);
    pick(e.dataTransfer.files);
  };

  const saveLink = async () => {
    setLinkBusy(true); setLinkError(null);
    try {
      await api.post('/attachments/link', { ownerType, ownerId, url: url.trim(), displayName: name.trim() || null });
      setUrl(''); setName(''); setLinkOpen(false);
      invalidate('/attachments');
      onChanged?.();
    } catch (e) {
      setLinkError(e instanceof ApiError ? e.message : t('Không lưu được liên kết — thử lại.'));
    } finally { setLinkBusy(false); }
  };

  const remove = async (id: number) => {
    setRowError(null);
    try {
      const r = await api.del<{ thungRacId?: number }>(`/attachments/${id}`);
      const lamMoi = () => { invalidate('/attachments'); onChanged?.(); };
      setConfirmId(null); lamMoi();
      hoanTacXoa(toast, r?.thungRacId, t('Đã gỡ tệp'), lamMoi);
    }
    catch (e) { setRowError({ id, message: e instanceof ApiError ? e.message : t('Không gỡ được — thử lại.') }); }
  };

  const rows = (data?.rows ?? []).filter(laTepDong);   // N244: ảnh đã thuộc một ô chữ hiện ở hàng ảnh của ô đó

  /* U10.8 (mockup audit-0311 `.bc`): một dòng, không khung — [nhãn 72px] + Tệp · + Liên kết; trống: người sửa được chỉ thấy hai nút; gợi ý dán ảnh / kéo thả ở `title` của "+ Tệp" (AUDIT-UI 08/11 HS3). */
  const trong = !!data && rows.length === 0 && uploads.length === 0;
  const oChon = <input ref={fileRef} type="file" accept={ACCEPT} multiple className="hidden" aria-label={t('{o} — chọn tệp', { o: tieuDe || t('Bằng chứng') })}
    onChange={(e) => pick(e.target.files)} />;
  /* Kiểu chip: một hàng chip (📎 tệp · 🔗 link) — ✕ gỡ ngay, Hoàn tác ở toast (Thùng rác); tải đang chờ / lỗi cũng là chip (Thử lại · Bỏ). Trống → chỉ ô chọn ẩn. */
  if (kieu === 'chip') return (
    <div className="bc" hidden={!rows.length && !uploads.length && !rowError && !error} data-keo={isDragging || undefined} data-bang-chung={`${ownerType}:${ownerId}`} onPaste={onPaste} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      {canEdit && oChon}
      {(rows.length > 0 || uploads.length > 0) && <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label={t('Tệp và liên kết')}>
        {rows.map((r) => <ChipTep key={r.id} r={r} onGo={canEdit ? () => void remove(r.id) : undefined} />)}
        {uploads.map((u) => (
          <li key={u.key} data-upload-state={u.state} className={`${CHIP_NGUOI} max-w-full pr-2.5`} style={{ borderColor: u.state === 'error' ? 'rgb(var(--bad-rgb))' : 'var(--line-strong)', background: 'var(--surface-2)' }}>
            <span className="min-w-0 truncate">{u.file.name}</span>
            {u.state === 'uploading' && <span className="text-xs text-doing" role="status">{t('Đang tải…')}</span>}
            {u.state === 'error' && <>
              <span className="text-xs text-bad" role="alert" title={u.message}>{t('Lỗi')}</span>
              <button type="button" className="link-nho" onClick={() => void send(u.key, u.file)}>{t('Thử lại')}</button>
              <button type="button" className="link-nho" onClick={() => setUploads((l) => l.filter((x) => x.key !== u.key))}>{t('Bỏ')}</button>
            </>}
          </li>
        ))}
      </ul>}
      {uploads.some((u) => u.state === 'error') && <p className="m-0 mt-1 text-xs text-bad">{uploads.find((u) => u.state === 'error')?.message}</p>}
      {rowError && <p className="m-0 mt-1 text-xs text-bad" role="alert">{rowError.message}</p>}
      {error && <p className="m-0 mt-1 text-xs text-bad">{t('Không tải được danh sách bằng chứng.')} <button type="button" className="link appearance-none border-0 bg-transparent p-0" onClick={reload}>{t('Tải lại')}</button></p>}
    </div>
  );
  return (
    <div
      className="bc"
      data-keo={isDragging || undefined}
      data-bang-chung={`${ownerType}:${ownerId}`}
      tabIndex={0}
      aria-label={t('Bằng chứng — dán ảnh, kéo thả tệp')}
      onPaste={onPaste}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {tieuDe && <span className="bc-nh whitespace-nowrap" style={{ width: 'auto', minWidth: 72 }}>{tieuDe}</span>}
        {canEdit && (
          <>
            <button type="button" className="link-nho" title={CHU_KHOI_BANG_CHUNG} onClick={() => fileRef.current?.click()}>{t('+ Tệp')}</button>
            <button type="button" className="link-nho" onClick={() => setLinkOpen((o) => !o)} aria-expanded={linkOpen}>{t('+ Liên kết')}</button>
            {oChon}
          </>
        )}
        {trong && !linkOpen && !canEdit && <span>{t('Chưa có bằng chứng nào.')}</span>}
        {loading && !data && <span className="bc-mo">{t('Đang tải…')}</span>}
      </div>

      {error && (
        <p className="text-xs text-bad m-0 mt-1.5">
          {t('Không tải được danh sách bằng chứng.')} <button type="button" className="link appearance-none bg-transparent border-0 p-0 cursor-pointer" onClick={reload}>{t('Tải lại')}</button>
        </p>
      )}

      {(rows.length > 0 || uploads.length > 0) && <ul className={`list-none p-0 m-0 mt-1.5 space-y-1${tieuDe ? ' sm:pl-[84px]' : ''}`}>
        {rows.map((r) => (
          <li key={r.id}>
            <span className="inline-flex flex-wrap items-baseline gap-x-2">
              {r.kind === 'link'
                ? <a className="link break-all" href={r.href} target="_blank" rel="noopener noreferrer">{r.displayName}</a>
                : <a className="link break-all" href={r.href} download>{r.displayName}</a>}
              <span className="bc-mo">
                {[r.kind === 'file' ? fmtSize(r.sizeBytes) : t('liên kết'), r.uploadedByName, fmtDate(r.createdAt)].filter(Boolean).join(' · ')}
              </span>
              {canEdit && confirmId !== r.id && (
                <button type="button" className="bc-go"
                  onClick={() => { setConfirmId(r.id); setRowError(null); }} aria-label={t('Gỡ {ten}', { ten: r.displayName })}>{t('Gỡ')}</button>
              )}
              {confirmId === r.id && (
                <span className="inline-flex flex-wrap items-center gap-1.5 text-soon">
                  {t('Gỡ “{ten}”? Việc này được ghi lại.', { ten: r.displayName })}
                  <button type="button" className="btn btn-sm btn-danger" onClick={() => void remove(r.id)}>{t('Gỡ')}</button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirmId(null)}>{t('Không')}</button>
                </span>
              )}
            </span>
            {rowError?.id === r.id && <span className="block text-xs text-bad">{rowError.message}</span>}
          </li>
        ))}

        {/* MỖI LẦN TẢI MỘT DÒNG RIÊNG: đang tải / bị lỗi + Thử lại. Lỗi nằm ở ĐÂY, không ở đầu trang, không ở form. */}
        {uploads.map((u) => (
          <li key={u.key} data-upload-state={u.state}>
            <span className="inline-flex flex-wrap items-baseline gap-x-2">
              <span className="break-all">{u.file.name}</span>
              <span className="bc-mo">{fmtSize(u.file.size)}</span>
              {u.state === 'uploading' && <span className="text-xs text-doing" role="status">{t('Đang tải…')}</span>}
              {u.state === 'error' && (
                <>
                  <span className="text-xs text-bad" role="alert">{u.message}</span>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => void send(u.key, u.file)}>{t('Thử lại')}</button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setUploads((l) => l.filter((x) => x.key !== u.key))}>{t('Bỏ')}</button>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>}

      {canEdit && linkOpen && (
        <div className="mt-2 grid gap-1.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] items-end">
          <label className="block">
            <span className="text-xs text-slate-500 block">{t('Địa chỉ liên kết')}</span>
            <input className="field" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" inputMode="url" />
          </label>
          <label className="block">
            <span className="text-xs text-slate-500 block">{t('Tên hiển thị (không bắt buộc)')}</span>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Ví dụ: Bài viết tuần 3')} />
          </label>
          <span className="flex gap-1.5">
            <button type="button" className="btn btn-sm btn-primary" disabled={linkBusy || !url.trim()} onClick={() => void saveLink()}>
              {linkBusy ? t('Đang lưu…') : t('Lưu')}
            </button>
            <button type="button" className="btn btn-sm" disabled={linkBusy} onClick={() => { setLinkOpen(false); setLinkError(null); }}>{t('Đóng')}</button>
          </span>
          {linkError && <p className="text-xs text-bad m-0 sm:col-span-3" role="alert">{linkError}</p>}
        </div>
      )}
    </div>
  );
}
