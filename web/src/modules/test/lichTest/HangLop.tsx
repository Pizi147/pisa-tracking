import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { HangCon, HangNhom } from '../../../ui/HangNhom.tsx';
import { Nhan } from '../../../ui/Nhan.tsx';
import { Han } from '../../../ui/Han.tsx';
import { IconDat } from '../../../ui/BieuTuong.tsx';
import { CHAM_CHEO, chuConLai, duongDotTest, tenMonNgan, type NguCanhDs } from '@shared/domain/index.ts';
import { khoaHang, type LichTest, type LopLichTest } from './kieu.ts';
import { LuoiNhung } from './LuoiNhung.tsx';
import { Skeleton } from '../../../ui/ui.tsx';
import { dich, dichTenBai, t } from '@shared/i18n/index.ts';


/** Cột "Còn lại" (40a-1; luật `chuConLai`): ô lưu hỏng đỏ thắng hết — số của máy chủ tính trên điểm ĐÃ lưu. */
export function OConLai({ l, chuaLuu = 0 }: { l: Parameters<typeof chuConLai>[0]; chuaLuu?: number }) {
  const { muc, chu } = chuConLai(l, chuaLuu);
  if (muc === 'loi') return <Nhan tone="bad" title={t('Ô viền đỏ chưa lưu được — bấm Lưu lại ở ô đó.')}>{chu}</Nhan>;
  return <span className="lt-con" data-muc={muc}>{muc === 'xong' && <IconDat size={14} />}{chu}</span>;
}

/**
 * "Đinh Thu Hằng (L R) · Phạm Thu Trang (W1 W2) · chấm chéo S" — ai còn chờ chấm (máy chủ `gvMon`, đã bỏ phần của người xem).
 * LICH-TEST-GON (chủ SP 19/11: "bỏ cột Còn chờ"): không còn cột — hiện MỘT dòng nhỏ "Còn chờ: …" BÊN TRONG phần lớp khi mở ra (`DongConCho`; điện thoại không có tooltip). Đủ tên, không cắt.
 */
export function chuConCho(gvMon: Readonly<Record<string, readonly string[]>> | undefined, ct: string | null): string {
  return Object.entries(gvMon ?? {}).map(([ten, kn]) => {
    const mon = kn.map((k) => tenMonNgan(ct, k)).join(' ');
    return dich(ten) === CHAM_CHEO ? t('chấm chéo {mon}', { mon }) : `${dich(ten)} (${mon})`;
  }).join(' · ');
}

/** Thẻ "n bài chờ duyệt dời" (⑦ A1 `.tag.doi`: vắng lần 2 chờ Quản lý duyệt dời) — nằm cạnh Tiến độ. */
export const TheChoDoi = ({ n }: { n: number }) => (n > 0 ? <span className="lt-tag-doi">{t('{n} bài chờ duyệt dời', { n })}</span> : null);

/** Tiến độ "38 / 65 bài" + vạch bên dưới (khung v75 `.c3-tien`). */
export const TienDo = ({ l }: { l: Pick<LopLichTest, 'tong' | 'daCham'> }) => (
  <span className="lt-td" title={t('Đã chấm {daCham} trong {tong} bài', { daCham: l.daCham, tong: l.tong })}>
    {l.daCham}/{l.tong} {t('bài')}<i aria-hidden style={{ '--p': `${l.tong ? Math.round((100 * l.daCham) / l.tong) : 0}%` } as CSSProperties} />
  </span>
);

/** CỘT CHUNG của hàng lớp và hàng Quá hạn chấm, để thẳng hàng: Lớp · Đợt · Hạn chấm · Tiến độ · Còn lại (tỉ lệ theo khung v75, cột cuối sát phải). */
export const COT_LICH_TEST = ['22%', '23%', '13%', '26%', '16%'] as const;
export const ColLichTest = () => <colgroup>{COT_LICH_TEST.map((w) => <col key={w} style={{ width: w }} />)}</colgroup>;
export const DauCotLichTest = () => (
  <thead>
    <tr className="lt-cot">
      <th>{t('Lớp')}</th><th>{t('Đợt')}</th><th>{t('Hạn chấm')}</th><th>{t('Tiến độ')}</th><th>{t('Còn lại')}</th>
    </tr>
  </thead>
);

