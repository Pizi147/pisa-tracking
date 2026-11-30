/* v30 · LÕI BẤM THỬ: trạng thái S → vẽ lại khung. Mọi đổi trạng thái đi qua day() (ghi lịch sử → Back trình duyệt lùi đúng một bước). */
const S = { mk: 'a1', kb: '1440', mau: 'toi', pn: '60', cn: 'HD', hv: null, anMl: false, trang: 'cv', vai: 'gv', pv: 'toi', xem: 'viec', nhom: null, muc: null, loc: null, xong: false, viec: null, td: null, tt: null, mo: [], dangTai: null };
const MAC_DINH = { trang: 'cv', pv: 'toi', xem: 'viec', nhom: null, muc: null, loc: null, xong: false, moXong: false, viec: null, td: null, tuTd: null, tt: null, mo: [], dangTai: null, tuDs: false, tao: false };
const NHAP = {}; const DA_HV = {}; const XONG = new Set(); let HT = null; let MENU_VIEC = []; /* nháp theo việc · việc vừa xong trong phiên · toast */
const $ = (s, g = document) => g.querySelector(s);
const toi = () => VAI[S.vai].nguoi;
const nhapCua = (id) => NHAP[id] || {};
const ic = (t) => `<svg class="ic" aria-hidden="true"><use href="#i-${t}"/></svg>`;
const chev = (c) => `<svg class="chev ${c}" aria-hidden="true"><use href="#i-chev"/></svg>`;
const khanIc = () => `<svg class="khan" role="img" aria-label="Khẩn cấp"><title>Khẩn cấp</title><use href="#i-khan"/></svg>`;
const ii = (t) => `<button type="button" class="nut-i" data-i="${t.replace(/"/g, '&quot;')}" aria-label="Giải thích">${ic('info')}</button>`;
const fmt = (d) => (d ? d.split('-').reverse().join('/') : '');
const cong = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const mucHan = (d) => (!d ? 'khong' : d < HOM_NAY ? 'qua' : d <= cong(HOM_NAY, 2) ? 'gan' : '');
/* việc chính đã Hoàn thành (còn việc con) không còn tính quá hạn */
const hanLop = (v) => { const m = v.chaXong || v.xong ? '' : mucHan(v.han); return m === 'khong' ? '' : m; };
const quaHan = (v) => hanLop(v) === 'qua';
const hanChu = (v) => `<span class="hn ${hanLop(v)}">${quaHan(v) ? '<span class="sr">quá hạn </span>' : ''}${fmt(v.han)}</span>`;
const tenNgan = (k) => ten(k).split(' ').pop();
const tenGiu = (v) => (v.chung || !v.giu ? 'GV Speaking' : ten(v.giu));
const tenViec = (v) => (v.pn === 'tay' ? v.ten || mang(v)[0] : v.laCha && v.pn === 'sos-cha' ? `SOS · ${mang(v)[0]}` : v.cha && v.pn === 'sos-con' ? v.ct : v.viecTen || v.m);
const N58 = /^(V\d|Y5|Y6a|Y6b|Y7|N91|B\d|Y8|Y9|M2|M3|Y10a|Y10b)$/;          /* việc tay + liên phòng ban: có Mô tả tuỳ chọn (N62) */
const moiCon = (id) => VIEC.filter((c) => c.cha === id).flatMap((c) => [c, ...moiCon(c.id)]);
const tienCon = (v) => { const ds = moiCon(v.id); return { xong: ds.filter((c) => c.xong).length, tong: ds.length, mo: ds.filter((c) => !c.xong).length }; };
const KHAN_DUOC = /^(V\d|Y5|Y6a|Y6b|Y7|N91|B\d|Y8|Y9|M2|M3|Y10a|Y10b|T1|H[2-9]|S1)$/; /* N84 + PTA chốt 30/11: cả việc khung (mọi LOAI_GIAO — máy chủ #2373) */
const DOI_DUOC = /^(V\d|Y\d+[ab]?|N91|B\d|M2|M3|T1|H[2-9]|S1)$/;

/* ---------- quyền ---------- */
function suaDuoc(v) {
  const V = VAI[S.vai]; const t = toi();
  if (v.giu === t || v.giao === t) return true;
  if (v.chung) return ['gv', 'head', 'admin', 'gdcn'].includes(S.vai);
  const bc = /^bcph/.test(v.pn);
  if (V.ql) return !(V.khongHt && (['cham', 'case'].includes(v.n) || bc));
  return !!(V.sua && (V.sua.includes(v.n) || (bc && V.sua.includes('bcph'))));
}
const aiLamDuoc = (v) => `Chỉ xem · ${tenGiu(v)} hoặc Head làm`;

/* ---------- tập việc đang nhìn ---------- */
const xepHang = (v) => (v.chaXong || v.xong ? 3 : v.khan ? 0 : mucHan(v.han) === 'qua' ? 1 : 2); /* chủ SP 01/12: Khẩn lên đầu → quá hạn → theo lớp */
function trongPhamVi(v) {
  const t = toi();
  if (v.cn) return false; /* bài Speaking chi nhánh khác: chỉ hiện ở mục CN khác, không đếm */
  if (S.pv === 'toi') return v.giu === t || (v.chung && S.vai === 'gv' && v.giu !== null);
  if (S.pv === 'gv') return v.chung || (v.giu && /^GV/.test(NG[v.giu].vai));
  return true;
}
const khopLoc = (v) => !S.loc || !!v.khan;
function tapViec(boNhom) {
  if (S.tt === 'rong') return [];
  return VIEC.filter((v) => trongPhamVi(v) && (!v.xong || XONG.has(v.id)) && khopLoc(v) && (boNhom || S.loc || v.n === nhomDang()))
    .sort((a, b) => (xepHang(a) === 0 ? 0 : xepHang(a) === 3 ? 3 : 1) - (xepHang(b) === 0 ? 0 : xepHang(b) === 3 ? 3 : 1) || (a.lop || '').localeCompare(b.lop || '') || xepHang(a) - xepHang(b) || (a.han || '9').localeCompare(b.han || '9')); /* chủ SP 01/12: Khẩn lên đầu, còn lại xếp theo lớp (cùng lớp đứng liền nhau), trong lớp quá hạn trước */
}
const vuaXong = () => (S.tt === 'rong' ? [] : VIEC.filter((v) => v.xong && !XONG.has(v.id) && trongPhamVi(v) && khopLoc(v) && (S.loc || v.n === nhomDang())));
const conTrongDs = (id) => S.xem === 'viec' && VIEC.some((v) => v.id === id && (v.cn || (trongPhamVi(v) && khopLoc(v) && (S.loc || v.n === nhomDang()))));
const nhomCo = () => NHOM.filter((n) => VIEC.some((v) => v.n === n.id && trongPhamVi(v)));
const nhomDang = () => { const co = nhomCo(); return co.some((n) => n.id === S.nhom) ? S.nhom : co[0] && co[0].id; };
const laLong = (v, ds) => v.cha && ds.some((c) => c.id === v.cha && (S.pv !== 'toi' || c.giu === v.giu)); /* việc con đứng thụt ngay dưới việc chính khi cả hai cùng trong danh sách */
const demDong = (ds) => ds.filter((v) => !v.chaXong && !XONG.has(v.id)).length;
const tuyenCuaToi = () => Object.entries(TUYEN).filter(([, t]) => t.theo.includes(toi()) && S.tt !== 'rong');

/* GỘP DÒNG (N109 ⑤): việc một-HV cùng mục + cùng lớp + cùng người + cùng loại panel hiện MỘT dòng "n HV"; mở ra panel có danh sách HV bên trái, mỗi HV vẫn là việc riêng (hạn, kết quả riêng). */
const khoaGop = (v) => (Array.isArray(v.hv) || v.pn === 'tay' || v.n === 'case' || v.laCha || v.cn || v.dt || !v.lop || v.cha ? null : [v.m, v.lop, v.giu, v.pn, v.viecTen || ''].join('|'));
const gopCua = (v) => { const k = khoaGop(v); return k ? VIEC.filter((x) => khoaGop(x) === k && trongPhamVi(x) && (!x.xong || XONG.has(x.id)) === (!v.xong || XONG.has(v.id))) : [v]; };
const dongGop = (ds) => { const v = ds[0]; const mo1 = ds.filter((x) => !XONG.has(x.id)); const cts = [...new Set(ds.map((x) => x.ct).filter(Boolean))]; const ct = cts.length <= 2 ? cts.join(' · ') : `${cts[0]} · +${cts.length - 1}`; return { ...v, hv: ds.map((x) => x.hv), gop: ds.map((x) => x.id), sos: Math.max(0, ...ds.map((x) => x.sos || 0)) || undefined, bac: ds.every((x) => x.bac === v.bac) ? v.bac : undefined, khan: mo1.some((x) => x.khan) ? 1 : 0, han: mo1.map((x) => x.han).filter(Boolean).sort()[0] || v.han, ct, nhap: ds.some((x) => x.nhap) }; };
/* ---------- lịch sử + vẽ ---------- */
function day(p, thay) {
  const truoc = S.viec;
  Object.assign(S, p);
  if (S.trang === 'cv' && S.viec && !p.viec && truoc === S.viec && !conTrongDs(S.viec)) { /* việc đang mở rời danh sách → giữ nháp, đóng chi tiết */
    const v = VIEC.find((x) => x.id === S.viec); S.viec = null;
    if (v && Object.keys(nhapCua(v.id)).length) baoToast(`Đã giữ nháp · ${tenViec(v)} · ${v.lop}`, 'Mở lại', () => day({ nhom: v.n, pv: v.giu === toi() ? 'toi' : 'tat', viec: v.id }));
  }
  history[thay ? 'replaceState' : 'pushState']({ ...S }, '', '#mk=' + S.mk);
  ve();
}
addEventListener('popstate', (e) => { if (e.state) { Object.assign(S, e.state); ve(); } });
function baoToast(chu, nut, lam) { if (/^(Mở|Đổi trang|Gọi|Tải) /.test(chu)) { $('#mk-bao').textContent = 'Mockup: ' + chu; clearTimeout(baoToast.m); baoToast.m = setTimeout(() => ($('#mk-bao').textContent = ''), 5000); return; } HT = { chu, nut, lam }; clearTimeout(baoToast.t); baoToast.t = setTimeout(() => { HT = null; const t = $('.toast'); if (t) t.remove(); }, 6000); const k = $('#khung > *'); if (k) { const cu = $('.toast', k); if (cu) cu.remove(); k.insertAdjacentHTML('beforeend', toastHtml()); } }
const toastHtml = () => (HT ? `<div class="toast" role="status"><span>${HT.chu}</span>${HT.nut ? `<button type="button" class="nut nut-ma" data-a="toast-nut">${HT.nut}</button>` : ''}</div>` : '');

