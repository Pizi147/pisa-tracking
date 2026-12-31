import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Han } from '../../ui/Han.tsx';
import { Level, NutChon } from '../../ui/ui.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';
import { Khoi, KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ONgay } from '../../ui/ONgay.tsx';
import { chuPtMiniTest, tyLeMiniTest } from '../cases/miniTestCau.ts';
import { mucDiemThuong, tenLoaiPa, REGULAR_SKILLS, mocThuong, tutorHvMacDinh, nguongMiniTest, chuHopKetLuan, dsLoi, duongLoTrinhLop, ngay, tenMon, tenMonNgan, type GoiYCuoiKhoa } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** `studentProfile().cuoiKhoa` — cùng hình với `EmCuoiKhoa` của máy chủ. */
export type CuoiKhoaEm = {
  /** Đợt 50b: tên riêng của bài cuối. */ tenBai?: string;
  attemptId: number | null; tyLe: number | null; scored: number; required: number; monTruot: string[];
  mon: { skill: string; ratio: number | null }[]; goiY: GoiYCuoiKhoa | null;
  /** N590: "Đạt từ" của lớp và bản "Học lại dưới" (màu điểm). */ nguong?: number | null; mocNguong?: string | null;
  quyetDinh: { huong: string; luc: string } | null;
  ketLuanFt: { dat: boolean | null; nguyenNhan: 'trung_tam' | 'hoc_sinh' | null; mon: string[]; ghiChu: string | null; /** N163: số buổi Tutor (Học viên); null = trước N163 (không Case) */ tutor?: number | null } | null;
  /** PR-KV: gợi ý Kết quả đầu ra theo MT0 (FOU/BE/ELE) — kỹ năng điền sẵn ở "Không đạt". */
  kyVongMt0?: { monTruot: string[]; dat?: boolean; overall?: number | null } | null;
  /** PR-S5F-a: lớp của bài Cuối khoá (có thể là lớp em VỪA RỜI — `daChuyen`). */
  ct?: string | null; lop?: string | null; daChuyen?: boolean;
};
export type MiniTestEm = {
  id: number; soBuoi: number; ngayDuKien: string; han: string; tyLe: number | null; ngayLam: string | null; ghiLuc?: string | null;
  caseId: number | null; paId: number | null; coTheGhi: boolean;
  /** N126 ㉓: số câu đã gõ (NULL = dữ liệu cũ chỉ có %). */
  dung?: number | null; tong?: number | null;
  /** Rà #2542: Mini Test ghi qua lần ghi cuối Kết quả PA → sửa ở thẻ PA đó; `null` = ghi kiểu cũ, sửa tại chỗ. */
  suaKq?: { caseId: number; paId: number } | null;
  /** OV-7a: người ghi được (người dạy · GVCN · người giữ việc · QL) sửa % và ngày của Mini Test đã ghi. */
  coTheSua?: boolean;
  /** N324: Admin ghi được Mini Test mà không ghi được Kết quả PA → ghi / sửa ở ô tại chỗ. */
  nhapTaiCho?: boolean;
};

const TONE = { ok: 'ok', warn: 'warn', bad: 'danger', muted: 'muted' } as const;

/**
 * R2 C11: toast "Đã ghi … · Hoàn tác" — Hoàn tác = về đúng kết luận TRƯỚC (chưa kết luận → `dat: null`; Đạt → `dat: true`; Không đạt → gửi lại nguyên nhân / kỹ năng / phương án).
 * Case Kỳ vọng đã tạo ở lần Không đạt giữ nguyên (máy chủ nói ở `luuY`).
 */
export function hoanTacKetLuan(toast: ReturnType<typeof useToast>, studentId: number, truoc: CuoiKhoaEm['ketLuanFt'], chu: string, onDoi: () => void,
  /** VH3 #5: bản ghi đảo của lần lưu (máy chủ) — Hoàn tác trả ĐÚNG kết luận + Case Kỳ vọng (cả Case vừa huỷ / vừa tạo); không có thì gửi lại kết luận cũ như trước. */
  dao?: number | null) {
  const key = `ket-luan-ft-${studentId}`;
  toast.hoanTac(chu, async () => {
    try {
      if (dao) await api.post('/ky-vong/hoan-tac', { dao });
      else await api.put(`/students/${studentId}/ket-luan-ft`, truoc?.dat === true ? { dat: true }
        : truoc?.dat === false ? { dat: false, nguyenNhan: truoc.nguyenNhan, mon: truoc.mon, ...(truoc.nguyenNhan === 'hoc_sinh' ? { ghiChu: truoc.ghiChu ?? '', tutor: truoc.tutor ?? 0 } : {}) }
        : { dat: null });
      invalidate('/students'); invalidate('/cases'); invalidate('/my-work'); onDoi();
      toast.push('ok', t('Đã hoàn tác'), { key });
    } catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
  }, { key });
}