type LuotHang = { dot: string; soHv: number; ids?: number[]; kind?: string | null };
/** "MT3 · 10 HV | MT1 · 3 HV": MỖI đợt là một link mở phiếu của HV đầu tiên trong đợt (`duongDotTest`), kèm danh sách HV cho "‹ n/N ›"; `kind` / `classId` để lớp thường mở đúng trang bài. */
export const ODot = ({ luot, classId, lop, kind }: { luot: readonly LuotHang[]; classId: number; lop: string; kind?: string | null }) => (
  <span className="lt-dot">
    {luot.map((x) => {
      const ten = dichTenBai(x.dot);
      return (
        <span key={x.dot}>
          {x.ids?.length ? <Link to={duongDotTest({ id: x.ids[0], kind: (x.kind ?? kind ?? '').split(':')[0] || null, classId })} state={{ ds: { loai: 'luot', ids: x.ids, nhan: lop } satisfies NguCanhDs }} className="lt-ma-dot" title={t('Mở {dot}', { dot: ten })}>{ten}</Link> : ten}
          {' · '}{t('{n} HV', { n: x.soHv })}
        </span>
      );
    })}
  </span>
);

/**
 * GIAM-COMPUTE C1 (chủ SP 21/11 "Làm C1"): lưới hàng lớp đang mở chỉ gắn (gọi `/classes/:id/cham`) khi tới gần khung nhìn — lề một màn trên / dưới. "Mở tất cả lớp"
 * trước bắn mọi lưới song song (mỗi request một máy Netlify → khởi động lạnh). Đã gắn thì giữ (cuộn đi không mất dữ liệu / ô đang gõ); `ngay` (hàng mở tay / theo
 * đường dẫn — con trỏ vào ô trống) gắn liền. Trang cuộn trong `<main id="noi-dung">` nên lấy nó làm gốc (lề tính theo gốc). Khung chờ = khung chờ của `LuoiNhung`.
 */
function KhiToiGan({ ngay, children }: { ngay: boolean; children: ReactNode }) {
  const [gan, setGan] = useState(ngay);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (gan) return undefined;
    const el = ref.current;
    if (ngay || !el || typeof IntersectionObserver === 'undefined') { setGan(true); return undefined; }
    const o = new IntersectionObserver((ds) => { if (ds.some((d) => d.isIntersecting)) setGan(true); },
      { root: el.closest('#noi-dung'), rootMargin: '100% 0px' });
    o.observe(el);
    return () => o.disconnect();
  }, [gan, ngay]);
  return gan ? <>{children}</> : <div ref={ref} className="py-1"><Skeleton rows={4} /></div>;
}

/**
 * HÀNG LỚP của trang Test (40a-1, N494; khung v75 `.c3-lop`): Lớp (link hồ sơ) · Đợt (mỗi đợt một link) · Hạn chấm (tô theo luật hạn, lớp xong thì trống) · Tiến độ
 * (kèm thẻ "n bài chờ duyệt dời") · Còn lại. Hàng lớp nền cha; mở ra là lưới chấm tại chỗ, nền con. < 1024 px: mỗi lớp ba dòng trong một ô.
 */