function ve() {
  const cuon = {}; document.querySelectorAll('[data-cuon]').forEach((e) => (cuon[e.dataset.cuon] = e.scrollTop));
  const ae = document.activeElement; const selF = ae && ae.dataset && ae.closest('#khung') ? Object.entries(ae.dataset).filter(([k]) => /^(bung|v|td|moViec|gap|gapXong|nhom|pv|loc|xem|mo)$/.test(k)).map(([k, x]) => `[data-${k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}="${x.replace(/"/g, '\\"')}"]`).join('') : '';
  const V = VAI[S.vai]; S.ql = V.ql; if (!V.pv.includes(S.pv)) S.pv = V.pv[0];
  document.body.querySelector('.vo').classList.toggle('an-ml', S.anMl);
  veBen(); veDk();
  const dt = S.kb === '375';
  const moPn = S.trang !== 'dm' && (S.viec || S.td || S.tao);
  const lop = dt ? `dt ${S.mau}` : `man ${S.mau} ${S.kb === '1280' ? 'k1280' : ''} ${moPn ? 'mo-pn' : ''} ${S.pn === '720' ? 'pn720' : ''}`;
  $('#khung').innerHTML = S.trang === 'dm' ? veDanhMuc() : `<div class="${lop}">${thanhMenu(dt)}<div class="noi-dung">${S.trang === 'hs' ? veHoSo() : veCongViec(dt)}</div>${moPn ? khungPanel() : ''}${toastHtml()}</div>`;
  document.querySelectorAll('[data-cuon]').forEach((e) => { if (cuon[e.dataset.cuon]) e.scrollTop = cuon[e.dataset.cuon]; });
  document.querySelectorAll('details[data-nho]').forEach((d) => { try { if (localStorage.getItem('v30-' + d.dataset.nho) === '1') d.open = true; } catch (e) {} d.addEventListener('toggle', () => { try { localStorage.setItem('v30-' + d.dataset.nho, d.open ? '1' : '0'); } catch (e) {} }); });
  document.querySelectorAll('.pn .truong').forEach((d) => { const o = $('textarea', d); const dem = $('.dem-kt', d); if (o && dem) dem.textContent = `${o.value.length} / ${dem.textContent.split('/ ')[1]}`; });
  const nay = S.trang === 'dm' ? null : S.viec || S.td; /* focus: mở panel → tiêu đề panel · đóng → về đúng dòng */
  if (nay !== ve.truoc) { const f = nay ? $('.pn h2') : ve.truoc && document.querySelector(`.v[data-v="${ve.truoc}"], .v[data-td="${ve.truoc}"], [data-mo-viec="${ve.truoc}"]`); if (f && ve.daVe) f.focus({ preventScroll: true }); ve.truoc = nay; }
  if (ve.daVe && selF && (document.activeElement === document.body || !document.activeElement)) { const f = document.querySelector('#khung ' + selF); if (f) f.focus({ preventScroll: true }); }
  ve.daVe = true;
  const ndDt = $('.dt .noi-dung'); if (ndDt) ndDt.inert = !!moPn;
  if (S.tt === 'dung-cha') { const hb = $('.pn > .hoi .nut'); if (hb) hb.focus({ preventScroll: true }); }
  const tabChon = $('.tabs .tab[aria-selected="true"]'); if (tabChon) { const tb = tabChon.parentElement; if (tabChon.offsetLeft + tabChon.offsetWidth > tb.scrollLeft + tb.clientWidth - 28) tb.scrollLeft = tabChon.offsetLeft + tabChon.offsetWidth - tb.clientWidth + 40; tb.classList.toggle('cuon-trai', tb.scrollLeft > 0); }
  const nh = S.viec && NHAP[S.viec]; /* nháp theo việc: mở lại thấy đủ chữ đang gõ */
  if (nh) { document.querySelectorAll('.pn [data-nhap]').forEach((o) => { if (nh[o.dataset.nhap] != null) { o.value = nh[o.dataset.nhap]; const dem = o.closest('.truong') && $('.dem-kt', o.closest('.truong')); if (dem) dem.textContent = `${o.value.length} / ${dem.textContent.split('/ ')[1]}`; } }); const l = $('.pn [data-luu]'); if (l && !XONG.has(S.viec)) { l.className = 'luu nhap'; l.textContent = 'Nháp · chưa lưu'; } }
  const loi = $('.pn .o.loi textarea, .pn .o.loi input'); if (loi) { loi.focus({ preventScroll: true }); loi.scrollIntoView({ block: 'center' }); }
}
const thanhMenu = (dt) => `<header class="tt"><span class="logo"><b>PISA</b><span>TRACKING</span></span>${dt ? '' : ['Tổng quan', 'Học viên & Lớp', 'Test', 'Công việc', 'Phân tích', 'Tutor'].map((m) => `<span class="m ${(m === 'Công việc') === (S.trang === 'cv') && (m === 'Công việc' || m === 'Học viên & Lớp') ? 'dang' : ''}">${m}</span>`).join('')}<span class="phai">${dt ? '' : `<span class="tim-tt">Tìm học viên, lớp, GV…</span>`}<span class="nut-tt">${ic('chuong')}<i class="cham"></i></span>${dt ? `<span class="nut-tt">${ic('menu')}</span>` : `<span class="ten-tt">${ten(toi())}</span>`}</span></header>`;

/* ---------- trang Công việc ----------
   Chủ SP 30/11: ít bộ lọc. Còn BA thứ: phạm vi (Của tôi · Của GV · Tất cả) · hai chip lọc (Khẩn cấp · Trao đổi với PH) · MỘT dải tab
   (6 nhóm + Đang theo dõi + Chờ duyệt). Không hàng "mục", không cụm "Xem"; "Vừa xong" là mục gập cuối danh sách. */
