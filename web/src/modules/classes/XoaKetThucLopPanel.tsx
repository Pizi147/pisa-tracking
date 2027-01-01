import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Khoi, KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { hoanTacHangLoat } from '../students/hangLoatEm.ts';

/** `GET /classes/:id/xoa-ket-thuc` — Quản lý của lớp hoặc Quản trị (OV-12a: cả hai xoá được lớp trống, `coTheXoa`). */
export type TinhTrangXoaKetThuc = {
  id: number; ma: string; chiNhanh: string; daKetThuc: boolean; soDangHoc: number; soTungGhiDanh: number;
  coDuLieu: boolean; dangGan: string[]; coTheXoa: boolean; coTheKetThuc: boolean; lyDoChanKetThuc: string | null;
  /** RKC-4b: còn em đang học — lưu ý (máy chủ hỏi lúc bấm, rồi Kết thúc học từng em). */
  luuYKetThuc?: string | null; giuHvDaChot?: boolean;
  /** Quyết định chuyển ĐẾN lớp: Kết thúc lớp thì huỷ. */ soSapNhan: number;
  /** N602 ③: lớp đang hẹn kết thúc, còn mấy HV chờ chuyển đi. */ hen?: { conCho: number } | null;
  /** PR-LT2b (K2-35): việc còn treo, KHÔNG chặn — `Còn treo: 2 Mini Test chưa ghi`. */
  conTreo?: string | null;
};

/**
 * ⋮ HỒ SƠ LỚP › XOÁ LỚP (PR-UX3; OV-12a: Quản lý của lớp hoặc Quản trị; máy chủ kiểm quyền và kiểm lớp còn trống). DUONG-LUI-2 (B1-02): lớp vào
 * Thùng rác 30 ngày — toast Hoàn tác, Khôi phục ở Đã xoá; không bắt gõ lại mã lớp (như Xoá học viên, G5-12).
 */
export function XoaLopPanel({ classId, classCode, onClose }: { classId: number; classCode: string; onClose: () => void }) {
  const toast = useToast();
  const navigate = useNavigate();
  const tt = useApi<TinhTrangXoaKetThuc>(`/classes/${classId}/xoa-ket-thuc`, [classId]);
  const [busy, setBusy] = useState(false);
  const chan = tt.data && !tt.data.coTheXoa;
  const lamMoi = () => { invalidate('/classes'); invalidate('/hoc-vien-lop'); invalidate('/tong-quan'); invalidate('/thung-rac'); };

  const xoa = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ thungRacId: number }>(`/classes/${classId}/xoa`, {});
      lamMoi();
      toast.hoanTac(t('Đã xoá lớp {classCode}', { classCode }), async () => {
        try {
          /* Rà PTA ⑥: id cũ đã có lớp mới dùng thì lớp khôi phục mang id MỚI — mở theo id máy chủ trả. */
          const kp = await api.post<{ doiTuongId: number }>(`/thung-rac/${r.thungRacId}/khoi-phuc`, {});
          lamMoi(); toast.push('ok', t('Đã khôi phục {x}', { x: classCode }));
          navigate(`/hoc-vien/lop/${kp?.doiTuongId ?? classId}`);
        } catch (e: any) { toast.push('error', e.message); }
      }, { key: `xoa-lop:${classId}` });
      onClose();
      navigate('/hoc-vien', { replace: true });
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };

  return (
    <KhungPanel tieuDe={t('Xoá lớp')} lop={classCode} onDong={onClose}
      chan={{
        chinh: <button type="button" className="btn btn-danger min-h-[44px] sm:min-h-0" disabled={busy || !tt.data || !!chan} onClick={xoa}>{t('Xoá lớp')}</button>,
      }}>
      {tt.error ? <div className="pt-3"><ErrorState message={tt.error.message} hint={tt.error.hint} status={tt.error.status} onRetry={tt.reload} /></div>
        : !tt.data ? <div className="pt-3"><Skeleton rows={3} /></div> : (
          <Khoi tieuDe={t('Xác nhận xoá')}>
            <p className="m-0 text-sm text-slate-200">
              {t('Lớp')} <strong>{tt.data.ma}</strong> · {tt.data.chiNhanh} {t('bị xoá cùng phân công giáo viên và kỹ năng lớp — khôi phục được trong 30 ngày ở Đã xoá.')}
            </p>
            {chan && (
              <p className="m-0 text-xs text-late">{t('Lớp đã có dữ liệu ({ds}). Dùng Kết thúc lớp.', { ds: tt.data.dangGan.map((x) => dich(x)).join(', ') || t('{n} học viên từng ghi danh', { n: tt.data.soTungGhiDanh }) })}</p>
            )}
          </Khoi>
        )}
    </KhungPanel>
  );
}

