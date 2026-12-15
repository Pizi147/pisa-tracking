import { useContext, useRef, useState } from 'react';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { NUT_DONG } from '../../ui/KhungPanel.tsx';
import { BaoDaGiao, HopNho } from './KhoiGiaoViec.tsx';
import { tuanLich } from '@shared/domain/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { t } from '@shared/i18n/index.ts';

type Mon = NonNullable<WorkItem['doiCham']>[number] & { classId: number; classCode: string | null };
const giu = (m: Mon) => (m.theoDangDay ? m.dangDay : m.lucThi);

/** N225: các nhóm bài (môn × tuần, mỗi lớp) của việc chấm người xem đổi được người chấm — rỗng = tên chữ trơn. */
export const nhomDoiCham = (it: Pick<WorkItem, 'doiCham' | 'classId' | 'classCode' | 'con'>): Mon[] =>
  (it.con?.length ? it.con : [it]).flatMap((x) => (x.classId ? (x.doiCham ?? []).map((m) => ({ ...m, classId: x.classId!, classCode: x.classCode ?? null })) : []));

/**
 * N225 (chủ SP 17/12): ô Phụ trách của việc chấm — bài đã thi chưa chấm mà GV lúc thi ≠ GV đang dạy: tên thành ô bấm ▾ (như Phụ trách việc giao tay, TUYEN-1),
 * hộp nhỏ hai lựa chọn mỗi nhóm "{tên} · GV lúc thi" / "{tên} · GV đang dạy môn {môn}". Chọn là lưu, toast Hoàn tác. Máy chủ ép quyền + 409 khi người khác vừa đổi.
 */