function veCongViec(dt) {
  const V = VAI[S.vai]; const tat = tapViec(true); const qua = tat.filter(quaHan).length;
  const tenPv = { toi: 'Của tôi', gv: 'Của GV', tat: 'Tất cả' };
  const dau = `<div class="dau-trang"><h1>Công việc</h1>${S.xem === 'viec' ? `<span class="dem">${S.loc === 'khan' ? 'Khẩn cấp · ' : ''}<b>${demDong(tat)}</b> việc${qua ? ` · <span class="qua"><b>${qua}</b> quá hạn</span>` : ''}</span>${ii('Nhãn đỏ Khẩn ở cột hạn: việc khẩn cấp · ✓ đã xong · vòng vàng nét đứt: có nháp.')}` : ''}${V.tao ? `<span class="phai"><button type="button" class="nut nut-chinh" data-a="tao">${V.tao}</button></span>` : ''}</div>`;
  const nKhan = demDong(VIEC.filter((v) => trongPhamVi(v) && v.khan && !v.xong));
  const pv = V.pv.length > 1 ? `<span class="doan" role="group" aria-label="Phạm vi">${V.pv.map((p) => `<button type="button" class="${S.pv === p ? 'on' : ''}" aria-pressed="${S.pv === p}" data-pv="${p}">${tenPv[p]}</button>`).join('')}</span>` : '';
  const loc = nKhan ? `<button type="button" class="nut-chon ${S.loc === 'khan' ? 'on' : ''}" aria-pressed="${S.loc === 'khan'}" data-loc="khan">${khanIc()}<span class="chu">Khẩn cấp</span><span class="so">${nKhan}</span></button>` : ''; /* chủ SP 01/12: bỏ chip Trao đổi với PH */
  const cn = S.vai === 'gdcn' ? `<button type="button" class="o-chon" data-a="menu-gia" aria-label="Chi nhánh">Monbay</button>` : ''; /* N93: ô Chi nhánh giữ khi vai có > 1 chi nhánh */
  const dk = S.xem === 'viec' && (pv || loc || cn) ? `<div class="hang-dk">${pv}${loc ? `<span class="cum" role="group" aria-label="Lọc">${loc}</span>` : ''}${cn}</div>` : ''; /* chủ SP 01/12: Đang theo dõi + Chờ duyệt ở lại trong khung tab */
  let than;
  if (S.tt === 'tai') than = `<div class="cvx" data-cuon="cvx"><div class="trai"><div class="xuong" aria-busy="true" aria-label="Đang tải">${'<i class="ngan"></i><i></i><i></i><i></i>'.repeat(2)}</div></div></div>`;
  else if (S.xem === 'theo') than = `<div class="cvx" data-cuon="cvx"><div class="trai kA" data-cuon="td">${veTheoDoi()}</div></div>`;
  else if (S.xem === 'duyet') than = `<div class="cvx" data-cuon="cvx"><div class="trai kY" data-cuon="cd">${veChoDuyet()}</div></div>`;
  else {
    const phai = !dt && !S.viec && !S.loc && (S.vai === 'gv' || S.vai === 'tvv') && tat.length;
    than = `<div class="cvx ${phai ? 'co-phai' : ''}" data-cuon="cvx"><div class="trai kA" data-cuon="ds">${veDanhSach()}</div>${phai ? `<div class="phai-cot">${S.vai === 'gv' ? lopCuaToi() : hvCuaToi()}</div>` : ''}</div>`;
  }
  return dau + (S.tt === 'tai' ? '' : veTabs()) + dk + than;
}
/* BẢNG NHÓM (chủ SP 01/12): không cuộn ngang, không nút "Thêm". Mọi nhóm luôn thấy: đủ rộng → một hàng; hẹp → tự chia hai hàng ô đều nhau. */
function veTabs() {
  const co = S.tt === 'rong' ? [] : nhomCo(); const dang = S.xem === 'viec' && !S.loc ? nhomDang() : null;
  const o = (chon, data, ten, n, q, lop = '') => `<button type="button" class="tab ${lop}" role="tab" aria-selected="${chon}" ${data}><span class="ten">${ten}</span><span class="bd ${q ? 'do' : ''}">${n || ''}</span></button>`;
  const tabs = co.map((n) => { const ds = VIEC.filter((v) => v.n === n.id && trongPhamVi(v) && !v.xong && khopLoc(v)); return o(n.id === dang, `data-nhom="${n.id}"`, n.ten, demDong(ds), ds.some(quaHan)); });
  const g = tabs.length; /* số nhóm việc */
  const xem = [o(S.xem === 'theo', 'data-xem="theo"', 'Đang theo dõi', tuyenCuaToi().filter(([, t]) => !t.xong).length, false, 'xem')];
  if (VAI[S.vai].duyet) xem.push(o(S.xem === 'duyet', 'data-xem="duyet"', 'Chờ duyệt', DUYET.length, true, 'xem'));
  const n = g + xem.length; const n2 = n <= 4 ? n : Math.ceil(n / 2);
  const con = (c) => { const r = c - (g % c) || c; return r < xem.length ? c : r; }; /* phần còn lại hẹp hơn số ô xem → cả cặp xuống hàng riêng */ /* số cột còn lại của hàng sau các nhóm việc: Đang theo dõi + Chờ duyệt CHIA ĐÔI phần đó */
  const du = (c) => { const r = c - (g % c) || c; return r < xem.length ? r + 1 : 1; }; /* cặp ô xem xuống hàng riêng → nhóm việc cuối kéo hết hàng của nó */
  return `<div class="o-nhom"><div class="tabs" role="tablist" aria-label="Nhóm việc" style="--n:${n};--n2:${n2};--k:${xem.length};--sx:${n <= 4 ? xem.length : con(n2)};--sx3:${con(3)};--dg:${n <= 4 ? 1 : du(n2)};--dg3:${du(3)}">${tabs.join('')}<span class="cap-xem" role="presentation">${xem.join('')}</span></div></div>`;
}
/* dấu nháp: vòng vàng nét đứt (không chữ) — tên đọc màn "Có nháp" */
const dauNhap = () => `<i class="dau-nhap" role="img" aria-label="Có nháp" title="Có nháp"></i>`;
const khanNhan = () => `<span class="nhan-khan">Khẩn</span>`;
/* Chi tiết việc theo lượt test: lượt (đậm) · tuần (mờ, chữ số) · kỹ năng (ô chữ) — ba trường ba dáng, không đếm bài */
const KN_TAT = { Listening: 'L', Reading: 'R', Writing: 'W', Speaking: 'S', Grammar: 'G' };
function chiTiet(ct, kn0, coViec) {
  const p = ct.split(' · '); const viec = coViec ? p.shift() : ''; const tuan = /^W\d [A-Z]{3}$/.test(p[0]) ? p.shift() : '';
  const kn = kn0 ? kn0.split(' ') : tuan && p.length > 1 && /^([LRWS]\d?|Listening|Reading|Writing|Speaking|Grammar)( |$)/.test(p[p.length - 1]) ? p.pop().split(' ') : [];
  if (!tuan && !kn.length && !viec) return ct;
  return `<span class="kt">${viec ? `<span class="vai-viec">${viec}</span>` : ''}${p[0] ? `<b class="luot">${p[0]}</b>` : ''}${tuan ? `<span class="tuan">${tuan}</span>` : ''}${p.length > 1 ? `<span class="them">${p.slice(1).join(' · ')}</span>` : ''}${kn.length ? `<span class="kn-nhom">${kn.map((k) => `<span class="kn" title="${k}">${KN_TAT[k] || k}</span>`).join('')}</span>` : ''}</span>`;
}
function dongViec(v, ds, coPt, laCon) {
  const hv = mang(v); const lo = hv.length > 1; const tay = v.pn === 'tay'; const xong = v.xong || XONG.has(v.id);
  const bac = v.bac ? ` <span class="chip bac" title="Bậc vi phạm">${v.bac}</span>` : ''; const sos0 = v.sos && !laCon ? ` <span class="chip sos${v.sos}" title="SOS ${v.sos}"><span class="sr">SOS ${v.sos}</span><span aria-hidden="true">S${v.sos}</span></span>` : ''; const sos = sos0 + bac; const nhap = (v.nhap || Object.keys(nhapCua(v.id)).length) && !xong ? dauNhap() : '';
  const tc = v.laCha ? tienCon(v) : null; const tayTu = tay && !v.ten; const daXong = xong || v.chaXong; /* tayTu: việc tay không gắn HV → tên việc chiếm cột đầu */
  const ai = laCon ? (v.pn === 'sos-con' ? v.ct : tenViec(v)) : lo ? `<span class="so-hv">${hv.length} HV</span>${sos}${nhap}` : `${hv[0] || ''}${sos}${nhap}`; /* chủ SP 01/12: không bung danh sách HV ở bên trái — bấm dòng là thấy đủ */
  const chinh = tay && v.cha ? VIEC.find((c) => c.id === v.cha) : null;
  const goc = laCon ? '' : chinh ? tenViec(chinh) : tay ? (v.ten || (v.laCha ? '' : v.ct)) : chiTiet([v.viecTen, v.sos ? v.ct.replace(/^SOS \d · /, '') : v.ct].filter(Boolean).join(' · '), v.knDs || v.kn, !!v.viecTen);
  const ct = [tayTu && v.lop ? v.lop : '', goc, tc && tc.tong ? `<span class="nw">${tc.xong}/${tc.tong} việc con</span>` : ''].filter(Boolean).join(' · ');
  const pt = coPt ? `<span class="pt">${tenGiu(v)}</span>` : '';
  const khan = v.khan && !daXong; /* Khẩn cấp = NHÃN đặc ngay ô hạn (không biểu tượng) */
  return `<div class="v ${coPt ? 'co-pt' : ''} ${tayTu ? 'kl' : ''} ${(v.gop || [v.id]).includes(S.viec) ? 'chon' : ''} ${daXong ? 'xong' : ''}" role="button" tabindex="0" data-v="${v.id}" ${v.dt ? `data-dt="${v.dt}"` : ''}><span class="lop">${tayTu ? '' : v.lop}</span><span class="ai">${ai}</span><span class="ct">${ct}</span>${pt}<span class="hn ${khan ? 'khan-o' : ''} ${hanLop(v)}">${khan ? '<b>Khẩn</b>' : ''}${quaHan(v) ? '<span class="sr">quá hạn </span>' : ''}${fmt(v.han)}${v.dt ? chev('di') : ''}</span></div>`
    + (ds.some((c) => c.cha === v.id && laLong(c, ds)) ? `<div class="con con-viec" style="display:grid;grid-template-columns:subgrid">${ds.filter((c) => c.cha === v.id && laLong(c, ds)).map((c) => dongViec(c, ds, coPt, true)).join('')}</div>` : '');
}
/* Speaking chi nhánh khác: gập sẵn dưới mục Speaking; chọn chi nhánh ngay trên thanh */
function cnKhac(coPt) {
  const vs = VIEC.filter((v) => v.cn === S.cn); let moCn = false; try { moCn = localStorage.getItem('v30-cnk') === '1'; } catch (e) {}
  return `<section class="ds ds-cn ${moCn ? '' : 'gap'}" aria-label="Speaking chi nhánh khác"><div class="ds-dau phu-dau"><button type="button" class="gap-nut" data-a="gap-cn" aria-expanded="${moCn}" aria-label="Gập / mở chi nhánh khác">${chev('')}</button><h3>Speaking CN khác</h3><button type="button" class="o-chon" data-a="chon-cn" aria-haspopup="menu" aria-expanded="false" aria-label="Chi nhánh: ${S.cn}">${S.cn}</button><span class="don"><b>${vs.length}</b> việc</span>${ii('Bài Speaking của chi nhánh khác, bạn chấm được. Bài quá hạn hơn 30 ngày đã huỷ chấm, không vào đây.')}</div>${vs.map((v) => dongViec(v, vs, coPt)).join('')}</section>`;
}
function veDanhSach() {
  const ds = tapViec(); const xg = vuaXong();
  if (!ds.length && !xg.length) return `<div class="het-viec">${ic('check')}<b>${S.loc ? 'Không có việc khớp' : 'Hết việc của bạn'}</b></div>`;
  const coPt = S.pv !== 'toi'; const muc = [...new Set(ds.map((v) => v.m))];
  const thuTu = NHOM.flatMap((n) => n.muc); muc.sort((a, b) => thuTu.indexOf(a) - thuTu.indexOf(b));
  let gap = {}; let gapX = true; try { gap = JSON.parse(localStorage.getItem('v30-gap') || '{}'); gapX = localStorage.getItem('v30-gap-xongv') !== '0'; } catch (e) {}
  if (S.moXong) gapX = false;
  const khoi = muc.map((m) => {
    const vs = ds.filter((v) => v.m === m); const goc = vs.filter((v) => !laLong(v, ds)); const q = vs.filter(quaHan).length;
    const laBai = DON_VI[m]; const tong = laBai ? vs.reduce((s, v) => s + (v.sl || 1), 0) : new Set(vs.flatMap(mang)).size; const n = demDong(vs);
    const don = !laBai && tong > n && !vs.some((v) => v.pn === 'tay') ? ` · <b>${tong}</b> HV` : '';
    const g = gap[S.vai + m];
    return `<section class="ds ${g ? 'gap' : ''}" aria-label="${m}"><div class="ds-dau"><button type="button" class="gap-nut" data-gap="${m}" aria-expanded="${!g}" aria-label="Gập / mở ${m}">${chev('')}</button><h3>${m}</h3>${n ? `<span class="don"><b>${n}</b> việc${don}</span>` : ''}${q ? `<span class="qua-chu">${q} quá hạn</span>` : ''}</div>${goc.filter((v) => gopCua(v)[0].id === v.id).map((v) => { const g = gopCua(v); return dongViec(g.length > 1 ? dongGop(g) : v, ds, coPt); }).join('')}</section>${m === 'Speaking' && !S.loc ? cnKhac(coPt) : ''}`;
  }).join('');
  const dangChay = S.pv === 'toi' && S.vai === 'gv' && nhomDang() === 'case' && !S.loc ? `<section class="ds" aria-label="PA đang chạy"><div class="ds-dau phu-dau"><h3>PA đang chạy</h3>${ii('PA chưa tới hạn ghi kết quả. Không tính là việc.')}</div><div class="v" role="button" tabindex="0" data-a="toast" data-t="Mở form Ghi kết quả PA (Lưu nháp cạnh Lưu)"><span class="lop">MB FT 101</span><span class="ai">Lê Hoàng Anh${dauNhap()}</span><span class="ct">${chiTiet('Tăng cường bài tập · 2/6 buổi', 'Listening')}</span><span class="hn">12/12/2026</span></div></section>` : '';
  const daXong = xg.length ? `<section class="ds ${gapX ? 'gap' : ''}" aria-label="Vừa xong"><div class="ds-dau phu-dau"><button type="button" class="gap-nut" data-gap-xong="v" aria-expanded="${!gapX}" aria-label="Gập / mở Vừa xong">${chev('')}</button><h3>Vừa xong 7 ngày</h3><span class="don"><b>${xg.length}</b> việc</span></div>${xg.map((v) => dongViec(v, xg, coPt)).join('')}</section>` : '';
  return `<div class="lg lg5 ${coPt ? 'co-pt' : ''}"><div class="cot-dau" aria-hidden="true">${ds.length && ds.every((v) => v.pn === 'tay') ? '<span>Việc</span><span></span>' : '<span>Lớp</span><span>HV</span>'}<span>Chi tiết</span>${coPt ? '<span>Phụ trách</span>' : ''}<span>Hạn</span></div>${khoi}${dangChay}${daXong}</div>`;
}
const lopCuaToi = () => `<section class="ds lct" aria-label="Lớp của tôi"><div class="ds-dau"><h3>Lớp của tôi</h3></div><table class="bang"><colgroup><col class="c-lop"><col class="c-day"><col class="c-test"><col></colgroup><thead><tr><th>Lớp</th><th>Dạy</th><th>Test</th><th class="phai-c">Việc cần làm</th></tr></thead><tbody>${[['MB FT 101', 'GVCN · L R', 'MT2 · W4 NOV', [['Nhập điểm', 11, 'c1'], ['Case', 4, 'k2']]], ['MB FT 102', 'L R', 'MT1 · W4 NOV', [['Nhập điểm', 50, 'c1b']]], ['MB BE 03', 'Listening', 'Progress · W4 NOV', [['Nhập điểm', 4, 'c2']]]].map(([l, d, t, vs]) => `<tr><td><a class="ma" href="#" data-a="toast" data-t="Mở hồ sơ lớp ${l}">${l}</a></td><td>${d}</td><td><span class="nw">${t}</span></td><td><span class="viec-c">${vs.map(([n, s, id]) => `<button type="button" class="chip" data-mo-viec="${id}">${n}<b>${s}</b></button>`).join('')}</span></td></tr>`).join('')}</tbody></table></section>`;
const hvCuaToi = () => `<section class="ds lct" aria-label="HV của tôi"><div class="ds-dau"><h3>HV của tôi</h3></div><table class="bang"><colgroup><col style="width:44%"><col><col></colgroup><thead><tr><th>HV</th><th>Lớp</th><th class="phai-c">Việc cần làm</th></tr></thead><tbody>${[['Nguyễn Minh An', 'MB FT 101', [['Trao đổi với PH', 1, 'sos1b']]], ['Ngô Bảo Châu', 'MB FT 101', [['Trao đổi với PH', 1, 'b1'], ['Thi thật', 1, 'h6']]], ['Bùi Khánh Linh', 'MB FT 102', [['Bước tiếp', 1, 'h7']]], ['Lê Hoàng Anh', 'MB FT 101', [['Ngày thi', 1, 'h5']]]].map(([h, l, vs]) => `<tr><td><a class="ten-hv" href="#" data-a="toast" data-t="Mở hồ sơ ${h}">${h}</a></td><td>${l}</td><td><span class="viec-c">${vs.map(([n, s, id]) => `<button type="button" class="chip" data-mo-viec="${id}">${n}<b>${s}</b></button>`).join('')}</span></td></tr>`).join('')}</tbody></table></section>`;

