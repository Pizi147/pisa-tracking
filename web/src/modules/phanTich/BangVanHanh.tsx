import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useGhiThamSoUrl } from '../../lib/quayLai.ts';
import { O_TRONG, ngayNgan,
  NHOM_VIEC, NHOM_VIEC_LABEL, VAI_VH, duongHoSoGv, gopVh, maTuan, nhomRong, ptQuaHan, soTenViet, vaiCua,
  type BangVanHanhKq, type HangVh, type KhoangNgay, type NhomViec, type SoNhomVh, type SoVhGop, type VaiVh, type ViecVh,
} from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { chuTre } from '@shared/i18n/chuTre.ts';
import { useApi } from '../../lib/useApi.ts';
import { Bang, NutXep, OBang, type CotBang } from '../../ui/Bang.tsx';
import { BangSoPanel, HangSo, type CotSo } from '../../ui/BangSoPanel.tsx';
import { HangTab } from '../../ui/HangTab.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { MuiTenMo, boQuaNutCon } from '../../ui/HangNhom.tsx';
import { ChonLoc } from '../../ui/PeoplePicker.tsx';
import { VUNG_BAM_SO, mauOSo } from '../../ui/SoLieu.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useXepCot } from '../../ui/xepCot.ts';
import { DaiChiSo, DauThe, NutXemToanBo, NutXuat, OChon, RongDau, VaoHangLoc } from './dungChung.tsx';
import { ptX, soX, xuatBaoCao } from './xuatV2.ts';
import type { OXlsx } from '../../lib/xlsxDep.ts';

/**
 * BẢNG VẬN HÀNH (Phân tích — mockup v40-a đã duyệt 16/12, N234 ③; nền v32 #2490, N122 · N123 · N92 · N88): việc đang tồn + quá hạn theo 5 nhóm việc, theo người, MỌI vai.
 * Dải 3 số (Chưa xong · Quá hạn · % quá hạn, đều theo khung) · bảng mỗi người một dòng (▸ tách theo vai) hai nhóm cột "Chưa xong (quá hạn)" 5 nhóm | "Trong khung"
 * · hàng chân Chưa có người giữ. Mặc định A–Z kiểu Việt, bấm tiêu đề cột để xếp (N123). Lọc vai / tìm người / xếp ở trình duyệt — MỘT GET khi đổi chi nhánh / khung; panel nạp khi mở.
 */
type TabVh = 'chua' | 'qh' | 'tre' | 'xong';
/** Panel đang mở: một người (id > 0), dòng không người giữ (0), hoặc cả phạm vi (null). `nhom` = ô Nhóm chọn sẵn (null = Mọi nhóm). */
/** K7-21: nhóm của panel cả phạm vi — số lấy từ bảng đã tải (`data.hang` + Chưa có người giữ), chi tiết nạp khi mở nhóm. id 0 = Chưa có người giữ. */
type NhomCa = { id: number; ten: string; s: { chuaLam: number; quaHan: number; nhom: Record<NhomViec, SoNhomVh> } };
type MoPanel = { nguoi: number | null; ten: string; vai: VaiVh | null; tab: TabVh; nhom: NhomViec | null; vaiNhan?: string };
type Dong = { khoa: string; h: HangVh; vai: VaiVh | null; con: boolean; s: SoVhGop };

const ptChu = (s: Pick<SoVhGop, 'tre' | 'denHan'>) => { const p = ptQuaHan(s); return p == null ? null : `${Math.round(100 * p)}\u00a0%`; };
const dm = (iso: string | null) => (iso ? ngayNgan(iso) : '');
const GACH = <span className="text-[color:var(--text-faint)]">{O_TRONG}</span>;
/** Tên nhóm ngắn ở thẻ 375 ("Case", "Ý thức"…). */
const nhanNgan = (k: NhomViec) => NHOM_VIEC_LABEL[k].split(' &')[0];

/** Tên người: GV → link hồ sơ GV (cùng kỳ); vai khác (TVV, BPXL, CX, Head) không có hồ sơ GV → chữ đậm. */
function TenNguoi({ h, khoang, className = '' }: { h: Pick<HangVh, 'id' | 'ten' | 'laGv'>; khoang: KhoangNgay; className?: string }) {
  return h.laGv ? <Link to={duongHoSoGv(h.id, khoang, null)} className={`ten-ho-so font-semibold ${className}`}>{h.ten}</Link>
    : <span className={`font-semibold text-[color:var(--text)] ${className}`}>{h.ten}</span>;
}

/** Số bấm được (mockup `.so-b`): 0 mờ không bấm; `do` = đỏ (quá hạn). */
function SoBam({ n, do: d = false, nhan, onClick, lon = false }: { n: number; do?: boolean; nhan: string; onClick: () => void; lon?: boolean }) {
  if (!n) return <span className={`tabular-nums text-[color:var(--text-faint)] ${lon ? 'font-bold' : 'font-normal'}`}>0</span>;
  return (
    <button type="button" aria-haspopup="dialog" aria-label={nhan} onClick={onClick}
      className={`${VUNG_BAM_SO} ${mauOSo(d ? 'text-bad' : '')}`}>{n}</button>
  );
}
/** Ô nhóm (mockup `oNhom`): "6 (2)" — chưa làm bấm được + quá hạn đỏ trong ngoặc (không chỉ bằng màu); 0 mờ. */
function SoNhom({ x, nhan, onClick }: { x: SoNhomVh; nhan: string; onClick: () => void }) {
  if (!x.chua) return <span className="tabular-nums text-[color:var(--text-faint)]">0</span>;
  return (
    <button type="button" aria-haspopup="dialog" onClick={onClick} className={`${VUNG_BAM_SO} ${mauOSo('')}`}
      aria-label={x.quaHan ? t('{nhan}: {n} chưa xong, {q} quá hạn', { nhan, n: x.chua, q: x.quaHan }) : t('{nhan}: {n} chưa xong', { nhan, n: x.chua })}>
      {x.chua}{x.quaHan > 0 && <span className="ml-1 font-semibold text-bad">({x.quaHan})</span>}
    </button>
  );
}

