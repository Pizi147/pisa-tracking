import { useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Bang } from '../../ui/Bang.tsx';
import { Han } from '../../ui/Han.tsx';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';
import { CHU_CHUYEN_LOP, coDoiNgay, duongHoSoHocVien, mondayOfDate, mucHan, mucTienDo, ngay, ngayNgan, nutBanGiao, shortDate, tenGon, thuNgay, tuanLich, type DaiHocVien, type DaiLop, type DinhNghiaCot } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/**
 * CÁC DẢI CHUYỂN LỚP / BÀN GIAO (PR-CT, mockup 20 — A · E · H). Mỗi dải MỘT dòng chữ + tối đa MỘT nút chính; chữ tuần là mã tuần (`W2 OCT`), ngày chỉ ở hạn cụ thể
 * và nhật ký. Nút hiện theo QUYỀN do máy chủ trả (`viewer`, `nut`) — web không tự đoán vai. Dải đỏ = đã vào tuần kết thúc mà còn em chưa có lệnh (token `late`).
 */
function Dai({ nhan, do: doHan, children, nut }: { nhan: string; do?: boolean; children: ReactNode; nut?: ReactNode }) {
  return (
    <div role="status" className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-khung border py-2 pl-4 pr-3 text-sm ${
      doHan ? 'border-late-line bg-late-bg' : ''}`} style={doHan ? undefined : { borderColor: 'var(--line)', background: 'var(--surface)' }}>
      {/* PR-18 (K9-04): nhãn dài ("Bàn giao R, W2 cho <GV>, <GV>…") ở 375 được co + xuống dòng — trước `shrink-0` đẩy dải tràn 41 px. */}
      <span className={`min-w-0 break-words font-bold sm:shrink-0 ${doHan ? 'text-late' : 'text-slate-100'}`}>{nhan}</span>
      {/* Dưới sm (375 px): chữ một dòng riêng, nút xuống dưới — không ép ba cột dồn chữ (PR-S5F-a, mockup 20). */}
      <span className="min-w-0 basis-full text-slate-300 sm:basis-0 sm:flex-1">{children}</span>
      {nut && <span className="flex min-w-0 flex-wrap items-center gap-1.5 max-sm:basis-full sm:shrink-0">{nut}</span>}
    </div>
  );
}

/** N590: "5/12 HV", xanh khi đủ, đỏ khi qua hạn mà chưa đủ; không có hạn thì chỉ xanh khi đủ. */
const mauTd = (a: number, b: number, h: string, han?: string | null) => lopMuc(mucTienDo(a, b, !!han && !!h && mucHan(han, h) === 'qua'));
const SoHv = ({ a, b, h, han }: { a: number; b: number; h: string; han?: string | null }) => <b className={`tabular-nums ${mauTd(a, b, h, han) || 'text-slate-100'}`}>{t('{a}/{b} HV', { a, b })}</b>;

/** Mở panel Bàn giao ở hồ sơ lớp. `lop` = lớp nguồn (mặc định lớp đang xem) · `mon` = bảng GVBM của môn đó · `lenhId` = chọn sẵn HV · `viet` = lớp nguồn khác, mở để viết. */
export type MoBanGiao = { lop?: number; mon?: string; sap?: boolean; lenhId?: number; viet?: boolean };

/** Hồ sơ lớp, dải ngay dưới đầu trang: A (nguồn — Kết thúc khoá / Bàn giao) và H (đích — Sắp nhận). */
export function DaiLopChuyen({ dai, homNay, onChuyenTiep, onBanGiao, onBanGiaoGv }: {
  dai: DaiLop | null; homNay: string | null;
  onChuyenTiep: () => void;
  /** Mở panel Bàn giao: `lop` = lớp NGUỒN (mặc định lớp đang xem), `mon` = mở bảng GVBM của môn đó. */
  onBanGiao: (o: MoBanGiao) => void;
  /** PR-B: mở panel bàn giao khi đổi GV. */
  onBanGiaoGv?: (id: number) => void;
}) {
  if (!dai) return null;
  const lt = dai.loTrinh;
  const v = dai.viewer;
  const h = homNay ?? '';
  return (
    /* RA-UI-8: không dải nào → ẩn hẳn (khối rỗng vẫn ăn một khoảng cách của đầu trang). */
    <div className="space-y-2 empty:hidden">
      {dai.chuaChuyenDuoc && (
        <Dai nhan={t('Chưa chuyển được')} do
          nut={<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={onChuyenTiep}>{t('Cuối khoá ›')}</button>}>
          <b className="tabular-nums text-slate-100">{t('{n} HV', { n: dai.chuaChuyenDuoc.n })}</b> · {dich(dai.chuaChuyenDuoc.loi.replace(/\.$/, ''))} · {t('chọn tuần hoặc lớp chuyển đến mới, hoặc huỷ quyết định')}
        </Dai>
      )}
      {lt && (
        /* HL-5 · CA2-6: hạn chốt bằng `<Han>` (quá hạn có chữ, không chỉ màu) như dải Bàn giao. */
        <Dai nhan={t('Chốt lộ trình')} do={lt.do}
          nut={<button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" onClick={onChuyenTiep}>{t('Cuối khoá ›')}</button>}>
          <SoHv a={lt.daChot} b={lt.tong} h={h} han={lt.hanChot} /> {t('đã chốt')}{lt.hanChot && <> · <Han loai="viec-van-hanh" han={lt.hanChot} /></>}
        </Dai>
      )}
      {/* Đợt 42b: HV của dải đã nằm ở Sắp chuyển (trên bảng) hoặc có nhãn Mới vào thì dải không lặp lại (`gop`). */}
      {dai.banGiao && !dai.gop.banGiao && (v.laGvcn || v.xacNhanDuoc) && (
        <Dai nhan={t('Bàn giao')} nut={<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({})}>{t('Mở phiếu')}</button>}>
          <SoHv a={dai.banGiao.daXacNhan} b={dai.banGiao.tong} h={h} han={dai.banGiao.hanGvcn} /> {t('đã xác nhận')}{dai.banGiao.hanGvcn && <> · <Han loai="viec-van-hanh" han={dai.banGiao.hanGvcn} /></>}
        </Dai>
      )}
      {dai.banGiao && !dai.gop.banGiao && !v.laGvcn && !v.xacNhanDuoc && v.coTheRaLenh && (
        <Dai nhan={t('Bàn giao')} nut={<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({})}>{t('Xem')}</button>}>
          {t('GVCN đang bàn giao')} · <SoHv a={dai.banGiao.daXacNhan} b={dai.banGiao.tong} h={h} han={dai.banGiao.hanGvcn} /> {t('đã xác nhận')}{dai.banGiao.hanGvcn && <> · <Han loai="viec-van-hanh" han={dai.banGiao.hanGvcn} /></>}
        </Dai>
      )}
      {/* BAN-GIAO-2: em đã chuyển, phiếu xác nhận đủ — người viết (GVCN, GVBM) và Quản lý vẫn mở / sửa phiếu 14 ngày (như dải hồ sơ HV). */}
      {dai.daChuyen && (
        <Dai nhan={t('Đã chuyển')} nut={<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({})}>{t('Mở phiếu')}</button>}>
          <SoHv a={dai.daChuyen.daXacNhan} b={dai.daChuyen.tong} h={h} /> {t('đã xác nhận')}
        </Dai>
      )}
      {!dai.gop.banGiao && dai.banGiaoMon.map((m) => (
        <Dai key={m.mon} nhan={t('Bàn giao môn {mon}', { mon: m.monNgan })} nut={<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({ mon: m.mon })}>{t('Ghi bàn giao')}</button>}>
          {/* AUDIT-1611 A1-22: nhiều môn → số từng môn (cùng chữ dòng Công việc, cùng đếm panel) — không cộng ô thành "n em". */}
          {(m.tung ?? [{ monNgan: '', daGhi: m.daGhi, tong: m.tong }]).map((x, i) => (
            <span key={x.monNgan || i}>{i > 0 && ' · '}{x.monNgan && `${x.monNgan} `}<SoHv a={x.daGhi} b={x.tong} h={h} han={m.han} /></span>
          ))}{m.han && <> · <Han loai="viec-van-hanh" han={m.han} /></>}
        </Dai>
      ))}
      <DaiDoiGv dai={dai} h={h} onMo={onBanGiaoGv} />
      {dai.sapDay && <Dai nhan={t('Chỉ xem')}>{t('Bạn nhận {mon} từ {tuan}', { mon: dai.sapDay.monNgan.join(', '), tuan: tuanLich(dai.sapDay.tu, h) })}</Dai>}
      {dai.sapNhan && !dai.gop.sapNhan && (
        <Dai nhan={t('Sắp nhận')}
          nut={dai.sapNhan.lopXem ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({ lop: dai.sapNhan!.lopXem!, sap: true })}>{t('Xem')}</button> : undefined}>
          {/* b5: mỗi tuần vào lớp một dòng — HV vào khác tuần không gộp dưới tuần sớm nhất. */}
          {dai.sapNhan.dot.map((d, k) => (
            <span key={d.tuan} className={k > 0 ? 'block' : undefined}>
              {d.hv.length ? d.hv.map((x, i) => <span key={x.id}>{i > 0 && ', '}{x.mo ? <Link className="font-semibold text-slate-100 di-trang" to={duongHoSoHocVien(x.id)}>{x.ten}</Link> : <b className="text-slate-100">{x.ten}</b>}</span>)
                : <b className="tabular-nums text-slate-100">{t('{n} HV', { n: d.n })}</b>} {t('từ {lop} vào lớp từ {tuan}', { lop: d.tuLop.map((l) => l.code).join(', '), tuan: tuanLich(d.tuan, h) })}
            </span>
          ))}
          {/* Số của cả dải: nhiều tuần thì đứng dòng riêng, không đọc nhầm là của tuần cuối. */}
          {!!dai.sapNhan.phieu && <span className={dai.sapNhan.dot.length > 1 ? 'block first-letter:uppercase' : 'before:content-["_·_"]'}><span className={mauTd(dai.sapNhan.daXacNhan, dai.sapNhan.phieu, h)}>{t('bàn giao {a}/{b} đã xác nhận', { a: dai.sapNhan.daXacNhan, b: dai.sapNhan.phieu })}</span></span>}
        </Dai>
      )}
      {/* BAN-GIAO-2: em đã vào lớp ≤ 14 ngày — GV lớp mới đọc bàn giao (mỗi lớp cũ một nút; thường chỉ một). */}
      {dai.daNhan && !dai.gop.daNhan && (
        <Dai nhan={t('Đã nhận')}
          nut={<>{dai.daNhan.tuLop.map((l) => (
            <button key={l.id} type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({ lop: l.id })}>
              {dai.daNhan!.tuLop.length > 1 ? `${t('Đọc bàn giao')} · ${l.code}` : t('Đọc bàn giao')}
            </button>
          ))}</>}>
          <b className="tabular-nums text-slate-100">{t('{n} HV', { n: dai.daNhan.n })}</b> {t('từ {lop} vào lớp từ {tuan}', { lop: dai.daNhan.tuLop.map((l) => l.code).join(', '), tuan: tuanLich(dai.daNhan.tuan, h) })} · <span className={mauTd(dai.daNhan.daXacNhan, dai.daNhan.n, h)}>{t('bàn giao {a}/{b} đã xác nhận', { a: dai.daNhan.daXacNhan, b: dai.daNhan.n })}</span>
        </Dai>
      )}
    </div>
  );
}

/**
 * PR-B (mockup v9 khu 9): GV cũ CHỈ XEM — dải xám vạch trung tính "Chỉ xem · {môn} đã giao cho {GV mới} từ {ngày} · …" + nút việc "Bàn giao · n/N em";
 * việc bàn giao khi đổi GV của lớp: người viết "Bàn giao · n/N em", QL "Xem"; GV mới "Đọc bàn giao" từ lúc có HV đã xác nhận (Đợt 77c).
 */
function DaiDoiGv({ dai, h, onMo }: { dai: DaiLop; h: string; onMo?: (id: number) => void }) {
  const x = dai.xemTam;
  /* Mỗi môn một người nhận: "L giao A, S giao B từ …" — ngày ghi một lần ở cuối, trừ khi các lần giao khác ngày. */
  const cungNgay = new Set(x?.giao.map((g) => g.tu)).size < 2;
  const giaoCho = (g: NonNullable<DaiLop['xemTam']>['giao'][number]) => ({ mon: g.monNgan.join(', '), ten: g.ten, ngay: shortDate(g.tu, h) });
  const nutBg = (id: number, du: number, tong: number) => onMo && (
    <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" onClick={() => onMo(id)}>{t('Bàn giao · {a}/{b} HV', { a: du, b: tong })}</button>
  );
  return (
    <>
      {x && (
        <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-l-[3px] px-3 py-2 text-sm text-slate-300"
          style={{ borderColor: 'var(--line)', borderLeftColor: 'var(--line-strong, var(--line))', background: 'var(--surface-2, transparent)' }}>
          <span className="min-w-0 basis-full sm:basis-0 sm:flex-1">
            <b className="text-slate-100">{t('Chỉ xem')}</b>{' · '}
            {x.giao.slice(0, -1).map((g) => `${g.monNgan.join(', ')} ${t('giao')} ${g.ten}${cungNgay ? '' : ` ${t('từ {ngay}', giaoCho(g))}`}, `)}
            {x.conViec ? t('{mon} đã giao cho {ten} từ {ngay} · còn xem tới khi xong việc cũ', giaoCho(x.giao[x.giao.length - 1]))
              : x.banGiao
              ? t('{mon} giao {ten} từ {ngay} · còn xem ít nhất tới {den}', { ...giaoCho(x.giao[x.giao.length - 1]), den: shortDate(x.den, h) })
              : x.giao.length > 1 ? t('{mon} giao {ten} từ {ngay} · còn xem tới {den}', { ...giaoCho(x.giao[x.giao.length - 1]), den: shortDate(x.den, h) })
                : t('{mon} đã giao cho {ten} từ {ngay} · còn xem tới {den}', { ...giaoCho(x.giao[0]), den: shortDate(x.den, h) })}
          </span>
          {x.banGiao && <span className="flex shrink-0">{nutBg(x.banGiao.id, x.banGiao.du, x.banGiao.tong)}</span>}
        </div>
      )}
      {dai.banGiaoGv.filter((b) => b.id !== x?.banGiao?.id).map((b) => (
        <Dai key={b.id} nhan={b.xong || b.vai === 'nhan' ? t('Bàn giao {mon} từ {ten}', { mon: b.monNgan.join(', '), ten: b.nguoiCu }) : t('Bàn giao {mon} cho {ten}', { mon: b.monNgan.join(', '), ten: b.nguoiMoi })}
          nut={b.xong || b.vai === 'nhan' ? onMo && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onMo(b.id)}>{t('Đọc bàn giao')}</button>
            : b.vai === 'viet' ? nutBg(b.id, b.du, b.tong) : onMo && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onMo(b.id)}>{t('Xem')}</button>}>
          {b.xong ? t('Đã xác nhận') : b.vai === 'nhan' ? <span className={`tabular-nums ${mauTd(b.du, b.tong, h, b.han)}`}>{t('{a}/{b} HV đã xác nhận', { a: b.du, b: b.tong })}</span> : <><SoHv a={b.du} b={b.tong} h={h} han={b.han} /> · <Han loai="viec-van-hanh" han={b.han} /></>}
        </Dai>
      ))}
    </>
  );
}

/** Hồ sơ học viên, ngay dưới dòng thông tin đầu trang: E — "Sắp chuyển" (từ lúc có lệnh) hoặc "Đã chuyển" (14 ngày sau khi chuyển).
 * 41c: phần bàn giao và nút mở phiếu ở thẻ đầu khối Công việc (`CanChuY`). */
export function DaiHocVienChuyen({ dai, homNay, onLam }: {
  dai: DaiHocVien | null; homNay: string | null; onLam: (viec: DaiHocVien['nut'][number] | 'doi-ngay') => void;
}) {
  if (!dai) return null;
  const h = homNay ?? '';
  const nutBtn = (k: Parameters<typeof onLam>[0], nhan: string) => (
    <button key={k} type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onLam(k)}>{nhan}</button>
  );
  const nut = [
    coDoiNgay(dai) ? nutBtn('doi-ngay', t('Đổi ngày')) : null,
    dai.nut.includes('huy-lenh') ? nutBtn('huy-lenh', dich(CHU_CHUYEN_LOP.huy)) : null,
    dai.nut.includes('hoan-tac-chuyen') ? nutBtn('hoan-tac-chuyen', t('Hoàn tác chuyển lớp')) : null,   // N273 c13: lệnh Chuyển ngay
  ].filter(Boolean);
  if (dai.loai === 'cho-duyet') {
    return (
      <Dai nhan={dich(CHU_CHUYEN_LOP.choDuyetDeXuat)}>
        {dai.lopDich ? t('Sang {lop}', { lop: dai.lopDich.code }) : t('Chưa chọn lớp chuyển đến')}{dai.tuan && ` · ${t('từ {tuan}', { tuan: tuanLich(dai.tuan, h) })}`} · {t('đề xuất của {ai}', { ai: dai.nguoiRaLenh ?? t('GVCN') })}
      </Dai>
    );
  }
  const lopDen = dai.lopDich ? t('Sang {lop}', { lop: dai.lopDich.code }) : dai.huong === 'bao_luu' ? t('Tạm dừng học (bảo lưu)') : t('Rời lớp');
  return (
    <div className="space-y-1">
      <Dai nhan={dai.loai === 'sap' ? dich(CHU_CHUYEN_LOP.sapChuyen(tuanLich(dai.tuan, h))) : t('Đã chuyển')} nut={nut.length ? <>{nut}</> : undefined}>
        {dai.loai === 'sap' ? (
          <>
            {lopDen} · {dai.tuDuyet ? t('Tự duyệt · quá hạn') : t('quyết định của {ai}', { ai: dai.nguoiRaLenh ?? t('Head') })}{dai.mt0Tuan && ` · MT0 ${tuanLich(dai.mt0Tuan, h)}`}
          </>
        ) : (
          <>
            {/* OV-13l: chuyển "Ngay hôm nay" (giữa tuần) → ghi ngày chuyển, không mã tuần. */}
            {dai.tuan && mondayOfDate(dai.tuan) !== dai.tuan ? t('Từ {lop} · {ngay}', { lop: dai.lopNguon.code, ngay: thuNgay(dai.tuan, h) })
              : t('Từ {lop} tuần {tuan}', { lop: dai.lopNguon.code, tuan: tuanLich(dai.tuan, h) })}
          </>
        )}
      </Dai>
      {dai.loi && <p role="alert" className="m-0 text-[12px] text-late">{t('Chưa chuyển được: {loi} — sửa quyết định sang tuần mới hoặc huỷ quyết định.', { loi: dich(dai.loi.replace(/\.$/, '')) })}</p>}
    </div>
  );
}

const COT_SAP: DinhNghiaCot[] = [
  { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 180 }, { key: 'lop', nhan: t('Từ / Sang'), kieu: 'chu', rong: 146 }, { key: 'tuan', nhan: t('Tuần'), kieu: 'chu', rong: 110 },
  { key: 'bg', nhan: t('Bàn giao'), kieu: 'chu', rong: 220 }, { key: 'nut', nhan: '', kieu: 'nut', rong: 148 },
];
/**
 * Đợt 42b (N497 ②, khung v75 màn 8): HV sắp đi / sắp đến, đứng trên bảng HV. Gập sẵn; mở ra là bảng nhỏ. Nền và viền màu lớp học: ngoại lệ có chủ ý của luật ba nền.
 * Mình còn nợ thì Viết bàn giao; đọc được phiếu thì Đọc bàn giao (người viết và Head mở đúng panel làm được việc, người khác mở bản chỉ đọc).
 * N532: GV lớp đến đọc được từ lúc có phiếu, không chờ xác nhận; cột Bàn giao vẫn ghi "Chờ …".
 */
export function DaiSapChuyen({ dai, maLop, homNay, onBanGiao, onDoc }: { dai: DaiLop; maLop: string; homNay: string | null; onBanGiao: (o: MoBanGiao) => void; onDoc: (lenhId: number) => void }) {
  const [mo, setMo] = useState(false);
  const id = useId();
  const ds = dai.sapChuyen, v = dai.viewer, no = ds.filter((x) => x.cho.length).length;
  if (!ds.length) return null;
  const dem = (chieu: 'den' | 'di') => ds.filter((x) => x.chieu === chieu).length;
  const bam = (x: DaiLop['sapChuyen'][number]) => {
    const cuaToi = x.cho.filter((c) => c.toi), lop = x.chieu === 'den' ? { lop: x.lopId, viet: true } : {};
    if (cuaToi.length) return onBanGiao({ ...lop, lenhId: x.lenhId, ...(cuaToi.every((c) => c.mon) ? { mon: cuaToi.map((c) => c.mon).join(',') } : {}) });
    if (x.chieu === 'den') return onBanGiao({ lop: x.lopId, sap: true, lenhId: x.lenhId });   // N532: đường của dải lớp đến, đọc được cả phần đang viết
    if (x.nghi) return onDoc(x.lenhId);
    if (x.chieu === 'di' && (v.laGvcn || v.xacNhanDuoc || v.coTheRaLenh)) return onBanGiao({ lenhId: x.lenhId });
    if (x.chieu === 'di' && dai.banGiaoMon.length) return onBanGiao({ lenhId: x.lenhId, mon: dai.banGiaoMon.map((m) => m.mon).join(',') });
    return onDoc(x.lenhId);
  };
  const choAi = (x: DaiLop['sapChuyen'][number]) => [...new Set([...(x.cho.some((c) => c.toi) ? [t('bạn')] : []), ...x.cho.filter((c) => !c.toi).map((c) => (c.ten ? tenGon(c.ten) : x.chieu === 'den' ? x.lop : maLop))])].map((ten) => ten.replace(/ /g, '\u00a0')).join(', ');   // tên không gãy đôi khi ô xuống dòng
  return (
    <div className="sap-chuyen">
      <button type="button" className="sap-chuyen-dau" aria-expanded={mo} aria-controls={id} onClick={() => setMo(!mo)}>
        <MuiChev mo={mo} /><b>{t('Sắp chuyển')}</b>
        {dem('den') > 0 && <span>{t('Đến')} <strong>{dem('den')}</strong></span>}{dem('di') > 0 && <span>{t('Đi')} <strong>{dem('di')}</strong></span>}
        {no ? <span className="sap-chuyen-cho">{t('{n} chờ bàn giao', { n: no })}</span> : ds.some((x) => x.phieu) && !ds.some((x) => x.nghi) && <span className="sap-chuyen-cho text-kq-vuot">✓ {t('Đã bàn giao')}</span>}
      </button>
      {mo && (
        <div id={id}>
          <Bang deu khung={false} the375={false} ten={t('Sắp chuyển')} cot={COT_SAP} hang={ds} khoa={(x) => x.lenhId} oCua={(x, c) => {
            const nut = nutBanGiao(x);
            switch (c.key) {
              case 'ten': return x.mo ? <Link className="di-trang" to={duongHoSoHocVien(x.studentId)}>{x.ten}</Link> : x.ten;
              case 'lop': return x.chieu === 'den' ? t('từ {lop}', { lop: x.lop }) : t('sang {lop}', { lop: x.lop });
              case 'tuan': return <span className="tabular-nums">{tuanLich(x.tuan, homNay ?? '')}</span>;
              case 'bg': return !x.phieu ? <span className="text-dim">{t('Không cần')}</span> : x.nghi ? <span className="text-dim">{t('Tạm dừng')}</span>
                : x.cho.length ? <b className="sap-chuyen-ai">{t('Chờ {ai}', { ai: choAi(x) })}</b> : <span className="text-kq-vuot">✓ {t('Đủ')}</span>;
              default: return nut && <button type="button" className={nut === 'viet' ? 'btn btn-sm btn-primary' : 'btn btn-sm'} aria-label={`${nut === 'viet' ? t('Viết bàn giao') : t('Đọc bàn giao')} · ${x.ten}`} onClick={() => bam(x)}>{nut === 'viet' ? t('Viết bàn giao') : t('Đọc bàn giao')}</button>;
            }
          }} />
        </div>
      )}
    </div>
  );
}

/**
 * Đợt 42b (N498): nhãn dưới tên HV ở bảng lớp. HV sắp đi: "Chuyển đi W3 SEP". HV mới vào: "Mới vào" + Đọc bàn giao khi đọc được phiếu; vào không có phiếu thì nhãn đứng trong
 * tuần đầu (`moiVao` của roster). Cả lớp cùng mới vào thì chữ "Mới vào" không phân biệt được ai: chỉ còn nút đọc (N428).
 */
export type NhanChuyen = (r: { id: number; moiVao?: boolean }, caLopMoi: boolean) => ReactNode;
export const nhanChuyenCua = (dai: DaiLop | null | undefined, homNay: string | null, onDoc: (lenhId: number) => void): NhanChuyen => {
  const di = new Map(dai?.sapChuyen.filter((x) => x.chieu === 'di').map((x) => [x.studentId, x.tuan])), moi = new Map(dai?.moiVao.map((x) => [x.studentId, x]));
  return (r, caLopMoi) => {
    const m = moi.get(r.id), tuan = di.get(r.id), nhan = !caLopMoi && (!!m || !!r.moiVao);
    if (!tuan && !nhan && !m?.phieu) return null;
    return (
      <>
        {tuan && <span className="nhan-chuyen-di">{t('Chuyển đi {tuan}', { tuan: tuanLich(tuan, homNay ?? '') })}</span>}
        {nhan && <span className="nhan-moi-vao">{t('Mới vào')}</span>}
        {m?.phieu && <button type="button" className="nut-doc-bg" onClick={() => onDoc(m.lenhId)}>{t('Đọc bàn giao')}</button>}
      </>
    );
  };
};
/** Cả lớp đang học đều mới vào. */
export const laLopMoi = (ds: readonly { id: number; status: string; moiVao?: boolean }[], dai: DaiLop | null | undefined): boolean => {
  const dang = ds.filter((r) => r.status === 'active'), moi = new Set(dai?.moiVao.map((x) => x.studentId));
  return dang.length > 1 && dang.every((r) => r.moiVao || moi.has(r.id));
};