/* ---------- Đang theo dõi: MỘT dòng mỗi tuyến ---------- */
function veTheoDoi() {
  const ds = tuyenCuaToi(); const mo = ds.filter(([, t]) => !t.xong); const xong = ds.filter(([, t]) => t.xong);
  if (!ds.length) return `<div class="het-viec"><b>Chưa theo dõi tuyến nào</b><span>Làm xong phần mình, tuyến tự vào đây.</span></div>`;
  const dong = ([id, t]) => {
    const dang = t.buoc.filter((b) => b[0] === 'dang'); const han = dang.map((b) => b[4]).filter(Boolean).sort((a, b) => a.split('/').reverse().join('').localeCompare(b.split('/').reverse().join('')))[0] || ''; const kh = dang.some((b) => b[5] === 'qua') ? 'qua' : dang.some((b) => b[5] === 'gan') ? 'gan' : '';
    const giua = t.xong ? `Xong ${t.xong}` : dang.length > 1 ? `<button type="button" class="nhv" data-bung="${id}" aria-expanded="${S.mo.includes(id)}">${dang.length} bước đang làm${chev('')}</button>` : `${dang[0][1]} · ${dang[0][3] === toi() ? 'Bạn' : ten(dang[0][3])}`;
    return `<div class="v ${S.td === id ? 'chon' : ''} ${S.mo.includes(id) ? 'mo' : ''}" role="button" tabindex="0" data-td="${id}"><span class="lop">${t.lop}</span><span class="ai">${t.hv}</span><span class="ct">${giua}</span><span class="hn ${kh}">${t.xong ? '' : han}</span></div>${S.mo.includes(id) ? `<div class="con">${dang.map((b) => `<div class="v" role="button" tabindex="0" data-td="${id}"><span class="lop"></span><span class="ai">${b[1]}</span><span class="ct">${b[3] === toi() ? 'Bạn' : ten(b[3])}</span><span class="hn ${b[5] || ''}">${b[4]}</span></div>`).join('')}</div>` : ''}`;
  };
  const loai = [...new Set(mo.map(([, t]) => t.loai))];
  let gapX = true; let gapTd = {}; try { gapX = localStorage.getItem('v30-gap-xong') !== '0'; gapTd = JSON.parse(localStorage.getItem('v30-gap') || '{}'); } catch (e) {}
  return `<div class="lg lg5"><div class="cot-dau" aria-hidden="true"><span>Lớp</span><span>HV</span><span>Bước đang mở · người giữ</span><span>Hạn</span></div>${loai.map((l) => { const hang = ([, t]) => { const dg = t.buoc.filter((b) => b[0] === 'dang'); return dg.some((b) => (VIEC.find((v) => v.id === b[6]) || {}).khan) ? 0 : dg.some((b) => b[5] === 'qua') ? 1 : 2; }; /* cùng thứ tự với danh sách việc: Khẩn → quá hạn → lớp */
    const vs = mo.filter(([, t]) => t.loai === l).sort((a, b) => hang(a) - hang(b) || a[1].lop.localeCompare(b[1].lop)); const g = gapTd['td' + l]; return `<section class="ds ${g ? 'gap' : ''}" aria-label="${l}"><div class="ds-dau"><button type="button" class="gap-nut" data-gap="td${l}" data-tho="1" aria-expanded="${!g}" aria-label="Gập / mở ${l}">${chev('')}</button><h3>${l}</h3><span class="don"><b>${vs.length}</b> tuyến</span></div>${vs.map(dong).join('')}</section>`; }).join('')}${xong.length ? `<section class="ds ${gapX ? 'gap' : ''}" aria-label="Vừa xong"><div class="ds-dau" style="border-left-color:var(--text-faint)"><button type="button" class="gap-nut" data-gap-xong aria-expanded="${!gapX}" aria-label="Gập / mở Vừa xong">${chev('')}</button><h3>Vừa xong 7 ngày</h3><span class="don"><b>${xong.length}</b> tuyến</span></div>${xong.map(dong).join('')}</section>` : ''}</div>`;
}
/* ---------- Chờ duyệt (giữ khuôn v24: mở tại dòng, Từ chối · Duyệt trên dòng) ---------- */
const veChoDuyet = () => `<section class="ds cd" aria-label="Chờ bạn duyệt"><div class="ds-dau"><h3>Chờ bạn duyệt</h3><span class="don"><b>${DUYET.length}</b> yêu cầu</span><span class="qua-chu">1 quá hạn</span></div>${DUYET.map((d, i) => `<div class="yc ${S.mo.includes('d' + i) ? 'mo' : ''}"><div class="yc-dong" role="button" tabindex="0" data-bung="d${i}"><span class="ai">${d.hv} <span class="lop">${d.lop}</span></span><span class="vd dim">${d.vd} · ${d.gui === 'máy' ? 'Máy báo' : ten(d.gui)}</span><span class="hn ${mucHan(d.han)}">${fmt(d.han)}</span><span class="yc-nut">${d.nhac ? `<button type="button" class="nut nut-nho" data-a="toast" data-t="Đã nhắc GVCN">Nhắc</button>` : `<button type="button" class="nut nut-nho" data-a="toast" data-t="Mở ô lý do từ chối">Từ chối</button><button type="button" class="nut nut-nho nut-chinh" data-a="toast" data-t="Đã duyệt · Hoàn tác">Duyệt</button>`}</span></div>${S.mo.includes('d' + i) ? `<div class="yc-ct"><div class="kv2"><span>Lý do</span><span>GVCN đề nghị ${d.vd.toLowerCase()}.</span></div>${d.tuyen ? khoiTuyen(d.tuyen) : ''}</div>` : ''}</div>`).join('')}</section>`;

/* ---------- Hồ sơ HV (rút gọn): CÙNG khối Tuyến với panel Công việc ---------- */
const veHoSo = () => `<div class="hs-dau"><h1>Nguyễn Minh An</h1><div class="phu"><span>MB FT 101</span><span>Target 6.5</span><span>TVV Phan Mai</span></div><span class="chip sos3">SOS 3</span></div><div class="tabs hs-tabs" role="tablist">${['Tổng quan', 'Điểm', 'Case', 'Ý thức & Phối hợp'].map((t, i) => `<button type="button" class="tab" role="tab" aria-selected="${i === 3}">${t}</button>`).join('')}</div><div class="cvx" data-cuon="cvx"><div class="trai" data-cuon="hs" style="display:grid;gap:16px;align-content:start"><section class="ds" aria-label="Phối hợp SOS"><div class="ds-dau"><h3>Phối hợp SOS</h3><span class="don">MT2 · W4 NOV · <b>1/4</b> việc con</span></div><div class="hs-dong" role="button" tabindex="0" data-mo-viec="sos1" style="display:grid"><span class="t">SOS · Nguyễn Minh An</span><span class="cc"><i class="x"></i><i class="d"></i><i class="d"></i><i class="x"></i><i class="d"></i></span><span class="d">3 bước đang làm · Trần Ngọc Hà</span><span class="hn gan">02/12/2026</span></div><div class="hs-khay">${khoiTuyen('sos1')}</div></section><section class="ds" aria-label="Ý thức"><div class="ds-dau"><h3>Ý thức</h3><span class="don">chưa có vi phạm</span></div></section></div></div>`;