/**
 * HỘP "KẾT LUẬN KHOÁ" (PR-LT2b, K3 §4b, K3-43, T49) — Nằm ở: Hồ sơ HV → tab Học thuật → ngay trên bảng "Tiến độ và hỗ trợ theo kỹ năng"
 * (chỉ em đang học lớp thường đã có điểm Cuối khoá). Dòng 1: % Cuối khoá (tầng 1) + % từng môn · dòng 2: MỘT nhãn hướng/trạng thái ·
 * FOU/BE/ELE: dòng Kết quả đầu ra (Quản lý: Đạt / Không đạt) · nút phụ Lộ trình tiếp theo (OV-3b: sang bảng lớp, mở hộp của em). Không có nút "Chuyển tiếp" — việc chuyển ở PR-CT.
 */
export function KetLuanKhoa({ studentId, studentName, lop, classId, ct, cuoiKhoa, coTheKetLuan, onDoi }: {
  studentId: number; studentName: string; lop: string | null; classId: number | null; ct: string | null;
  cuoiKhoa: CuoiKhoaEm; coTheKetLuan: boolean; onDoi: () => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const [moKhongDat, setMoKhongDat] = useState(false);
  const toast = useToast();
  const h = chuHopKetLuan({ ct, ...cuoiKhoa, homNay });
  const mau = (tyLe: number | null | undefined) => lopMuc(mucDiemThuong(tyLe, cuoiKhoa.nguong, cuoiKhoa.mocNguong)) || 'text-slate-100';
  const danhDauDat = async () => {
    try {
      const truoc = cuoiKhoa.ketLuanFt;
      const r: any = await api.put(`/students/${studentId}/ket-luan-ft`, { dat: true, cu: truoc });
      invalidate('/students'); invalidate('/cases'); onDoi();
      hoanTacKetLuan(toast, studentId, truoc, r?.huyCase ? t('Đã ghi: đạt Kỳ vọng · huỷ {n} Case chưa có ghi nhận', { n: r.huyCase }) : t('Đã ghi: đạt Kỳ vọng'), onDoi, r?.dao);
      if (r?.luuY) toast.push('info', dich(r.luuY));
    } catch (e: any) { if (e?.huy) onDoi(); else toast.push('error', e.message); }   // giữ bản người kia: tải lại để thấy
  };
  return (
    <section id="ket-luan-khoa" aria-label={t('Kết luận khoá')} className="card hs-the">
      {/* N428: một hàng, kết quả bên trái, hướng gợi ý và nút bên phải. */}
      <div className="flex flex-wrap items-center gap-x-10 gap-y-3">
      {/* PR-85 khung ⑥ (unslop 20/12): đủ điểm → bốn ô có nhãn (Final Test · Kỹ năng · Kỳ vọng · Lớp); "Pass" là badge cạnh %; nhãn hướng nằm bên phải. */}
      {h.pct ? (
        <div className="flex flex-wrap gap-x-10 gap-y-3">
          <O nhan={cuoiKhoa.tenBai ?? t('Final Test')}><b className={`text-lg font-bold tabular-nums ${mau(cuoiKhoa.tyLe)}`}>{h.pct}</b>{h.nhan === 'Pass' && <Level tone={TONE[h.tone]}>{h.nhan}</Level>}</O>
          {h.phu && <O nhan={t('Kỹ năng')}>{h.phu.split(' · ').map((x, k) => { const i = x.lastIndexOf(' '); return <span key={x} className="whitespace-nowrap"><span className="text-slate-400">{x.slice(0, i)}</span> <b className={`font-semibold tabular-nums ${mau(cuoiKhoa.mon[k]?.ratio)}`}>{x.slice(i + 1)}</b></span>; })}</O>}
          {h.kyVong && <O nhan={t('Kỳ vọng')}>{h.kyVong.kv} <span className={`tabular-nums ${h.kyVong.daDanhDau || h.kyVong.trangThai === t('Đạt') ? 'text-slate-100' : 'text-slate-500'}`}>{h.kyVong.trangThai === t('Đạt') ? `✓ ${h.kyVong.trangThai}` : h.kyVong.trangThai}</span>
            {coTheKetLuan && (
              <span className="flex gap-1.5">
                <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={danhDauDat}>{t('Đạt')}</button>
                {/* KY-VONG-MT0: MT0 đạt mốc → Đạt; "Không đạt" tắt có lý do (máy chủ cũng chặn). */}
                <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => setMoKhongDat(true)} disabled={!!cuoiKhoa.kyVongMt0?.dat}
                  title={cuoiKhoa.kyVongMt0?.dat ? t('MT0 đã đạt mốc {ct} — Kết quả đầu ra là Đạt.', { ct: ct ?? '' }) : undefined}>{t('Không đạt')}</button>
              </span>
            )}
          </O>}
          {cuoiKhoa.daChuyen && cuoiKhoa.lop && <O nhan={t('Lớp')}>{cuoiKhoa.lop} <span className="text-[13px] text-slate-500">{t('đã chuyển')}</span></O>}
        </div>
      ) : (
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="text-lg font-bold tabular-nums text-slate-100">{h.chinh}</span>
          {cuoiKhoa.daChuyen && cuoiKhoa.lop && <span className="text-xs text-slate-500">{t('lớp {lop} (đã chuyển)', { lop: cuoiKhoa.lop })}</span>}
        </div>
      )}
      {h.kyVong && !h.pct && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="text-slate-400">{h.kyVong.nhan}</span>
          <span className={`tabular-nums ${h.kyVong.daDanhDau ? 'text-slate-100' : 'text-slate-500'}`}>{h.kyVong.trangThai}</span>
          {coTheKetLuan && (
            <span className="flex gap-1.5">
              <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={danhDauDat}>{t('Đạt')}</button>
              {/* KY-VONG-MT0: MT0 đạt mốc → Đạt; "Không đạt" tắt có lý do (máy chủ cũng chặn). */}
              <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => setMoKhongDat(true)} disabled={!!cuoiKhoa.kyVongMt0?.dat}
                title={cuoiKhoa.kyVongMt0?.dat ? t('MT0 đã đạt mốc {ct} — Kết quả đầu ra là Đạt.', { ct: ct ?? '' }) : undefined}>{t('Không đạt')}</button>
            </span>
          )}
        </div>
      )}
      {/* Nhãn hướng gợi ý có thể dài ("Lên ELE + bổ trợ miễn phí …"): chip được xuống dòng thay vì đẩy trang tràn ngang (PR-UXD). */}
      <div className="ml-auto flex min-w-0 flex-1 basis-64 items-center justify-end gap-3">
        {h.nhan && h.nhan !== 'Pass' && <div className="min-w-0 [&>span]:max-w-full [&>span]:whitespace-normal [&>span]:rounded-xl"><Level tone={TONE[h.tone]}>{h.nhan}</Level></div>}
        {!cuoiKhoa.daChuyen && classId && <Link className="btn btn-sm min-h-[44px] flex-none sm:min-h-0" to={duongLoTrinhLop(classId, studentId)}>{t('Cuối khoá ›')}</Link>}
      </div>
      </div>
      {moKhongDat && (
        <PanelKhongDat studentId={studentId} studentName={studentName} lop={lop} ct={ct} monTruot={cuoiKhoa.kyVongMt0?.monTruot ?? []}
          ban={cuoiKhoa.ketLuanFt} onDong={() => setMoKhongDat(false)} onXong={() => { setMoKhongDat(false); onDoi(); }} />
      )}
    </section>
  );
}

