import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { useChiNhanhPhanTich } from '../../ui/Filters.tsx';
import { HangTab } from '../../ui/HangTab.tsx';
import { Skeleton } from '../../ui/ui.tsx';
import { ChonLop, phuLop, tuanHoc } from '../../ui/ChonLop.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ChonChuongTrinh } from '../worklist/ChonChuongTrinh.tsx';
import { BaoCao } from './BaoCao.tsx';
import { BoChonThoiGian } from './BoChonThoiGian.tsx';
import { KetQuaThi } from './KetQuaThi.tsx';
import { PhanTichGiaoVien } from './PhanTichGiaoVien.tsx';
import { BangVanHanh } from './BangVanHanh.tsx';
import { TongHopTestSos } from './TongHopTestSos.tsx';
import { YThucPhoiHop } from './YThucPhoiHop.tsx';
import { KheHangLoc, type PhamViPhanTich } from './dungChung.tsx';
import { dich as dichGoc, t } from '@shared/i18n/index.ts';
import {
  GOC_NHIN, PERMISSIONS, chuongTrinhTuThamSo, gocNhinTuThamSo, khoangChiNhanhMacDinh, khoangPhanTichMacDinh, khoangSosMacDinh, khoangTuUrl, nhanGocNhin, thamSoKhoang, thamSoXoaKhiDoiGoc,
  type ChuongTrinh, type GocNhin, type KhoangNgay, tenVai, VAI_MO_TRANG,
} from '@shared/domain/index.ts';

/**
 * KHUNG PHÂN TÍCH (OV-15e, plan §7, mockup 3 mục 4 + mockup 6) — sáu tab (tối đa hai tầng: tab · tab con của Kết quả thi):
 * Báo cáo · Test + SOS · Kết quả thi · Hiệu quả PA · Phân tích GV · Ý thức. Dưới tab MỘT hàng lọc chung: Chương trình · Khoảng thời gian (C29, giữ khi
 * đổi tab, URL `kieu`/`tu`/`den`) · Lớp. Ô "Xếp theo" (Q6b) nằm ở đầu bảng của tab có nó. Chi nhánh ở đầu trang (`PhanTichPage`).
 */