export function BangVanHanh({ branchId, khoang }: { branchId: number | null; khoang: KhoangNgay }) {
  const q = new URLSearchParams({ ...(branchId ? { cn: String(branchId) } : {}), kieu: khoang.kieu, tu: khoang.tu, den: khoang.den });
  const { data, loading, error, reload } = useApi<BangVanHanhKq>(`/phan-tich/van-hanh?${q}`, [q.toString()]);
  const { homNay } = useNgayNghiepVu();
  const dienThoai = useDienThoai();
  /* K7-17: vai / tìm người / người đã chọn / xếp cột nằm trên URL — Quay lại từ hồ sơ giữ đúng bộ lọc. */
  const [sp] = useSearchParams();
  const [vai, setVai] = useState<VaiVh | null>(() => ((VAI_VH as readonly string[]).includes(sp.get('vai') ?? '') ? sp.get('vai') as VaiVh : null));
  const [tim, setTim] = useState(() => sp.get('tim') ?? '');
  const [chon, setChon] = useState(() => sp.get('chon') ?? '');
  const [tach, setTach] = useState<Set<number>>(new Set());
  const [mo, setMo] = useState<MoPanel | null>(null);
  const [dangXuat, setDangXuat] = useState(false);
  const { xep, xepDs } = useXepCot(['ten', ...NHOM_VIEC, 'chua', 'qh', 'pt'], 'ten', sp.get('xep'));
  useGhiThamSoUrl({ vai: vai ?? '', tim: tim.trim(), chon, xep: xep.cot === 'ten' && xep.chieu === 'tang' ? '' : `${xep.cot}.${xep.chieu}` });

  const nhanKhung = khoang.kieu === 'toan-bo' ? t('Toàn bộ') : `${maTuan(khoang.tu).ma} – ${maTuan(khoang.den).ma}`;
  const boDau = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
  /* Người có số ở vai đang lọc; tìm / chọn một người. */
  const nguoi = (data?.hang ?? []).flatMap((h) => { const s = gopVh(h, vai); return s ? [{ h, s }] : []; })
    .filter(({ h }) => (chon ? String(h.id) === chon : !tim.trim() || boDau(h.ten).includes(boDau(tim.trim()))));
  const giaTri = (x: { s: SoVhGop }, cot: string): number | null =>
    cot === 'chua' ? x.s.chuaLam : cot === 'qh' ? x.s.quaHan : cot === 'pt' ? ptQuaHan(x.s) : (NHOM_VIEC as readonly string[]).includes(cot) ? x.s.nhom[cot as NhomViec].chua : null;
  const xepXong = xepDs(nguoi, (x) => x.h.ten, giaTri);
  const dong: Dong[] = xepXong.flatMap(({ h, s }): Dong[] => {
    const ds = vaiCua(h, vai);
    return [{ khoa: `n:${h.id}`, h, vai, con: false, s },
      ...(!vai && ds.length > 1 && tach.has(h.id) ? ds.map((v): Dong => ({ khoa: `n:${h.id}:${v}`, h, vai: v, con: true, s: gopVh(h, v)! })) : [])];
  });

  /* Dải số: cộng các người (vai đang lọc) + Chưa có người giữ khi xem mọi vai, không tìm (việc chưa có vai). */
  const loc = !!(vai || tim.trim() || chon);
  const cg = loc || !data ? { quaHan: 0, chuaLam: 0, cu: 0, nhom: nhomRong() } : data.chuaGiu;
  const tong = nguoi.reduce((a, { s }) => ({ chua: a.chua + s.chuaLam, qh: a.qh + s.quaHan, tre: a.tre + s.tre, den: a.den + s.denHan, muon: a.muon + s.muon }),
    { chua: cg.chuaLam, qh: cg.quaHan, tre: 0, den: 0, muon: 0 });
  /* K10-L06: số Quá hạn gồm cả việc nợ từ trước khoảng (`s.chua` chỉ tính hạn trong khoảng). */
  const qhCu = nguoi.reduce((a, { s }) => a + s.quaHan - s.chua, cg.cu);

  const moPanel = (h: HangVh | null, v: VaiVh | null, tab: TabVh, nhom: NhomViec | null = null, id: number | null = h?.id ?? null) =>
    setMo({ nguoi: id, ten: h?.ten ?? '', vai: v, tab, nhom, vaiNhan: v ?? (h ? vaiCua(h, vai).join(' · ') : undefined) });
  const moChuaGiu = (tab: TabVh, nhom: NhomViec | null = null) => setMo({ nguoi: 0, ten: t('Chưa có người giữ'), vai: null, tab, nhom });
  const doiTach = (id: number) => setTach((s) => { const x = new Set(s); if (x.has(id)) x.delete(id); else x.add(id); return x; });

  const DV = t('việc, bài');   // Đợt 81c (N598): sổ đếm từng bài chấm và từng việc (PA, vi phạm, họp, bàn giao, báo cáo PH…), không chỉ PA
  const NHOM_CL = `${t('Chưa xong (quá hạn)')} · ${DV}`, NHOM_T = `${t('Tổng')} · ${t('gồm việc cũ')}`, NHOM_K = t('Trong khung');
  const cot: CotBang[] = [
    { key: 'ten', nhan: t('Người'), kieu: 'ten', rong: 200 },   // `deu`: rộng chia tỉ lệ hết bề ngang
    { key: 'vai', nhan: t('Vai'), kieu: 'chu', rong: 104 },
    ...NHOM_VIEC.map((k, i): CotBang => ({ key: k, nhan: NHOM_VIEC_LABEL[k], kieu: 'so', nhom: NHOM_CL, tach: i === 0, rong: 112 })),
    { key: 'chua', nhan: t('Chưa xong'), dv: DV, kieu: 'so', nhom: NHOM_T, tach: true, rong: 96 },
    { key: 'qh', nhan: t('Quá hạn'), dv: DV, kieu: 'so', nhom: NHOM_T, rong: 96 },
    { key: 'pt', nhan: t('% quá hạn'), dv: t('muộn + quá hạn / tới hạn · hạn trong khung'), kieu: 'so', nhom: NHOM_K, tach: true, rong: 104 },
  ];
  const oCua = (d: Dong, c: CotBang): ReactNode => {
    const { h, s } = d;
    const ai = d.con ? `${h.ten} · ${d.vai}` : h.ten;
    switch (c.key) {
      case 'ten': {
        if (d.con) return null;
        const nhieu = !vai && vaiCua(h).length > 1;
        return (
          <span className="inline-flex items-center gap-1.5">
            {nhieu ? (
              <MuiTenMo nho mo={tach.has(h.id)} onMo={() => doiTach(h.id)} nhan={h.ten} doc={t('{ten} — tách {n} vai', { ten: h.ten, n: vaiCua(h).length })} />
            ) : <span aria-hidden className="inline-block w-[22px]" />}
            <TenNguoi h={h} khoang={khoang} />
          </span>
        );
      }
      case 'vai': return d.con ? <span className="font-semibold text-[color:var(--text)]"><span aria-hidden className="mr-1.5 font-normal text-[color:var(--text-faint)]">└</span>{d.vai}</span>
        : <span className="text-[color:var(--text-dim)]">{vaiCua(h, vai).join(' · ')}</span>;
      case 'chua': return <SoBam n={s.chuaLam} nhan={t('{ai}: {n} việc chưa xong', { ai, n: s.chuaLam })} onClick={() => moPanel(h, d.vai, 'chua')} />;
      case 'qh': return <SoBam n={s.quaHan} do nhan={t('{ai}: {n} việc quá hạn', { ai, n: s.quaHan })} onClick={() => moPanel(h, d.vai, 'qh')} />;
      /* % + phân số mờ dưới trong CÙNG ô (mockup `.pt-o`); bấm % không có — phần làm muộn mở ở tab Làm muộn, phần còn mở ở tab Quá hạn. */
      case 'pt': { const p = ptChu(s); return p == null ? GACH : <span className="inline-grid leading-tight tabular-nums"><span className="font-semibold text-[color:var(--text)]">{p}</span>{!dienThoai && <small className="text-xs text-[color:var(--text-faint)]">{s.tre}/{s.denHan}</small>}</span>; }
      default: {
        const k = c.key as NhomViec;
        return <SoNhom x={s.nhom[k]} nhan={`${ai} · ${NHOM_VIEC_LABEL[k]}`} onClick={() => moPanel(h, d.vai, 'chua', k)} />;
      }
    }
  };

  const cotCua = (k: string) => cot.find((c) => c.key === k)!;
  const coChuaGiu = !loc && (data?.chuaGiu.chuaLam ?? 0) > 0;
  const hangChan = coChuaGiu && !dienThoai ? (
    <tr className="tong">
      <OBang c={cotCua('ten')}>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block w-[22px]" />
          <span className="grid leading-tight"><span className="font-semibold italic text-[color:var(--text-dim)]">{t('Chưa có người giữ')}</span>
            <span className="whitespace-nowrap text-xs text-[color:var(--text-faint)]" data-phu-odiem="">{t('chưa phân công — Head giao người')}</span></span></span>
      </OBang>
      <OBang c={cotCua('vai')} />
      {NHOM_VIEC.map((k) => <OBang key={k} c={cotCua(k)}><SoNhom x={cg.nhom[k]} nhan={`${t('Chưa có người giữ')} · ${NHOM_VIEC_LABEL[k]}`} onClick={() => moChuaGiu('chua', k)} /></OBang>)}
      <OBang c={cotCua('chua')}><SoBam n={cg.chuaLam} nhan={t('{n} việc chưa có người giữ', { n: cg.chuaLam })} onClick={() => moChuaGiu('chua')} /></OBang>
      <OBang c={cotCua('qh')}><SoBam n={cg.quaHan} do nhan={t('{n} việc quá hạn chưa có người giữ', { n: cg.quaHan })} onClick={() => moChuaGiu('qh')} /></OBang>
      <OBang c={cotCua('pt')}>{GACH}</OBang>
    </tr>
  ) : null;

  /* 375 (mockup ma1): thẻ = tên · vai / ba số Chưa làm · Quá hạn · % / dòng nhóm có việc ("Chấm bài 6 (2) · Case 3 (1)…", nhóm 0 ẩn). */
  const O3 = 'grid grid-cols-3 gap-2';
  const dongNhom375 = (x: Record<NhomViec, SoNhomVh>, bam: (k: NhomViec) => void, ai: string) => {
    const co = NHOM_VIEC.filter((k) => x[k].chua);
    return co.length ? (
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-[color:var(--text-dim)]">
        {co.map((k) => <span key={k} className="inline-flex items-center gap-1">{nhanNgan(k)} <SoNhom x={x[k]} nhan={`${ai} · ${NHOM_VIEC_LABEL[k]}`} onClick={() => bam(k)} /></span>)}
      </div>
    ) : null;
  };
  const theRieng = (d: Dong): ReactNode => (
    <div className="grid gap-1.5">
      <div className="flex min-w-0 items-baseline gap-2">
        <TenNguoi h={d.h} khoang={khoang} className="min-w-0 truncate" />
        <span className="text-[13px] text-[color:var(--text-dim)]">{vaiCua(d.h, vai).join(' · ')}</span>
      </div>
      <div className={O3}>{['chua', 'qh', 'pt'].map((k) => <span key={k} className="inline-flex h-9 items-center pl-1.5">{oCua(d, cotCua(k))}</span>)}</div>
      {dongNhom375(d.s.nhom, (k) => moPanel(d.h, d.vai, 'chua', k), d.h.ten)}
    </div>
  );
  const hangXep375 = (
    <div className={`${O3} border-t px-3 py-2`} style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
      {([['chua', t('Chưa xong')], ['qh', t('Quá hạn')], ['pt', t('% quá hạn')]] as const).map(([k, n]) => (
        <NutXep key={k} nhan={n} phu={k === 'pt' ? t('trong khung') : t('gồm việc cũ')} dang={xep.cot === k} chieu={xep.chieu} onClick={() => xep.onXep(k)}
          className="min-h-11 content-center justify-items-start text-left text-xs font-semibold text-[color:var(--text-dim)]" />
      ))}
    </div>
  );

  async function xuatExcel() {
    if (!data) return;
    setDangXuat(true);
    try {
      /* Mỗi nhóm hai cột số (Chưa làm · Quá hạn) — Excel lọc / cộng được, không chuỗi "6 (2)". */
      const soNhom = (x: Record<NhomViec, SoNhomVh>): OXlsx[] => NHOM_VIEC.flatMap((k) => [x[k].chua, soX(x[k].quaHan, 'chua-dat')]);
      const dongX = (ten: string, v: string, s: SoVhGop): OXlsx[] => [ten, v, ...soNhom(s.nhom), s.chuaLam, soX(s.quaHan, 'chua-dat'), ptX(s.tre, s.denHan), s.tre, s.denHan];
      const hang: OXlsx[][] = [];
      for (const { h, s } of xepXong) {
        hang.push(dongX(h.ten, vaiCua(h, vai).join(' · '), s));
        if (!vai && vaiCua(h).length > 1) for (const v of vaiCua(h)) hang.push(dongX(`    ${v}`, v, gopVh(h, v)!));
      }
      if (coChuaGiu) hang.push([t('Chưa có người giữ'), '', ...soNhom(cg.nhom), cg.chuaLam, soX(cg.quaHan, 'chua-dat'), '—', '', '']);
      const nhomTong = nhomRong();
      for (const x of [...nguoi.map(({ s }) => s.nhom), cg.nhom]) for (const k of NHOM_VIEC) { nhomTong[k].chua += x[k].chua; nhomTong[k].quaHan += x[k].quaHan; }
      hang.push([t('Tổng'), '', ...soNhom(nhomTong), tong.chua, tong.qh, ptX(tong.tre, tong.den), tong.tre, tong.den]);
      xuatBaoCao({ bao: t('Bảng vận hành'), cn: data.cn == null ? null : data.tenChiNhanh, ct: null, khoang, homNay }, [{
        ten: t('Bảng vận hành'), tong: [hang.length - 1],
        dau: [[t('Người'), t('Vai'), ...NHOM_VIEC.flatMap((k) => [NHOM_VIEC_LABEL[k], null]), `${NHOM_T} · ${DV}`, null, `${NHOM_K} · ${nhanKhung} · ${DV}`, null, null],
          [null, null, ...NHOM_VIEC.flatMap(() => [t('Chưa xong'), t('Quá hạn')]), t('Chưa xong'), t('Quá hạn'), t('% quá hạn'), t('Làm muộn + quá hạn · hạn trong khung'), t('Tới hạn')]],
        hang,
      }]);
    } finally { setDangXuat(false); }
  }

  const cachTinh = (
    <dl className="m-0 grid grid-cols-[112px_minmax(0,1fr)] gap-x-3 gap-y-1.5 max-sm:grid-cols-1">
      {([[t('Tính cho ai'), t('Người đang giữ việc, theo vai người đó giữ việc.')],
        [t('Năm nhóm'), t('Như các tab Công việc. Báo cáo PH tính ở Vận hành.')],
        [t('Chưa xong'), t('Việc hạn trong khung chưa xong + việc quá hạn từ trước khung còn mở. Số đỏ trong ngoặc = đã qua hạn.')],
        [t('Quá hạn'), t('Phần đã qua hạn của số Chưa xong.')],
        [t('% quá hạn'), t('(Làm muộn + đang quá hạn) ÷ việc tới hạn trong khung. Không có việc tới hạn: —.')],
        [t('Không tính'), t('HV vắng, việc huỷ, HV nghỉ trước hạn — như tab Giáo viên.')]] as const).map(([a, b]) => (
        <div key={a} className="contents"><dt className="font-semibold text-[color:var(--text)]">{a}</dt><dd className="m-0">{b}</dd></div>
      ))}
    </dl>
  );
  const coSo = (data?.hang.length ?? 0) > 0 || (data?.chuaGiu.chuaLam ?? 0) > 0;
  const soBamDai = (n: number, d: boolean, nhan: string, tab: TabVh) => (n
    ? <button type="button" aria-haspopup="dialog" aria-label={nhan} onClick={() => setMo({ nguoi: null, ten: '', vai, tab, nhom: null })}
      className={`${VUNG_BAM_SO} ${mauOSo(d ? 'text-bad' : '')}`}>{n}</button> : <span className="text-[color:var(--text-faint)]">0</span>);

  return (
    <div className="space-y-3">
      <VaoHangLoc o="phai"><NutXuat nhan={t('Xuất Excel')} tat={!data || dangXuat} onClick={xuatExcel} /></VaoHangLoc>
      <VaoHangLoc>
        <OChon className="w-[150px] min-w-[100px] !shrink max-sm:w-[calc(100%-52px)]" aria-label={t('Vai')} dangLoc={!!vai} value={vai ?? ''} onChange={(e) => setVai((e.target.value || null) as VaiVh | null)}>
          <option value="">{t('Mọi vai')}</option>
          {VAI_VH.map((v) => <option key={v} value={v}>{v}</option>)}
        </OChon>
        <span className="contents max-sm:hidden">
          <ChonLoc className="w-[200px] min-w-[128px] shrink" ariaLabel={t('Tìm người')} tatCa={t('Tìm người')} placeholder={t('Tìm người…')} value={chon} onChange={setChon} onGo={setTim} chuGo={tim}
            ds={(data?.hang ?? []).map((h) => ({ gt: String(h.id), ten: h.ten, phu: vaiCua(h).join(' · ') || undefined }))} />
        </span>
      </VaoHangLoc>
      {mo && <PanelVanHanh key={`${mo.nguoi}:${mo.vai}:${mo.tab}:${mo.nhom}`} q={q} mo={mo}
        nhomCa={[...nguoi.map(({ h, s }) => ({ id: h.id, ten: h.ten, s })), ...(loc || !data ? [] : [{ id: 0, ten: t('Chưa có người giữ'), s: data.chuaGiu }])]} gv={new Set((data?.hang ?? []).filter((h) => h.laGv).map((h) => h.id))} nhanKhung={nhanKhung}
        cnTen={data?.tenChiNhanh ?? null} khoang={khoang} onDong={() => setMo(null)} />}
      {error ? (
        <div role="alert"><ErrorState message={t('Không tải được Bảng vận hành')} hint={`${error.message}${error.hint ? ` · ${error.hint}` : ''} · ${t('Bộ lọc đang chọn vẫn giữ.')}`} status={error.status} onRetry={reload} /></div>
      ) : loading || !data ? (
        <div role="status" aria-busy="true" aria-label={t('Đang tải Bảng vận hành')}><Skeleton rows={8} /></div>
      ) : (
        <>
          <DaiChiSo cot={3} ba375 ds={[
            { ten: t('Chưa xong'), ky: t('gồm việc cũ'), gt: soBamDai(tong.chua, false, t('Chưa xong: {n} việc, bài — xem theo người', { n: tong.chua }), 'chua'), nho: DV,
              mau: [t('{n} người', { n: nguoi.filter(({ s }) => s.chuaLam).length }), cg.chuaLam ? t('{n} chưa có người giữ', { n: cg.chuaLam }) : null].filter(Boolean).join(' · ') },
            { ten: t('Quá hạn'), ky: t('gồm việc cũ'), gt: soBamDai(tong.qh, true, t('Quá hạn: {n} việc, bài — xem theo người', { n: tong.qh }), 'qh'), nho: DV,
              mau: [t('{n} người', { n: nguoi.filter(({ s }) => s.quaHan).length }), qhCu ? t('{n} từ trước khoảng này', { n: qhCu }) : null].filter(Boolean).join(' · ') },
            { ten: t('% quá hạn'), ky: t('trong khung'), gt: ptChu({ tre: tong.tre, denHan: tong.den }) ?? O_TRONG,
              mau: tong.den ? t('{a}/{b} tới hạn · {m} làm muộn', { a: tong.tre, b: tong.den, m: tong.muon }) : t('0 tới hạn') },
          ]} />
          <section className="card overflow-clip">
            <DauThe ten={t('Bảng vận hành')} dem={nguoi.length} cachTinh={cachTinh} />
            {!coSo ? <RongDau chu={t('Chi nhánh chưa có bài / việc có hạn nào trong khung này.')} nut={<NutXemToanBo />} />
              : !nguoi.length && !hangChan ? (
                <RongDau chu={vai ? t('Không có việc nào của {vai} trong {khung}.', { vai, khung: nhanKhung }) : t('Không ai khớp "{q}"', { q: tim || '' })}
                  goi={vai ? t('Chọn khoảng tuần dài hơn hoặc vai khác.') : undefined}
                  nut={<>{vai && <NutXemToanBo />}<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => { setVai(null); setTim(''); setChon(''); }}>{vai ? t('Mọi vai') : t('Xoá lọc')}</button></>} />
              ) : (
                <>
                  {dienThoai && hangXep375}
                  <div className="[&_th[data-kieu=ten]]:pl-[40px] [&_tbody_td]:h-[52px] [&_thead_th]:whitespace-normal [&_thead_th]:align-bottom [&_th[data-co-nhom]]:text-[color:var(--text)]">
                    <Bang ten={t('Bảng vận hành — mỗi người một dòng')} cot={cot} hang={dong} khoa={(d) => d.khoa} oCua={oCua} theRieng={theRieng} deu khung={false}
                      xep={xep} cuoi={hangChan ?? undefined} lopHang={(d) => (d.con ? 'hang-con' : '')} />
                  </div>
                  {dienThoai && coChuaGiu && (
                    <div className="grid gap-1.5 border-t px-3 py-2.5" style={{ borderColor: 'var(--line)' }}>
                      <span className="italic text-[color:var(--text-dim)]">{t('Chưa có người giữ')}</span>
                      <div className={O3}>
                        <span className="inline-flex h-9 items-center pl-1.5"><SoBam n={cg.chuaLam} nhan={t('{n} việc chưa có người giữ', { n: cg.chuaLam })} onClick={() => moChuaGiu('chua')} /></span>
                        <span className="inline-flex h-9 items-center pl-1.5"><SoBam n={cg.quaHan} do nhan={t('{n} việc quá hạn chưa có người giữ', { n: cg.quaHan })} onClick={() => moChuaGiu('qh')} /></span>
                        <span className="inline-flex h-9 items-center pl-1.5">{GACH}</span>
                      </div>
                      {dongNhom375(cg.nhom, (k) => moChuaGiu('chua', k), t('Chưa có người giữ'))}
                    </div>
                  )}
                </>
              )}
          </section>
        </>
      )}
    </div>
  );
}