/* ---------- KHUNG PANEL CHUNG (mọi loại việc) ---------- */
/* Hoàn thành bật / tắt: việc liên phòng ban, việc giao tay, việc chỉ cần ghi kết quả rồi báo xong. Việc có luồng riêng (chấm, Case, PA, Báo cáo PH, bàn giao, lộ trình…) tự lưu / giữ nút của luồng. */
const VIEC_HT = /^(tay|sos-cha|sos-con|bao-ph|bao-ph-lo|xep-lich|ket-qua-hop|tinh-hinh|nhan-tin|da-thuc-hien)$/;
const theoCua = (v) => v._theo || (v.tuyen ? TUYEN[v.tuyen].theo.filter((k) => k !== v.giu) : v.giao ? [v.giao] : []);
const nhanTheo = (ds) => (ds.length ? `<b>${ds.slice(0, 2).map(tenNgan).join(', ')}</b>${ds.length > 2 ? ` +${ds.length - 2}` : ''}` : 'Thêm người') + chev('xo');
/* FORM GIAO VIỆC (chủ SP 01/12: "như form của Base"): tên · người · hạn · theo dõi · mục · mô tả · việc con có người + hạn */
function panelTao() {
  RO = false; const muc = NHOM.flatMap((n) => n.muc);
  const con = (t, ng, h) => `<div class="tao-con"><span class="o"><input placeholder="Tên việc con" value="${t}" aria-label="Tên việc con"></span><button type="button" class="o-bam" data-a="menu-gia">${ng}</button>${oNgay(h, 'Hạn việc con')}<button type="button" class="vuong" data-a="xoa-con" aria-label="Xoá việc con">${ic('x')}</button></div>`;
  return `<aside class="pn pn-tao" role="dialog" aria-label="Việc mới"><header class="pn-dau"><button type="button" class="vuong quay" data-a="dong" aria-label="Quay lại">${ic('lui')}</button><div class="td"><h2 tabindex="-1">Việc mới</h2></div><div class="goc"><button type="button" class="vuong" data-a="dong" aria-label="Đóng">${ic('x')}</button></div></header>
  <div class="pn-than" data-cuon="pn-tao">
    <span class="o tao-ten"><input placeholder="Tên công việc" aria-label="Tên công việc" data-toi="ten"></span>
    <div class="kgv tao-kgv"><span class="cum"><span class="lb">Phụ trách</span><button type="button" class="o-bam" data-a="menu-gia"><b>Chọn người</b>${chev('xo')}</button></span><span class="cum"><span class="lb">Hạn</span>${oNgay('', 'Hạn')}</span><span class="cum"><button type="button" class="nut-khan" aria-pressed="false" data-a="bat-khan">${khanIc()}Khẩn cấp</button></span><span class="cum c-theo"><span class="lb">Theo dõi</span><button type="button" class="o-bam" data-a="menu-gia">Thêm người${chev('xo')}</button></span></div>
    <div class="hang2">${tr('Mục', `<button type="button" class="o-chon" data-a="chon-muc" aria-haspopup="menu" aria-expanded="false">Khác</button>`, { i: 'Việc giao tay đặt được vào bất kỳ mục nào đang có. Không chọn thì vào Khác.' })}${tr('Lớp / HV liên quan', oChu('Tìm lớp, HV', { lop: 'go' }))}</div>
    ${vb('Mô tả', '', true, 'Thêm mô tả')}
    <div class="vcon"><h4>Việc con</h4>${con('', 'Chọn người', '')}<button type="button" class="nut nut-ma nut-nho vc-them" data-a="them-con-tao">${ic('plus')}Thêm việc con</button></div>
    ${tr('Lặp lại', oChon('Không lặp'))}
  </div>
  <footer class="pn-chan"><span class="luu" data-luu></span><div class="phai"><button type="button" class="nut" data-a="dong">Huỷ</button><button type="button" class="nut nut-chinh" data-a="tao-luu">Giao việc</button></div></footer></aside>`;
}
function khungPanel() {
  if (S.tao) return panelTao();
  if (S.td) return panelTuyen();
  const v = VIEC.find((x) => x.id === S.viec);
  if (!v) return `<aside class="pn" role="dialog" aria-label="Việc"><header class="pn-dau"><button type="button" class="vuong quay" data-a="dong" aria-label="Quay lại">${ic('lui')}</button><div class="td"><h2>Công việc</h2></div><div class="goc"><button type="button" class="vuong" data-a="dong" aria-label="Đóng">${ic('x')}</button></div></header><div class="pn-than"><div class="het-viec"><b>Việc này đã xong hoặc đã đổi</b><button type="button" class="nut" data-a="dong">Về danh sách</button></div></div></aside>`;
  RO = !suaDuoc(v);
  const r = S.dangTai === v.id ? { than: `<div class="xuong" aria-busy="true" aria-label="Đang tải"><i class="ngan"></i><i></i><i></i><i></i></div>` } : PN[v.pn](v);
  const nhomGop = gopCua(v); if (nhomGop.length > 1 && r.than) r.than = `<div class="hai-cot"><div class="ds-hv" role="listbox" aria-label="Chọn HV"><div class="dau">HV · ${nhomGop.length}</div>${nhomGop.map((x) => `<button type="button" role="option" aria-selected="${x.id === v.id}" aria-current="${x.id === v.id}" data-mo-case="${x.id}">${x.hv}${XONG.has(x.id) || x.xong ? dauXong() : ''}</button>`).join('')}</div><div class="khoi" style="display:grid;gap:12px">${r.than}</div></div>`;
  const t = toi(); const quyenDoi = !RO && DOI_DUOC.test(v.ma) && (v.giu === t || v.giao === t || S.ql);
  const cha = []; for (let c = VIEC.find((x) => x.id === v.cha); c; c = VIEC.find((x) => x.id === c.cha)) cha.unshift(c);
  const duongCha = cha.length ? `<nav class="duong-cha" aria-label="Việc chính">${cha.map((c) => `<button type="button" data-mo="${c.id}">${tenViec(c)}</button>${chev('')}`).join('')}</nav>` : '';
  const daXong = XONG.has(v.id) || !!v.xong || !!v.chaXong;
  /* MỘT nút Hoàn thành cho mọi việc, cùng chỗ (đầu khối việc); bấm lại = mở lại. Chân panel chỉ còn nút của từng bước (HV tiếp, Xuất…). */
  const conMo = moiCon(v.id).filter((c) => !c.xong && !XONG.has(c.id)).length; /* chủ SP 02/12: việc chính xong mà còn việc con mở → ghi ngay cạnh nút */
  const coHt = VIEC_HT.test(v.pn); const vuaXong1 = XONG.has(v.id);
  const nhan = coHt ? (/HV tiếp ›/.test(r.nut || '') ? r.nut : '') : vuaXong1 ? 'Việc tiếp ›' : r.nut;
  const nut = nhan && !RO && !r.hoi ? `<button type="button" class="nut nut-chinh ${S.tt === 'dang-luu' ? 'dang-luu' : ''}" data-a="${coHt ? 'buoc' : vuaXong1 || (/tiếp ›$/.test(nhan) && !/^Lưu|^Xác nhận/.test(nhan)) ? 'viec-tiep' : 'chinh'}" ${S.tt === 'dang-luu' ? 'disabled' : ''}>${nhan}</button>` : '';
  const ht = !coHt ? '' : RO ? (daXong ? `<span class="nut-ht tinh">${ic('check')}Hoàn thành</span>` : '') : `<button type="button" class="nut-ht" aria-pressed="${daXong}" data-a="ht" aria-label="${daXong ? 'Hoàn thành — bấm để mở lại' : 'Đang làm — bấm khi hoàn thành'}">${daXong ? ic('check') : '<i class="vong" aria-hidden="true"></i>'}${daXong ? 'Hoàn thành' : 'Đang làm'}</button>${daXong && conMo ? `<span class="ht-con">còn ${conMo} việc con</span>` : ''}`;
  const khan = KHAN_DUOC.test(v.ma) ? (!RO && (v.giao === t || S.ql) ? `<button type="button" class="nut-khan" aria-pressed="${!!v.khan}" data-a="khan">${khanIc()}Khẩn cấp</button>` : v.khan ? `<span class="nut-khan tinh">${khanIc()}Khẩn cấp</span>` : '') : '';
  const theo = theoCua(v);
  const kgv = `<div class="kgv kgv3 ${ht ? 'co-ht' : ''}">${ht ? `<span class="cum cum-ht"><span class="lb">Trạng thái</span><span class="gt">${ht}</span></span>` : ''}<span class="cum c-pt"><span class="lb">Phụ trách</span>${quyenDoi ? `<button type="button" class="o-bam" data-a="doi-nguoi" aria-haspopup="menu" aria-expanded="false" aria-label="Phụ trách: ${ten(v.giu)}"><b>${ten(v.giu)}</b>${chev('xo')}</button>` : `<span class="o-bam khoa"><b>${tenGiu(v)}</b></span>`}</span>
    <span class="cum c-han"><span class="lb">Hạn</span><span class="gt">${!quyenDoi && !v.han ? '<span class="o-bam khoa">–</span>' : ''}${quyenDoi || v.han ? `${quyenDoi ? `<button type="button" class="o-bam han ${hanLop(v)}" data-a="doi-han" aria-haspopup="dialog" aria-expanded="false" aria-label="Hạn: ${v.han ? fmt(v.han) : 'chưa đặt'}">${v.han ? fmt(v.han) : 'Đặt hạn'}</button>` : `<span class="o-bam khoa han ${hanLop(v)}">${v.han ? fmt(v.han) : '–'}</span>`}` : ''}${khan || ''}${v.chaKhan ? '<span class="cha-khan">việc chính khẩn</span>' : ''}</span></span>
    ${!RO || theo.length ? `<span class="cum c-theo"><span class="lb">Theo dõi</span>${RO ? `<span>${theo.map(tenNgan).join(', ')}</span>` : `<button type="button" class="o-bam" data-a="doi-theo" aria-haspopup="menu" aria-expanded="false" aria-label="Theo dõi">${nhanTheo(theo)}</button>`}</span>` : '<span class="cum c-theo"><span class="lb">Theo dõi</span><span class="o-bam khoa">–</span></span>'}</div>`;
  const nk = [v.khan ? ['29/11/2026', `${ten(v.giao || 'vy')} bật Khẩn cấp`] : null, RO || v.giu === t ? null : ['30/11/2026', `${ten(t)} mở việc · phụ trách vẫn là ${tenGiu(v)}`], ['27/11/2026', v.giao ? `${ten(v.giao)} giao cho ${ten(v.giu)}` : 'Máy tạo việc theo luật']].filter(Boolean);
  const chiTiet = `<details class="gap" data-nho="ct"><summary><span class="ten-gap">Nhật ký</span><span class="tom"><span>Người giao</span><span>Theo dõi</span><span>Lịch sử</span></span>${chev('')}</summary><div class="gap-than"><div class="kv3"><span>Người giao</span><span>${v.giao ? ten(v.giao) : 'Máy · theo luật'}</span><span>Theo dõi</span><span>${theo.length ? theo.map(ten).join(' · ') : 'Chưa có'}</span></div><ul class="ls">${nk.map(([n, c]) => `<li><time>${n}</time><span>${c}</span></li>`).join('')}</ul></div></details>`;
  const luu = S.tt === 'dang-luu' ? '<span class="luu dang">Đang lưu…</span>' : S.tt === 'loi-luu' ? `<span class="luu loi" role="alert">Chưa lưu được. Chữ đang gõ còn nguyên. <button type="button" class="nut nut-ma" data-a="thu-lai">Thử lại</button></span>` : (vuaXong1 && !coHt) || S.tt === 'da-luu' ? '<span class="luu da">✓ Đã lưu 15:40</span>' : RO ? `<span class="luu">${aiLamDuoc(v)}</span>` : r.luu || '<span class="luu" data-luu></span>';
  MENU_VIEC = (RO ? [] : r.menu || []).concat(quyenDoi && N58.test(v.ma) && !/^(tay|sos-cha)$/.test(v.pn) ? [['Thêm mô tả', 'them-mo-ta']] : []);
  const hv1 = mang(v).length === 1 && v.pn !== 'tay' ? mang(v)[0] : null;
  let tieuHtml = r.tieu || `${tenViec(v)} · ${mang(v).length > 1 ? mang(v).length + ' HV' : mang(v)[0]}`;
  if (hv1 && tieuHtml.includes(hv1)) tieuHtml = tieuHtml.replace(hv1, `<a href="#" data-a="toast" data-t="Mở hồ sơ HV">${hv1}</a>`);
  const coLop = !!v.lop && tieuHtml.includes(v.lop);
  if (coLop) tieuHtml = tieuHtml.replace(v.lop, `<a href="#" data-a="toast" data-t="Mở hồ sơ lớp">${v.lop}</a>`);
  tieuHtml = tieuHtml.replace(/(MB|BC|CP|HD|UB) ([A-Z]{2,4}) (\d+)/g, '$1\u00a0$2\u00a0$3');
  const meta = [v.lop && !coLop ? `<a href="#" data-a="toast" data-t="Mở hồ sơ lớp ${v.lop}">${v.lop}</a>` : '', v.pn === 'tay' || !(r.ct ?? v.ct) ? '' : `<span>${r.ct ?? v.ct}</span>`, r.buoc ? `<span class="buoc">${r.buoc}</span>` : ''].filter(Boolean).join('');
  return `<aside class="pn ${S.tuTd ? 'co-lui' : ''}" role="dialog" aria-label="${r.tieu || tenViec(v)}"><header class="pn-dau"><button type="button" class="vuong quay" data-a="${S.tuTd ? 'lui' : 'dong'}" aria-label="${S.tuTd ? 'Về tuyến' : 'Quay lại'}">${ic('lui')}</button><div class="td">${duongCha}<h2 tabindex="-1">${tieuHtml}</h2><div class="meta">${meta}</div></div><div class="goc">${r.i ? ii(r.i) : ''}${MENU_VIEC.length ? `<button type="button" class="vuong" data-a="menu-viec" aria-haspopup="menu" aria-expanded="false" aria-label="Thao tác khác">${ic('them')}</button>` : ''}<button type="button" class="vuong" data-a="dong" aria-label="Đóng">${ic('x')}</button></div></header>${kgv}<div class="pn-than" data-cuon="pn-${v.id}">${r.than}${S.dangTai === v.id ? '' : chiTiet}</div>${r.hoi || ''}<footer class="pn-chan ${!nut && (RO || !r.phu) ? 'chi-luu' : ''}">${luu}<div class="phai">${RO ? '' : r.phu || ''}${nut}${S.tt === 'cuoi' ? ii('Số bài còn lại không tính ô vắng và ô đã huỷ.') : ''}</div></footer><div class="ban-phim" aria-hidden="true">Bàn phím</div></aside>`;
}
function panelTuyen() {
  const t = TUYEN[S.td]; const r = PN['theo-doi'](t, S.td);
  return `<aside class="pn" role="dialog" aria-label="${t.ten}"><header class="pn-dau"><button type="button" class="vuong quay" data-a="dong" aria-label="Quay lại">${ic('lui')}</button><div class="td"><h2 tabindex="-1">${t.ten}</h2><div class="meta"><a href="#" data-a="toast" data-t="Mở hồ sơ lớp ${t.lop}">${t.lop}</a>${r.buoc ? `<span class="buoc">${r.buoc}</span>` : ''}</div></div><div class="goc"><button type="button" class="vuong" data-a="dong" aria-label="Đóng">${ic('x')}</button></div></header><div class="pn-than" data-cuon="pn-td">${r.than}</div><footer class="pn-chan"><span class="luu"></span><div class="phai">${r.phu}</div></footer></aside>`;
}

/* ---------- danh mục 78 loại (ngoài giao diện) ---------- */
const veDanhMuc = () => `<div class="dm"><p><b>Danh mục loại việc</b> — ${DANH_MUC.length} dòng của 3 tệp kiểm kê. Bấm một dòng để mở biến thể panel của loại đó (đổi sẵn vai + phạm vi). Dòng xám không là dòng Công việc.</p><table><thead><tr><th>Mã</th><th>Loại việc</th><th>Nhóm</th><th>Mục</th><th>Người làm</th><th>Thân panel</th><th>Ghi chú</th></tr></thead><tbody>${DANH_MUC.map(([ma, t, n, m, ai, pn, , gc]) => { const co = viecCuaMa(ma); const tn = (NHOM.find((x) => x.id === n) || {}).ten || n; return `<tr class="${co ? '' : 'khong'}" ${co ? `data-ma="${ma}" tabindex="0"` : ''}><td><code>${ma}</code></td><td>${t}</td><td>${tn}</td><td>${m}</td><td>${ai}</td><td><code>${pn}</code></td><td>${gc}</td></tr>`; }).join('')}</tbody></table></div>`;
const viecCuaMa = (ma) => VIEC.find((v) => v.id === MA_PHU[ma]) || VIEC.find((v) => v.ma === ma) || (/^D[1-3]$|^Y4$/.test(ma) ? { duyet: 1 } : /^D5/.test(ma) ? { theo: 1 } : ma === 'K12' ? { id: 'k7', n: 'case', giu: 'ha' } : null);
function moTheoMa(ma) {
  const v = viecCuaMa(ma); if (!v) return;
  if (v.duyet) return day({ ...MAC_DINH, vai: 'head', xem: 'duyet', mo: ['d' + Math.max(0, DUYET.findIndex((d) => d.ma === ma))] });
  if (v.theo) return day({ ...MAC_DINH, vai: 'head', xem: 'theo', td: 'sos1' });
  const vai = Object.keys(VAI).find((k) => VAI[k].nguoi === v.giu) || 'head';
  day({ ...MAC_DINH, vai, pv: VAI[vai].nguoi === v.giu ? 'toi' : VAI[vai].pv.includes('tat') ? 'tat' : 'toi', nhom: v.n, viec: v.dt ? null : v.id });
}

