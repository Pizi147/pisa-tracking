import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Han } from '../../ui/Han.tsx';
import { CHU_CHUYEN_LOP, duongHoSoHocVien, mondayOfDate, ngay, ngayNgan, shortDate, thuNgay, tuanLich, type DaiHocVien, type DaiLop } from '@shared/domain/index.ts';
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

/** Hồ sơ lớp, dải ngay dưới đầu trang: A (nguồn — Kết thúc khoá / Bàn giao) và H (đích — Sắp nhận). */
export function DaiLopChuyen({ dai, homNay, onChuyenTiep, onBanGiao, onBanGiaoGv }: {
  dai: DaiLop | null; homNay: string | null;
  onChuyenTiep: () => void;
  /** Mở panel Bàn giao: `lop` = lớp NGUỒN (mặc định lớp đang xem), `mon` = mở bảng GVBM của môn đó. */
  onBanGiao: (o: { lop?: number; mon?: string; sap?: boolean }) => void;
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
          <b className="tabular-nums text-slate-100">{t('{a}/{b} HV', { a: lt.daChot, b: lt.tong })}</b> {t('đã chốt')}{lt.hanChot && <> · <Han loai="viec-van-hanh" han={lt.hanChot} /></>}
        </Dai>
      )}
      {dai.banGiao && (v.laGvcn || v.xacNhanDuoc) && (
        <Dai nhan={t('Bàn giao')} nut={<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({})}>{t('Mở phiếu')}</button>}>
          <b className="tabular-nums text-slate-100">{t('{a}/{b} HV', { a: dai.banGiao.daXacNhan, b: dai.banGiao.tong })}</b> {t('đã xác nhận')}{dai.banGiao.hanGvcn && <> · <Han loai="viec-van-hanh" han={dai.banGiao.hanGvcn} /></>}
        </Dai>
      )}
      {dai.banGiao && !v.laGvcn && !v.xacNhanDuoc && v.coTheRaLenh && (
        <Dai nhan={t('Bàn giao')} nut={<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({})}>{t('Xem')}</button>}>
          {t('GVCN đang bàn giao')} · <b className="tabular-nums text-slate-100">{t('{a}/{b} HV', { a: dai.banGiao.daXacNhan, b: dai.banGiao.tong })}</b> {t('đã xác nhận')}{dai.banGiao.hanGvcn && <> · <Han loai="viec-van-hanh" han={dai.banGiao.hanGvcn} /></>}
        </Dai>
      )}
      {/* BAN-GIAO-2: em đã chuyển, phiếu xác nhận đủ — người viết (GVCN, GVBM) và Quản lý vẫn mở / sửa phiếu 14 ngày (như dải hồ sơ HV). */}
      {dai.daChuyen && (
        <Dai nhan={t('Đã chuyển')} nut={<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({})}>{t('Mở phiếu')}</button>}>
          <b className="tabular-nums text-slate-100">{t('{a}/{b} HV', { a: dai.daChuyen.daXacNhan, b: dai.daChuyen.tong })}</b> {t('đã xác nhận')}
        </Dai>
      )}
      {dai.banGiaoMon.map((m) => (
        <Dai key={m.mon} nhan={t('Bàn giao môn {mon}', { mon: m.monNgan })} nut={<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({ mon: m.mon })}>{t('Ghi bàn giao')}</button>}>
          {/* AUDIT-1611 A1-22: nhiều môn → số từng môn (cùng chữ dòng Công việc, cùng đếm panel) — không cộng ô thành "n em". */}
          {(m.tung ?? [{ monNgan: '', daGhi: m.daGhi, tong: m.tong }]).map((x, i) => (
            <span key={x.monNgan || i}>{i > 0 && ' · '}{x.monNgan && `${x.monNgan} `}<b className="tabular-nums text-slate-100">{t('{a}/{b} HV', { a: x.daGhi, b: x.tong })}</b></span>
          ))}{m.han && <> · <Han loai="viec-van-hanh" han={m.han} /></>}
        </Dai>
      ))}
      <DaiDoiGv dai={dai} h={h} onMo={onBanGiaoGv} />
      {dai.sapDay && <Dai nhan={t('Chỉ xem')}>{t('Bạn nhận {mon} từ {tuan}', { mon: dai.sapDay.monNgan.join(', '), tuan: tuanLich(dai.sapDay.tu, h) })}</Dai>}
      {dai.sapNhan && (
        <Dai nhan={t('Sắp nhận')}
          nut={dai.sapNhan.lopXem ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({ lop: dai.sapNhan!.lopXem!, sap: true })}>{t('Xem')}</button> : undefined}>
          {/* b5: mỗi tuần vào lớp một dòng — HV vào khác tuần không gộp dưới tuần sớm nhất. */}
          {dai.sapNhan.dot.map((d, k) => (
            <span key={d.tuan} className={k > 0 ? 'block' : undefined}>
              {d.hv.length ? d.hv.map((x, i) => <span key={x.id}>{i > 0 && ', '}{x.mo ? <Link className="font-semibold text-slate-100 hover:underline" to={duongHoSoHocVien(x.id)}>{x.ten}</Link> : <b className="text-slate-100">{x.ten}</b>}</span>)
                : <b className="tabular-nums text-slate-100">{t('{n} HV', { n: d.n })}</b>} {t('từ {lop} vào lớp từ {tuan}', { lop: d.tuLop.map((l) => l.code).join(', '), tuan: tuanLich(d.tuan, h) })}
            </span>
          ))}
          {/* Số của cả dải: nhiều tuần thì đứng dòng riêng, không đọc nhầm là của tuần cuối. */}
          {!!dai.sapNhan.phieu && <span className={dai.sapNhan.dot.length > 1 ? 'block first-letter:uppercase' : 'before:content-["_·_"]'}>{t('bàn giao {a}/{b} đã xác nhận', { a: dai.sapNhan.daXacNhan, b: dai.sapNhan.phieu })}</span>}
        </Dai>
      )}
      {/* BAN-GIAO-2: em đã vào lớp ≤ 14 ngày — GV lớp mới đọc bàn giao (mỗi lớp cũ một nút; thường chỉ một). */}
      {dai.daNhan && (
        <Dai nhan={t('Đã nhận')}
          nut={<>{dai.daNhan.tuLop.map((l) => (
            <button key={l.id} type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onBanGiao({ lop: l.id })}>
              {dai.daNhan!.tuLop.length > 1 ? `${t('Đọc bàn giao')} · ${l.code}` : t('Đọc bàn giao')}
            </button>
          ))}</>}>
          <b className="tabular-nums text-slate-100">{t('{n} HV', { n: dai.daNhan.n })}</b> {t('từ {lop} vào lớp từ {tuan} · bàn giao {a}/{b} đã xác nhận', { lop: dai.daNhan.tuLop.map((l) => l.code).join(', '), tuan: tuanLich(dai.daNhan.tuan, h), a: dai.daNhan.daXacNhan, b: dai.daNhan.n })}
        </Dai>
      )}
    </div>
  );
}

