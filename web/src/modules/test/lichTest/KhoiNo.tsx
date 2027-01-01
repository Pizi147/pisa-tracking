import { Fragment, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { NhomDau } from './NhomDau.tsx';
import { Han } from '../../../ui/Han.tsx';
import { HangCon, HangNhom } from '../../../ui/HangNhom.tsx';
import { CHAM_CHEO } from '@shared/domain/index.ts';
import type { DongMo, DongNoLop, LichTest } from './kieu.ts';
import { LuoiNhung } from './LuoiNhung.tsx';
import { useManHinh } from '../../../ui/TheDong.tsx';
import { COT_LICH_TEST, ColLichTest, DauCotLichTest, ODot, OConLai, TienDo, chuConCho } from './HangLop.tsx';
import { dichTenBai, t } from '@shared/i18n/index.ts';

/** OV-11e (TE-7): số bài của người xem — người có phân công chỉ đếm phần của mình (dải số, badge khối, cột Còn cùng số). */
const conCua = (d: DongNoLop) => (d.phan ? d.phan.toi?.con ?? 0 : d.conBai);

/**
 * KHỐI 1 "TEST QUÁ HẠN CHẤM" (PR-LT3 T16–T17) — bài thi đã quá hạn chấm, theo HÔM NAY (đổi tuần xem không đổi khối này).
 *
 * LT-GON (chủ SP 05/11: "đừng phân ra MT mấy MT mấy — HV cùng một lớp thì một hàng rồi bấm vào hiện lên"): MỘT HÀNG MỘT LỚP (`gopNoTheoLop` gộp mọi
 * đợt / MT / kỹ năng / bài của lớp): mã lớp · đợt · hạn cũ nhất · còn lại. Bấm hàng → lưới ngay
 * DƯỚI HÀNG, chỉ các bài quá hạn của lớp (mọi MT trong MỘT lưới; "MT3 · W1 SEP" là chữ phụ dưới tên em — `luotDuoiTen`). Lớp thường có hai bài
 * quá hạn → mỗi bài một lưới, tên bài nhỏ ở trên.
 *
 * Q14: hàng đang mở mà máy chủ không còn trả (vừa chấm hết) vẫn giữ trên màn, ghi "Đã chấm ✓", tới khi người dùng thu — hàng biến mất giữa lúc gõ
 * là mất ô đang nhập. `dongMo` là bản sao hàng đó, do `LichTestTab` giữ.
 */
export function KhoiNo({ no, mo, onMo, dongMo, onMoDong, hep, onDaLuu, knUrl, chuaLuu, baoChuaLuu, sang, sEx = [] }: {
  no: DongNoLop[]; mo: boolean; onMo: () => void;
  dongMo: DongMo | null;
  onMoDong: (d: DongNoLop | null, viTri: number) => void;
  hep: boolean; homNay: string; onDaLuu: () => void; knUrl: string | null;
  /** Số ô lưu hỏng theo khoá hàng (đang mở). */
  chuaLuu: Readonly<Record<string, number>>;
  baoChuaLuu: (khoa: string, n: number) => void;
  /** Hàng vừa vào từ đường dẫn (`no:{khoá}`) — sáng một nhịp. */
  sang: string | null;
  /** Lượt S Ex của tuần đang xem: mở từ hàng tuần thì lưới có cột S Ex như lưới ở đó. */
  sEx?: LichTest['sEx'];
}) {
  const soBai = no.reduce((n, d) => n + conCua(d), 0);
  /* AUDIT-1611 B2-09: "n lớp" chỉ đếm lớp có bài (của người xem) — hàng S chéo 0 bài vẫn hiện, không vào số đầu khối ("1 lớp · 0 bài" sai). */
  /* Đợt 61 (ý 48): bảng dưới có cả lớp của người khác → đầu khối nói rõ số này là phần của bạn, cùng chữ "Bạn · n bài" ở cột Còn. */
  const soLop = no.filter((d) => conCua(d) > 0).length;

  /* Hàng đang mở mà máy chủ không còn trả thì chèn lại đúng chỗ cũ. */
  const ds = useMemo(() => {
    const out = no.map((d) => ({ d, xong: false }));
    if (!dongMo || no.some((d) => d.key === dongMo.d.key)) return out;
    out.splice(Math.min(dongMo.viTri, out.length), 0, { d: dongMo.d, xong: true });
    return out;
  }, [no, dongMo]);
  const chiAttempt = useMemo(
    () => (dongMo ? new Set(dongMo.d.attemptIds) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- theo danh sách lượt, không theo đối tượng
    [dongMo?.d.attemptIds.join(',')],
  );
  /* N602 ②: mở từ hàng tuần → lưới của đúng bài đó nhận con trỏ. */
  const tuHang = dongMo?.tuHang, laLuoiTuan = (kind: string | null) => !!tuHang && (tuHang.kind?.split(':')[0] ?? null) === kind;
  const sExTuan = tuHang ? sEx.filter((x) => x.classId === tuHang.classId) : [];
  /* Lớp thường hai bài → hai lưới: cộng ô chưa lưu của mọi lưới vào MỘT khoá hàng (đóng hàng còn ô chưa lưu thì hỏi — chống mất chữ). */
  const oLoi = useRef<Record<number, number>>({});
  useEffect(() => { oLoi.current = {}; }, [dongMo?.d.key]);
  const baoLoiLuoi = (khoa: string, i: number, n: number) => {
    oLoi.current[i] = n;
    baoChuaLuu(khoa, Object.values(oLoi.current).reduce((a, b) => a + b, 0));
  };
  /* RA-UI-4 (PTA 29/10): < 1024 px dáng hai cột (lớp · số bài · hạn / người chưa chấm · nút). */
  const gon = useManHinh('(max-width: 1023px)') || hep;

  if (!ds.length) return null;
  const soCot = gon ? 1 : COT_LICH_TEST.length;

  return (
    <div id="lich-test-no">
      <NhomDau id="lich-test-no-than" qua={soBai > 0} mo={mo} onMo={onMo} tieuDe={t('Quá hạn chấm')} phu={[...(no.some((d) => d.phan) ? [t('Bạn')] : []), t('{n} lớp', { n: soLop }), ...(soBai ? [t('còn {n} bài', { n: soBai })] : [])].join(' · ')}>
        {/* Cùng bộ cột với hàng lớp — các mục thẳng cột. Bấm cả hàng (hoặc mũi) mở lưới ngay dưới hàng. */}
        <table className="lt-bang lt-tach w-full text-sm bang-dinh" style={{ tableLayout: 'fixed' }}>
          {gon ? <colgroup><col /></colgroup> : <ColLichTest />}
          {!gon && <DauCotLichTest />}
          {ds.map(({ d, xong }, i) => {
            const dangMo = dongMo?.d.key === d.key;
            const khoa = `no:${d.key}`;
            const conCho = chuConCho(d.gvMon, d.chuongTrinh);   /* ai còn chờ — dòng nhỏ trong phần lớp đã mở */
            /* Chỉ còn Speaking chưa ai nhận thì không ghi "GV khác". */
            const phan = d.phan && { khac: { chamCheo: d.gvNo.every((x) => x === CHAM_CHEO) } };
            const con = <OConLai l={xong ? { conBai: 0, conBaiCuaToi: 0, phan: null } : { conBai: d.conBai, conBaiCuaToi: conCua(d), phan }} chuaLuu={chuaLuu[khoa]} />;
            const han = xong ? null : <Han loai="nhap-diem" han={d.han} trongBang={!gon} mo={!conCua(d)} />;   /* Đợt 83a: hết phần mình thì bài còn lại là của người khác, không tô màu */
            const tienDo = <TienDo l={xong ? { tong: d.tong, daCham: d.tong } : d} />;
            const dot = <ODot luot={d.luot} classId={d.classId} lop={d.classCode} kind={d.kind} />;
            const maLop = (
              <span className="block min-w-0 flex-1">
                <Link to={`/hoc-vien/lop/${d.classId}`} className="lt-ma" title={t('Hồ sơ lớp {classCode}', { classCode: d.classCode })}>{d.classCode}</Link>
              </span>
            );
            return (
              <tbody key={d.key} data-lt={khoa} className={sang === khoa ? 'lt-sang' : undefined}>
                <HangNhom mo={dangMo} onMo={() => onMoDong(dangMo ? null : d, i)} nhan={t('lớp {classCode}', { classCode: d.classCode })} className={`lt-hang ${dangMo ? 'dang-mo' : ''}`}
                  tieuDe={gon ? <span className="lt-the"><span className="h1">{maLop}{con}</span>{dot}<span className="h3">{han}{tienDo}</span></span> : maLop}>
                  {!gon && <><td>{dot}</td><td>{han}</td><td>{tienDo}</td><td>{con}</td></>}
                </HangNhom>
                {dangMo && (
                  <HangCon>
                    <td colSpan={soCot} className="lt-luoi !p-0">
                      {d.luoi.map((l, j) => (
                        <Fragment key={l.kind ?? 'ft'}>
                          {d.luoi.length > 1 && <div className="px-4 pt-2 text-[13px] font-medium text-dim">{dichTenBai(l.nhan)}</div>}
                          <LuoiNhung classId={d.classId} periodId={null} kind={l.kind} tuanDangXem={null} chiAttempt={chiAttempt}
                            kn={knUrl ?? (tuHang ? null : d.kyNang[0]) ?? null} hrefDayDu={d.hrefDayDu} datConTro={dongMo!.conTro && (tuHang ? laLuoiTuan(l.kind) : j === 0)}
                            themTuan={laLuoiTuan(l.kind) ? tuHang!.weekStart : null} lanCuon={dongMo!.lan} sEx={sExTuan.length && l.kind === null ? sExTuan : undefined} coLinkRieng luotDuoiTen luotChinh={d.luot[0]?.dot ?? null} conCho={j === 0 ? conCho : ''}
                            onDaLuu={onDaLuu} onSoOChuaLuu={(n) => baoLoiLuoi(khoa, j, n)} />
                        </Fragment>
                      ))}
                    </td>
                  </HangCon>
                )}
              </tbody>
            );
          })}
        </table>
      </NhomDau>
    </div>
  );
}