export function ODoiCham({ ds: dau, chu, chuId, onTaiLai }: { ds: Mon[]; /** Người giữ CẢ việc (Phụ trách) — nhóm đã chuyển đi không đổi tên việc. */ chu: string; chuId: number | null;
  /** Danh sách Công việc đọc lại NGAY (T8 hoãn tải khi panel mở): chuyển một phần bỏ môn khỏi việc này — cột / dòng phụ theo máy chủ, không lọc ở web. */ onTaiLai?: () => void }) {
  const toast = useToast();
  const baoDaGiao = useContext(BaoDaGiao);
  const [ds, setDs] = useState(dau);
  const [mo, setMo] = useState(false);
  const [dang, setDang] = useState<string | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const nut = useRef<HTMLButtonElement>(null);
  const nhieuLop = new Set(ds.map((m) => m.classId)).size > 1;
  const khoa = (m: Mon) => `${m.classId}|${m.kn}|${m.tuan}`;
  /* PTA rà 15/12: Phụ trách = người giữ việc; nhóm do người khác giữ (vừa chuyển, trước khi danh sách đọc lại bỏ nhóm khỏi việc này) ghi dòng nhỏ riêng. */
  const ten = chu;
  const khac = ds.filter((m) => chuId !== null && giu(m).id !== chuId);
  const dong = () => { setMo(false); setLoi(null); nut.current?.focus(); };
  const gui = (m: Mon, theoDangDay: boolean, nguoiGiu: number, hoanTac = false) =>
    api.post<{ theoDangDay: boolean }>('/doi-nguoi-cham', { classId: m.classId, kn: m.kn, tuan: m.tuan, theoDangDay, nguoiGiu, ...(hoanTac ? { hoanTac } : {}) });
  const lamMoi = (classId: number) => { invalidate('/my-work'); invalidate('/tong-quan'); invalidate('/cham/lich-test'); invalidate(`/classes/${classId}`); onTaiLai?.(); };
  const dat = (m: Mon, theoDangDay: boolean) => setDs((cu) => cu.map((x) => (khoa(x) === khoa(m) ? { ...x, theoDangDay } : x)));
  const chon = async (m: Mon, theoDangDay: boolean) => {
    if (m.theoDangDay === theoDangDay || dang) return;
    setDang(khoa(m)); setLoi(null);
    const tu = giu(m), sang = theoDangDay ? m.dangDay : m.lucThi;
    try {
      await gui(m, theoDangDay, tu.id);
      dat(m, theoDangDay);
      lamMoi(m.classId);
      baoDaGiao?.();   // việc rời "Của tôi" — danh sách giữ panel đang mở
      const key = `doi-cham:${khoa(m)}`;
      toast.hoanTac(t('Đã chuyển bài {mon} cho {ten} chấm', { mon: m.ten, ten: sang.ten }), async () => {
        try { await gui(m, !theoDangDay, sang.id, true); dat(m, !theoDangDay); lamMoi(m.classId); toast.push('ok', t('Đã hoàn tác'), { key }); }
        catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
      }, { key });
      dong();
    } catch (e: any) {
      setLoi(e?.message ?? t('Không lưu được'));
      if (e instanceof ApiError && e.status === 409) lamMoi(m.classId);
    } finally { setDang(null); }
  };
  return (
    /* Không `relative`: hộp neo mép phải khối `.kgv` (rộng 420 / hết khối khi hẹp) như hộp Đổi người của khung việc — không theo bề ngang ô tên. */
    <span>
      <button ref={nut} type="button" className="o-bam" aria-haspopup="dialog" aria-expanded={mo} aria-label={t('Đổi người chấm: {ten}', { ten })} onClick={() => setMo(!mo)}>
        <b>{ten}</b><span aria-hidden className="mui">▾</span>
      </button>
      {khac.map((m) => (
        <span key={khoa(m)} className="block pt-1 text-[13px] text-dim">
          {t('{mon} · {ten} chấm', { mon: `${m.ten}${nhieuLop && m.classCode ? ` · ${m.classCode}` : ''}`, ten: giu(m).ten })}
        </span>
      ))}
      {mo && (
        <HopNho nhan={t('Đổi người chấm')} tren="top-full" onDong={dong}>
          <div className="grid w-[420px] max-w-full">
            <div className="flex items-start gap-3 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
              <b className="min-w-0 flex-1 text-[14px] font-bold">{t('Đổi người chấm')}</b>
              <button type="button" className={NUT_DONG} aria-label={t('Đóng')} onClick={dong}>✕</button>
            </div>
            <div className="grid gap-3 px-4 py-3">
              {ds.map((m) => (
                <div key={khoa(m)} role="group" aria-label={`${m.ten} · ${tuanLich(m.tuan)}${nhieuLop && m.classCode ? ` · ${m.classCode}` : ''}`} className="grid gap-1.5">
                  {(ds.length > 1 || nhieuLop) && <span className="text-[13px] text-dim">{m.ten} · {tuanLich(m.tuan)}{nhieuLop && m.classCode ? ` · ${m.classCode}` : ''}</span>}
                  {([[false, m.lucThi, t('GV lúc thi')], [true, m.dangDay, t('GV đang dạy môn {mon}', { mon: m.ten })]] as const).map(([theo, ng, nhan]) => (
                    <button key={String(theo)} type="button" aria-pressed={m.theoDangDay === theo} disabled={!!dang}
                      className="btn min-h-[44px] w-full justify-start gap-2 whitespace-normal text-left sm:min-h-[36px]" onClick={() => void chon(m, theo)}>
                      <span aria-hidden className="w-4 shrink-0 text-ok">{m.theoDangDay === theo ? '✓' : ''}</span>
                      <span className="min-w-0"><b>{ng.ten}</b><span className="text-dim"> · {nhan}</span></span>
                      {dang === khoa(m) && m.theoDangDay !== theo && <span className="ml-auto text-[13px] text-dim">{t('Đang lưu…')}</span>}
                    </button>
                  ))}
                </div>
              ))}
              {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
            </div>
          </div>
        </HopNho>
      )}
    </span>
  );
}