/**
 * ⋮ HỒ SƠ LỚP › KẾT THÚC LỚP (PR-UX3, chỉ Quản trị hệ thống) — cho lớp đã có dữ liệu. Còn học viên đang học thì CHẶN và chỉ dẫn; không còn
 * ai thì lớp thành "Đã kết thúc" và vào khu Lưu trữ (chỉ xem).
 */
export function KetThucLopPanel({ classId, classCode, onClose, onDone, diTiep }: {
  classId: number; classCode: string; onClose: () => void; onDone: () => void;
  /** CA2-12: còn em đang học → nút đi tiếp ("Chuyển tiếp lớp" FT / "Lộ trình tiếp theo" lớp thường); nơi gọi đóng panel này rồi mở việc kia. */
  diTiep?: { nhan: string; onChon: () => void };
}) {
  const toast = useToast();
  const tt = useApi<TinhTrangXoaKetThuc>(`/classes/${classId}/xoa-ket-thuc`, [classId]);
  const [busy, setBusy] = useState(false);
  const chan = tt.data?.lyDoChanKetThuc ?? null;

  const ketThuc = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ ketThucHoc?: number[]; hen?: boolean; conCho?: number }>(`/classes/${classId}/ket-thuc`, {}, {
        /* Đợt 63d: panel đã nêu hệ quả, bấm là làm. Số liệu đổi từ lúc mở thì không làm: panel về số mới để người dùng xem lại. */
        hoi: async () => {
          const nay = await api.get<TinhTrangXoaKetThuc>(`/classes/${classId}/xoa-ket-thuc`), giong = JSON.stringify(nay) === JSON.stringify(tt.data);
          if (!giong) { tt.setData(nay); toast.push('error', t('Lớp vừa đổi, xem lại rồi bấm lần nữa')); }
          return giong;
        },
      });
      invalidate('/classes'); invalidate('/hoc-vien-lop'); invalidate('/tong-quan'); invalidate('/students');
      const em = r?.ketThucHoc ?? [];
      const chu = r?.hen && !em.length ? t('Đã hẹn kết thúc lớp {classCode}, tự vào Lưu trữ khi {c} HV chuyển đi', { classCode, c: r.conCho ?? 0 })
        : r?.hen ? t('Đã Kết thúc học {k} HV — lớp {classCode} tự vào Lưu trữ khi {c} HV chuyển đi', { k: em.length, classCode, c: r.conCho ?? 0 })
        : t('Đã kết thúc lớp {classCode}', { classCode });
      /* RKC-4b: Hoàn tác = Mở lại lớp (nếu đã kết thúc) + Hoàn tác Kết thúc học các em (quyết định chuyển lớp huỷ cùng lúc được trả lại). */
      /* PR-02 (K4-14): kết thúc lớp không còn em đang học cũng có Hoàn tác = Mở lại lớp (luật Không khoá cứng). Lớp chỉ "hẹn" (N602 ③): huỷ hẹn. */
      toast.hoanTac(chu, async () => {
        try {
          await api.post(`/classes/${classId}/${r?.hen ? 'huy-hen-ket-thuc' : 'mo-lai'}`, {});
          if (em.length) await hoanTacHangLoat('ket-thuc', em);
          invalidate('/classes'); invalidate('/hoc-vien-lop'); invalidate('/students');
          toast.push('ok', t('Đã hoàn tác'));
          onDone();
        } catch (e: any) { toast.push('error', e.message); }
      }, { key: `ket-thuc-lop:${classId}` });
      onDone(); onClose();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };

  return (
    <KhungPanel tieuDe={t('Kết thúc lớp')} lop={classCode} onDong={onClose}
      chan={{
        chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy || !tt.data || !!chan} onClick={ketThuc}>{t('Kết thúc lớp')}</button>,
      }}>
      {tt.error ? <div className="pt-3"><ErrorState message={tt.error.message} hint={tt.error.hint} status={tt.error.status} onRetry={tt.reload} /></div>
        : !tt.data ? <div className="pt-3"><Skeleton rows={3} /></div> : (
          <Khoi tieuDe={t('Xác nhận kết thúc')}>
            <p className="m-0 text-sm text-slate-200">
              {t('Lớp')} <strong>{tt.data.ma}</strong> · {tt.data.chiNhanh} {t('sẽ chuyển sang')} <strong>{t('Đã kết thúc')}</strong> {t('và vào khu Lưu trữ. Hồ sơ chỉ còn xem; dữ liệu giữ nguyên.')}
            </p>
            {chan && <p className="m-0 text-xs text-late">{dich(chan)}</p>}
            {tt.data.luuYKetThuc && <p className="m-0 text-xs text-soon">{dich(tt.data.luuYKetThuc)} {tt.data.giuHvDaChot ? t('Kết thúc lớp = Kết thúc học HV chưa chốt, giữ HV đã chốt · Hoàn tác được.') : t('Kết thúc lớp = Kết thúc học mọi HV · Hoàn tác được.')}</p>}
            {!chan && tt.data.soSapNhan > 0 && <p className="m-0 mt-1 text-xs text-soon">{t('{n} quyết định chuyển đến lớp này sẽ huỷ.', { n: tt.data.soSapNhan })}</p>}
            {chan && diTiep && tt.data.soDangHoc > 0 && (
              <button type="button" className="btn btn-sm mt-2 min-h-[44px] sm:min-h-0" onClick={diTiep.onChon}>{diTiep.nhan}</button>
            )}
            {tt.data.conTreo && <p className="m-0 mt-1 text-xs text-slate-400">{t('{x} — không chặn kết thúc lớp.', { x: dich(tt.data.conTreo) })}</p>}
          </Khoi>
        )}
    </KhungPanel>
  );
}