/* ---------- vỏ: mục lục + ghi chú + điều khiển (NGOÀI giao diện) ---------- */
function veBen() {
  const m = MUC_LUC.flatMap((g) => g[1]).find((x) => x.id === S.mk) || MUC_LUC[0][1][0];
  const g = m.g; const nh = { XM: '', 'Đề xuất': 'dx', 'Chờ máy chủ': 'cho' };
  $('#ghi-chu').innerHTML = `<h2>${m.t}</h2><dl><dt>Trang</dt><dd>${g[0]}</dd><dt>Vai</dt><dd>${g[1]}</dd><dt>Thử</dt><dd>${g[2]}</dd><dt>Khác</dt><dd>${g[3]}</dd></dl>${g[4] ? `<p style="margin:0">${g[4].map((x) => `<span class="nh ${nh[x.split(':')[0]] ?? ''}">${x.split(':')[0]}</span>${x.split(':').slice(1).join(':')}`).join('<br>')}</p>` : ''}`;
  $('#muc-luc').innerHTML = MUC_LUC.map(([ten, ds]) => `<h3>${ten}</h3>${ds.map((x) => `<a href="#mk=${x.id}" data-mk="${x.id}" aria-current="${x.id === S.mk}">${x.t}</a>`).join('')}`).join('');
}
function veDk() {
  const nhom = (ten, khoa, ds) => `<label>${ten}<span class="che-mk" role="group">${ds.map(([k, t]) => `<button type="button" data-dk="${khoa}" data-gt="${k}" aria-pressed="${String(S[khoa]) === String(k)}">${t}</button>`).join('')}</span></label>`;
  $('#dieu-khien').innerHTML = `<button type="button" class="nut-mk" data-dk="anMl" data-gt="${!S.anMl}">${S.anMl ? 'Hiện mục lục' : 'Ẩn mục lục'}</button>` + nhom('Vai', 'vai', Object.entries(VAI).map(([k, v]) => [k, v.nhan])) + nhom('Khung', 'kb', [['1440', '1440'], ['1280', '1280'], ['375', '375']]) + nhom('Màu', 'mau', [['toi', 'Tối'], ['sang', 'Sáng']]) + nhom('Panel', 'pn', [['60', '60 %'], ['720', '720 px']]);
}
function moMk(id) {
  const m = MUC_LUC.flatMap((g) => g[1]).find((x) => x.id === id); if (!m) return;
  XONG.clear(); Object.keys(DA_HV).forEach((k) => delete DA_HV[k]); S.hv = null; HT = null; ve.daVe = false;
  day({ ...MAC_DINH, mk: id, kb: m.s.kb || (S.kb === '375' ? '1440' : S.kb), ...m.s });
}