/** PR-85 khung ⑥: một ô có nhãn của khối Final Test. */
function O({ nhan, children }: { nhan: string; children: ReactNode }) {
  return <div className="min-w-0"><div className="mb-1 text-xs font-semibold text-slate-500">{nhan}</div><div className="flex min-h-[26px] flex-wrap items-center gap-x-2 gap-y-1 text-sm">{children}</div></div>;
}

/** Ô "Không đạt Kỳ vọng": nguyên nhân Trung tâm / Học viên · kỹ năng · phương án (Học viên, bắt buộc, không Case — N17) — cùng luật trang Cuối khoá. */
export function PanelKhongDat({ studentId, studentName, lop, ct, monTruot, ban: banNay, onDong, onXong }: {
  studentId: number; studentName: string; lop: string | null; ct: string | null; monTruot: string[];
  ban: CuoiKhoaEm['ketLuanFt']; onDong: () => void; onXong: () => void;
}) {
  const toast = useToast();
  const lf = useLoiForm();
  const [ban] = useState(banNay);   // bản lúc mở: hồ sơ tải lại giữa chừng thì vẫn so được là người khác đã đổi
  const [nn, setNn] = useState<'trung_tam' | 'hoc_sinh' | ''>(ban?.dat === false ? ban.nguyenNhan ?? '' : '');
  const [mon, setMon] = useState<string[]>(ban?.mon?.length ? ban.mon : monTruot);
  const [ghiChu, setGhiChu] = useState(ban?.ghiChu ?? '');
  const [busy, setBusy] = useState(false);
  const loi = dsLoi([
    { khoa: 'nguyen-nhan', nhan: t('Nguyên nhân'), chon: true },
    ...(nn === 'hoc_sinh' ? [{ khoa: 'ghi-chu', nhan: t('Phương án') }] : []),
  ], { 'nguyen-nhan': nn, 'ghi-chu': ghiChu });
  /* N17: Học viên = ghi phương án, không Case → không bắt kỹ năng (cùng luật máy chủ `kiemDongKyVong`, trang Cuối khoá). */
  if (nn === 'trung_tam' && mon.length === 0) loi.push({ khoa: 'mon', nhan: t('Kỹ năng'), lyDo: t('Chọn ít nhất một kỹ năng chưa đạt') });
  const luu = async () => {
    lf.bam();
    if (loi.length) return;
    setBusy(true);
    try {
      const r: any = await api.put(`/students/${studentId}/ket-luan-ft`, {
        dat: false, nguyenNhan: nn, mon: nn === 'trung_tam' ? mon : [], ...(nn === 'hoc_sinh' ? { ghiChu: ghiChu.trim() } : {}), cu: ban,
      });
      invalidate('/students'); invalidate('/cases'); invalidate('/my-work');
      hoanTacKetLuan(toast, studentId, ban, r?.taoCaseTutor ? t('Đã ghi — tạo {n} Case', { n: r.taoCaseTutor }) : t('Đã ghi Kỳ vọng'), onXong, r?.dao);
      if (r?.luuY) toast.push('info', dich(r.luuY));
      onXong();
    } catch (e: any) { if (!e?.huy) toast.push('error', e.message); else if (e.details?.giu) onXong(); } finally { setBusy(false); }
  };
  return (
    <KhungPanel tieuDe={t('Không đạt Kỳ vọng')} hocVien={studentName} lop={lop} onDong={onDong}
      chan={{ daSua: nn !== (ban?.dat === false ? ban.nguyenNhan ?? '' : '') || ghiChu !== (ban?.ghiChu ?? '') || mon.join() !== (ban?.mon?.length ? ban.mon : monTruot).join(),
        conThieu: lf.conThieu(loi), chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={luu}>{t('Lưu')}</button> }}>
      <Khoi tieuDe={t('Nguyên nhân')}>
        <div {...lf.o(loi, 'nguyen-nhan')} tabIndex={-1} role="radiogroup" aria-label={t('Nguyên nhân')} className="grid grid-cols-2 gap-2 outline-none">
          <NutChon dau={null} chon={nn === 'trung_tam'} onClick={() => setNn('trung_tam')} className="justify-center">{t('Trung tâm')}</NutChon>
          <NutChon dau={null} chon={nn === 'hoc_sinh'} onClick={() => setNn('hoc_sinh')} className="justify-center">{t('Học viên')}</NutChon>
        </div>
        {lf.loiCua(loi, 'nguyen-nhan') && <span className="mt-1 block text-xs text-late">{lf.loiCua(loi, 'nguyen-nhan')}</span>}
        <p className="m-0 mt-1 text-xs text-slate-500">
          {nn === 'trung_tam' ? t('Sau khi HV sang Fast Track: mỗi kỹ năng một Case + PA {pa} {n} buổi.', { pa: tenLoaiPa('tutor'), n: mocThuong().khongDatKyVong.tutor })
            : nn === 'hoc_sinh' ? t('Sau khi HV sang Fast Track: mỗi kỹ năng một Case + PA {pa} {n} buổi.', { pa: tenLoaiPa('tutor'), n: tutorHvMacDinh() }) :t('Trung tâm chưa dạy đủ hay học viên chưa theo kịp?')}
        </p>
      </Khoi>
      {nn === 'trung_tam' && (
        <Khoi tieuDe={t('Kỹ năng chưa đạt')}>
          <div {...lf.o(loi, 'mon')} tabIndex={-1} className="flex flex-wrap gap-2 outline-none">
            {REGULAR_SKILLS.map((k) => (
              <NutChon key={k} chon={mon.includes(k)} onClick={() => setMon((m) => (m.includes(k) ? m.filter((x) => x !== k) : [...m, k]))} title={tenMon(ct, k)}>
                {tenMonNgan(ct, k)}
              </NutChon>
            ))}
          </div>
          {lf.loiCua(loi, 'mon') && <span className="mt-1 block text-xs text-late">{lf.loiCua(loi, 'mon')}</span>}
        </Khoi>
      )}
      {nn === 'hoc_sinh' && (
        <Khoi tieuDe={t('Phương án')}>
          <Truong nhan={t('Phương án')} batBuoc loi={lf.loiCua(loi, 'ghi-chu')}>
            <textarea className="field w-full" rows={3} {...lf.o(loi, 'ghi-chu')} value={ghiChu} maxLength={500} onChange={(e) => setGhiChu(e.target.value)}
              placeholder={t('Ví dụ: Nghỉ 5 buổi trước Final Test')} />
          </Truong>
        </Khoi>
      )}
    </KhungPanel>
  );
}