/**
 * PANEL VIỆC (mockup v40-a A3 / A4 / ma2, nền v32): một người — tab Chưa xong · Quá hạn · Làm muộn · Đã xong (mở sẵn tab của ô), ô Nhóm chọn sẵn nhóm của ô; cả phạm vi /
 * Chưa có người giữ — "Chưa xong" hoặc "Quá hạn", nhóm theo người (nhiều việc trước), cuối "Chưa có người giữ". Mỗi dòng: Việc › (đổi trang tới việc) ·
 * Học viên · lớp · Hạn · Trạng thái (Làm muộn / Đã xong: Xong · Làm muộn). Nạp MỘT lần khi mở; đổi tab / nhóm không gọi lại.
 */
function PanelVanHanh({ q, mo, nhomCa, gv, nhanKhung, cnTen, khoang, onDong }: { q: URLSearchParams; mo: MoPanel; nhomCa: NhomCa[]; gv: ReadonlySet<number>; nhanKhung: string; cnTen: string | null; khoang: KhoangNgay; onDong: () => void }) {
  const dienThoai = useDienThoai();
  const ca = mo.nguoi == null;
  const motNguoi = !ca && mo.nguoi !== 0;
  const nguon = `/phan-tich/van-hanh/viec?${q}`;
  /* K7-21: cả phạm vi KHÔNG nạp mọi dòng một lần — mỗi nhóm (người) nạp `&nguoi=` khi mở (`NhomCaVh`). */
  const { data, loading, error, reload } = useApi<{ rows: ViecVh[] }>(ca ? null : `${nguon}&nguoi=${mo.nguoi}`, [nguon, ca, mo.nguoi]);
  const [tab, setTab] = useState<TabVh>(mo.tab);
  const [nhomLoc, setNhomLoc] = useState<NhomViec | null>(mo.nhom);
  const locDong = (ds: readonly ViecVh[]) => ds.filter((r) => (!mo.vai || r.vai === mo.vai) && (!nhomLoc || r.nhom === nhomLoc));
  const rows = locDong(data?.rows ?? []);
  const soCa = (x: NhomCa) => { const c = nhomLoc ? x.s.nhom[nhomLoc] : null; return tab === 'qh' ? (c ? c.quaHan : x.s.quaHan) : (c ? c.chua : x.s.chuaLam); };
  const dsCa = !ca ? [] : nhomCa.map((x) => ({ x, n: soCa(x) })).filter((y) => y.n > 0)
    .sort((a, b) => Number(a.x.id === 0) - Number(b.x.id === 0) || b.n - a.n || soTenViet(a.x.ten, b.x.ten));
  const [moCa, setMoCa] = useState<ReadonlySet<number>>(() => new Set(dsCa.slice(0, 1).map((y) => y.x.id)));   // mở sẵn nhóm đầu
  const doiMoCa = (id: number) => setMoCa((cu) => { const n = new Set(cu); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const theoTab = (k: TabVh) => rows.filter((r) => theoTabMot(k, r));
  const ds = theoTab(tab);
  /* Nhóm: một người → theo vai (thứ tự cột vai); cả phạm vi → theo người (nhiều việc trước), cuối Chưa có người giữ. */
  const nhom = new Map<string, ViecVh[]>();
  for (const r of ds) { const k = ca ? (r.nguoiTen ?? '') : (r.vai ?? ''); (nhom.get(k) ?? nhom.set(k, []).get(k)!).push(r); }
  const thuTu = [...nhom.keys()].sort((a, b) => (ca ? Number(a === '') - Number(b === '') || nhom.get(b)!.length - nhom.get(a)!.length : VAI_VH.indexOf(a as VaiVh) - VAI_VH.indexOf(b as VaiVh)));
  const phang = thuTu.flatMap((k) => nhom.get(k)!.map((r, i) => ({ r, dau: i === 0 ? k : null })));
  const tenNhom = (k: string) => (k ? k : t('Chưa có người giữ'));
  const nhanNhom = (k: string) => {
    const n = nhom.get(k)!.length, idNg = nhom.get(k)![0].nguoi;
    return <>{ca && idNg && gv.has(idNg) ? <Link to={duongHoSoGv(idNg, khoang, null)} className="ten-ho-so">{k}</Link> : tenNhom(k)}<span className="so-dem ml-1.5">{n}</span></>;
  };

  const tenViec = (r: ViecVh) => (
    <Link to={r.href} className="font-semibold text-[color:var(--text)] di-trang">
      {r.ten}{r.phu && <span className="ml-1 font-normal text-[color:var(--text-faint)]">· {r.phu}</span>} ›
    </Link>
  );
  const hv = (r: ViecVh) => (
    <span className="grid min-w-0 leading-tight">
      {r.hocVien ? <Link to={`/hoc-vien/${r.hocVien.id}`} className="ten-hv di-trang font-semibold text-[color:var(--text)]">{r.hocVien.ten}</Link> : <span className="text-[color:var(--text-dim)]">{t('Cả lớp')}</span>}
      {r.lop && <small className="truncate text-xs text-[color:var(--text-faint)]">{r.lop}</small>}
    </span>
  );
  /* Trạng thái việc chưa xong. N292 ② + Q1 (21/12): cột Hạn đã có ngày → ô này không "còn / quá n ngày": "Quá hạn" đỏ · "Chưa tới hạn" (vàng khi ≤ 2 ngày, cả hôm nay). */
  const tinhO = (r: ViecVh) => (r.trangThai === 'chua' ? <span className="font-semibold text-bad">{t('Quá hạn')}</span>
    : <span className={-r.treNgay <= 2 ? 'font-semibold text-[color:var(--warn)]' : 'text-[color:var(--text-dim)]'}>{t('Chưa tới hạn')}</span>);
  const treO = (r: ViecVh) => (r.trangThai === 'dung' ? <span className="font-semibold text-ok">{t('Đúng hạn')}</span>
    : <span className="tabular-nums">{chuTre(r.treNgay)}</span>);
  const viecMo = tab === 'chua' || tab === 'qh';
  const cot: CotSo[] = viecMo
    ? [{ key: 'viec', nhan: t('Việc'), rong: 230 }, { key: 'hv', nhan: t('Học viên · lớp'), can: 'trai', rong: 190 }, { key: 'han', nhan: t('Hạn'), can: 'trai', rong: 90 }, { key: 'tinh', nhan: t('Trạng thái'), can: 'phai' }]
    : [{ key: 'viec', nhan: t('Việc'), rong: 230 }, { key: 'hv', nhan: t('Học viên · lớp'), can: 'trai', rong: 170 }, { key: 'han', nhan: t('Hạn'), can: 'trai', rong: 76 },
      { key: 'xong', nhan: t('Xong'), can: 'trai' }, { key: 'tre', nhan: t('Làm muộn'), can: 'phai', rong: 84 }];
  const o = ({ r }: { r: ViecVh }, c: CotSo): ReactNode => (c.key === 'viec' ? <span className="grid leading-tight">{tenViec(r)}{(ca || motNguoi) && r.vai && <small className="text-xs text-[color:var(--text-faint)]">{r.vai}</small>}</span>
    : c.key === 'hv' ? hv(r) : c.key === 'han' ? <span className="tabular-nums text-[color:var(--text-dim)]">{dm(r.han)}</span>
    : c.key === 'tinh' ? tinhO(r)
    : c.key === 'xong' ? <span className="tabular-nums text-[color:var(--text-dim)]">{dm(r.xongLuc)}</span>
    : treO(r));

  const dongDt = (r: ViecVh, vien: boolean) => (
    <div key={r.khoa} className={`grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 px-4 py-2.5 text-[14px] ${vien ? 'border-t' : ''}`} style={{ borderColor: 'var(--line)' }}>
      {tenViec(r)}<span className="self-center whitespace-nowrap text-[13px]">{viecMo ? tinhO(r) : treO(r)}</span>
      <span className="col-span-2 text-[13px] text-[color:var(--text)]">{r.hocVien ? <Link to={`/hoc-vien/${r.hocVien.id}`} className="ten-hv di-trang">{r.hocVien.ten}</Link> : t('Cả lớp')}{r.lop ? ` · ${r.lop}` : ''}</span>
      <span className="col-span-2 text-xs tabular-nums text-[color:var(--text-faint)]">{r.vai ? `${r.vai} · ` : ''}{t('hạn {ngay}', { ngay: dm(r.han) })}{viecMo ? '' : <> · {t('xong {ngay}', { ngay: dm(r.xongLuc) })}</>}</span>
    </div>
  );
  /* K7-21: một nhóm của panel cả phạm vi — tên (GV: link hồ sơ) · số của bảng; mở thì nạp việc của người đó, lọc đúng tab / vai / nhóm. */
  const nhomCaNode = ({ x, n }: { x: NhomCa; n: number }) => {
    const ten = x.id && gv.has(x.id) ? <Link to={duongHoSoGv(x.id, khoang, null)} className="ten-ho-so">{x.ten}</Link> : <span>{x.ten}</span>;
    return <NhomCaVh key={x.id} nguon={`${nguon}&nguoi=${x.id}`} ten={x.ten} tenNode={ten} n={n} mo={moCa.has(x.id)} onMo={() => doiMoCa(x.id)} dienThoai={dienThoai}
      soCot={cot.length} loc={(ds) => locDong(ds).filter((r) => theoTabMot(tab, r))} rongChu={rongChu}
      dongBang={(r, vien) => <HangSo key={r.khoa} cot={cot} h={{ r }} o={o} vien={vien} />} dongDt={dongDt} />;
  };
  const soTab = (k: TabVh) => (data ? theoTab(k).length : null);
  const nhanTab: Record<TabVh, string> = { chua: t('Chưa xong'), qh: t('Quá hạn'), tre: t('Làm muộn'), xong: t('Đã xong') };
  const tieu = ca ? `${nhanTab[tab]} · ${tab === 'qh' || tab === 'chua' ? t('gồm việc cũ') : t('trong khung')}` : mo.nguoi === 0 ? t('Chưa có người giữ') : mo.ten;
  const rongChu = tab === 'chua' ? t('Không có việc chưa xong nào.') : tab === 'qh' ? t('Không còn việc nào quá hạn.') : tab === 'tre' ? t('Không có việc làm muộn nào trong khung.') : t('Chưa có việc nào xong trong khung.');
  return (
    <KhungPanel tieuDe={tieu} rong="so720" onDong={onDong}
      dau={{
        tieu: !motNguoi || !gv.has(mo.nguoi!) ? <span className="min-w-0">{tieu}</span> : <Link to={duongHoSoGv(mo.nguoi!, khoang, null)} className="ten-ho-so min-w-0">{mo.ten}</Link>,
        dong2: !motNguoi
          ? [ca ? t('{n} việc, bài · {g} người', { n: dsCa.reduce((a, y) => a + y.n, 0), g: dsCa.filter((y) => y.x.id !== 0).length })
            : data ? t('{n} việc, bài · {g} người', { n: ds.length, g: [...nhom.keys()].filter(Boolean).length }) : null, cnTen, ca ? t('người nhiều việc nhất trước') : null]
          : [mo.vaiNhan ?? mo.vai ?? null, `${nhanKhung}${cnTen ? ` · ${cnTen}` : ''}`],
      }}
      tabs={!motNguoi ? undefined : (
        <HangTab<TabVh> gon375 ariaLabel={t('Việc của {ten}', { ten: mo.ten })} panelId="pt-vh-viec" value={tab} onChange={setTab}
          tabs={[{ key: 'chua', label: nhanTab.chua, so: soTab('chua') },
            { key: 'qh', label: nhanTab.qh, badge: soTab('qh') ? { so: soTab('qh')!, n: soTab('qh')!, quaHan: soTab('qh')!, ganHan: 0 } : null, so: soTab('qh') ? null : soTab('qh') },
            { key: 'tre', label: nhanTab.tre, so: soTab('tre') }, { key: 'xong', label: nhanTab.xong, so: soTab('xong') }]} />
      )}
      vungTab={!motNguoi ? undefined : { id: 'pt-vh-viec', nhan: nhanTab[tab] }}>
      {/* Ô Nhóm (mockup `.pn-loc`): chọn sẵn nhóm của ô bấm, "Mọi nhóm" bỏ lọc — lọc trên dữ liệu đã nạp. */}
      <div className="flex items-center gap-2 border-b px-4 py-2 text-[13px] text-[color:var(--text-dim)] sm:px-5" style={{ borderColor: 'var(--line)' }}>
        <span>{t('Nhóm')}</span>
        <OChon className="w-[200px] max-sm:min-h-11 max-sm:flex-1" aria-label={t('Nhóm')} dangLoc={!!nhomLoc} value={nhomLoc ?? ''} onChange={(e) => setNhomLoc((e.target.value || null) as NhomViec | null)}>
          <option value="">{t('Mọi nhóm')}</option>
          {NHOM_VIEC.map((k) => <option key={k} value={k}>{NHOM_VIEC_LABEL[k]}</option>)}
        </OChon>
      </div>
      {ca ? (!dsCa.length ? <p className="m-0 px-4 py-4 text-sm text-[color:var(--text-dim)] sm:px-5">{rongChu}</p>
        : dienThoai ? <ul className="m-0 list-none p-0">{dsCa.map(nhomCaNode)}</ul>
        : <BangSoPanel ten={tieu} cot={cot} hang={[]} khoa={() => 0} o={() => null} than={dsCa.map(nhomCaNode)} />)
        : error ? <div className="px-4 pt-3 sm:px-5"><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></div>
        : loading || !data ? <div className="px-4 pt-3 sm:px-5"><Skeleton rows={6} /></div>
        : !phang.length ? <p className="m-0 px-4 py-4 text-sm text-[color:var(--text-dim)] sm:px-5">{rongChu}</p>
        : dienThoai ? (
          <ul className="m-0 list-none p-0">
            {phang.map(({ r, dau }) => (
              <li key={r.khoa}>
                {dau != null && <div className="px-4 py-2 text-[13px] font-semibold" style={{ background: 'var(--surface-2)' }}>{nhanNhom(dau)}</div>}
                {dongDt(r, dau == null)}
              </li>
            ))}
          </ul>
        ) : <BangSoPanel ten={tieu} cot={cot} hang={phang} khoa={(x) => x.r.khoa} o={o} nhom={(x) => (x.dau != null ? nhanNhom(x.dau) : null)} />}
    </KhungPanel>
  );
}

/** Một dòng thuộc tab nào của panel việc (Chưa làm gồm chưa tới hạn; Trễ / Đã xong chỉ việc hạn trong khung). */
const theoTabMot = (k: TabVh, r: ViecVh) => (k === 'chua' ? r.trangThai === 'chua' || r.trangThai === 'toi' : k === 'qh' ? r.trangThai === 'chua'
  : r.trongKhung && (k === 'tre' ? r.trangThai === 'muon' : r.trangThai === 'dung' || r.trangThai === 'muon'));

/** K7-21: nhóm (người) của panel cả phạm vi — đầu nhóm luôn hiện (số của bảng), mở thì nạp `&nguoi=`; đóng thì không giữ yêu cầu nào. */
function NhomCaVh({ nguon, ten, tenNode, n, mo, onMo, dienThoai, soCot, loc, rongChu, dongBang, dongDt }: {
  nguon: string; ten: string; tenNode: ReactNode; n: number; mo: boolean; onMo: () => void; dienThoai: boolean; soCot: number;
  loc: (ds: readonly ViecVh[]) => ViecVh[]; rongChu: string; dongBang: (r: ViecVh, vien: boolean) => ReactNode; dongDt: (r: ViecVh, vien: boolean) => ReactNode;
}) {
  const { data, error, reload } = useApi<{ rows: ViecVh[] }>(mo ? nguon : null, [nguon, mo]);
  const rows = data ? loc(data.rows) : [];
  const dau = <span className="flex min-w-0 items-center gap-2"><MuiTenMo mo={mo} onMo={onMo} nhan={ten} />{tenNode}<span className="tabular-nums font-normal text-[color:var(--text-dim)]">{n}</span></span>;
  const cho = !mo ? null : error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
    : !data ? <Skeleton rows={Math.min(n, 3)} /> : !rows.length ? <p className="m-0 text-sm text-[color:var(--text-dim)]">{rongChu}</p> : null;
  if (dienThoai) return (
    <li>
      <div className="cursor-pointer px-4 py-2 text-[13px] font-semibold" style={{ background: 'var(--surface-2)' }} onClick={(e) => boQuaNutCon(e, onMo)}>{dau}</div>
      {cho ? <div className="px-4 py-2">{cho}</div> : mo && rows.map((r, i) => dongDt(r, i > 0))}
    </li>
  );
  return (
    <tbody>
      <tr className="cursor-pointer" onClick={(e) => boQuaNutCon(e, onMo)}>
        <td colSpan={soCot} className="h-9 pl-5 text-[13px] font-semibold text-[color:var(--text)] max-sm:pl-4" style={{ background: 'var(--surface-2)' }}>{dau}</td>
      </tr>
      {cho ? <tr><td colSpan={soCot} className="px-5 py-2">{cho}</td></tr> : mo && rows.map((r, i) => dongBang(r, i > 0))}
    </tbody>
  );
}