export function HangLop({ lop, keTiep, moCua, onMo, onLopTiep, coChiNhanh, gon, urlClassId, urlKn, conTro, onDaLuu, chuaLuu, baoChuaLuu, sEx, sang }: {
  lop: LopLichTest[];
  /** Mọi hàng lớp trên trang (cả mục khác) — nơi tìm "Lớp tiếp". */
  keTiep: LopLichTest[];
  moCua: (l: LopLichTest) => boolean;
  onMo: (l: LopLichTest) => void;
  /** R1-LUU-TIEP: hết bài của người xem ở lớp đang chấm → "Lớp tiếp: {mã} ›" mở lớp kế trong tuần còn bài của người xem. */
  onLopTiep: (cu: LopLichTest, ke: LopLichTest) => void;
  coChiNhanh: boolean;
  /** < 1024 px: thẻ lớp (⑦ A6). */
  gon: boolean;
  urlClassId: number | null; urlKn: string | null;
  /** Hàng được đặt con trỏ khi mở (mở bằng tay, hoặc lớp trên đường dẫn) — hàng tự mở thì không, trang khỏi nhảy. Khoá `khoaHang`. */
  conTro: ReadonlySet<string>;
  onDaLuu: () => void;
  /** Số ô lưu hỏng theo hàng (`khoaHang`); hàng còn ô hỏng mà bị thu thì lưới vẫn giữ (ẩn) để không mất giá trị đã gõ. */
  chuaLuu: Readonly<Record<string, number>>;
  baoChuaLuu: (khoa: string, n: number) => void;
  /** SV-S-EXPERT: lượt S Ex của tuần — cột S Ex trong lưới FT. */
  sEx: LichTest['sEx'];
  /** 40a-1: hàng vừa vào từ đường dẫn (khoá `khoaHang`) — sáng một nhịp. */
  sang: string | null;
}) {
  const soCot = gon ? 1 : COT_LICH_TEST.length;
  /* Lớp kế (sau lớp này, vòng lên) còn bài của người xem. */
  const onHet = (l: LopLichTest) => () => {
    const i = keTiep.indexOf(l);
    const ke = [...keTiep.slice(i + 1), ...keTiep.slice(0, i)].find((x) => khoaHang(x) !== khoaHang(l) && (x.phan ? x.conBaiCuaToi : x.conBai) > 0);
    return ke ? { nhan: t('Lớp tiếp: {lop} ›', { lop: ke.classCode }), onClick: () => onLopTiep(l, ke) } : null;
  };

  return (
    <table className="lt-bang lt-tach w-full text-sm bang-dinh" style={{ tableLayout: 'fixed' }}>
      {gon ? <colgroup><col /></colgroup> : <ColLichTest />}
      {!gon && <DauCotLichTest />}
      {lop.map((l) => {
        const k = khoaHang(l);
        const mo = moCua(l);
        /* Việc xong không nơi nào còn báo hạn: hạn chỉ khi còn bài (người có phân công: bài của mình). */
        const con = l.phan ? l.conBaiCuaToi : l.conBai;
        const han = con > 0 ? <Han loai="nhap-diem" han={l.han} trongBang={!gon} /> : null;
        const conCho = l.phan ? '' : chuConCho(l.gvMon, l.chuongTrinh);
        const maLop = (
          <span className="block min-w-0 flex-1">
            <Link to={`/hoc-vien/lop/${l.classId}`} className="lt-ma" title={t('Hồ sơ lớp {classCode}', { classCode: l.classCode })}>{l.classCode}</Link>
            {coChiNhanh && <small className="ml-2 whitespace-nowrap text-xs font-normal text-dim">{l.branchName}</small>}
          </span>
        );
        return (
          <tbody key={k} data-lt={k} className={sang === k ? 'lt-sang' : undefined}>
            <HangNhom mo={mo} onMo={() => onMo(l)} nhan={t('lớp {classCode}', { classCode: l.classCode })} className={`lt-hang ${mo ? 'dang-mo' : ''}`}
              tieuDe={gon ? (
                <span className="lt-the">
                  <span className="h1">{maLop}<OConLai l={l} chuaLuu={chuaLuu[k]} /></span>
                  <ODot luot={l.luot} classId={l.classId} lop={l.classCode} kind={l.kind} />
                  <span className="h3">{han}<TienDo l={l} /><TheChoDoi n={l.choDuyetDoi} /></span>
                </span>
              ) : maLop}>
              {!gon && (
                <>
                  <td><ODot luot={l.luot} classId={l.classId} lop={l.classCode} kind={l.kind} /></td>
                  <td>{han}</td>
                  <td><span className="lt-td-cell"><TienDo l={l} /><TheChoDoi n={l.choDuyetDoi} /></span></td>
                  <td><OConLai l={l} chuaLuu={chuaLuu[k]} /></td>
                </>
              )}
            </HangNhom>
            {(mo || (chuaLuu[k] ?? 0) > 0) && (
              <HangCon className={mo ? '' : 'hidden'}>
                <td colSpan={soCot} className="lt-luoi !p-0">
                  <KhiToiGan ngay={conTro.has(k)}>
                    <LuoiNhung classId={l.classId} periodId={l.mode === 'ielts_band' ? l.periodId : null} kind={l.kind}
                      tuanDangXem={l.weekStart} kn={l.classId === urlClassId ? urlKn : null} hrefDayDu={l.hrefDayDu} conCho={conCho}
                      datConTro={conTro.has(k)} onDaLuu={onDaLuu} coLinkRieng sEx={l.mode === 'ielts_band' ? sEx.filter((x) => x.classId === l.classId) : undefined}
                      onSoOChuaLuu={(n) => baoChuaLuu(k, n)} onHet={onHet(l)} luotChinh={l.luot[0]?.dot ?? null} />
                  </KhiToiGan>
                </td>
              </HangCon>
            )}
          </tbody>
        );
      })}
    </table>
  );
}