/**
 * Ô MINI TEST (M-05) — Nằm ở: Hồ sơ HV → tab Học thuật, đầu tab (em đang học lộ trình mới có bổ trợ miễn phí).
 * Chưa ghi: `Mini Test 10/10/26 · hạn ghi 12/10/26` + [Ghi Mini Test] (khi có quyền và đã tới ngày buổi cuối → mở Ngăn Case, form Kết quả PA lần cuối có ô Mini Test — N131, cùng lối Công việc). Đã ghi: `72% · 10/10 · Đạt` / `Chưa đạt — đã báo QL`.
 */
export function MiniTestO({ mt, onGhi, onMoCase }: { mt: MiniTestEm; onGhi: (caseId: number, paId: number) => void; /** N131 ③: sửa Mini Test = "Sửa kết quả" lần ghi cuối ở thẻ PA. */ onMoCase: (caseId: number, paId?: number) => void }) {
  const { homNay } = useNgayNghiepVu();
  const [nhap, setNhap] = useState(false);
  if (mt.tyLe === null) {
    const toiNgay = !!homNay && homNay >= mt.ngayDuKien;
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--line)' }}>
        <span className="font-semibold text-slate-100">Mini Test{mt.ngayDuKien && <span className="font-normal tabular-nums text-slate-300"> {ngay(mt.ngayDuKien, homNay)}</span>}</span>
        <span aria-hidden className="text-slate-500">·</span>
        {/* Hai ngày cạnh nhau (buổi cuối làm bài · hạn ghi kết quả) nên ngày hạn có chữ đi kèm. */}
        <span className="text-[13px] text-dim">{t('hạn ghi')} <Han loai="mini-test" han={mt.han} /></span>
        {/* PR-S5F-a / N131: chỉ từ ngày buổi cuối — trước đó form Kết quả PA chưa phải lần cuối nên không có ô Mini Test. */}
        {mt.coTheGhi && mt.caseId && mt.paId && toiNgay ? (
          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onGhi(mt.caseId!, mt.paId!)}>{t('Kết quả PA')}</button>
        ) : mt.nhapTaiCho && toiNgay && !nhap && (
          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => setNhap(true)}>{t('Nhập điểm')}</button>
        )}
        {nhap && <div className="w-full"><SuaMiniTestCu mt={mt} onXong={() => setNhap(false)} /></div>}
      </div>
    );
  }
  return <MiniTestDaGhi mt={mt as MiniTestEm & { tyLe: number }} onMoCase={onMoCase} />;
}

