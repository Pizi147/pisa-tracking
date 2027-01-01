import { useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Khoi, KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { NutChon, TargetText } from '../../ui/ui.tsx';
import { chuTargetKck, hanDuyetNgay, docTargetKyThi, dsLoi, tachKck, type KyThi, type LuatTruong, type TruongDeXuat } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/**
 * ĐỀ XUẤT SỬA THÔNG TIN HV (PR-DUYET, T44) — GV của lớp gửi, Quản lý duyệt ở Công việc › Chờ duyệt.
 * Target và lộ trình phải qua đây (PR-CT: chuyển lớp có Đề xuất chuyển lớp… riêng, GVCN không còn tự chuyển). Mở từ ⋮ hồ sơ HV hoặc liên kết "Đề xuất sửa" ở panel Lộ trình.
 */
const TRUONG: { key: TruongDeXuat; nhan: string }[] = [
  { key: 'target', nhan: 'Target' }, { key: 'lo-trinh', nhan: t('Lộ trình') },
  { key: 'khac', nhan: t('Thông tin khác') },
];

export function DeXuatSuaPanel({ studentId, studentName, lop, truongDau, hienTai, sua, boLoTrinh = false, onClose, onDone }: {
  studentId: number; studentName: string; lop?: string | null;
  /** #9 (G4-12): người đổi thẳng được lộ trình (ô "Lộ trình đang học" ở Sửa thông tin) — bỏ lựa chọn Lộ trình, khỏi hai đường cho một việc. */
  boLoTrinh?: boolean;
  truongDau?: TruongDeXuat;
  /** Giá trị đang có — hiện cạnh ô mới để người gửi thấy mình đổi từ đâu. */
  hienTai?: { target?: number | null; khongCamKet?: boolean; route?: string | null; /** Tên hiện ("Khác" → tên đã đặt). */ tenLoTrinh?: string | null;
    /** P13: khoá KET / PET — Target theo thang Cambridge (số nguyên trong thang, không KCK). */
    kyThi?: KyThi | null };
  /** OV-7a: người gửi Sửa thẻ còn chờ — điền sẵn, giữ trường (đổi trường thì Rút rồi gửi lại). */
  sua?: { id: number; truong: TruongDeXuat; moi: string; lyDo: string };
  onClose: () => void; onDone?: () => void;
}) {
  const toast = useToast();
  const lf = useLoiForm();
  const [truong, setTruong] = useState<TruongDeXuat | null>(sua?.truong ?? truongDau ?? null);
  /* OV-9: Target = số + ô tích KCK riêng; thẻ cũ "6.5 KCK" / "KCK" tách ra khi Sửa. */
  const kt = hienTai?.kyThi ?? null;
  const tachSua = sua?.truong === 'target' ? (kt ? { so: sua.moi, kck: false } : tachKck(sua.moi)) : null;
  const [moiDau] = useState(tachSua ? String(tachSua.so ?? '') : sua?.moi ?? '');
  /* Mỗi loại thông tin giữ giá trị riêng: đổi loại rồi quay lại không mất chữ. */
  const [moiTheo, setMoiTheo] = useState<Partial<Record<TruongDeXuat, string>>>(() => (sua ? { [sua.truong]: moiDau } : {}));
  const moi = (truong && moiTheo[truong]) ?? '';
  const setMoi = (v: string) => { if (truong) setMoiTheo((x) => ({ ...x, [truong]: v })); };
  /* OV-11d (Q8): dấu KCK chỉ QL / Quản trị / TVV đổi — đề xuất của GV giữ dấu đang có (chỉ đọc; máy chủ 403 nếu khác). */
  const kck = kt ? false : tachSua ? tachSua.kck : !!hienTai?.khongCamKet;
  const moiGui = truong === 'target' ? chuTargetKck(moi.trim() || null, kck) : moi;
  const [lyDo, setLyDo] = useState(sua?.lyDo ?? '');
  const [busy, setBusy] = useState(false);
  const routes = useApi<{ code: string; name: string }[]>(truong === 'lo-trinh' ? '/ref/routes' : null, [truong]);

  const luat: LuatTruong[] = [
    { khoa: 'truong', nhan: t('Thông tin cần sửa'), chon: true },
    truong === 'lo-trinh' ? { khoa: 'moi', nhan: t('Lộ trình mới'), chon: true } : { khoa: 'moi', nhan: t('Giá trị mới'), toiThieu: truong === 'target' ? 1 : 2 },
    { khoa: 'ly-do', nhan: t('Lý do'), toiThieu: 1 },   // T7 (PR-MTa): bắt buộc, không tối thiểu ký tự
  ];
  const loi = [
    ...dsLoi(luat, { truong, moi: moiGui, 'ly-do': lyDo }),
    ...(truong === 'target' && moi !== '' && (kt ? 'loi' in docTargetKyThi(kt, moi) : !hopLeTarget(moi))
      ? [{ khoa: 'moi', nhan: t('Target mới'), lyDo: kt ? t('Số nguyên {min}–{max}', { min: kt.min, max: kt.max }) : t('Band từ 0 đến 9, bước 0.5') }] : []),
  ];

  const gui = async () => {
    lf.bam();
    if (loi.length > 0 || busy) return;
    setBusy(true);
    try {
      const than = (gt: string, ld: string) => ({ truong, moi: truong === 'target' ? (kck ? chuTargetKck(gt.trim() || null, kck) : Number(gt)) : gt.trim(), lyDo: ld.trim() });
      if (sua) await api.put(`/yeu-cau/${sua.id}`, than(moi, lyDo));
      else await api.post(`/students/${studentId}/de-xuat-sua`, than(moi, lyDo));
      invalidate('/yeu-cau');
      if (sua) {
        const key = `sua-de-xuat-${sua.id}`;
        toast.hoanTac(t('Đã lưu'), () => void api.put(`/yeu-cau/${sua.id}`, than(moiDau, sua.lyDo)).then(() => { invalidate('/yeu-cau'); onDone?.(); toast.push('ok', t('Đã hoàn tác'), { key }); },
          (e: any) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key })), { key });
      } else toast.push('ok', t('Đã gửi — xem ở Công việc › Yêu cầu của tôi'));
      onDone?.();
      onClose();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };

  return (
    <KhungPanel hd="sua-thong-tin" tieuDe={sua ? t('Sửa đề xuất') : t('Đề xuất sửa thông tin')} hocVien={studentName} lop={lop} onDong={onClose}
      chan={{
        daSua: Object.entries(moiTheo).some(([k, v]) => v !== (k === sua?.truong ? moiDau : '')) || lyDo.trim() !== (sua?.lyDo ?? '').trim(),
        conThieu: lf.conThieu(loi),
        chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={gui} disabled={busy}>
          {busy ? t('Đang lưu…') : sua ? t('Lưu') : t('Gửi Head')}
        </button>,
      }}>
      <Khoi tieuDe={t('Đề xuất sửa')} luat={boLoTrinh ? t('Target do Head sửa · duyệt trong {n} ngày.', { n: hanDuyetNgay() })
        : t('Target, lộ trình do Head sửa · duyệt trong {n} ngày.', { n: hanDuyetNgay() })}>
        <Truong nhan={t('Thông tin cần sửa')} batBuoc loi={lf.loiCua(loi, 'truong')}>
          <div className="flex flex-wrap gap-1.5" {...lf.o(loi, 'truong')}>
            {TRUONG.filter((x) => !(boLoTrinh && x.key === 'lo-trinh' && sua?.truong !== 'lo-trinh')).map((x) => (
              <NutChon dau={null} key={x.key} nho chon={truong === x.key} disabled={!!sua && sua.truong !== x.key}
                title={sua && sua.truong !== x.key ? t('Đề xuất này sửa {truong} — gửi đề xuất mới cho thông tin khác', { truong: dich(TRUONG.find((y) => y.key === sua.truong)?.nhan ?? '') }) : undefined} onClick={() => setTruong(x.key)}>{dich(x.nhan)}</NutChon>
            ))}
          </div>
        </Truong>
        {truong && (
          <Truong nhan={truong === 'target' ? t('Target mới') : truong === 'lo-trinh' ? t('Lộ trình mới') : t('Giá trị mới')} batBuoc loi={lf.loiCua(loi, 'moi')}
            as={truong === 'target' ? 'div' : undefined}>
            {truong === 'target' ? (
              <div className="flex flex-wrap items-center gap-2">
                <input className="field w-24 tabular-nums" aria-label={t('Target mới')} type="number" inputMode={kt ? 'numeric' : 'decimal'} step={kt ? 1 : 0.5} min={kt?.min ?? 0} max={kt?.max ?? 9}
                  {...lf.o(loi, 'moi')} value={moi} onChange={(e) => setMoi(e.target.value)} />
                {kck && <span className="text-sm text-slate-300">KCK</span>}
                {(hienTai?.target != null || hienTai?.khongCamKet) && (
                  <span className="text-xs text-slate-400 tabular-nums">{t('đang là')}{' '}<TargetText band={hienTai.target} kck={!kt && hienTai.khongCamKet} kyThi={kt} /></span>
                )}
              </div>
            ) : truong === 'lo-trinh' ? (
              <div className="flex flex-wrap gap-1.5" {...lf.o(loi, 'moi')}>
                {(routes.data ?? []).filter((r) => r.code !== hienTai?.route).map((r) => (
                  <NutChon dau={null} key={r.code} nho chon={moi === r.code} onClick={() => setMoi(r.code)} title={r.name}>{r.code}</NutChon>
                ))}
                {hienTai?.route && <span className="self-center text-xs text-slate-400">{t('đang là {route}', { route: hienTai.tenLoTrinh ?? hienTai.route })}</span>}
              </div>
            ) : (
              <input className="field w-full" maxLength={200} {...lf.o(loi, 'moi')} value={moi} onChange={(e) => setMoi(e.target.value)}
                placeholder={t('Ghi rõ cần sửa gì')} />
            )}
          </Truong>
        )}
        <Truong nhan={t('Lý do')} batBuoc loi={lf.loiCua(loi, 'ly-do')}>
          <textarea className="field w-full" rows={3} {...lf.o(loi, 'ly-do')} value={lyDo} onChange={(e) => setLyDo(e.target.value)}
            placeholder={t('Ví dụ: PH đăng ký thi 12/2026, cần 7.0 để nộp hồ sơ')} />
        </Truong>
      </Khoi>
    </KhungPanel>
  );
}

function hopLeTarget(s: string): boolean {
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n <= 9 && Math.round(n * 2) === n * 2;
}