export function PhanTich() {
  const { branchCount, session, can } = useSession();
  const { homNay } = useNgayNghiepVu();
  /* PR-OV2a: CX, TVV không có phần giáo viên (`nav.phanTichGv`); OV-10a: Ý thức cần `discipline.stats`. */
  /* Bảng vận hành (v32): ai thấy như tab Giáo viên (Head, GĐCN, Quản trị). */
  /* N218: Chuyên viên Xếp lịch chỉ có tab Test + SOS. */
  const chiTestSos = !!session?.nav?.chiTestSos;
  const gocCo: readonly GocNhin[] = chiTestSos ? ['tong-hop']
    : GOC_NHIN.filter((k) => ((k !== 'giao-vien' && k !== 'van-hanh') || !!session?.nav?.phanTichGv) && (k !== 'y-thuc' || can(PERMISSIONS.DISCIPLINE_STATS)));
  const [params, setParams] = useSearchParams();
  const { branchId, moiCn } = useChiNhanhPhanTich();
  const doc = gocNhinTuThamSo(params);
  const { ct: ctTuLoaiLop, boThamSo, gocMoi } = doc;
  const goc = gocCo.includes(doc.goc) ? doc.goc : gocCo[0];
  const ct = chuongTrinhTuThamSo(params.get('ct'));
  /* Phân tích V2 (E5, PTA chốt): link `?goc=` tới tab không có quyền (TVV / CX → Giáo viên) → về tab đầu + toast nói lý do, thay URL (không để lại tab ảo). */
  const toast = useToast();
  const chan = !!params.get('goc') && doc.goc !== goc && (GOC_NHIN as readonly string[]).includes(doc.goc);
  useEffect(() => {
    if (!chan || !session) return;
    if (doc.goc === 'giao-vien' && !chiTestSos) toast.push('info', t('Tab Giáo viên chỉ {vai} xem — đang mở Chi nhánh', { vai: tenVai(VAI_MO_TRANG.tabGiaoVien) }), { key: 'pt-goc-chan' });
    const next = new URLSearchParams(params);
    next.set('goc', goc);
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chan, !!session]);
  /* 06/11: URL không ghi khoảng → 2 tuần gần nhất (Thứ Hai tuần trước → hết tuần này); link có tu / den / kieu theo link.
     Phân tích V2 (chủ SP 12/11): Chi nhánh là báo cáo DUY NHẤT mặc định một tháng (tuần của tháng chứa hôm nay); khoảng đã chọn vẫn giữ khi đổi tab (C29). */
  /* N122 ①: Bảng vận hành cũng mặc định các tuần của tháng hiện tại. Đợt 61 ý 93: Thi thật cũng vậy, cùng số HV thi với ô Thi thật của Chi nhánh. */
  const mdPt = goc === 'bao-cao' || goc === 'van-hanh' || goc === 'ket-qua-thi' ? khoangChiNhanhMacDinh(homNay)
    : goc === 'tong-hop' ? khoangSosMacDinh(homNay) : khoangPhanTichMacDinh(homNay);   // 39c (câu 7.5): SOS 3 tháng gần nhất
  const khoang = khoangTuUrl(params, homNay, mdPt);
  const classId = params.get('lop') ? Number(params.get('lop')) : null;

  /* ĐƯỜNG DẪN CŨ VẪN VÀO ĐÚNG MÀN (Q1): dọn `xem`/`loai-lop`, đổi tên góc cũ; `tg` / `thang` cũ → khoảng chung (`kieu`/`tu`/`den`) — `replace`. */
  const cu = !!params.get('tg') || !!params.get('thang');
  useEffect(() => {
    if (!boThamSo.length && !gocMoi && !cu) return;
    const next = new URLSearchParams(params);
    for (const k of boThamSo) next.delete(k);
    if (ctTuLoaiLop) next.set('ct', ctTuLoaiLop);
    if (gocMoi) next.set('goc', gocMoi);
    /* V2 (PR-3): link cũ Hiệu quả PA → SOS và cuộn tới khối PA (`KyNangPhuongAn` đọc `cuon=pa` khi đã có dữ liệu). */
    if (gocMoi === 'tong-hop' && (params.get('goc') === 'hieu-qua-pa' || params.get('goc') === 'ket-qua')) next.set('cuon', 'pa');
    if (cu) { for (const k of ['tg', 'thang', 'kieu', 'tu', 'den']) next.delete(k); for (const [k, v] of Object.entries(thamSoKhoang(khoang, homNay, mdPt))) next.set(k, v); }
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boThamSo.join('|'), ctTuLoaiLop, gocMoi, cu]);

  const branches = useApi<any[]>('/ref/branches');
  /* Quản lý một chi nhánh vào thẳng phạm vi của mình (mục 10.2) — đọc URL MỚI NHẤT (OV-11h PT-12). */
  useEffect(() => {
    if (branchId || branchCount !== 1) return;
    const only = branches.data?.length === 1 ? branches.data[0] : null;
    if (!only) return;
    const next = new URLSearchParams(window.location.search);
    next.set('cn', String(only.id));
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branches.data, branchId, branchCount]);
  /* TAI-NHANH-0611: tài khoản một chi nhánh, URL chưa có `cn` — chờ effect trên gắn `cn` rồi mới tải số liệu; trước đây tab tải một lần "mọi chi nhánh"
     rồi tải lại theo `cn` (thừa một `/tong-quan/v5` + `/ref/classes` mỗi lần mở trang). `/ref/branches` lỗi → thôi chờ, tải như cũ. */
  const choCn = !branchId && branchCount === 1 && (branches.data == null ? !branches.error : branches.data.length === 1);

  const dat = (o: Record<string, string | null>, replace = false) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(o)) if (v === null) next.delete(k); else next.set(k, v);
    setParams(next, { replace });
  };
  const setGoc = (k: GocNhin) => {
    const next = new URLSearchParams(params);
    next.set('goc', k);
    for (const p of thamSoXoaKhiDoiGoc(k, goc)) next.delete(p);   // khoảng thời gian chung giữ nguyên
    setParams(next, { replace: false });
  };
  /* Đổi chương trình thì lớp đang chọn có thể không còn hợp lệ — bỏ ngay (mục 4.4). */
  const setCt = (v: ChuongTrinh) => dat({ ct: v, lop: null });
  const setKhoang = (k: KhoangNgay) => dat({ kieu: null, tu: null, den: null, ...thamSoKhoang(k, homNay, mdPt) });

  /* Ô Lớp (Q6): lớp của khung đang chọn (Ý thức gộp hai khung) + lớp đã kết thúc có lượt trong khoảng (OV-11h PT-10). */
  const coLop = goc === 'tong-hop' || goc === 'y-thuc' || goc === 'ket-qua-thi';
  const laYThuc = goc === 'y-thuc';
  const coCt = goc !== 'y-thuc' && goc !== 'ket-qua-thi' && goc !== 'van-hanh';   // Kết quả thi chỉ Fast Track (Mock / Thi thật)
  const qLop = new URLSearchParams({ kieu: khoang.kieu, tu: khoang.tu, den: khoang.den, ...(branchId ? { branchId: String(branchId) } : {}), ...(moiCn ? { muc: 'test-sos' } : {}) });
  const classesApi = useApi<any[]>(coLop && !choCn ? `/ref/classes?${qLop}` : null, [qLop.toString(), coLop, choCn]);
  const ctLop: ChuongTrinh = goc === 'ket-qua-thi' ? 'ft' : ct;
  /* GD-5 dòng phụ: từ `/ref/classes` đã nạp; đang xem một chi nhánh (lời 40) thì bỏ chi nhánh. */
  const phuLopPt = (c: any) => phuLop({ ct: c.route ? `${c.programme_code ?? 'FT'} ${c.route}` : c.programme_code, cn: branchId ? null : c.branch_code,
    siSo: c.ket_thuc ? null : c.student_count, tuan: c.ket_thuc ? null : tuanHoc(c.start_date, homNay) });
  const classes = (classesApi.data ?? []).filter((c) => laYThuc || (c.scoring_mode === 'ratio') === (ctLop === 'thuong'));
  useEffect(() => {
    if (classId && classesApi.data && !classes.some((c) => c.id === classId)) dat({ lop: null }, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, classesApi.data, ct, goc]);

  /* K7-06: tên lớp đang chọn lấy từ `/ref/classes` trang đã nạp — tab con không gọi lại. */
  const tenLop: string | null = classId ? classesApi.data?.find((c) => c.id === classId)?.code ?? null : null;
  const pv: PhamViPhanTich = { branchId, ct: laYThuc ? null : ctLop, khoang, classId: coLop ? classId : null };
  /* V8-PT: hai khe của hàng lọc — tab đặt ô riêng (giữa) và Xuất / In / ⋯ (cuối phải) qua `VaoHangLoc`. */
  const [dau, setDau] = useState<HTMLSpanElement | null>(null);
  const [giua, setGiua] = useState<HTMLSpanElement | null>(null);
  const [phai, setPhai] = useState<HTMLSpanElement | null>(null);
  /* V8-PT-2 (khung C1, C2): 375 — ⋯ / Xuất đứng ngay cạnh ô đoạn đầu (44 + khoảng 8), không xuống cuối hàng lọc. */
  const canhDoan = goc === 'tong-hop' || goc === 'ket-qua-thi';
  const LOP_DOAN = 'max-sm:order-[-2] max-sm:w-[calc(100%-52px)] sm:contents';

  return (
    <div className="space-y-3">
      <div data-hd="pt-goc" className="print:hidden">
        <HangTab panelId="pt-vung" ariaLabel={t('Phân tích')} value={goc} onChange={setGoc} tabs={gocCo.map((k) => ({ key: k, label: dichGoc(nhanGocNhin(k, ct)) }))} />
      </div>
      {/* DON-NHO-3 (TAB-A11Y): hàng lọc + nội dung đổi theo tab = vùng tab; cùng space-y-3 → khoảng cách không đổi. */}
      <div id="pt-vung" role="tabpanel" aria-label={dichGoc(nhanGocNhin(goc, ct))} className="o-so-hop space-y-3">
        {/* V8-PT (P2): MỘT hàng lọc, mọi ô cao 36 chữ 14 — [chương trình | ô đoạn đầu của tab] · [Toàn bộ | Chọn khoảng tuần] · tuần → tuần · Mọi lớp ▾ ·
            ô riêng tab · (phải) Xuất / In / ⋯. 375: ô đoạn và thời gian hết hàng, ô chọn hai cột. */}
        <div className="flex flex-wrap items-center gap-2 min-[1280px]:flex-nowrap print:hidden" data-hd="pt-hang-loc">
          {/* GD-12a (⑨ L1, R9.3): MỘT thứ tự ô cố định ở 5 tab — ô không áp dụng vẫn đứng chỗ (mờ, viền đứt, `disabled`, lý do ở aria-label); 375 ẩn ô đó. */}
          <span className={coCt ? (canhDoan ? LOP_DOAN : 'contents') : 'contents max-sm:[&>*]:hidden'}>
            <ChonChuongTrinh value={coCt ? ct : goc === 'ket-qua-thi' ? 'ft' : null} onChange={setCt}
              tat={coCt ? undefined : goc === 'ket-qua-thi' ? t('Chương trình: thi thật chỉ có ở Fast Track') : goc === 'van-hanh' ? t('Chương trình: Bảng vận hành gộp hai chương trình') : t('Chương trình: Ý thức gộp hai chương trình')} />
          </span>
          <span ref={setDau} className={goc === 'ket-qua-thi' ? LOP_DOAN : 'contents'} />
          <BoChonThoiGian khoang={khoang} onChange={setKhoang} toanBo macDinh={mdPt} />
          {!coLop && (
            <div role="combobox" aria-disabled="true" aria-expanded="false" aria-label={t('Lớp — báo cáo này không lọc theo lớp')} className="oc gon oc-tat w-[200px] min-w-[104px] shrink max-sm:hidden">
              <span className="oc-goi">{t('Mọi lớp')}</span>
              <svg aria-hidden className="ml-auto shrink-0" width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 1l4 4 4-4" /></svg>
            </div>
          )}
          {coLop && (
            /* GD-5 (R5.2 #51): ô lọc có tìm — lớp đang chạy → "Đã kết thúc" (nhóm sẵn có, lớp từ `/ref/classes` đã nạp). */
            <ChonLop className="w-[200px] min-w-[140px] shrink max-sm:w-[calc(50%-4px)]" gon ariaLabel={t('Lớp')} macDinhTrong={t('Mọi lớp')} value={classId ? Number(classId) : null}
              onChange={(v) => dat({ lop: v ? String(v) : null })}
              ds={[...classes.filter((c) => !c.ket_thuc).map((c) => ({ id: c.id, ma: c.code, phu: phuLopPt(c), ...(classes.some((x) => x.ket_thuc) ? { nhom: t('Đang chạy') } : {}) })),
                ...classes.filter((c) => c.ket_thuc).map((c) => ({ id: c.id, ma: c.code, phu: phuLopPt(c), nhom: t('Đã kết thúc') }))]} />
          )}
          <span ref={setGiua} className="contents" />
          <span ref={setPhai} className={`ml-auto flex items-center gap-2 empty:hidden ${canhDoan ? 'max-sm:order-[-1] max-sm:ml-0' : ''}`}>
            {/* "In" (V4, Báo cáo HV): giấy sáng A4 ngang — cuối hàng lọc như mockup. */}
            {goc === 'bao-cao' && <button type="button" className="btn h-9 max-sm:hidden" onClick={() => window.print()}>{t('In')}</button>}
          </span>
        </div>

        {choCn ? <Skeleton rows={6} /> : <KheHangLoc.Provider value={{ dau, giua, phai }}>
          {goc === 'bao-cao' && <BaoCao {...pv} />}
          {goc === 'tong-hop' && <TongHopTestSos {...pv} ct={ct} tenLop={tenLop} />}
          {goc === 'ket-qua-thi' && <KetQuaThi {...pv} />}
          {goc === 'y-thuc' && <YThucPhoiHop {...pv} ct={null} tenLop={tenLop} />}
          {goc === 'giao-vien' && <PhanTichGiaoVien branchId={branchId} ct={ct} khoang={khoang} />}
          {goc === 'van-hanh' && <BangVanHanh branchId={branchId} khoang={khoang} />}
        </KheHangLoc.Provider>}
      </div>
    </div>
  );
}