/** Mini Test đã ghi — N131 ③ (PTA chốt): `Sửa` mở Case tại chỗ, thẻ PA có "Sửa kết quả" của lần ghi cuối (một form; số câu điền sẵn). */
function MiniTestDaGhi({ mt, onMoCase }: { mt: MiniTestEm & { tyLe: number }; onMoCase: (caseId: number, paId?: number) => void }) {
  const { homNay } = useNgayNghiepVu();
  const [sua, setSua] = useState(false);
  const dat = mt.tyLe >= nguongMiniTest(mt.ghiLuc ?? mt.ngayLam);   // QTV2-BAND: bản tại lúc ghi
  return (
    <div className="rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--line)' }}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold text-slate-100">Mini Test</span>
        <span className="font-bold tabular-nums text-slate-100">{chuPtMiniTest(mt.tyLe)}&nbsp;%</span>
        {mt.dung != null && mt.tong != null && <span className="text-xs tabular-nums text-slate-400">{t('{d}/{n} câu', { d: mt.dung, n: mt.tong })}</span>}
        <span className="text-xs tabular-nums text-slate-400">{mt.ngayLam ? ngay(mt.ngayLam, homNay) : ''}</span>
        <Level tone={dat ? 'info' : 'danger'}>{dat ? t('Đạt') : t('Chưa đạt — đã báo Head')}</Level>
        {mt.coTheSua && !sua && (
          <button type="button" className="btn btn-sm ml-auto min-h-[44px] sm:min-h-0" onClick={() => (mt.suaKq && !mt.nhapTaiCho ? onMoCase(mt.suaKq.caseId, mt.suaKq.paId) : setSua(true))}>{t('Sửa')}</button>
        )}
      </div>
      {sua && <SuaMiniTestCu mt={mt} onXong={() => setSua(false)} />}
    </div>
  );
}