/** N602 ③: dải đầu trang của lớp đang hẹn kết thúc; Huỷ hẹn làm ngay, toast Hoàn tác. Chỉ người kết thúc được lớp nhận `hen` từ máy chủ. */
export function DaiHenKetThuc({ classId, conCho }: { classId: number; conCho: number }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const goi = async (duong: string) => { await api.post(`/classes/${classId}/huy-hen-ket-thuc${duong}`, {}); invalidate('/classes'); };
  const huy = async () => {
    setBusy(true);
    try {
      await goi('');
      toast.hoanTac(t('Đã huỷ hẹn kết thúc lớp'), async () => {
        try { await goi('/hoan-tac'); toast.push('ok', t('Đã hoàn tác')); } catch (e: any) { toast.push('error', e.message); }
      }, { key: `huy-hen:${classId}` });
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  return (
    <div className="surface-2 flex items-center gap-2 rounded-md py-1 pl-3 pr-1 text-[13px]">
      <span><b className="font-semibold">{t('Hẹn kết thúc lớp')}</b>{conCho > 0 && ` · ${t('còn {n} HV chờ chuyển đi', { n: conCho })}`}</span>
      <button type="button" className="hs-nut-chu ml-auto" disabled={busy} onClick={huy}>{t('Huỷ hẹn')}</button>
    </div>
  );
}

/**
 * ⋮ HỒ SƠ LỚP ĐÃ KẾT THÚC › MỞ LẠI LỚP / LƯU TRỮ › MỞ LẠI (PR-LUI-b, 06/10) — Quản lý của lớp hoặc Quản trị. Lý do tuỳ chọn. Hoàn tác = Kết thúc lớp lại
 * (Quản lý của lớp cũng kết thúc được lớp không còn học viên đang học).
 */
export function MoLaiLopPanel({ classId, classCode, chiNhanh, ketThuc, onClose, onDone }: {
  classId: number; classCode: string; chiNhanh?: string | null; ketThuc?: string | null; onClose: () => void; onDone: () => void;
}) {
  const toast = useToast();
  const [lyDo, setLyDo] = useState('');
  const [busy, setBusy] = useState(false);
  const lamMoi = () => { invalidate('/classes'); invalidate('/hoc-vien-lop'); invalidate('/tong-quan'); };
  const moLai = async () => {
    setBusy(true);
    try {
      await api.post(`/classes/${classId}/mo-lai`, { lyDo: lyDo.trim() || undefined });
      lamMoi();
      toast.hoanTac(t('Đã mở lại lớp {classCode}', { classCode }), async () => {
        try {
          await api.post(`/classes/${classId}/ket-thuc`, {});
          lamMoi(); toast.push('ok', t('Đã hoàn tác')); onDone();
        } catch (e: any) { toast.push('error', e.message); }
      }, { key: `mo-lai-lop:${classId}` });
      onDone(); onClose();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  return (
    <KhungPanel tieuDe={t('Mở lại lớp')} lop={classCode} onDong={onClose}
      chan={{ daSua: !!lyDo.trim(), chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={moLai}>{t('Mở lại lớp')}</button> }}>
      <Khoi tieuDe={t('Mở lại lớp')}>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-slate-400">{t('Lớp')}</dt><dd className="m-0 font-semibold text-slate-100">{classCode}</dd>
          {chiNhanh && (<><dt className="text-slate-400">{t('Chi nhánh')}</dt><dd className="m-0 text-slate-200">{chiNhanh}</dd></>)}
          {ketThuc && (<><dt className="text-slate-400">{t('Kết thúc')}</dt><dd className="m-0 text-slate-200">{ketThuc}</dd></>)}
        </dl>
        <p className="m-0 text-sm text-slate-200">{t('HV không tự học lại')}</p>
        <Truong nhan={t('Lý do')} tuyChon>
          <input className="field w-full" maxLength={2000} value={lyDo} onChange={(e) => setLyDo(e.target.value)} />
        </Truong>
      </Khoi>
    </KhungPanel>
  );
}