/**
 * PR-B (mockup v9 khu 9): GV cũ CHỈ XEM — dải xám vạch trung tính "Chỉ xem · {môn} đã giao cho {GV mới} từ {ngày} · …" + nút việc "Bàn giao · n/N em";
 * việc bàn giao khi đổi GV của lớp: người viết "Bàn giao · n/N em", QL / GV mới "Xem" / "Đọc bàn giao".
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
            {x.banGiao
              ? t('{mon} giao {ten} từ {ngay} · còn xem ít nhất tới {den}', { ...giaoCho(x.giao[x.giao.length - 1]), den: shortDate(x.den, h) })
              : x.giao.length > 1 ? t('{mon} giao {ten} từ {ngay} · còn xem tới {den}', { ...giaoCho(x.giao[x.giao.length - 1]), den: shortDate(x.den, h) })
                : t('{mon} đã giao cho {ten} từ {ngay} · còn xem tới {den}', { ...giaoCho(x.giao[0]), den: shortDate(x.den, h) })}
          </span>
          {x.banGiao && <span className="flex shrink-0">{nutBg(x.banGiao.id, x.banGiao.du, x.banGiao.tong)}</span>}
        </div>
      )}
      {dai.banGiaoGv.filter((b) => b.id !== x?.banGiao?.id).map((b) => (
        <Dai key={b.id} nhan={b.xong ? t('Bàn giao {mon} từ {ten}', { mon: b.monNgan.join(', '), ten: b.nguoiCu }) : t('Bàn giao {mon} cho {ten}', { mon: b.monNgan.join(', '), ten: b.nguoiMoi })}
          nut={b.xong ? onMo && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onMo(b.id)}>{t('Đọc bàn giao')}</button>
            : b.vai === 'viet' ? nutBg(b.id, b.du, b.tong) : onMo && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onMo(b.id)}>{t('Xem')}</button>}>
          {b.xong ? t('Đã xác nhận') : <><b className="tabular-nums text-slate-100">{t('{a}/{b} HV', { a: b.du, b: b.tong })}</b> · <Han loai="viec-van-hanh" han={b.han} /></>}
        </Dai>
      ))}
    </>
  );
}

/** Hồ sơ học viên, ngay dưới dòng thông tin đầu trang: E — "Sắp chuyển" (từ lúc có lệnh) hoặc "Đã chuyển" (14 ngày sau khi chuyển). */
export function DaiHocVienChuyen({ dai, homNay, onLam }: {
  dai: DaiHocVien | null; homNay: string | null; onLam: (viec: DaiHocVien['nut'][number] | 'doi-ngay') => void;
}) {
  if (!dai) return null;
  const h = homNay ?? '';
  const bg = dai.banGiao;
  const nutBtn = (k: Parameters<typeof onLam>[0], nhan: string) => (
    <button key={k} type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => onLam(k)}>{nhan}</button>
  );
  const nut = [
    dai.nut.includes('ban-giao') ? nutBtn('ban-giao', t('Bàn giao')) : null,
    dai.nut.includes('ban-giao-mon') && dai.mon ? nutBtn('ban-giao-mon', t('Bàn giao môn {mon}', { mon: dai.mon.ngan })) : null,
    dai.nut.includes('huy-lenh') && dai.lopDich ? nutBtn('doi-ngay', t('Đổi ngày')) : null,   // N391: ai huỷ được quyết định thì đổi được ngày, ở panel Chuyển lớp
    dai.nut.includes('huy-lenh') ? nutBtn('huy-lenh', dich(CHU_CHUYEN_LOP.huy)) : null,
    dai.nut.includes('doc-ban-giao') ? nutBtn('doc-ban-giao', t('Đọc bàn giao')) : null,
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
            {bg && <> · {t('Bàn giao:')} {bg.daXacNhan ? t('GVCN đã xác nhận') : t('đã có {a}/{b} môn', { a: bg.daGhi, b: bg.soMon })}{!bg.daXacNhan && bg.hanGvcn && <> · <Han loai="viec-van-hanh" han={bg.hanGvcn} /></>}</>}
          </>
        ) : (
          <>
            {/* OV-13l: chuyển "Ngay hôm nay" (giữa tuần) → ghi ngày chuyển, không mã tuần. */}
            {dai.tuan && mondayOfDate(dai.tuan) !== dai.tuan ? t('Từ {lop} · {ngay}', { lop: dai.lopNguon.code, ngay: thuNgay(dai.tuan, h) })
              : t('Từ {lop} tuần {tuan}', { lop: dai.lopNguon.code, tuan: tuanLich(dai.tuan, h) })}
            {bg?.daXacNhan && <> · {t('bàn giao của {ai}, xác nhận {ngay}', { ai: bg.nguoiXacNhan ?? t('GVCN'), ngay: ngayNgan(bg.ngayXacNhan) })}</>}
            {bg && !bg.daXacNhan && <> · {t('GVCN chưa xác nhận bàn giao')}</>}
          </>
        )}
      </Dai>
      {dai.loi && <p role="alert" className="m-0 text-[12px] text-late">{t('Chưa chuyển được: {loi} — sửa quyết định sang tuần mới hoặc huỷ quyết định.', { loi: dich(dai.loi.replace(/\.$/, '')) })}</p>}
    </div>
  );
}

/** Nhãn nhỏ cạnh tên em trong tuần đầu ở lớp mới (mockup 20 — H). Viền mảnh, chữ xám: thông tin, không phải cảnh báo. */
export function MoiVao() {
  return (
    <span className="ml-1.5 inline-flex items-center whitespace-nowrap rounded border border-muted-line px-[5px] align-middle text-[12px] font-normal leading-4 text-muted">{t('mới vào')}</span>
  );
}