/* ---------- hộp nổi: ⓘ + menu. Nằm trong khung, tự lật lên / kẹp mép, Esc đóng ---------- */
let noiNeo = null;
function moNoi(neo, html, lop = '') {
  dongNoi(); const k = $('#khung > *'); if (!k) return;
  k.insertAdjacentHTML('beforeend', `<div class="noi ${lop}" role="${lop ? 'menu' : 'tooltip'}" id="noi" style="position:absolute">${html}</div>`);
  const h = $('#noi'); const kr = k.getBoundingClientRect(); const r = neo.getBoundingClientRect();
  const cao = h.offsetHeight; const rong = h.offsetWidth;
  let top = r.bottom - kr.top + 6; if (top + cao > kr.height - 8) top = Math.max(8, r.top - kr.top - cao - 6);
  let left = Math.min(Math.max(8, r.left - kr.left + r.width / 2 - rong / 2), kr.width - rong - 8);
  h.style.top = top + 'px'; h.style.left = left + 'px'; noiNeo = neo;
  if (lop) { neo.setAttribute('aria-expanded', 'true'); const f = h.querySelector('input, button'); if (f) f.focus({ preventScroll: true }); } else neo.setAttribute('aria-describedby', 'noi');
}
function dongNoi(traFocus) { const h = $('#noi'); if (h) h.remove(); if (noiNeo) { noiNeo.removeAttribute('aria-describedby'); if (noiNeo.hasAttribute('aria-expanded')) noiNeo.setAttribute('aria-expanded', 'false'); if (traFocus) noiNeo.focus(); } noiNeo = null; }
document.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-i]'); if (b && noiNeo !== b) moNoi(b, b.dataset.i); });
document.addEventListener('mouseout', (e) => { const b = e.target.closest('[data-i]'); if (b && noiNeo === b && !b.dataset.ghim) dongNoi(); });
document.addEventListener('focusin', (e) => { const b = e.target.closest('[data-i]'); if (b && noiNeo !== b) moNoi(b, b.dataset.i); const o = e.target.closest('.dt .pn input, .dt .pn textarea, .dt .pn [contenteditable="true"]'); if (o) { $('.dt').classList.add('go-phim'); setTimeout(() => o.scrollIntoView({ block: 'center' }), 0); } });
document.addEventListener('focusout', (e) => { const b = e.target.closest('[data-i]'); if (b && noiNeo === b && !b.dataset.ghim) dongNoi(); if (e.target.closest('.dt .pn')) setTimeout(() => { const d = $('.dt'); if (d && !d.contains(document.activeElement)) d.classList.remove('go-phim'); else if (d && !document.activeElement.matches('input, textarea, [contenteditable="true"]')) d.classList.remove('go-phim'); }, 0); });
document.addEventListener('keydown', (e) => {
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.closest('#noi.menu')) { const ds = [...document.querySelectorAll('#noi.menu button, #noi.menu input')]; const i = ds.indexOf(document.activeElement); const k = ds[(i + (e.key === 'ArrowDown' ? 1 : ds.length - 1)) % ds.length]; if (k) { e.preventDefault(); k.focus(); } return; }
  if (e.key === 'Escape') { if ($('#noi')) return dongNoi(true); if (S.viec || S.td || S.tao) return dongPanel(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"], .vb-nd.bam:not([contenteditable="true"])')) { e.preventDefault(); e.target.click(); }
});
function dongPanel() { if (S.tuDs) history.back(); else day({ viec: null, td: null, tao: false, tt: null, dangTai: null, tuDs: false }, true); }
function moViec(id, o = {}) {
  const dangMo = S.viec || S.td;
  const p = { viec: id, td: null, tt: o.tt || null, dangTai: null, tuDs: dangMo ? S.tuDs : true, ...o.them };
  if (S.tt === 'cham-phan-hoi') { p.dangTai = id; p.tt = 'cham-phan-hoi'; setTimeout(() => { if (S.dangTai === id) { S.dangTai = null; ve(); } }, 1400); }
  day(p, !!dangMo);
}

/* ---------- bấm ---------- */
document.addEventListener('click', (e) => {
  const t = e.target; const g = (s) => t.closest(s);
  if (!g('#noi') && !g('[data-i]') && !g('[data-a="doi-nguoi"], [data-a="doi-han"], [data-a="menu-viec"], [data-a="menu-gia"]')) dongNoi();
  let b;
  if ((b = g('[data-i]'))) { e.preventDefault(); if (b.dataset.ghim) { delete b.dataset.ghim; dongNoi(); } else { b.dataset.ghim = 1; moNoi(b, b.dataset.i); } return; }
  if ((b = g('[data-mk]'))) { e.preventDefault(); return moMk(b.dataset.mk); }
  if ((b = g('[data-dk]'))) { const k = b.dataset.dk; let gt = b.dataset.gt; if (gt === 'true') gt = true; if (gt === 'false') gt = false; const p = { [k]: gt }; if (k === 'vai') Object.assign(p, { ...MAC_DINH, pv: VAI[gt].pv[0] }); return day(p, k !== 'vai'); }
  if ((b = g('[data-ma]'))) return moTheoMa(b.dataset.ma);
  if ((b = g('[data-pv]'))) return day({ pv: b.dataset.pv });
  if ((b = g('[data-xem]'))) return day({ xem: S.xem === b.dataset.xem ? 'viec' : b.dataset.xem, loc: null, viec: null, td: null, mo: [], tuDs: false });
  if ((b = g('[data-loc]'))) return day({ xem: 'viec', loc: S.loc === b.dataset.loc ? null : b.dataset.loc, td: null });
  if ((b = g('[data-nhom]'))) return day({ xem: 'viec', nhom: b.dataset.nhom, loc: null, td: null });
  if ((b = g('[data-gap]'))) { let o = {}; try { o = JSON.parse(localStorage.getItem('v30-gap') || '{}'); const k = b.dataset.tho ? b.dataset.gap : S.vai + b.dataset.gap; o[k] = !o[k]; localStorage.setItem('v30-gap', JSON.stringify(o)); } catch (x) {} return ve(); }
  if ((b = g('[data-gap-xong]'))) { try { localStorage.setItem('v30-gap-xong' + b.dataset.gapXong, b.getAttribute('aria-expanded') === 'true' ? '1' : '0'); } catch (x) {} S.moXong = false; return ve(); }
  if ((b = g('[data-bung]'))) { e.stopPropagation(); const id = b.dataset.bung; return day({ mo: S.mo.includes(id) ? S.mo.filter((x) => x !== id) : [...S.mo, id] }, true); }
  if ((b = g('[data-mo-case]'))) return day({ viec: b.dataset.moCase, tt: null }, true); /* đổi Case (kỹ năng) của cùng HV, giữ HV đang xem */
  if ((b = g('[data-mo]'))) { if (S.td) return day({ viec: b.dataset.mo, td: null, tuTd: S.td, tt: null }); return moViec(b.dataset.mo); }                 /* cha ↔ con, bước tuyến: cùng MỘT panel */
  if ((b = g('[data-mo-viec]'))) { const v = VIEC.find((x) => x.id === b.dataset.moViec); return moViec(v.id, { them: S.trang === 'hs' ? {} : { nhom: v.n } }); }
  if ((b = g('[data-td]'))) { const dangMo = S.viec || S.td; return day({ td: b.dataset.td, viec: null, tuDs: dangMo ? S.tuDs : true }, !!dangMo); }
  if ((b = g('.pn .od input[data-kn]')) && /^[WS]/.test(b.dataset.kn) && !b.readOnly && !g('#noi')) { oCham = b; return moNoi(b.parentElement, hopCham(b), 'menu hop-cham'); }
  if ((b = g('[data-a]'))) return hanhDong(b.dataset.a, b, e);
  if ((b = g('.v[data-v]'))) { if (b.dataset.dt) return baoToast(`Đổi trang · ${b.dataset.dt}`); return moViec(b.dataset.v); }
  if ((b = g('[data-doan] button'))) { b.parentElement.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); if (b.closest('[data-kv]')) return capNhatKv(b); return ghiNhap('chon', b.textContent); }
  if ((b = g('[data-nhieu] button'))) { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); return; }
  if ((b = g('.vb-nd.bam'))) { if (g('a') || String(getSelection())) return; return suaVb(b.closest('.vb')); }
  if ((b = g('[data-cmd]'))) { document.execCommand(b.dataset.cmd, false, b.dataset.cmd === 'createLink' ? 'https://pisa.example/tai-lieu' : null); return; }
});
/* Hộp chấm đủ tiêu chí cho Writing / Speaking (web giữ hộp đang có; đây là bản tượng trưng) */
let oCham = null;
const TIEU_CHI = { W: ['Task Response', 'Coherence & Cohesion', 'Lexical Resource', 'Grammar'], S: ['Fluency & Coherence', 'Lexical Resource', 'Grammar', 'Pronunciation'] };
const hopCham = (o) => `<b class="hc-ten">${o.getAttribute('aria-label')}</b>${TIEU_CHI[o.dataset.kn[0]].map((t) => `<label class="hc-dong"><span>${t}</span><span class="od"><input inputmode="decimal" aria-label="${t}" data-tc></span></label>`).join('')}<span class="o lon"><textarea placeholder="Nhận xét bài" aria-label="Nhận xét bài"></textarea></span><div class="hc-chan"><span>Điểm <b class="so" data-tc-tong>–</b></span><button type="button" class="nut nut-chinh" data-a="cham-xong">Xong</button></div>`;
/* Xét kỳ vọng: đổi kết luận / nguyên nhân → nút chính ghi đúng số Case sẽ tạo */
function capNhatKv(b) {
  const h = b.closest('.kv-h'); const nn = h.querySelector('.kv-nn');
  if (b.closest('.kv-kl') && nn) nn.hidden = b.textContent === 'Đạt';
  if (b.closest('.kv-nn')) h.querySelector('.kv-hq').innerHTML = b.textContent === 'Trung tâm' ? `tạo <b>${h.dataset.kvYeu} Case</b> + PA Tutor 10 buổi cho kỹ năng dưới mốc` : oChu('Phương án của HV, ví dụ: tự học thêm 1 tháng');
  let n = 0; document.querySelectorAll('.pn .kv-h[data-kv-yeu]').forEach((x) => { const k = x.querySelector('.kv-nn'); if (k && !k.hidden && k.querySelector('.doan .on').textContent === 'Trung tâm') n += +x.dataset.kvYeu; });
  const nut = document.querySelector('.pn .pn-chan .nut-chinh'); if (nut) nut.textContent = n ? `Lưu · tạo ${n} Case` : 'Lưu';
  ghiNhap('kv', 1);
}
function ghiNhap(k, gt) { if (!S.viec) return; (NHAP[S.viec] = NHAP[S.viec] || {})[k] = gt; const l = $('.pn [data-luu]'); if (l) { l.className = 'luu nhap'; l.textContent = 'Nháp · chưa lưu'; } }
document.addEventListener('input', (e) => {
  const o = e.target;
  if ('tc' in o.dataset) { const ds = [...document.querySelectorAll('#noi [data-tc]')].map((x) => parseFloat(x.value.replace(',', '.'))); $('#noi [data-tc-tong]').textContent = ds.every((x) => x >= 0 && x <= 9) ? (Math.floor(ds.reduce((a, b) => a + b, 0) / ds.length * 2) / 2).toFixed(1) : '–'; return; }
  if ('demNx' in o.dataset) { $('#noi [data-nx-chung] .dem-kt').textContent = `${o.value.length} / 200`; return; }
  if (o.dataset.nhap) { ghiNhap(o.dataset.nhap, o.value); const d = o.closest('.truong'); const dem = d && $('.dem-kt', d); if (dem) dem.textContent = `${o.value.length} / ${dem.textContent.split('/ ')[1]}`; const lo = o.closest('.o.loi'); if (lo && o.value.trim().length >= 8) { lo.classList.remove('loi'); const lc = d && $('.loi-chu', d); if (lc) lc.remove(); } }
});
document.addEventListener('change', (e) => { /* ô điểm: lưu từng ô, luôn một chữ số thập phân (N53) */
  const o = e.target; if (!('diem' in o.dataset)) return;
  const od = o.closest('.od'); if (o.value.trim() === '-') { od.classList.add('vang'); o.value = 'Vắng'; } else { const n = Math.round(parseFloat(o.value.replace(',', '.')) * 2) / 2; const kq = od.closest('.h') && od.closest('.h').querySelector('.kq'); if (isNaN(n) || n < 0 || n > 9) { od.classList.add('loi'); if (kq) { if (kq.dataset.cu == null) kq.dataset.cu = kq.innerHTML; kq.innerHTML = '<span class="loi-chu">0–9, bước 0.5</span>'; } return; } o.value = n.toFixed(1); od.classList.remove('loi'); if (kq && kq.dataset.cu != null) { kq.innerHTML = kq.dataset.cu; delete kq.dataset.cu; } }
  od.classList.add('luu'); const l = $('.pn [data-luu]'); if (l) { l.className = 'luu dang'; l.textContent = 'Đang lưu…'; }
  setTimeout(() => { od.classList.remove('luu'); od.classList.add('da'); if (l) { const so = $('.pn .lc') ? [...document.querySelectorAll('.pn .lc .od:not(.da):not(.vang):not(.huy)')].length : 0; l.className = 'luu da'; l.innerHTML = `✓ Đã lưu ${new Date().toTimeString().slice(0, 5)} · còn <b class="so">${so}</b> bài`; } }, 500);
});
function suaVb(vbE) { if (vbE.classList.contains('sua')) return; const nd = $('.vb-nd', vbE); vbE.dataset.cu = nd.innerHTML; vbE.dataset.trong = nd.classList.contains('trong') ? 1 : ''; if (vbE.dataset.trong) { nd.innerHTML = ''; nd.classList.remove('trong'); } vbE.classList.add('sua'); nd.contentEditable = 'true'; nd.focus(); }
function hanhDong(a, b, e) {
  const v = VIEC.find((x) => x.id === S.viec); const pn = $('.pn');
  const A = {
    dong: () => (S.tuTd ? day({ viec: null, td: null, tuTd: null, tuDs: false }) : dongPanel()),
    lui: () => history.back(),
    toast: () => { e.preventDefault(); baoToast(b.dataset.t); },
    'toast-nut': () => { const l = HT && HT.lam; HT = null; $('.toast').remove(); if (l) l(); },
    khan: () => { v.khan = v.khan ? 0 : 1; baoToast(v.khan ? `Đã bật Khẩn cấp · ${ten(v.giu)} nhận tin Cập nhật` : 'Đã tắt Khẩn cấp', 'Hoàn tác', () => { v.khan = v.khan ? 0 : 1; ve(); }); ve(); },
    'doi-nguoi': () => moNoi(b, `<span class="o tim-ng"><input placeholder="Tìm người" aria-label="Tìm người"></span>` + ['ha', 'khoa', 'mai', 'trang', 'vy'].filter((k) => k !== v.giu).map((k) => `<button type="button" role="menuitem" data-a="chon-nguoi" data-k="${k}">${ten(k)}<small>${NG[k].vai}</small></button>`).join('') + `<hr><button type="button" role="menuitem" data-a="chon-nguoi" data-k="${v.giu}">Về mặc định</button>`, 'menu'),
    'chon-nguoi': () => { const cu = v.giu; v.giu = b.dataset.k; dongNoi(); baoToast(`Đã chuyển cho ${ten(v.giu)} · ${ten(cu)} vào theo dõi`, 'Hoàn tác', () => { v.giu = cu; ve(); }); ve(); },
    'doi-han': () => { moNoi(b, `${oNgay(fmt(v.han), 'Hạn mới')}<button type="button" role="menuitem" data-a="luu-han">Lưu hạn</button>${v.laCha ? '' : ''}`, 'menu'); $('#noi input').focus(); },
    'luu-han': () => { const m = $('#noi input').value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); if (!m) return $('#noi .o').classList.add('loi'); const cu = v.han; v.han = `${m[3]}-${m[2]}-${m[1]}`; dongNoi(); baoToast(`Đã đổi hạn → ${fmt(v.han)}${v.laCha ? ' · hạn việc con giữ nguyên' : ''}`, 'Hoàn tác', () => { v.han = cu; ve(); }); ve(); },
    lich: () => baoToast('Mở lịch chọn ngày (ONgay)'),
    'menu-viec': () => moNoi(b, MENU_VIEC.map(([t, a, x]) => `<button type="button" role="menuitem" data-a="${a}"${x ? ` data-t="${x}"` : ''}>${t}</button>`).join(''), 'menu'),
    'them-mo-ta': () => { const d = $('.pn details[data-nho="ct"]'); if ($('.pn [data-mt-them]')) return; d.insertAdjacentHTML('beforebegin', vb('Mô tả', '', true, 'Thêm mô tả')); d.previousElementSibling.dataset.mtThem = 1; suaVb(d.previousElementSibling); },
    'menu-gia': () => moNoi(b, `<button type="button" role="menuitem" data-a="dong-noi">${b.textContent}</button><button type="button" role="menuitem" data-a="dong-noi">Lựa chọn khác…</button>`, 'menu'),
    'dong-noi': () => dongNoi(),
    'mo-ct': () => { dongNoi(); const d = $('.pn details[data-nho="ct"]'); if (d) { d.open = true; d.scrollIntoView({ block: 'nearest' }); } },
    'gap-da': () => { const l = b.closest('.lc'); l.classList.toggle('gap-da'); b.setAttribute('aria-expanded', !l.classList.contains('gap-da')); },
    'giu-diem': () => { const h = b.closest('.hoi-o'); const o = h.previousElementSibling.querySelector('.od.xung'); o.classList.remove('xung'); o.classList.add('da'); o.querySelector('input').value = '6.5'; h.remove(); baoToast('Giữ 6.5 của Lê Minh Khoa'); },
    'ghi-de': () => { const h = b.closest('.hoi-o'); const o = h.previousElementSibling.querySelector('.od.xung'); o.classList.remove('xung'); o.classList.add('da'); h.remove(); baoToast('Đã ghi 7.0 · lịch sử ô giữ cả hai', 'Hoàn tác'); },
    'chon-hv': () => { b.parentElement.querySelectorAll('button').forEach((x) => { x.setAttribute('aria-current', x === b); x.setAttribute('aria-selected', x === b); }); },
    'chon-hv-tiep': () => { const ds = [...pn.querySelectorAll('.ds-hv button')]; const i = ds.findIndex((x) => x.getAttribute('aria-current') === 'true'); ds.forEach((x, j) => x.setAttribute('aria-current', j === (i + 1) % ds.length)); },
    'tab-gia': () => { b.parentElement.querySelectorAll('.tab').forEach((x) => x.setAttribute('aria-selected', x === b)); },
    'vb-sua': () => suaVb(b.closest('.vb')),
    'vb-huy': () => { const x = b.closest('.vb'); const nd = $('.vb-nd', x); nd.innerHTML = x.dataset.cu; nd.classList.toggle('trong', !!x.dataset.trong); nd.contentEditable = 'false'; x.classList.remove('sua'); },
    'vb-luu': () => { const x = b.closest('.vb'); const nd = $('.vb-nd', x); nd.contentEditable = 'false'; x.classList.remove('sua'); if (!nd.textContent.trim()) { nd.innerHTML = x.dataset.cu; nd.classList.toggle('trong', !!x.dataset.trong); } else if ($('h4', x).textContent.startsWith('Kết quả')) (NHAP[S.viec] = NHAP[S.viec] || {}).kq = nd.innerHTML; baoToast(`Đã lưu ${$('h4', x).textContent.toLowerCase()}`, 'Hoàn tác'); },
    'them-con': () => baoToast('Mở dòng nhập việc con: tên · người · hạn'),
    'luu-nhap': () => { ghiNhap('nhap', 1); const l = $('.pn [data-luu]'); if (l) { l.className = 'luu nhap'; l.textContent = 'Đã lưu nháp 15:42 · hạn không đổi'; } },
    'toi-o': () => { const o = pn.querySelector(`[data-toi="${b.dataset.o}"]`); if (o) { o.focus(); o.scrollIntoView({ block: 'center' }); } },
    'thu-lai': () => day({ tt: 'da-luu' }, true),
    'bo-tt': () => day({ tt: null }, true),
    'dung-viec': () => (VIEC.some((c) => c.cha === v.id && !c.xong) ? day({ tt: 'dung-cha' }, true) : baoToast('Đã dừng việc', 'Hoàn tác')),
    'hoi-huy-hop': () => { if ($('.pn > .hoi')) return; $('.pn-chan', pn).insertAdjacentHTML('beforebegin', `<div class="hoi" role="alertdialog" aria-label="Huỷ họp"><span><b>Huỷ họp của ${mang(v)[0]}?</b> TVV và GVCN nhận tin Cập nhật.</span><div class="hang"><button type="button" class="nut" data-a="bo-hoi">Không huỷ</button><button type="button" class="nut nut-chinh" data-a="toast" data-t="Đã huỷ họp · Hoàn tác">Huỷ họp</button></div></div>`); },
    'bo-hoi': () => b.closest('.hoi').remove(),
    'viec-tiep': () => { const ds = tapViec().filter((x) => !x.dt && !XONG.has(x.id) && x.id !== S.viec); ds.length ? moViec(ds[0].id) : dongPanel(); },
    'cham-xong': () => { const d = $('#noi [data-tc-tong]').textContent; if (d !== '–' && oCham) { oCham.value = d; oCham.dispatchEvent(new Event('change', { bubbles: true })); } dongNoi(); },
    'gap-cn': () => { try { localStorage.setItem('v30-cnk', b.getAttribute('aria-expanded') === 'true' ? '0' : '1'); } catch (x) {} ve(); },
    'chon-cn': () => moNoi(b, ['BC', 'CP', 'HD', 'UB'].map((k) => `<button type="button" role="menuitemradio" aria-checked="${k === S.cn}" data-a="dat-cn" data-k="${k}">${k}</button>`).join(''), 'menu'),
    'dat-cn': () => { S.cn = b.dataset.k; try { localStorage.setItem('v30-cnk', '1'); } catch (x) {} ve(); },
    'doi-theo': () => moNoi(b, Object.keys(NG).filter((k) => k !== v.giu).map((k) => `<button type="button" role="menuitemcheckbox" aria-checked="${theoCua(v).includes(k)}" data-a="chon-theo" data-k="${k}">${ten(k)}<small>${NG[k].vai}</small></button>`).join(''), 'menu'),
    'chon-theo': () => { const ds = theoCua(v); const k = b.dataset.k; v._theo = ds.includes(k) ? ds.filter((x) => x !== k) : [...ds, k]; b.setAttribute('aria-checked', v._theo.includes(k)); if (noiNeo) noiNeo.innerHTML = nhanTheo(v._theo); },
    'ghi-nhanh': () => { const ds = [...pn.querySelectorAll('[data-chon-hv]:checked')].map((x) => x.dataset.chonHv); if (!ds.length) return baoToast('Chọn ít nhất một HV'); moNoi(b, `<b class="hc-ten">Ghi cùng kết quả · ${ds.length} HV</b>${tr('Tiến triển', doan(TIEN, -1), { bb: 1 })}<div class="truong" data-nx-chung><span class="lb">Nhận xét chung <span class="sao" title="bắt buộc">*</span></span><span class="o lon"><textarea placeholder="Chép vào kết quả của từng HV, sửa riêng sau được" aria-label="Nhận xét chung" maxlength="200" data-dem-nx></textarea></span><span class="duoi"><span class="dem-kt">0 / 200</span></span></div><div class="hc-chan"><span class="dim">Quyết định: Giữ nguyên</span><button type="button" class="nut nut-chinh" data-a="ghi-nhanh-luu" data-ds="${ds.join('|')}">Lưu · ${ds.length} HV</button></div>`, 'menu hop-cham hop-nhanh'); },
    'ghi-nhanh-luu': () => { if (!$('#noi .doan .on')) return $('#noi .truong').classList.add('thieu'); if ($('#noi [data-dem-nx]').value.trim().length < 8) { const t = $('#noi [data-nx-chung]'); t.classList.add('thieu'); $('.dem-kt', t).textContent = 'Cần ít nhất 8 ký tự'; return $('#noi [data-dem-nx]').focus(); } const ds = b.dataset.ds.split('|'); const s0 = new Set(DA_HV[v.id] || []); DA_HV[v.id] = new Set([...s0, ...ds]); const hvs = mang(v); const con = hvs.filter((h) => !(v.daHv || []).includes(h) && !DA_HV[v.id].has(h)); if (!con.length) XONG.add(v.id); else S.hv = con[0]; dongNoi(); baoToast(`✓ Đã lưu kết quả · ${ds.length} HV`, 'Hoàn tác', () => { DA_HV[v.id] = s0; XONG.delete(v.id); ve(); }); ve(); },
    tao: () => day({ tao: true, viec: null, td: null, tuDs: true }),
    'tao-luu': () => { const o = pn.querySelector('[data-toi="ten"]'); if (!o.value.trim()) { o.closest('.o').classList.add('loi'); return o.focus(); } baoToast(`✓ Đã giao việc · ${o.value.trim()}`, 'Hoàn tác'); dongPanel(); },
    'them-con-tao': () => { const d = b.previousElementSibling.cloneNode(true); d.querySelectorAll('input').forEach((x) => (x.value = '')); b.before(d); d.querySelector('input').focus(); },
    'xoa-con': () => { const d = b.closest('.tao-con'); if (pn.querySelectorAll('.tao-con').length > 1) d.remove(); else d.querySelectorAll('input').forEach((x) => (x.value = '')); },
    'bat-khan': () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'),
    'chon-muc': () => moNoi(b, NHOM.map((n) => `<small class="noi-nhom">${n.ten}</small>` + n.muc.map((m) => `<button type="button" role="menuitemradio" aria-checked="${m === b.textContent}" data-a="dat-muc" data-k="${m}">${m}</button>`).join('')).join(''), 'menu cuon'),
    'dat-muc': () => { if (noiNeo) noiNeo.textContent = b.dataset.k; },
    'chon-gv': () => moNoi(b, `<span class="o tim-ng"><input placeholder="Tìm người" aria-label="Tìm người"></span>` + [['hth', 'GV Speaking · 4 lớp'], ['ninh', 'GVCN MB BE 03'], ['ha', 'GVCN MB FT 101'], ['khoa', 'GV Writing']].map(([k, p]) => `<button type="button" role="menuitemradio" data-a="dat-gv" data-k="${ten(k)}">${ten(k)}<small>${p}</small></button>`).join(''), 'menu'),
    'dat-gv': () => { if (noiNeo) noiNeo.textContent = b.dataset.k; },
    'hv-case': () => { S.hv = b.dataset.hv; ve(); },
    'dung-nx': () => { const o = pn.querySelector('[data-nhap="mt"]'); o.value = pn.querySelector('[data-nx-cheo]').textContent; ghiNhap('mt', o.value); o.focus(); },
    'buoc-case': () => { const hvs = mang(v); const hv = pn.querySelector('.ds-hv [aria-current="true"]').dataset.hv; (DA_HV[v.id] = DA_HV[v.id] || new Set()).add(hv); const con = hvs.filter((h) => !(v.daHv || []).includes(h) && !DA_HV[v.id].has(h)); if (!con.length) { XONG.add(v.id); baoToast(`✓ ${tenViec(v)} · đủ ${hvs.length} HV`, 'Hoàn tác', () => { XONG.delete(v.id); DA_HV[v.id].delete(hv); ve(); }); } else { S.hv = con[0]; baoToast(`✓ Đã lưu · ${hv}`, 'Hoàn tác', () => { DA_HV[v.id].delete(hv); S.hv = hv; ve(); }); } delete NHAP[v.id]; ve(); },
    'ca-lo': () => { const nd = pn.querySelector('.pa.mo [data-nhap="nd"]'); if (nd && !nd.value.trim()) { nd.closest('.o').classList.add('loi'); const d = nd.closest('.truong').querySelector('.dem-kt'); if (d) d.textContent = 'Cần nội dung PA trước khi xác nhận cả nhóm'; return nd.focus(); } const hvs = mang(v); const s0 = new Set(DA_HV[v.id] || []); DA_HV[v.id] = new Set(hvs); XONG.add(v.id); S.tt = null; baoToast(`✓ Đã xác nhận PA · ${hvs.length} HV`, 'Hoàn tác', () => { DA_HV[v.id] = s0; XONG.delete(v.id); ve(); }); ve(); },
    buoc: () => { baoToast('✓ Đã lưu', 'Hoàn tác'); if ($('.ds-hv', pn)) A['chon-hv-tiep'](); },
    ht: () => {
      if (XONG.has(v.id) || v.xong || v.chaXong) { const cu = [v.xong, v.chaXong, XONG.has(v.id)]; XONG.delete(v.id); v.xong = 0; v.chaXong = 0; baoToast(`Đã mở lại · ${tenViec(v)}`, 'Hoàn tác', () => { v.xong = cu[0]; v.chaXong = cu[1]; if (cu[2]) XONG.add(v.id); ve(); }); return ve(); }
      const o = pn.querySelector('[data-toi]'); /* thiếu trường bắt buộc: lý do NGAY cạnh ô, giữ chữ đang gõ */
      if (o && o.value.trim().length < (v.pn === 'ban-giao' ? 8 : 1)) return day({ tt: v.pn === 'ban-giao' ? 'chan' : 'loi-o' }, true);
      XONG.add(v.id); delete NHAP[v.id]; S.tt = null; baoToast(`✓ Hoàn thành · ${tenViec(v)}`, 'Hoàn tác', () => { XONG.delete(v.id); ve(); }); ve();
    },
    chinh: () => {
      const o = pn.querySelector('[data-toi]'); /* thiếu trường bắt buộc: lý do NGAY cạnh ô, đưa con trỏ tới ô, giữ chữ đang gõ */
      if (o && o.value.trim().length < (v.pn === 'ban-giao' ? 8 : 1)) return day({ tt: v.pn === 'ban-giao' ? 'chan' : 'loi-o' }, true);
      if (v.laCha && VIEC.some((c) => c.cha === v.id && !c.xong)) return day({ tt: 'cha-xong' }, true);
      b.classList.add('dang-luu'); b.disabled = true; const l = $('.luu', pn); if (l) { l.className = 'luu dang'; l.textContent = 'Đang lưu…'; }
      setTimeout(() => { XONG.add(v.id); delete NHAP[v.id]; S.tt = null; baoToast(`✓ ${tenViec(v)} · đã lưu`, 'Hoàn tác', () => { XONG.delete(v.id); ve(); }); ve(); }, 600);
    },
  };
  const trongMenu = b.closest('#noi.menu') && !['luu-han', 'chon-nguoi', 'chon-theo', 'ghi-nhanh-luu'].includes(a);
  if (A[a]) A[a]();
  if (trongMenu) dongNoi();
}
addEventListener('DOMContentLoaded', () => { const m = (location.hash.match(/mk=([\w-]+)/) || [])[1]; const x = MUC_LUC.flatMap((g) => g[1]).find((y) => y.id === m) || MUC_LUC[0][1][0]; Object.assign(S, MAC_DINH, { mk: x.id, kb: x.s.kb || '1440' }, x.s); history.replaceState({ ...S }, '', '#mk=' + S.mk); ve(); });
addEventListener('hashchange', () => { const m = (location.hash.match(/mk=([\w-]+)/) || [])[1]; if (m && m !== S.mk) moMk(m); });

/* dải tab: lăn chuột dọc = trượt ngang (khi panel mở, danh sách hẹp) */
document.addEventListener('wheel', (e) => { const t = e.target.closest && e.target.closest('.tabs'); if (t && t.scrollWidth > t.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { t.scrollLeft += e.deltaY; t.classList.toggle('cuon-trai', t.scrollLeft > 0); e.preventDefault(); } }, { passive: false });
