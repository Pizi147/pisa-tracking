import { useMemo, useState } from 'react';
import { duongLichTest, gomThieuDiem, ngayNgan, tenMonNgan, tuanLich, type DongThieu, type HangThieuGv, type HangThieuLop } from '@shared/domain/index.ts';
import { dich, dichTenBai, t } from '@shared/i18n/index.ts';
import { useApi, type ApiState } from '../../../lib/useApi.ts';
import { lazyHop } from '../../../ui/lazyHop.tsx';
import { useSession } from '../../../lib/session.tsx';
import { Han } from '../../../ui/Han.tsx';
import { MuiChev } from '../../../ui/HangNhom.tsx';
import { IconDat } from '../../../ui/BieuTuong.tsx';
import { BoLocDoan, LoiTaiNho } from '../../../ui/ui.tsx';

const PanelQuaHan30 = lazyHop(() => import('../../cham/PanelQuaHan30.tsx').then((x) => x.PanelQuaHan30));

/** Trả lời của `GET /cham/thieu-diem`. */
export type ThieuDiem = { chiChuNhiem: boolean; tuanNay: string; ds: DongThieu[] };

/** Quá 11 dòng thì hiện 8 dòng đầu rồi "Còn n…". */
const HIEN = 8, DU = 11;

/**
 * THIẾU ĐIỂM (Đợt 40a-1, N484, N494; khung v75 `c-3-thieu.js`): một thanh ở đầu trang Test, gập sẵn mỗi lần vào. Theo lớp: mỗi lượt thi một dòng · Theo GV: mỗi GV
 * một dòng, mở ra từng lượt kèm tên HV. Bấm cả dòng lượt → đúng lớp, đúng tuần ngay trang này. Hết bài thiếu → một dòng "✓ Đã chấm đủ".
 */
