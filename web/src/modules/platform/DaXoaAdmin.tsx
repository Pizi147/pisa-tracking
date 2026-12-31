import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { fmtDate, fmtDateTime } from '../../lib/format.ts';
import { chuKhoiPhucCaseMo } from '../../lib/thungRac.ts';
import { useToast } from '../../ui/Toast.tsx';
import { BoLocDoan, Card, Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { BadgeMo } from '../../ui/Nhan.tsx';
import { theoChiNhanh } from '../../ui/theoChiNhanh.ts';
import { Bang, type CotBang } from '../../ui/Bang.tsx';
import { IconGap } from '../../ui/BieuTuong.tsx';
import { OChiNhanh } from '../../ui/Filters.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { OChon as OChonThuong } from '../phanTich/dungChung.tsx';
import { t } from '@shared/i18n/index.ts';
import { O_TRONG } from '@shared/domain/index.ts';

type MucRac = {
  id: number; loai: 'case' | 'pa' | 'ket_qua_pa' | 'vi_pham' | 'tep' | 'hoc_vien' | 'lop' | 'xu_ly' | 'viec' | 'ban_giao' | 'tutor' | 'nhan_xet_tutor'; nhan: string; hocVienId: number | null;
  xoaBoi: string | null; xoaLuc: string; khoiPhucBoi: string | null; khoiPhucLuc: string | null;
  hetHanLuc: string | null; xoaHanLuc: string; khoiPhucDuoc: boolean;
  /** GD-16: chi nhánh của mục (Lưu trữ › Đã xoá chia dải chi nhánh). */
  chiNhanh?: { id: number; ten: string } | null;
  /** GD-16 (mockup ⑩ L4): lớp lúc xoá. */
  lop?: string | null;
};

const nhanLoai = (l: MucRac['loai']) => (l === 'case' ? 'Case' : l === 'pa' ? t('PA') : l === 'ket_qua_pa' ? t('Kết quả PA') : l === 'vi_pham' ? t('Vi phạm') : l === 'hoc_vien' ? t('Học viên') : l === 'lop' ? t('Lớp') : l === 'xu_ly' ? t('Lần xử lý') : l === 'viec' ? t('Việc') : l === 'ban_giao' ? t('Bàn giao') : l === 'tutor' ? t('Tutor') : l === 'nhan_xet_tutor' ? t('Nhận xét tutor') : t('Tệp'));

/**
 * Q-RL2a THÙNG RÁC — Quản trị › Đã xoá: Case / PA / vi phạm / tệp đã xoá trong 30 ngày (`GET /thung-rac`, máy chủ lọc theo quyền).
 * Khôi phục tại dòng; mục đã khôi phục / hết hạn vẫn hiện để xem lịch sử (Quản trị).
 * Q-RL2b: `loai` = khối "Đã xoá" chỉ một loại (Lưu trữ › học viên): bỏ cột Loại, lọc theo `loc`, rỗng / đang tải thì không vẽ.
 */
export function DaXoaAdmin({ loai, taiCung, loc = '', branchId = null, onDoi }: {
  loai?: MucRac['loai']; loc?: string;
  /** PR-03 (K3-10): nhiều khối cùng trang đọc MỘT danh sách (`hoc_vien,viec` — `useApi` gộp lượt gọi trùng), mỗi khối lọc loại của mình. */
  taiCung?: string;
  /** GD-16: ô "Xem" của Lưu trữ — một chi nhánh thì chỉ dải đó. */
  branchId?: number | null;
  /** GD-16: báo nơi gọi sau khi khôi phục (số tab). */
  onDoi?: () => void;
} = {}) {
  const toast = useToast();
  /* GD-16: một loại → máy chủ lọc loại trong SQL (`?loai=`), không đọc mục loại khác. */
  const { data, error, reload } = useApi<MucRac[]>(loai ? `/thung-rac?loai=${taiCung ?? loai}` : '/thung-rac');
  const [dang, setDang] = useState<number | null>(null);
  /* PR-23a (chủ SP 17/12): Quản trị › Đã xoá có hàng lọc — ô tìm + Loại + Chi nhánh, lọc trên danh sách đã tải (không request mới). */
  const [timQt, setTimQt] = useState('');
  const [loaiQt, setLoaiQt] = useState('tat-ca');
  const [cnQt, setCnQt] = useState('tat-ca');
  const dienThoai = useDienThoai();
  const [moLoc, setMoLoc] = useState(false);

  const khoiPhuc = async (m: MucRac) => {
    if (dang) return;
    setDang(m.id);
    try {
      const kq = await api.post<{ ghiChu?: string; maMoi?: string; caseMo?: boolean }>(`/thung-rac/${m.id}/khoi-phuc`);
      for (const k of ['/thung-rac', '/cases', '/students', '/hoc-vien-lop', '/lenh-chuyen', '/my-work', '/tong-quan', '/yeu-cau', '/violations', '/measures', '/classes', '/y-thuc', '/attachments']) invalidate(k);
      reload(); onDoi?.();
      /* N125 ②: lần xử lý khôi phục — vi phạm đã rút không tự về (máy chủ trả câu nhắc). */
      toast.push('ok', kq?.caseMo ? chuKhoiPhucCaseMo() : kq?.ghiChu ? t('Đã khôi phục · lần xử lý về "Đã huỷ" — không tính bậc; muốn tính thì ghi lại vi phạm.')
        : kq?.maMoi ? t('Đã khôi phục · mã cũ đã có việc khác, việc mang mã {ma}', { ma: kq.maMoi }) : t('Đã khôi phục'));   // PR-03 (PTA rà #2982)
    } catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); } finally { setDang(null); }
  };

  const COT: CotBang[] = [
    ...(loai ? [] : [{ key: 'loai', nhan: t('Loại'), kieu: 'chu', rong: 110 } as CotBang]),
    { key: 'muc', nhan: loai === 'hoc_vien' ? t('Học viên') : loai === 'viec' ? t('Việc') : t('Mục'), kieu: 'ten', ...(loai ? { rong: loai === 'hoc_vien' ? 300 : 400 } : { linhHoat: true }) },
    ...(loai === 'hoc_vien' ? [{ key: 'lop', nhan: t('Lớp lúc xoá'), kieu: 'chu', rong: 130 } as CotBang] : []),
    { key: 'ai', nhan: t('Người xoá'), kieu: 'chu', rong: loai ? 170 : 180 },
    /* PR-03: ngày + giờ / ngày đủ 4 số năm không xuống dòng, không cắt (110 / 150 px làm "14/01/202 | 7"). */
    { key: 'luc', nhan: t('Lúc xoá'), kieu: 'chu', rong: 170 },
    { key: 'den', nhan: t('Giữ đến'), kieu: 'tuan', rong: 120 },
    { key: 'nut', nhan: '', kieu: 'nut', rong: loai ? 280 : 120 },
  ];
  const chuKhoiPhuc = (m: MucRac) => t('Đã khôi phục · {ten} · {ngay}', { ten: m.khoiPhucBoi ?? O_TRONG, ngay: fmtDate(m.khoiPhucLuc) });
  const oCua = (m: MucRac, c: CotBang) => {
    if (c.key === 'loai') return <span className="whitespace-normal text-[13px] text-slate-400">{nhanLoai(m.loai)}</span>;
    if (c.key === 'muc') {
      /* N431 A4: Quản trị — tên mục đậm, phần sau dấu " · " (tên HV, mã) chữ thường. */
      const cat = loai ? -1 : m.nhan.indexOf(' · ');
      /* K4-L18: Lưu trữ đã có cột "Lớp lúc xoá" → bỏ đuôi lớp trong tên HV (Quản trị không có cột đó: giữ). */
      const nhan = loai === 'hoc_vien' && m.lop && m.nhan.endsWith(` · ${m.lop}`) ? m.nhan.slice(0, -(m.lop.length + 3)) : m.nhan;
      const chu = cat < 0 ? nhan : <>{nhan.slice(0, cat)}<span className="font-normal">{nhan.slice(cat)}</span></>;
      return m.hocVienId ? <Link className="ten-hv ten-ho-so" to={`/hoc-vien/${m.hocVienId}`}>{chu}</Link> : chu;
    }
    if (c.key === 'lop') return m.lop ?? O_TRONG;
    if (c.key === 'ai') return m.xoaBoi ?? t('Hệ thống');   // K8-11: máy xoá (vd SOS tự đóng) — cùng chữ với nhật ký
    if (c.key === 'luc') return <span className="tabular-nums">{fmtDateTime(m.xoaLuc)}</span>;
    if (c.key === 'den') return <span className="tabular-nums">{m.khoiPhucLuc || m.hetHanLuc ? O_TRONG : fmtDate(m.xoaHanLuc)}</span>;
    return m.khoiPhucDuoc ? (
      <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={dang !== null} onClick={() => void khoiPhuc(m)}>
        {dang === m.id ? t('Đang khôi phục…') : t('Khôi phục')}
      </button>
    ) : <span className="text-[13px] text-slate-500">{m.khoiPhucLuc
      ? loai ? chuKhoiPhuc(m) : O_TRONG   // Quản trị: dòng phụ dưới tên mục (cột nút 120 px)
      : m.hetHanLuc ? t('Đã xoá hẳn') : O_TRONG}</span>;
  };

  if (loai) {
    /* GD-16 (mockup ⑩ L4): tab thứ ba của Lưu trữ — đầu danh sách "n học viên · ⓘ" (câu 30 ngày vào ⓘ), dải chi nhánh như hai tab kia; rỗng vẫn có câu. */
    const tim = loc.trim().toLowerCase();
    const hang = (data ?? []).filter((m) => m.loai === loai && (!tim || m.nhan.toLowerCase().includes(tim)) && (!branchId || m.chiNhanh?.id === branchId));
    if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
    if (!data) return <Skeleton rows={4} />;
    const nhom = theoChiNhanh(hang, (m) => m.chiNhanh ?? null);
    /* PR-03 (K3-10): khối việc tay (người giao xoá nhầm) chỉ hiện khi có mục — câu 30 ngày đã ở khối học viên. */
    if (loai === 'viec') return !hang.length ? null : (
      <section className="space-y-1.5" aria-label={t('Việc đã xoá')}>
        <div className="text-sm text-dim"><b className="tabular-nums text-slate-100">{hang.filter((m) => m.khoiPhucDuoc).length}</b> {t('việc khôi phục được')}</div>
        {nhom.map((g) => (
          <section key={g.khoa} className="space-y-1.5" aria-label={g.ten}>
            {nhom.length > 1 || !branchId ? <h2 className="m-0 flex items-baseline gap-2 text-[14px] font-bold text-slate-100">{g.ten}<span className="text-[13px] font-normal tabular-nums text-slate-400">{t('{n} việc', { n: g.ds.length })}</span></h2> : null}
            <Bang ten={`${t('Việc đã xoá')} · ${g.ten}`} cot={COT} hang={g.ds} khoa={(m) => m.id} oCua={oCua} lopHang={(m) => (m.khoiPhucDuoc ? '' : 'opacity-70')} />
          </section>
        ))}
      </section>
    );
    return (
      <section className="space-y-3" aria-label={t('Đã xoá')}>
        <div className="flex items-center gap-1.5 text-sm text-dim">
          <b className="tabular-nums text-slate-100">{hang.filter((m) => m.khoiPhucDuoc).length}</b> {t('HV khôi phục được')}
          <NutLuat label={t('Đã xoá')}>{t('Giữ 30 ngày, sau đó xoá hẳn.')}</NutLuat>
        </div>
        {!hang.length ? <Card><Empty title={tim ? t('Không có học viên khớp "{loc}"', { loc: loc.trim() }) : t('Chưa có học viên nào đã xoá')} /></Card>
          : nhom.map((g) => (
            <section key={g.khoa} className="space-y-1.5" aria-label={g.ten}>
              {nhom.length > 1 || !branchId ? <h2 className="m-0 flex items-baseline gap-2 text-[14px] font-bold text-slate-100">{g.ten}<span className="text-[13px] font-normal tabular-nums text-slate-400">{t('{n} HV', { n: g.ds.length })}</span></h2> : null}
              <Bang ten={`${t('Đã xoá')} · ${g.ten}`} cot={COT} hang={g.ds} khoa={(m) => m.id} oCua={oCua} lopHang={(m) => (m.khoiPhucDuoc ? '' : 'opacity-70')} />
            </section>
          ))}
      </section>
    );
  }

  /* PR-23a: nhánh Quản trị (không `loai`) — loại / chi nhánh chỉ liệt kê cái CÓ mục; chi nhánh chỉ hiện khi > 1. */
  const tatCa = data ?? [];
  const dsLoai = [...new Set(tatCa.map((m) => m.loai))];
  const dsCn = [...new Map(tatCa.filter((m) => m.chiNhanh).map((m) => [m.chiNhanh!.id, m.chiNhanh!])).values()].sort((a, b) => a.id - b.id);
  const timQ = timQt.trim().toLowerCase();
  const loaiDung = loaiQt === 'tat-ca' || dsLoai.includes(loaiQt as MucRac['loai']) ? loaiQt : 'tat-ca';
  const cnDung = cnQt === 'tat-ca' || dsCn.some((b) => String(b.id) === cnQt) ? cnQt : 'tat-ca';
  const khop = tatCa.filter((m) => (loaiDung === 'tat-ca' || m.loai === loaiDung) && (cnDung === 'tat-ca' || String(m.chiNhanh?.id) === cnDung)
    && (!timQ || m.nhan.toLowerCase().includes(timQ) || (m.xoaBoi ?? t('Hệ thống')).toLowerCase().includes(timQ)));
  const dangLoc = !!timQ || loaiDung !== 'tat-ca' || cnDung !== 'tat-ca';
  const soLocTam = (loaiDung !== 'tat-ca' ? 1 : 0) + (cnDung !== 'tat-ca' ? 1 : 0);
  const oTim = (
      <label className="relative flex-[0_1_340px] max-sm:min-w-0 max-sm:flex-1">
        <span className="sr-only">{t('Tìm mục, người xoá')}</span>
        <input type="search" value={timQt} onChange={(e) => setTimQt(e.target.value)} placeholder={t('Tìm mục, người xoá')}
          onKeyDown={(e) => { if (e.key === 'Escape' && timQt) { e.preventDefault(); setTimQt(''); } }}
          className="field h-9 w-full text-[14px] max-sm:h-[46px] [&::-webkit-search-cancel-button]:hidden" />
        {timQt && <button type="button" aria-label={t('Xoá chữ tìm')} onClick={() => setTimQt('')}
          className="absolute right-1 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded border-0 bg-transparent text-dim hover:text-[color:var(--text)] max-sm:h-11 max-sm:w-11">✕</button>}
      </label>
  );
  const oCn = dsCn.length > 1 && <OChiNhanh branches={dsCn.map((b) => ({ id: b.id, name: b.ten }))} branchId={cnDung === 'tat-ca' ? null : Number(cnDung)} onBranch={(id) => setCnQt(id === null ? 'tat-ca' : String(id))} />;
  const soKhop = dangLoc && <span className="text-[13px] text-dim"><b className="tabular-nums text-slate-100">{khop.length}</b>/<span className="tabular-nums">{tatCa.length}</span></span>;
  /* 375: ô tìm + nút "Lọc n" mở hộp chọn Loại / Chi nhánh (mẫu Quản trị › Tài khoản) — hàng chip không đẩy danh sách xuống. */
  const hangLoc = data && data.length > 0 && (dienThoai ? (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {oTim}
        {(dsLoai.length > 1 || dsCn.length > 1) && (
          <button type="button" className="btn min-h-[44px] shrink-0 gap-1.5" aria-expanded={moLoc} aria-controls="qt-da-xoa-loc" onClick={() => setMoLoc(!moLoc)}
            style={soLocTam ? { borderColor: 'var(--accent)', boxShadow: 'inset 0 0 0 1px var(--accent)' } : undefined}>
            {t('Lọc')}{soLocTam ? <span className="tabular-nums text-slate-400">{soLocTam}</span> : null} <IconGap mo={moLoc} />
          </button>
        )}
      </div>
      {moLoc && (
        <div id="qt-da-xoa-loc" role="group" aria-label={t('Lọc')} className="card grid gap-3 p-3">
          {dsLoai.length > 1 && (
            <OChonThuong aria-label={t('Loại')} value={loaiDung} onChange={(e) => setLoaiQt(e.target.value)}>
              <option value="tat-ca">{t('Loại')}: {t('Tất cả')} ({tatCa.length})</option>
              {dsLoai.map((l) => <option key={l} value={l}>{nhanLoai(l)} ({tatCa.filter((m) => m.loai === l).length})</option>)}
            </OChonThuong>
          )}
          {oCn}
        </div>
      )}
      {soKhop}
    </div>
  ) : (
    <div className="flex flex-wrap items-center gap-2">
      {oTim}
      {dsLoai.length > 1 && (
        <BoLocDoan ariaLabel={t('Loại')} value={loaiDung} onChange={setLoaiQt}
          muc={[{ key: 'tat-ca', nhan: t('Tất cả'), so: tatCa.length }, ...dsLoai.map((l) => ({ key: l as string, nhan: nhanLoai(l), so: tatCa.filter((m) => m.loai === l).length }))]} />
      )}
      {oCn}
      {soKhop}
    </div>
  ));

  return (
    <div className="space-y-2">
      {/* GD-17c (mockup ⑩ K9, R10.4): đầu bảng "Đã xoá · n" + ⓘ (câu 30 ngày — thay chú thích tĩnh), cùng cách tab Đã xoá của Lưu trữ. */}
      <div className="flex items-center gap-1.5 text-sm text-dim">
        <b className="font-bold text-slate-100">{t('Đã xoá')}</b>{data && <BadgeMo so={data.length} />}
        <NutLuat label={t('Đã xoá')}>{t('Giữ 30 ngày, sau đó xoá hẳn.')}</NutLuat>
      </div>
      {hangLoc}
      {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !data ? <Skeleton rows={6} /> : (
        <Bang ten={t('Đã xoá')} cot={COT} hang={khop} khoa={(m) => m.id} oCua={oCua} phuCua={(m, c) => (c.key === 'muc' && m.khoiPhucLuc ? chuKhoiPhuc(m) : null)} lopHang={(m) => (m.khoiPhucDuoc ? '' : 'opacity-70')}
          rong={{ tieuDe: dangLoc ? t('Không có mục nào khớp bộ lọc.') : t('Không có mục nào đã xoá trong 30 ngày.') }} />
      )}
    </div>
  );
}