/** Rà #2542: Mini Test ghi kiểu CŨ (không có lần ghi cuối Kết quả PA), hoặc Admin nhập hộ (N324) — ghi / sửa tại chỗ qua `PUT /mini-test/:id` (số câu đúng / tổng; quyền `quyenGhiMiniTest`). */
function SuaMiniTestCu({ mt, onXong }: { mt: MiniTestEm; onXong: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [dung, setDung] = useState(mt.dung != null ? String(mt.dung) : '');
  const [tong, setTong] = useState(mt.tong != null ? String(mt.tong) : '');
  const [ngayLam, setNgayLam] = useState(mt.ngayLam ?? homNay ?? '');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const ti = tyLeMiniTest(dung, tong);
  const luu = async () => {
    if (ti === null || !ngayLam) { setLoi(t('Tổng từ 1 đến 500 câu')); return; }
    setBusy(true); setLoi(null);
    try {
      const r = await api.put<{ dao?: number }>(`/mini-test/${mt.id}`, { dung: Number(dung), tong: Number(tong), ngay: ngayLam });
      const lamMoi = () => { invalidate('/students'); invalidate('/cases'); invalidate('/yeu-cau'); invalidate('/my-work'); };
      lamMoi();
      /* Rà chặn cứng ①: Hoàn tác ngắn — về đúng số cũ (Case / thẻ Báo Head về như trước), máy chủ đảo theo bản chụp `dao`. */
      const chu = t('Đã lưu Mini Test {pt} %', { pt: chuPtMiniTest(ti) }), key = `mini-test-${mt.id}`;
      if (r?.dao) {
        toast.hoanTac(chu, () => void api.post('/mini-test/hoan-tac', { dao: r.dao }).then(
          () => { lamMoi(); toast.push('ok', t('Đã hoàn tác'), { key }); },
          (e: any) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key })), { key });
      } else toast.push('ok', chu);
      onXong();
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  return (
    <div className="mt-2 flex flex-wrap items-end gap-2" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onXong(); } }}>
      <Truong nhan={t('Mini Test')} batBuoc as="div">
        <span className="flex items-center gap-2 text-sm text-slate-300">
          <input className="field w-16 text-center tabular-nums" inputMode="numeric" autoFocus aria-label={t('Số câu đúng')} value={dung} onChange={(e) => setDung(e.target.value)} />
          <span aria-hidden>/</span>
          <input className="field w-16 text-center tabular-nums" inputMode="numeric" aria-label={t('Tổng số câu')} value={tong} onChange={(e) => setTong(e.target.value)} />
          <span>{t('câu')}</span>{ti !== null && <b className="tabular-nums">{chuPtMiniTest(ti)}&nbsp;%</b>}
        </span>
      </Truong>
      <Truong nhan={t('Ngày làm')} batBuoc>
        <span className="block w-[11.5rem]"><ONgay kieu="ngay" value={ngayLam} onChange={setNgayLam} toiDa={homNay || null} /></span>
      </Truong>
      <div className="flex gap-1.5 pb-0.5">
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={busy} onClick={onXong}>{t('Huỷ')}</button>
        <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
      </div>
      {loi && <p role="alert" className="m-0 w-full text-xs text-late">{loi}</p>}
    </div>
  );
}