export function KhoiThieuDiem({ api, khung, qs, tvv, onToi }: {
  api: Pick<ApiState<ThieuDiem>, 'data' | 'error' | 'reload'>; khung: 'ft' | 'thuong' | null; /** Chi nhánh, TVV đang lọc. */ qs: string; /** TVV đang lọc (chính người xem: câu "đã đủ" nói rõ là HV của mình). */ tvv?: number | null; onToi: (duong: string) => void;
}) {
  const { session } = useSession();
  const toi = session?.user?.id ?? null;
  const [mo, setMo] = useState(false);
  const [goc, setGoc] = useState<'lop' | 'gv'>('lop');
  const [moGv, setMoGv] = useState<string | null>(null);
  const [het, setHet] = useState(false);
  const { data, error, reload } = api;
  const g = useMemo(() => data && gomThieuDiem(data.ds.filter((d) => !khung || d.khung === khung), data.tuanNay), [data, khung]);

  /* 41a (N484): chỉ hỏi khi khối đang mở hoặc đã chấm đủ. */
  const [mo30, setMo30] = useState(false);
  const { data: cu } = useApi<{ n: number; nFt: number }>(g && (mo || !g.bai) ? `/cham/qua-30-ngay?khoi=1&${qs}` : null);
  const n30 = !cu ? 0 : khung === 'ft' ? cu.nFt : khung === 'thuong' ? cu.n - cu.nFt : cu.n;
  const nut30 = <>
    {n30 > 0 && <button type="button" className="td-du-nut" onClick={() => setMo30(true)}>{t('Quá 30 ngày')} · {t('{n} bài', { n: n30 })} ›</button>}
    {mo30 && <PanelQuaHan30 qs={`khoi=1&${qs}`} khung={khung} onDong={() => setMo30(false)} />}
  </>;

  if (error && !data) return <LoiTaiNho chu={t('Không tải được Thiếu điểm.')} onRetry={reload} className="px-0 py-2.5" />;
  if (!g || !data) return <div className="td-cho" aria-busy="true"><span className="sr-only">{t('Đang tải…')}</span></div>;
  if (!g.bai) return <div className="td-du-hang" data-hd="test-thieu-diem"><p className="td-du"><IconDat size={14} />{tvv != null && tvv === toi ? t('HV của bạn đã đủ') : t('Đã chấm đủ')}</p>{nut30}</div>;

  const ten = (x: { gvId: number | null; ten: string }) => (x.gvId !== null && x.gvId === toi ? t('Bạn') : x.ten);
  const cat = <T,>(ds: T[]) => (het || ds.length <= DU ? ds : ds.slice(0, HIEN));
  const nutDu = (n: number, chu: string) => n > DU && (
    <button type="button" className="td-du-nut" onClick={() => setHet((x) => !x)}>{het ? t('Thu gọn') : chu}</button>
  );
  const sang = (x: { classId: number; periodId: number }) => () => onToi(duongLichTest({ classId: x.classId, periodId: x.periodId }));
  const han = (h: string | null) => <span className="phai">{h ? <Han loai="nhap-diem" han={h} trongBang /> : null}</span>;
  const chip = (kn: string[], ct: string | null) => <span className="cv-kn-nhom">{kn.map((k) => <span key={k} className="cv-kn">{tenMonNgan(ct, k)}</span>)}</span>;
  const dot = (d: string) => d.split(', ').map(dichTenBai).join(', ');

  const dongLop = (x: HangThieuLop) => (
    <button key={x.key} type="button" className="td-h td-lop" onClick={sang(x)} aria-label={t('Mở {lop}, {tuan}: thiếu {n} bài', { lop: x.lop, tuan: tuanLich(x.tuan), n: x.so })}>
      <b>{x.lop}</b><span className="mo">{tuanLich(x.tuan)}</span><span className="mo">{dot(x.dot)}</span>
      <span className="td-thieu">{x.thieu.map((n) => <span key={n.gvId ?? n.ten}>{chip(n.kn, x.ct)}{n.gvId === toi && toi !== null ? <b>{t('Bạn')}</b> : n.chung ? t('Chưa ai nhận') : n.ten}</span>)}</span>
      <b className="phai">{x.so}</b>{han(x.han)}
    </button>
  );
  const dongGv = (x: HangThieuGv) => {
    const m = moGv === x.key;
    return (
      <div key={x.key}>
        <button type="button" className="td-h td-gv" aria-expanded={m} onClick={() => setMoGv(m ? null : x.key)}>
          <span className="flex min-w-0 items-center gap-2.5"><MuiChev noi nho mo={m} /><b className="min-w-0 truncate" title={ten(x)}>{ten(x)}</b></span>
          <span className="mo">{x.lop.length > 2 ? t('{n} lớp', { n: x.lop.length }) : x.lop.join(', ')}</span>
          <b className="phai">{x.so || ''}</b><span className="phai">{x.chua || ''}</span><span className="phai">{x.nua || ''}</span><span className="phai">{x.nay || ''}</span>{han(x.han)}
        </button>
        {m && (
          <div className="td-con">
            <div className="td-h td-bai td-cot"><span>{t('Lớp')}</span><span>{t('Tuần · Đợt')}</span><span>{t('Kỹ năng')}</span><span className="phai">{t('Số bài')}</span><span>{t('Học viên')}</span><span className="phai">{t('Hạn chấm')}</span></div>
            {x.luot.map((l) => (
              <button key={l.key} type="button" className="td-h td-bai" onClick={sang(l)}>
                <b>{l.lop}</b><span className="mo">{tuanLich(l.tuan)} · {dot(l.dot)}</span>{chip(l.kn, l.ct)}<b className="phai">{l.so}</b>
                <span className="td-hv">{l.hv.map((h) => (h.lopNay ? `${h.ten} (${t('nay ở {lop}', { lop: h.lopNay })})` : h.ten)).join(', ')}</span>{han(l.han)}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="td-khoi" aria-label={t('Thiếu điểm')} data-hd="test-thieu-diem">
      <header>
        <button type="button" className="td-thanh" aria-expanded={mo} onClick={() => setMo((x) => !x)}>
          <MuiChev noi mo={mo} /><span><b>{t('Thiếu điểm')}</b> · {t('{n} HV', { n: g.hv })} · {t('{n} bài', { n: g.bai })}</span>
        </button>
        {mo ? (
          <BoLocDoan v8 giuSo ariaLabel={t('Xem')} value={goc} onChange={(k) => { setGoc(k); setHet(false); }}
            muc={[{ key: 'lop', nhan: t('Theo lớp') }, { key: 'gv', nhan: t('Theo GV') }]} />
        ) : data.chiChuNhiem && <span className="mo">{t('Lớp chủ nhiệm')}</span>}
      </header>
      {mo && (
        <div className="td-bang">
          {goc === 'lop' ? (
            <>
              <div className="td-h td-lop td-cot"><span>{t('Lớp')}</span><span>{t('Tuần')}</span><span>{t('Đợt')}</span><span>{t('Thiếu')}</span><span className="phai">{t('Số bài')}</span><span className="phai">{t('Hạn gần nhất')}</span></div>
              {cat(g.lop).map(dongLop)}{nutDu(g.lop.length, t('Còn {n} lớp', { n: g.lop.length - HIEN }))}
            </>
          ) : (
            <>
              <div className="td-h td-gv td-cot"><span>{t('GV')}</span><span>{t('Lớp')}</span><span className="phai">{t('Số bài')}</span><span className="phai">{t('Chưa chấm')}</span><span className="phai">{t('Chấm thiếu')}</span><span className="phai">{t('Speaking tuần này')}</span><span className="phai">{t('Hạn gần nhất')}</span></div>
              {cat(g.gv).map(dongGv)}{nutDu(g.gv.length, t('Còn {n} GV', { n: g.gv.length - HIEN }))}
            </>
          )}
          {nut30}
        </div>
      )}
    </section>
  );
}
