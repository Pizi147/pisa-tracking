import { type ReactNode, useMemo, useState } from 'react';
import { useApi } from '../../lib/useApi.ts';
import { OMenuChon } from '../../ui/Filters.tsx';
import { Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { t } from '@shared/i18n/index.ts';
import { TenGon } from './TenGon.tsx';
import { TinLop } from './TinLop.tsx';
import { type DuLieu, type Lop, duongChamSpeaking, dsTenHv, dsTuanCuaLop, gom, hanSom, hvDoiLop, laMt0, locHaiO, lopNayChung, soCho, soEm, soQua, tenHvDong, tuanGon } from './chamSpeakingChung.ts';

type Dai = { nhan: string; chip?: string; phu?: ReactNode; luat?: ReactNode; mo: boolean; onMo: () => void; dk?: string };

/**
 * TAB CHẤM SPEAKING — KHUÔN A (chủ SP 25/11; mockup `thiet-ke/v26/cham-speaking.html` phương án A): MỖI LỚP MỘT DÒNG "lớp · n em · thông tin · hạn" xếp theo hạn sớm nhất
 * (quá hạn lên đầu). Thông tin CHỈ có mã tuần: "W4 AUG, W1 SEP · 8 bài · 6 quá hạn" (không ghi Mock / MT). Bấm dòng → panel của đúng lớp (`PanelChamSpeaking`, `?lc=`).
 * Ô "Tìm học viên" ở đầu danh sách, lọc xuyên lớp trên dữ liệu đã tải (không thêm request). "Chi nhánh khác" là mục gập — chỉ tải khi mở, không vào số việc.
 * Dữ liệu `/my-work/cham-speaking` dùng chung với panel (`chiNghe`): lưu ở panel xong, dòng lớp đổi theo (lớp hết bài rời danh sách).
 * Đầu mục / hạn vẽ bằng `veDai` / `han` do `DanhSachViec` đưa vào (cùng dáng mọi mục).
 */
export function ChamSpeakingMuc({ nguoi, gv, stt, moSan, lopChon, onMo, veDai, han, onTiep, con, timTren, tieuDe, maLop }: {
  nguoi: number | null;
  /** QL xem nhiều GV S: tên GV ghi ở đầu mục; `stt` = thứ tự (khoá id). */
  gv: string | null; stt: number;
  /** Rỗng: "Còn: {tab} · n việc". */
  con: string | null;
  /** N475: chữ ở ô tìm đầu trang (đã chuẩn hoá) + tên việc — lọc cùng ô tìm của mục (`locHaiO`). */
  timTren: string; tieuDe: string;
  /** N475: lớp đang chọn ở ô "Mọi lớp". */
  maLop: string | null;
  /** Panel Chấm Speaking đang mở (có `lopChon` hoặc lớp đầu mặc định của panel). */
  moSan: boolean; lopChon: number | null;
  onMo: (classId: number) => void;
  veDai: (d: Dai) => ReactNode;
  han: (due: string | null) => ReactNode;
  /** "Việc tiếp ›" khi hết bài (mẫu hết việc). */
  onTiep?: (() => void) | null;
}) {
  const { data, error, reload } = useApi<DuLieu>(duongChamSpeaking(nguoi, false), [nguoi], { chiNghe: true });
  const [moKhac, setMoKhac] = useState(false);
  const id = `muc-cham-cheo-${stt}`;
  /* CV-4 (mockup v30 b2, N104): mục "Speaking" của Chấm bài — đếm VIỆC (= dòng lớp, N102), không đếm bài; "Speaking CN khác" gập sẵn + ô chi nhánh. */
  const ten = gv ? `${t('Speaking chung')} · ${gv}` : t('Speaking chung');
  const [cn, setCn] = useState('');
  const [gapChinh, setGapChinh] = useState(false);
  const khac = useApi<DuLieu>(moKhac ? duongChamSpeaking(nguoi, true) : null, [nguoi, moKhac], { chiNghe: true });
  const [q, setQ] = useState('');
  const loc = useMemo(() => gom(locHaiO(data?.rows ?? [], timTren, q, tieuDe, maLop)).filter((l) => soCho(l.rows) > 0), [data, q, timTren, tieuDe, maLop]);
  const locKhacCn = useMemo(() => gom(locHaiO(khac.data?.rows ?? [], timTren, q, tieuDe, maLop)).filter((l) => soCho(l.rows) > 0), [khac.data, q, timTren, tieuDe, maLop]);
  /* L45 (chủ SP 07/12): ô Chi nhánh liệt kê MỌI chi nhánh khác (máy chủ trả `dsCn` cùng lượt tải) kèm số việc (dòng lớp) — chọn nơi chưa có bài → "Không có bài S chờ chấm". */
  const dsCn = useMemo(() => (khac.data?.dsCn ?? []).map((b) => ({ ten: b.name, n: locKhacCn.filter((l) => l.branchName === b.name).length })), [khac.data, locKhacCn]);
  const locKhac = cn ? locKhacCn.filter((l) => l.branchName === cn) : locKhacCn;
  const tim = q.trim() !== '' || timTren !== '';
  const chonId = moSan ? lopChon ?? loc[0]?.classId ?? null : null;
  /* Số trên dải = số dòng (việc) và số dòng quá hạn — cùng đơn vị mục khác (N102). */
  const tong = (ds: Lop[]) => ({ viec: ds.length, qua: ds.filter((l) => soQua(l.rows) > 0).length });
  const d = tong(loc), dk = tong(locKhac);
  const dong = (l: Lop, cn: boolean) => {
    const bai = soCho(l.rows), qua = soQua(l.rows);
    /* A9 + N475: đang tìm, hoặc lớp chỉ còn một HV chờ → tên HV. */
    const ten = tenHvDong(l, tim);
    const mt0 = laMt0(l.rows), nay = lopNayChung(l.rows);
    const dsTuan = dsTuanCuaLop(l.rows);
    const tuan = tuanGon(dsTuan);
    /* CV-4 (N102, mockup b2): chi tiết chỉ mã tuần (không đếm bài; quá hạn đã ở màu hạn) — số bài, số quá hạn ở `title`. */
    const tin = [mt0 ? `MT0 ${tuan}` : tuan, t('{n} bài', { n: bai }), qua ? `${qua} ${t('quá hạn')}` : ''].filter(Boolean).join(' · ');
    const chuDay = [tin, dsTuan.length > 1 ? dsTuan.join(', ') : '', ...hvDoiLop(l.rows).map((r) => `${r.studentName}: ${t('nay ở {lop}', { lop: r.lopNay! })}`)].filter(Boolean).join('\n');
    const dangChon = chonId === l.classId;
    const mo = () => onMo(l.classId);
    return (
      <li key={l.khoa} className="cvA-sub">
        <div className="cvA-sub">
          <div data-hd="cv-dong" data-khoa={`cham-speaking:${l.classId}`} onClick={mo} className={`cvA-v ${dangChon ? 'dang-chon' : ''}`}>
            <span className="cvA-lop">{l.classCode}</span>
            <span className="cvA-ai">
              <button type="button" className="cvA-ten" aria-current={dangChon ? 'true' : undefined} onClick={(e) => { e.stopPropagation(); mo(); }}><span title={dsTenHv(l)}>{!ten ? t('{n} HV', { n: soEm(l) }) : soEm(l) === 1 ? <TenGon ten={ten} /> : ten}</span></button>
            </span>
            <span className="cvA-ct" title={chuDay}>
              {cn && l.branchName && <span className="mr-1.5 inline-flex h-[18px] items-center rounded-[5px] border px-1.5 align-[1px] text-xs font-semibold text-dim" style={{ borderColor: 'var(--line-strong)' }}>{l.branchName}</span>}
              {/* N475: bài MT0 cùng dáng dòng Mock Test (lượt đậm · tuần mờ); MT1 trở đi chỉ mã tuần (chủ SP 25/11). */}
              <span className="cv-kt">
                {mt0 ? <><b className="cv-luot">MT0</b><span className="cv-tuan" data-giu="">{tuan}</span></> : <TinLop phan={[tuan]} />}
                {nay && <span className="cv-them" data-giu="">{t('nay ở {lop}', { lop: nay })}</span>}
              </span>
            </span>
            {han(hanSom(l.rows))}
          </div>
        </div>
      </li>
    );
  };
  const hetBai = !!data && !loc.length && !tim;
  return (
    <>
      <section data-muc="cham-cheo" className="card cvA-sub overflow-clip p-0" aria-label={ten}>
        {veDai({ nhan: ten, chip: t('{n} việc', { n: d.viec }), phu: d.qua > 0 ? <span className="font-bold tabular-nums text-late">{d.qua} {t('quá hạn')}</span> : null, mo: !gapChinh, onMo: () => setGapChinh((x) => !x), dk: `${id}` })}
        {/* CV-6 (PTA rà #2434): ô tìm chỉ lọc bài Speaking → nằm TRONG mục Speaking (trước: giữa các mục, như tìm cả danh sách). */}
        {!gapChinh && !!data && (data.rows.length > 0 || tim) && (
          <div className="relative border-b px-3 py-2" style={{ borderColor: 'var(--line)' }}>
            <svg viewBox="0 0 16 16" aria-hidden className="pointer-events-none absolute left-6 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-[color:var(--text-dim)]" strokeWidth={1.5} strokeLinecap="round"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" /></svg>
            <input className="field w-full pl-9 max-sm:min-h-[44px] max-sm:text-base" type="search" name="tim-hoc-vien" autoComplete="off" spellCheck={false} value={q} onChange={(e) => setQ(e.target.value)}
              placeholder={t('Tìm học viên (tên, email)')} aria-label={t('Tìm học viên (tên, email)')} />
          </div>
        )}
        {!gapChinh && (
          error ? <div id={id} className="cvA-sub"><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></div>
            : !data ? <div id={id} className="px-4 py-3"><Skeleton rows={4} /></div>
              : hetBai ? (
                <div id={id} className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                  <p className="m-0 text-[16px] font-semibold text-[color:var(--text)]">{t('Bạn hết bài Speaking chờ chấm')}</p>
                  {con && <p className="m-0 text-sm text-dim">{t('Còn: {x}', { x: con })}</p>}
                  {onTiep && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={onTiep}>{t('Việc tiếp ›')}</button>}
                </div>
              ) : !loc.length ? <p id={id} className="m-0 px-4 py-3 text-sm text-slate-400">{t('Không có học viên khớp')}</p>
                : <div id={id} className="cvA-sub"><ul className="cvA-sub">{loc.map((l) => dong(l, false))}</ul></div>
        )}
      </section>
      <section data-muc="cham-cheo-khac" className="card cvA-sub overflow-clip p-0" aria-label={t('Speaking CN khác')}>
        {veDai({ nhan: t('Speaking CN khác'), chip: khac.data ? t('{n} việc', { n: dk.viec }) : undefined,
          phu: <>
            {/* 375: hàng 2 dưới tên nhóm, thẳng mép chữ tên (mũi tên 28 + khe 10), "quá hạn" cạnh ô chi nhánh. */}
            {dsCn.length > 1 && (
              <span className="contents max-sm:block max-sm:pb-2 max-sm:pl-[38px]"><OMenuChon nhan={t('Chi nhánh')} ten={cn || t('Tất cả chi nhánh')} lop={cn ? 'o-cn-loc' : ''}
                muc={[{ ten: '', n: null }, ...dsCn].map((x) => ({ key: x.ten || 'tat-ca', nhan: x.ten || t('Tất cả chi nhánh'), so: x.n ?? undefined, dangChon: x.ten === cn, onChon: () => setCn(x.ten) }))} /></span>
            )}
            {khac.data && dk.qua > 0 && <span className="font-bold tabular-nums text-late">{dk.qua} {t('quá hạn')}</span>}
          </>,
          mo: moKhac, onMo: () => setMoKhac((x) => !x), dk: `${id}-khac` })}
        {moKhac && (
          <div id={`${id}-khac`} className="cvA-sub">
            {khac.error ? <ErrorState message={khac.error.message} hint={khac.error.hint} status={khac.error.status} onRetry={khac.reload} />
              : !khac.data ? <div className="px-4 py-3"><Skeleton rows={3} /></div>
                : !khac.data.rows.some((r) => r.cho) || (cn && !tim && !locKhac.length) ? <Empty title={cn ? t('Không có bài S chờ chấm') : t('Không có bài Speaking chờ chấm')} />
                  : !locKhac.length ? <p className="m-0 px-4 py-3 text-sm text-slate-400">{t('Không có học viên khớp')}</p>
                    : <ul className="cvA-sub">{locKhac.map((l) => dong(l, true))}</ul>}
          </div>
        )}
      </section>
    </>
  );
}
