import { useEffect, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { Bang, OBang, type CotBang } from '../../ui/Bang.tsx';
import { MuiChev, MuiTenMo, boQuaNutCon } from '../../ui/HangNhom.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { NutDiemMt } from '../fasttrack/NutDiemMt.tsx';
import { NeedsEvaluation } from '../cases/NeedsEvaluation.tsx';
import { RongDau, SoO } from '../phanTich/dungChung.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';
import { mucDiemThuong, NHOM_CHUA, caseCategoryLabel, duongHoSoHocVien, fmtBand, type DongKnLop, type HvKnLop, type KyNangLop } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { OTrong } from '../../ui/Nhan.tsx';

type PhanTich = {
  loai: 'ft' | 'thuong';
  dong: { key: string; nhan: string; tenDayDu: string; category: string }[];
  cot: { key: string; nhan: string }[];
  o: Record<string, { dat: number; tong: number }>;
  soHocVien: number;
  /** Máy chủ trả null cho người không được xem Case, phương án (Xếp lịch — tab cũng ẩn). */
  kyNang: KyNangLop | null;
};

const NHAT = 'text-[color:var(--text-faint)]';
const TRONG = <span className={NHAT}>–</span>;
const mau = (n: number) => (n > 0 ? 'text-kq-vuot' : n < 0 ? 'text-kq-duoi' : NHAT);

/**
 * TAB PHÂN TÍCH LỚP (39c, khung v75 màn 8): lớp yếu kỹ năng nào, vì sao, phương án nào tăng điểm. Ba ô trả lời, rồi một bảng hai tầng: kỹ năng (yếu nhất
 * đứng đầu), mở ra là HV xếp A-Z. Mọi số ở dòng kỹ năng cộng từ danh sách HV (`gopKnLop`). Bảng kỹ năng × MT cũ nằm ở phần gập "Qua các MT".
 */
export function PhanTichLopTab({ classId, daKetThuc }: { classId: number; daKetThuc: boolean }) {
  const { data, error, reload } = useApi<PhanTich>(`/classes/${classId}/phan-tich-lop`, [classId]);
  /* PR-Pb2-b (Q22): `?ky-nang=` từ bảng Phân tích giáo viên mở sẵn dòng kỹ năng đó và cuộn tới; khoá lạ bỏ qua. */
  const [params] = useSearchParams();
  if (error && !data) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (!data) return <Skeleton rows={5} />;
  const ft = data.loai === 'ft', kn = data.kyNang, muon = params.get('ky-nang');
  const coKn = kn?.hang.some((h) => h.hv.length > 0), coBai = Object.keys(data.o).length > 0;
  if (!coKn && !coBai) return <section className="card"><RongDau chu={ft ? t('Chưa có điểm MT') : t('Chưa có điểm')} /></section>;
  /* Lớp thường: tên môn như bảng điểm (Pronunciation, Grammar + Vocabulary), không phải tên hạng mục của Case. */
  const tenKn = (k: string) => { const d = data.dong.find((x) => x.category === k); return d ? dich(d.tenDayDu) : caseCategoryLabel(k); };
  return (
    <>
      {kn && coKn && <BaOTraLoi d={kn} ft={ft} tenKn={tenKn} />}
      {kn && coKn && <BangKyNangLop key={classId} d={kn} ft={ft} tenKn={tenKn} classId={classId} daKetThuc={daKetThuc} onDaLuu={reload}
        muon={muon && (data.dong.find((x) => x.key === muon)?.category || muon)} />}
      {coBai && <QuaCacMt data={data} classId={classId} moSan={!coKn} />}
      {kn && <NeedsEvaluation count={kn.chuaGhi} url={`/classes/${classId}/phan-tich-lop/needs-evaluation`} />}
    </>
  );
}

function BaOTraLoi({ d, ft, tenKn }: { d: KyNangLop; ft: boolean; tenKn: (k: string) => string }) {
  const y = d.hang.find((h) => h.kn === d.yeuNhat);
  const o = (ten: string, lon: string | undefined, phu: string) => <div><h3>{ten}</h3><p>{lon ?? '–'}</p><span>{phu}</span></div>;
  return (
    <section className="card knl-ba" aria-label={t('Tóm tắt')}>
      {o(t('Kỹ năng yếu nhất'), y && tenKn(y.kn), y ? t('{duoi}/{co} HV dưới kỳ vọng', { duoi: y.duoi, co: y.co }) : d.hang.some((h) => h.co) ? t('Không HV nào dưới kỳ vọng') : ft ? t('Chưa có điểm MT') : t('Chưa có điểm'))}
      {o(t('Nguyên nhân nhiều nhất'), d.nguyenNhan ? dich(d.nguyenNhan.nhan) : undefined, d.nguyenNhan ? `${t('{n} HV', { n: d.nguyenNhan.hv })} · ${tenKn(d.nguyenNhan.kn)}` : t('Chưa có Case'))}
      {o(t('Phương án hiệu quả nhất'), d.paTot ? dich(d.paTot.nhan) : undefined, d.paTot ? t('{tang}/{sau} HV tăng điểm', { tang: d.paTot.tang, sau: d.paTot.sau }) : t('Chưa đủ 5 HV'))}
    </section>
  );
}

/** Lớp thường: màu điểm theo mức của chính lớp (N590). `dat` máy chủ chấm trên tỉ lệ gốc; lớp chỉ ghi điểm (mốc 0) không tô. */
export const mauThuong = (m: NonNullable<HvKnLop['mt']>) => lopMuc(m.dat && m.kv !== 0 ? 'ok' : mucDiemThuong(m.v / 100, m.kv === null ? null : m.kv / 100, m.mocNguong));

function BangKyNangLop({ d, ft, tenKn, classId, daKetThuc, muon, onDaLuu }: { d: KyNangLop; ft: boolean; tenKn: (k: string) => string; classId: number; daKetThuc: boolean; muon: string | null; onDaLuu: () => void }) {
  const coDong = (kn: string | null) => d.hang.some((h) => h.kn === kn);
  const [mo, setMo] = useState<string | null>(coDong(muon) ? muon : d.yeuNhat);
  useEffect(() => { if (coDong(muon)) document.getElementById(`pt-lop-${muon}`)?.scrollIntoView({ block: 'center' }); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const cot: CotBang[] = [
    { key: 'kn', nhan: ft ? t('Kỹ năng') : t('Môn'), kieu: 'ten', rong: 157 },
    { key: 'duoi', nhan: t('Dưới kỳ vọng'), kieu: 'chu', rong: ft ? 107 : 119 },
    { key: 'nhom', nhan: t('Nhóm nguyên nhân'), kieu: 'chu', rong: ft ? 214 : 202 },
    { key: 'pa', nhan: t('Phương án'), kieu: 'chu', rong: 189 },
    { key: 'sau', nhan: t('Kết quả sau PA'), kieu: 'chu', rong: 115 },
    { key: 'doi', nhan: ft ? t('So với MT trước') : t('So với bài trước'), kieu: 'chu', rong: 120 },
  ];
  const cho = ft ? t('Chờ MT') : t('Chờ điểm');
  const diem = (v: number | null) => (v === null ? '–' : ft ? fmtBand(v) : `${Math.round(v)}\u00a0%`);
  /** Hai loại nhiều HV nhất; phần còn lại xem ở từng HV. */
  const paNhieu = (h: DongKnLop) => [...h.pa].sort((a, b) => b.hv - a.hv).slice(0, 2);
  /** Mọi HV của loại này mới lên kế hoạch, chưa ai chạy. */
  const chuaChay = (h: DongKnLop, ma: string) => h.hv.every((v) => v.pa.every((p) => p.ma !== ma || p.chuaChay));
  /** Chênh band (một chữ số) hoặc điểm %; dấu trừ là "−". */
  const chenh = (n: number) => { const x = ft ? Math.round(n * 10) / 10 : Math.round(n); return { x, chu: `${x < 0 ? '−' : x > 0 ? '+' : ''}${ft ? fmtBand(Math.abs(x)) : `${Math.abs(x)}\u00a0%`}` }; };
  const ds = (x: ReactNode[]) => (x.length ? <ul className="knl-ds">{x.map((n, i) => <li key={i}>{n}</li>)}</ul> : TRONG);

  const oKn = (h: DongKnLop, c: string): ReactNode => {
    if (c === 'kn') { const ten = tenKn(h.kn); return <span className="inline-flex items-center gap-2 font-bold"><MuiTenMo mo={mo === h.kn} onMo={() => setMo(mo === h.kn ? null : h.kn)} nhan={ten} />{ten}</span>; }
    if (c === 'duoi') return h.co ? <><b className={`knl-so ${h.duoi ? 'text-kq-duoi' : ''}`}>{h.duoi}</b>/{t('{n} HV', { n: h.co })}<span className="knl-ti" aria-hidden><i style={{ width: `${Math.round((h.duoi / h.co) * 100)}%` }} /></span></> : TRONG;
    if (c === 'nhom') return ds(h.nhom.slice(0, 2).map((x) => <><span className={x.ma === NHOM_CHUA ? NHAT : ''}>{dich(x.nhan)}</span><b>{t('{n} HV', { n: x.hv })}</b></>));
    if (c === 'pa') return ds([...paNhieu(h).map((x) => <><span title={dich(x.nhan)}>{dich(x.nhan)}</span><b>{t('{n} HV', { n: x.hv })}</b></>), ...(h.pa.length > 2 ? [<span className={NHAT}>{t('+{n} loại', { n: h.pa.length - 2 })}</span>] : [])]);
    if (c === 'sau') return ds(paNhieu(h).map((x) => (x.sau ? <span className={x.tang ? 'text-kq-vuot' : ''}><b>{x.tang}/{x.sau}</b> {t('tăng')}</span> : <span className={NHAT}>{chuaChay(h, x.ma) ? t('Chưa bắt đầu') : cho}</span>)));
    if (h.chenh === null) return TRONG;
    const { x, chu } = chenh(h.chenh);
    return <><b className={`knl-so ${mau(x)}`}>{chu}</b><span className="knl-tg">{t('{tang} tăng · {giam} giảm', { tang: h.tang, giam: h.giam })}</span></>;
  };
  const oHv = (h: HvKnLop, kn: string, c: string): ReactNode => {
    if (c === 'kn') return <>{h.xemHoSo === false ? <span className="font-semibold">{h.ten}</span> : <Link className="ten-ho-so" to={duongHoSoHocVien(h.id)}>{h.ten}</Link>}{h.roi && <span className={`block text-[13px] ${NHAT}`}>{h.luuTru ? t('Lưu trữ') : t('Đã rời lớp')}</span>}</>;
    if (c === 'duoi') {
      if (!h.mt) return TRONG;
      const so = <span className={`font-semibold ${ft ? (h.mt.dat ? '' : 'text-kq-duoi') : mauThuong(h.mt)}`}>{ft ? fmtBand(h.mt.v) : Math.round(h.mt.v)}</span>;
      return <>{ft ? <NutDiemMt attemptId={h.mt.luot} skill={kn} nhan={`${tenKn(kn)} · ${h.ten} · ${h.mt.lan}: ${diem(h.mt.v)}`} onDaLuu={onDaLuu}>{so}</NutDiemMt> : so} / {diem(h.mt.kv)} <span className={NHAT}>{h.mt.lan}</span></>;
    }
    if (c === 'nhom') return h.nhom ? dich(h.nhom.nhan) : <span className={NHAT}>{h.coCase ? t('Chưa chọn nhóm') : h.pa.length ? '–' : t('Chưa có Case')}</span>;
    if (c === 'pa') return ds(h.pa.map((p) => <span title={dich(p.nhan)}>{dich(p.nhan)}</span>));
    if (c === 'sau') return ds(h.pa.map((p) => {
      if (p.an) return TRONG;   // thi ở lớp khác, người xem không có quyền xem HV
      if (p.chuaChay) return <span className={NHAT}>{t('Chưa bắt đầu')}</span>;
      if (!p.sau) return <span className={NHAT}>{cho}</span>;
      if (!p.truoc) return <span className={NHAT} title={`${p.sau.lan} ${diem(p.sau.v)}`}>{t('Chưa có điểm trước')}</span>;
      const n = p.sau.v - p.truoc.v;
      return <span className={n ? `font-semibold ${mau(n)}` : ''} title={`${p.truoc.lan} ${diem(p.truoc.v)} → ${p.sau.lan} ${diem(p.sau.v)}`}>{n > 0 ? t('Tăng') : n < 0 ? t('Giảm') : t('Không đổi')}</span>;
    }));
    if (!h.mt || !h.lanTruoc) return TRONG;
    const { x, chu } = chenh(h.mt.v - h.lanTruoc.v);
    return <span className={mau(x)} title={`${h.lanTruoc.lan} ${diem(h.lanTruoc.v)}`}>{chu}</span>;
  };

  /** Số Case mở được danh sách; lớp đã kết thúc: đường danh sách chỉ đọc HV đang học nên chỉ ghi số. */
  const soCase = (h: DongKnLop, n: number, cotO: string, ten: string) => (daKetThuc || !n ? <span className="tabular-nums">{n}</span>
    : <SoO giaTri={n} nguon={`/classes/${classId}/issue-board/o?category=${encodeURIComponent(h.kn)}&cot=${cotO}`} tieuDe={`${tenKn(h.kn)} · ${ten}`} />);
  const hangMo = (h: DongKnLop) => {
    /* Khung: chỉ HV cần xem — dưới kỳ vọng, có Case hoặc có phương án. */
    const hv = h.hv.filter((x) => x.mt?.dat === false || x.coCase || x.pa.length);
    const s = h.soCase;
    return (
      <>
        {s.dang + s.coPa + s.xong > 0 && (
          <tr className="knl-hv knl-case"><td colSpan={cot.length} className="td">
            {([['dang-theo-doi', t('Case đang theo dõi'), s.dang], ['da-co-pa', t('Case đã có PA'), s.coPa], ['da-xong', t('Case đã xong'), s.xong]] as const).map(([k, ten, n]) => (
              <span key={k} className="mr-6 inline-block">{ten} {soCase(h, n, k, ten)}</span>
            ))}
          </td></tr>
        )}
        {hv.map((x) => <tr key={x.id} className="knl-hv">{cot.map((c) => <OBang key={c.key} c={c}>{oHv(x, h.kn, c.key)}</OBang>)}</tr>)}
        {!hv.length && <tr className="knl-hv"><td colSpan={cot.length} className={`td ${NHAT}`}>{h.co ? t('Không HV nào dưới kỳ vọng') : ft ? t('Chưa có điểm MT') : t('Chưa có điểm')}</td></tr>}
      </>
    );
  };
  return (
    <section data-hd="kn-lop" className="card overflow-clip" aria-label={t('Từng kỹ năng')}>
      <Bang<DongKnLop> ten={t('Từng kỹ năng')} cot={cot} hang={d.hang} khoa={(h) => h.kn} khung={false} deu the375={false}
        hangRieng={(h) => (
          <>
            <tr id={`pt-lop-${h.kn}`} className="bam knl-kn" onClick={(e) => boQuaNutCon(e, () => setMo(mo === h.kn ? null : h.kn))}>
              {cot.map((c) => <OBang key={c.key} c={c}>{oKn(h, c.key)}</OBang>)}
            </tr>
            {mo === h.kn && hangMo(h)}
          </>
        )} />
    </section>
  );
}

/**
 * QUA CÁC MT (đặc tả §3.7, mockup 06; Q14) — kỹ năng × MT1…MT5 (lớp thường: môn × Progress / Final), ô "số HV đạt / số HV có điểm". Dòng Overall (V8-HSL-2)
 * bấm được ra đúng HV của ô. Ô dưới một nửa đạt: "✗" + chữ dưới kỳ vọng; ô chưa ai có điểm là "—" (chưa có điểm KHÁC chưa đạt).
 */
function QuaCacMt({ data, classId, moSan }: { data: PhanTich; classId: number; moSan: boolean }) {
  const ft = data.loai === 'ft';
  const goiY = ft
    ? `${t('Mỗi ô: số học viên đạt / số học viên đã có điểm kỹ năng đó ở lượt đủ Overall. Overall đạt kỳ vọng của đợt thì mọi kỹ năng tính đạt; chưa đạt thì xét từng kỹ năng (W1, W2 riêng).')} ${t('Dòng Overall: số học viên có Overall đạt kỳ vọng của đợt / số học viên đủ Overall, không tính HV KCK; dòng kỹ năng vẫn tính HV KCK nên mẫu số có thể khác. Kỳ vọng theo Target lúc thi lượt đó.')}`
    : t('Mỗi ô: số học viên đạt (từ 70 %) / số học viên đã có điểm môn đó.');
  const cot: CotBang[] = [{ key: 'dong', nhan: ft ? t('Kỹ năng') : t('Môn'), kieu: 'ten', rong: 220 }, ...data.cot.map((c) => ({ key: c.key, nhan: dich(c.nhan), kieu: 'so' as const, rong: ft ? 90 : 150 }))];
  const o = (d: PhanTich['dong'][number], c: string): ReactNode => {
    const x = data.o[`${d.key}|${c}`];
    if (!x || x.tong === 0) return <OTrong />;
    const kem = x.dat * 2 < x.tong, chu = ft ? `${x.dat}/${x.tong}` : t('{dat}/{tong} HV đạt', { dat: x.dat, tong: x.tong });
    if (d.key === 'overall') {
      return <SoO giaTri={x.tong} nhan={`${kem ? '✗ ' : ''}${chu}`} tieuDe={`Overall · ${data.cot.find((y) => y.key === c)!.nhan}`}
        nguon={`/classes/${classId}/issue-board/o?category=overall&cot=overall&kind=${c}`} className={kem ? 'text-kq-duoi' : ''} />;
    }
    return <span className={kem ? 'font-semibold text-kq-duoi' : ''} title={t('{dat}/{tong} HV đạt', { dat: x.dat, tong: x.tong })}>{kem && <span aria-hidden>✗ </span>}{chu}</span>;
  };
  return (
    <details className="card knl-qua overflow-clip" open={moSan}>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 px-4 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
        <MuiChev noi nho mo={false} />{ft ? t('Qua các MT') : t('Qua các bài')}
        <span className={`text-[13px] font-normal ${NHAT}`}>{t('{n} HV', { n: data.soHocVien })}</span>
        <NutLuat label={t('Cách tính')}>{goiY}</NutLuat>
      </summary>
      <Bang ten={ft ? t('Đạt theo kỹ năng') : t('Đạt theo môn')} cot={cot} hang={data.dong} khoa={(d) => d.key} khung={false} deu the375={false}
        lopHang={(d) => (d.key === 'overall' ? 'font-bold' : '')} oCua={(d, c) => (c.key === 'dong' ? dich(d.tenDayDu) : o(d, c.key))} />
    </details>
  );
}
