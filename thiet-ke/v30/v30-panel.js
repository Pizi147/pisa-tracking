/* v30 · THÂN PANEL theo họ việc. Mọi loại việc đi qua MỘT khung (v30.js: khungPanel) — tệp này chỉ trả phần thân + nút chính.
   Mỗi hàm nhận việc v, trả { than, nut, phu, luu, tieu, buoc, i }. RO = người xem chỉ có quyền xem (N88: vẫn mở được, chỉ đọc). */
let RO = false;
const ro = () => (RO ? ' readonly tabindex="-1"' : '');
const mang = (v) => (Array.isArray(v.hv) ? v.hv : [v.hv]);
const tr = (lb, html, o = {}) => `<div class="truong"><span class="lb">${lb}${o.bb ? ' <span class="sao" title="bắt buộc">*</span>' : ''}${o.i ? ii(o.i) : ''}</span>${html}${o.duoi || ''}</div>`;
const oChu = (ph, o = {}) => `<span class="o ${o.lop || ''}"><input placeholder="${ph}" value="${o.gt || ''}" aria-label="${o.ten || ph}"${o.k ? ` data-nhap="${o.k}"` : ''}${ro()}></span>`;
const oDai = (ph, k, o = {}) => `<span class="o lon ${o.lop || ''}"><textarea placeholder="${ph}" aria-label="${o.ten || ph || 'Nội dung'}" data-nhap="${k}"${o.toi ? ` data-toi="${o.toi}"` : ''}${ro()}>${o.gt || ''}</textarea></span>`;
const oNgay = (gt = '', ten = 'Ngày') => `<span class="o ngay"><input placeholder="dd/mm/yyyy" inputmode="numeric" value="${gt}" aria-label="${ten}"${ro()}><button type="button" class="vuong" data-a="lich" aria-label="Mở lịch">${ic('cal')}</button></span>`;
const doan = (ds, on = -1) => `<span class="doan" role="group" data-doan>${ds.map((d, i) => `<button type="button" class="${i === on ? 'on' : ''}" aria-pressed="${i === on}"${RO ? ' disabled' : ''}>${d}</button>`).join('')}</span>`;
const chon = (ds, on = []) => `<span class="chon-hang" data-nhieu>${ds.map((d, i) => `<button type="button" class="nut-chon ${on.includes(i) ? 'on' : ''}" aria-pressed="${on.includes(i)}"${RO ? ' disabled' : ''}>${d}</button>`).join('')}</span>`;
const oChon = (gt) => `<button type="button" class="o-chon" data-a="menu-gia"${RO ? ' disabled' : ''}>${gt}</button>`;
const canCu = (ds) => `<div class="can-cu">${ds.map(([l, g, c]) => `<span><span class="lb">${l}</span><b class="${c || ''}">${g}</b></span>`).join('')}</div>`;
const bao = (lop, dam, chu, nut = '') => `<div class="bao ${lop}" role="status">${ic(lop === 'xong' ? 'check' : 'canh')}<div><b>${dam}</b>${chu ? `<span>${chu}</span>` : ''}</div>${nut}</div>`;
/* trạng thái HV bằng DẤU, không chữ (chủ SP 30/11): ✓ = xong · vòng vàng nét đứt = nháp · trống = chưa. Chữ chỉ khi là thông tin (lần 2, trường còn thiếu). */
const dauXong = (ten = 'Đã xong') => `<svg class="dau-xong" role="img" aria-label="${ten}"><title>${ten}</title><use href="#i-check"/></svg>`;
const dauTt = (t) => (!t ? '' : t[0] === 'x' ? dauXong() : t[0] === 'n' ? dauNhap() : `<span class="tth">${t[1]}</span>`);
const dsHv = (ds, on, tt = {}) => `<div class="ds-hv" role="listbox" aria-label="Chọn HV"><div class="dau">HV · ${ds.length}</div>${ds.map((h, i) => `<button type="button" role="option" aria-selected="${i === on}" aria-current="${i === on}" data-a="chon-hv">${h}${dauTt(tt[h])}</button>`).join('')}</div>`;

/* Mô tả / Kết quả: thanh định dạng chỉ hiện khi sửa; văn bản cũ (chữ trơn) vẫn đọc được */
function vb(ten, html, sua, trong = 'Chưa có') {
  const nd = html ? `<div class="vb-nd ${sua ? 'bam" tabindex="0" aria-description="Bấm để sửa' : ''}">${html}</div>` : `<div class="vb-nd trong ${sua ? 'bam" tabindex="0" aria-description="Bấm để sửa' : ''}">${trong}</div>`;
  const cmd = [['bold', 'Đậm', '<b>B</b>'], ['italic', 'Nghiêng', '<i>I</i>'], ['insertUnorderedList', 'Danh sách', ic('list')], ['createLink', 'Liên kết', ic('link')]];
  return `<div class="vb" data-vb><div class="vb-dau"><h4>${ten}</h4></div>${nd}
  <div class="vb-thanh" role="toolbar" aria-label="Định dạng">${cmd.map(([c, t, h]) => `<button type="button" data-cmd="${c}" aria-label="${t}" title="${t}">${h}</button>`).join('')}<span class="phai"><button type="button" class="nut" data-a="vb-huy">Huỷ</button><button type="button" class="nut nut-chinh" data-a="vb-luu">Lưu</button></span></div></div>`;
}
/* Việc con nhiều tầng (N87): tên · người · hạn · ›; cháu thụt dưới con */
function viecCon(v, them = true) {
  const dong = (c, tang) => { const x = c.xong; return `<div class="vc-dong ${x ? 'xong' : ''} ${['', 'chau', 'chat'][tang]}" role="button" tabindex="0" data-mo="${c.id}"><span class="tb-dau" style="width:16px;height:16px;${x ? 'border-color:var(--ok-vien);background:var(--ok-nen)' : ''}">${x ? '<svg style="stroke:var(--ok)"><use href="#i-check"/></svg>' : ''}</span><span class="vc-ten">${c.khan ? khanIc() + ' ' : ''}${tenViec(c)}</span><span class="dim">${ten(c.giu)}</span>${hanChu(c)}</div>${VIEC.filter((k) => k.cha === c.id).map((k) => dong(k, tang + 1)).join('')}`; };
  const con = VIEC.filter((c) => c.cha === v.id); const moi = (id) => VIEC.filter((c) => c.cha === id).flatMap((c) => [c, ...moi(c.id)]); const tatCa = moi(v.id);
  if (!con.length && (!them || RO)) return '';
  const xong = tatCa.filter((c) => c.xong).length;
  return `<div class="vcon"><h4>Việc con${con.length ? `<span class="tien-con"><b>${xong}/${tatCa.length}</b></span>` : ''}</h4>${con.map((c) => dong(c, 0)).join('')}${them && !RO ? `<button type="button" class="nut nut-ma nut-nho vc-them" data-a="them-con">${ic('plus')}Thêm việc con</button>` : ''}</div>`;
}
/* Khối Tuyến (v27 KhoiTuyen) — cùng một hàm cho panel việc, Đang theo dõi, Chờ duyệt, hồ sơ HV.
   ˅ = mở nội dung bước TẠI CHỖ (đủ thông tin việc, theo quyền xem) · tên bước = mở chính việc đó trong cùng panel. */
const lichCua = (v) => (VIEC.find((x) => x.cha && x.cha === v.cha && x.pn === 'xep-lich' && x.lich) || {}).lich;
function ndBuoc(b) {
  if (b[7]) return b[7];
  const v = b[6] && VIEC.find((x) => x.id === b[6]);
  if (!v || (S.vai === 'bpxl' && /^bao-ph/.test(v.pn))) return null; /* BPXL không đọc nội dung Báo PH (N72 ④) */
  const lich = v.lich || lichCua(v);
  /* chỉ ghi Trạng thái khi nó mang tin; "đang làm / chưa làm" đã có ở dấu đầu dòng (N98) */
  const tt = v.choGv ? 'Chờ GV sửa · hạn tạm dừng' : v.lan ? `Chưa liên hệ được · lần ${v.lan}` : '';
  const R = {
    'sos-con': [],
    'bao-ph': [['Cần báo', v.ma === 'B1' ? 'HV bị xử lý WL 2 ngày 25/11/2026: 3 lần thiếu bài tập trong 2 tuần.' : `HV lên SOS 3. Mời PH họp với CX / GĐCN${lich ? ' ngày ' + lich : ''}.`], ...(v.doiLich && lich ? [['Lịch họp', `${lich} · đổi 29/11/2026 từ 01/12/2026 17:30`]] : []), ...(v.lan ? [['Lần trước', '26/11/2026 · gọi 2 cuộc, PH không nghe máy']] : []), ['PH', 'Nguyễn Văn Sơn']],
    'bao-ph-lo': [['Cần báo', 'Chuyển sang MB BE 05 từ W2 DEC · Final 82 %'], ['Tiến độ', '1/5 HV đã báo']],
    'xep-lich': [['Lịch họp', lich ? lich + (v.doi ? ` · đổi ${v.doi}` : '') : 'chưa xếp'], ['PH', 'Nguyễn Văn Sơn · rảnh sau 17:00']],
    'ket-qua-hop': [['Lịch họp', lich || 'chưa xếp']],
    'xu-ly': [['Vi phạm', '3 lần / 2 tuần'], ['Bậc kế tiếp', 'WL 1']],
    'da-thuc-hien': [['Quyết định', 'WL 2 · Head duyệt 27/11/2026']],
    'tra-lai': [['Lý do', 'PH nói hôm 26/11/2026 HV có nộp bài qua email.']],
    'tinh-hinh': [['Câu hỏi', 'PH hỏi vì sao điểm Listening MT2 giảm.']],
    'nhan-tin': [['Nội dung', '5 HV vào MB BE 05 từ W2 DEC']],
    'ban-giao': [['Tiến độ', '2/5 HV đã xác nhận']],
  };
  const ds = [...(tt ? [['Trạng thái', tt]] : []), ...(R[v.pn] || (v.ct ? [['Việc', v.ct]] : []))];
  return ds.length ? ds : null; /* bước không có gì để xem thêm: không mũi tên, không tự bung */
}
function khoiTuyen(tid, vHienTai, moDang) {
  const t = TUYEN[tid]; if (!t) return '';
  const dau = { xong: '<svg><use href="#i-check"/></svg>', tam: '<svg><use href="#i-tam"/></svg>', bo: '<svg><use href="#i-x"/></svg>' };
  const nhan = { xong: 'Đã xong', dang: 'Đang làm', cho: 'Chưa tới lượt', tam: 'Tạm dừng' };
  const li = t.buoc.map((b, i) => {
    const [tt, tenB, ct, ng, ngay, kh, vid] = b; const nguoi = ng === 'máy' ? 'Máy' : ng === toi() ? '<span class="ban">Bạn</span>' : ten(ng);
    const cuoi = i === t.buoc.length - 1; const nd = ndBuoc(b); const khoa = `t-${tid}-${i}`;
    const mo = !!nd && (!!(moDang && tt === 'dang') !== S.mo.includes(khoa));
    const vt = vid && VIEC.find((x) => x.id === vid);
    const tenHtml = (vid && vid !== vHienTai ? `<button type="button" class="tb-lk" data-mo="${vid}">${tenB}</button>` : tenB) + (vt && vt.khan ? ' ' + khanIc() : '');
    return `<li class="tb ${tt} ${i === 0 ? 'dau-ds' : ''} ${cuoi && !mo ? 'cuoi-ds' : ''}"${vid && vid === vHienTai ? ' aria-current="step"' : ''}><span class="tb-dau">${dau[tt] || ''}</span><span class="tb-ten"><span class="sr">${nhan[tt]}: </span>${tenHtml}</span><span class="tb-ct">${ct}</span><span class="tb-ng">${nguoi}</span><span class="tb-ngay ${kh || ''}">${kh === 'qua' ? '<span class="sr">quá hạn </span>' : ''}${ngay}</span>${nd ? `<button type="button" class="tb-mo" data-bung="${khoa}" aria-expanded="${mo}" aria-label="Nội dung ${tenB}">${chev('')}</button>` : '<span></span>'}<span class="tb-phu2">${nguoi}${ct ? ' · ' + ct : ''}</span></li>${mo ? `<li class="nd ${cuoi ? 'cuoi-ds' : ''}"><div class="nd-than">${nd.map(([k, g]) => `<span class="k">${k}</span><span>${g}</span>`).join('')}</div></li>` : ''}`;
  }).join('');
  const dangLam = t.buoc.filter((b) => b[0] === 'dang').length;
  return `<section class="tn" aria-label="Tuyến"><div class="tn-dau"><h3>Tuyến</h3><span class="ten-tn">${t.loai}</span><div class="phai"><span class="tien">${t.xong ? 'Xong ' + t.xong : `<b>${dangLam}</b> bước đang làm`}</span>${ii('Mọi bước của cùng một lần phát sinh. Bước nét đứt chưa tới lượt: chưa thành việc, chưa tính hạn.')}</div></div><ol class="tn-ds">${li}</ol></section>`;
}
/* việc con hiện mô tả của việc chính — gập một dòng, bấm mở */
const moTaCha = (v) => { const c = VIEC.find((x) => x.id === v.cha); return c && c.pn === 'sos-cha' ? `<details class="gap" data-nho="mtc"><summary><span class="ten-gap">Mô tả việc chính</span><span class="tom"><span>SOS 3 · Overall <b>4.5</b> / 5.5</span><span>R −1.5</span><span>W −1.0</span><span>L −0.5</span></span>${chev('')}</summary><div class="gap-than vb-nd" style="border:0">${MO_TA_SOS(c)}</div></details>` : ''; };
const MO_TA_SOS = (v) => `<p><b>${mang(v)[0]}</b> lên <b>SOS 3</b> sau ${v.lop === 'MB FT 101' ? 'MT2 · W4&nbsp;NOV' : 'MT1 · W4&nbsp;NOV'}.</p><ul><li>Overall <b>4.5</b> · kỳ vọng MT2 <b>5.5</b> · Target 6.5</li><li>Thiếu: Reading <b>−1.5</b> · Writing <b>−1.0</b> · Listening <b>−0.5</b> · Speaking đạt</li><li>Nguồn SOS: 2 MT liền dưới kỳ vọng</li></ul>`;

const PN = {
  /* ---------- Chấm bài ---------- */
  luoi(v) {
    const kn = v.ct.split(' · ').pop().split(' '); const hv = mang(v); const thieu = Math.ceil(hv.length / 2);
    const o = (gt, nhan = 'Điểm') => (RO ? `<span class="od xem">${gt == null ? '–' : gt}</span>` : `<span class="od ${gt == null ? '' : 'da'}"><input inputmode="decimal" value="${gt == null ? '' : gt}" aria-label="${nhan}" data-diem></span>`);
    const dau = `<div class="h dau"><span>HV</span>${kn.map((k) => `<span>${k}</span>`).join('')}<span>Kết quả</span></div>`;
    let hang = hv.slice(0, thieu).map((h, i) => {
      const xd = v.xd && i === 1;
      return `<div class="h"><span>${h}</span>${kn.map((k, j) => (xd && j === 0 ? `<span class="od xung"><input value="7.0" aria-label="${k} · ${h}" data-diem></span>` : o(i === 2 && j === 0 && kn.length > 1 ? '5.5' : null, k + ' · ' + h))).join('')}<span class="kq cho"></span></div>${xd ? `<div class="h hoi-o" role="alertdialog" aria-label="Điểm đã có người chấm"><span>Đã chấm bởi <b>Lê Minh Khoa</b> lúc 08:55: <b class="so">6.5</b></span><span class="phai"><button type="button" class="nut nut-nho" data-a="giu-diem">Giữ 6.5</button><button type="button" class="nut nut-nho nut-chinh" data-a="ghi-de">Ghi đè 7.0</button></span></div>` : ''}`;
    }).join('');
    const da = hv.slice(thieu).map((h, i) => `<div class="h da"><span>${h}</span>${kn.map((k, j) => (i === 0 ? `<span class="od vang ${RO ? 'xem' : ''}">Vắng</span>` : i === 2 && j === 0 && S.tt === 'cuoi' ? `<span class="od huy">–</span>` : o(['5.0', '6.5', '4.0', '6.0', '5.5'][(i + j) % 5], k + ' · ' + h))).join('')}${i === 0 ? '<span class="kq cho">dời W1 DEC</span>' : i === 2 && S.tt === 'cuoi' ? `<span class="kq huy">Đã huỷ${ii('Quá hạn chấm 30 ngày: điểm coi như huỷ. Nhập điểm vào ô là nhận điểm lại.')}</span>` : i % 2 ? '<span class="kq dat">✓ Đạt</span>' : '<span class="kq chua">✗ SOS 2</span>'}</div>`).join('');
    const con = thieu * kn.length - (thieu > 2 && kn.length > 1 ? 1 : 0);
    return { tieu: `Nhập điểm · ${v.lop}`, than: `<div class="lc" style="--n:${kn.length + 1}" data-luoi>${dau}${hang}<div class="tach" role="button" tabindex="0" data-a="gap-da" aria-expanded="true">${chev('')}Đã có điểm · ${hv.length - thieu} HV</div>${da}</div>`,
      luu: `<span class="luu da" data-luu>✓ Đã lưu 15:40 · còn <b class="so">${con}</b> / ${v.sl} bài</span>`, nut: 'Việc tiếp ›', i: 'Hạn nhập điểm: hết thứ Tư tuần sau tuần thi. HV vắng: gõ "-".' };
  },
  speaking(v) {
    const hv = mang(v);
    const hang = hv.map((h, i) => `<div class="h"><span>${h}</span>${i === hv.length - 1 ? '<span class="od da"><input value="6.0" aria-label="Điểm S" data-diem></span>' : `<span class="od"><input inputmode="decimal" aria-label="S · ${h}" data-diem${ro()}></span>`}<span class="kq cho">${i === hv.length - 1 ? 'Hoàng Thị Hà · 09:12' : ''}</span></div>`).join('');
    return { tieu: `Chấm Speaking · ${v.lop}`, than: `${tr('GV chấm', oChon(S.vai === 'gv' ? 'Hoàng Thị Hà' : 'Chọn GV chấm'), { i: 'Người chấm khác GV phụ trách Speaking và có nhận xét: GV phụ trách nhận việc Xác nhận Case.' })}<div class="lc" style="--n:2" data-luoi><div class="h dau"><span>HV</span><span>S</span><span>Kết quả</span></div>${hang}</div>`,
      luu: `<span class="luu da" data-luu>✓ Đã lưu 1 bài · còn <b class="so">${hv.length - 1}</b> / ${v.sl} bài</span>`, nut: 'Lớp tiếp: MB FT 102 ›', i: 'Mọi GV Speaking cùng chi nhánh chấm được. Bài không của riêng ai.' };
  },
  /* ---------- Case & PA ---------- */
  case(v) {
    const hv = mang(v); const lo = hv.length > 1; const b = v.buoc; const kn = v.ct.split(' · ').pop();
    const cc = canCu([['Điểm', '4.0', 'chua'], ['Kỳ vọng MT2', '5.5'], ['Thiếu', '−1.5', 'chua'], ['MT trước', '4.5']]);
    const nx = `<div class="khoi"><h4>Nhận xét bài</h4><div class="doc khung">Làm kịp 2/3 passage. Sai nhiều ở câu True / False / Not Given.</div></div>`;
    const nn = tr('Nhóm nguyên nhân', chon(['Từ vựng', 'Kỹ năng làm bài', 'Thiếu luyện tập', 'Tâm lý', 'Khác'], b === 'mo-ta' ? [] : [1]), { bb: 1 });
    const mt = tr('Mô tả', oDai('Ví dụ: HV chưa quen dạng bài, đọc chậm', 'mt', { lop: S.tt === 'chan' ? 'loi' : '' }), { bb: 1, duoi: `<span class="duoi">${S.tt === 'chan' ? '<span class="loi-chu">Cần mô tả ít nhất 8 ký tự</span>' : ''}<span class="dem-kt">0 / 500</span></span>` });
    const pa = (t, c, x = '') => `<div class="nguon"><span class="lb">PA</span><span class="gt"><b>${t}</b><span class="dim">${c}</span>${x}</span></div>`;
    const bo = (than) => (lo ? `<div class="hai-cot">${dsHv(hv, 0, { [hv[hv.length - 1]]: ['x', '✓'] })}<div class="khoi" style="display:grid;gap:12px">${than}</div></div>` : than);
    const F = {
      'mo-ta': () => ({ buoc: 'Bước 1/4 · Mô tả', than: bo(cc + nx + nn + mt), nut: lo ? 'Lưu · HV tiếp ›' : 'Lưu mô tả', i: 'Bài không có nhận xét thì cần Mô tả. Quá hạn vẫn phải ghi.' }),
      'xac-nhan': () => ({ buoc: 'Bước 1/3 · Xác nhận Case', than: canCu([['Progress', '14/25', 'chua'], ['Ngưỡng', '18/25'], ['Môn', kn]]) + nn + mt + pa('Bổ trợ Grammar', '4 buổi · GVBM dạy'), nut: 'Xác nhận Case', menu: [['Không cần theo dõi', 'toast', 'Đã gửi Head duyệt · Hoàn tác']] }),
      'xac-nhan-s': () => ({ buoc: 'Bước 1/4 · Xác nhận Case', than: cc + `<div class="khoi"><h4>Nhận xét chấm chéo · Hoàng Thị Hà</h4><div class="doc khung">Trả lời ngắn, thiếu ví dụ. Phát âm cuối từ chưa rõ.</div></div>` + tr('Mô tả Case', doan(['Dùng nhận xét này', 'Giữ mô tả cũ', 'Viết khác'], 0)), nut: 'Xác nhận Case' }),
      'them-pa': () => ({ buoc: 'Bước 1/3 · Thêm PA', than: canCu([['Case', 'Writing · tạo tay 25/11/2026'], ['Mức', 'Cần theo dõi']]) + `<div class="hang2">${tr('Loại PA', oChon('Kèm 1–1'), { bb: 1 })}${tr('Người dạy', oChon('Lê Minh Khoa'))}</div>` + tr('Nội dung', oDai('Ví dụ: Luyện Task 1 biểu đồ, 2 bài / tuần', 'nd'), { bb: 1, duoi: '<span class="duoi"><span class="dem-kt">0 / 200</span></span>' }), nut: 'Thêm PA' }),
      'chon-pa': () => ({ buoc: 'Bước 2/4 · Chọn PA', than: canCu([['Điểm', '5.0', 'chua'], ['Kỳ vọng', '5.5']]) + `<div class="lo" role="radiogroup" aria-label="Chọn PA"><label><input type="radio" name="pa" class="tick" checked><b>PA quy chế</b><span class="dim">Bổ trợ Writing · tới MT3</span><span></span></label><label><input type="radio" name="pa" class="tick"><b>PA của GV</b><span class="dim">Kèm 1–1 · 2 buổi / tuần</span><span class="tt-lo">Head duyệt</span></label></div>`, nut: 'Chốt PA', i: 'Chọn PA khác PA quy chế: Head duyệt. Quá 3 ngày chưa duyệt thì chốt theo lựa chọn của GV.' }),
      'ket-qua': () => ({ ct: v.ct.split(' · ')[0], buoc: v.ct.includes('cuối') ? 'Bước 4/4 · Kết quả cuối' : 'Bước 3/4 · Kết quả kỳ', than: (v.nhieuPa ? `<div class="khoi"><h4>PA của HV này</h4><span class="chon-hang"><button type="button" class="nut-chon ${v.id === 'k7' ? 'on' : ''}" data-mo="k7">Kèm Reading 1–1</button><button type="button" class="nut-chon ${v.id === 'k7b' ? 'on' : ''}" data-mo="k7b">Bổ trợ Listening</button></span></div>` : '') + (v.n90 ? bao('', 'Kỳ 1 không ghi', 'Quá hạn 30 ngày từ 27/10/2026. Đây là kỳ 2.') : '') + canCu([['MT gần nhất', '4.0', 'chua'], ['Kỳ trước', v.n90 ? 'không ghi' : 'Có tiến bộ'], ['Buổi', '3 / 4']]) + tr('Mức tiến bộ', doan(['Tiến bộ rõ', 'Có tiến bộ', 'Giữ nguyên', 'Chưa tiến bộ'], v.nhap ? 1 : -1), { bb: 1 }) + tr('Nhận xét', oDai('Ví dụ: HV học được gì, còn yếu gì', 'nx', { gt: v.nhap && !nhapCua(v.id).nx ? 'Đọc nhanh hơn, còn sai dạng Matching.' : '' }), { duoi: '<span class="duoi"><span class="dem-kt">0 / 200</span></span>' }) + (v.ct.includes('Tutor') ? `<div class="hang2">${tr('Tutor', oChon('Phạm Thanh Xuân'))}${tr('Số buổi', oChu('3', { lop: 'ngan', gt: '3 / 4' }))}</div>` : ''), nut: 'Lưu', phu: `<button type="button" class="nut" data-a="luu-nhap">Lưu nháp</button>` }),
      mini: () => ({ buoc: 'Bước 3/3 · Mini Test', than: pa('Bổ trợ Grammar', '4 / 4 buổi · xong 28/11/2026') + `<div class="hang2">${tr('Tỷ lệ đúng (%)', oChu('0–100', { lop: 'ngan' }), { bb: 1, i: 'Từ 70 %: mọi Case của nhóm bổ trợ tự hoàn thành. Dưới 70 %: Head xét lại lộ trình.' })}${tr('Ngày làm', oNgay('30/11/2026'))}</div>`, nut: 'Lưu' }),
    };
    const r = F[b](); r.tieu = `${v.m} · ${lo ? hv.length + ' HV' : hv[0]}`; return r;
  },
  'pa-lo'(v) {
    const hv = mang(v); const loi = S.tt === 'lo-loi';
    const hang = hv.map((h, i) => `<label>${loi && i < 3 ? dauXong('Đã xác nhận') : `<input type="checkbox" class="tick" checked aria-label="${h}">`}<b>${h}</b><span class="dim">Bổ trợ Reading · tới MT3 · ${ten(v.giu)} dạy</span><span class="tt-lo ${loi ? (i < 3 ? 'x' : 'l') : ''}">${loi && i >= 3 ? 'Chưa lưu' : ''}</span></label>`).join('');
    return { tieu: `Xác nhận PA · ${hv.length} HV`, buoc: 'Bước 2/4 · Xác nhận PA', than: (loi ? bao('loi', 'Lưu được 3 / 5 HV', '2 HV chưa lưu vì mất kết nối. Phần đã lưu giữ nguyên.') : '') + canCu([['Lượt', 'MT2 · W4 NOV'], ['Kỹ năng', 'Reading'], ['Mức', 'SOS 2']]) + `<div class="lo">${hang}</div>` + `<button type="button" class="nut nut-ma nut-nho" style="justify-self:start" data-a="toast" data-t="Mở form đề xuất PA khác cho HV đang chọn">Đề xuất PA khác…</button>`,
      nut: loi ? 'Thử lại · 2 HV' : `Xác nhận PA · ${hv.length} HV`, i: 'HV đã có người dạy thì giữ nguyên người dạy.' };
  },
  /* ---------- Ý thức ---------- */
  'xu-ly'(v) {
    return { than: `<div class="khoi"><h4>Vi phạm · 3</h4><div class="vp"><div><span>26/11/2026</span><span>Thiếu bài tập · Writing</span><span>Lê Minh Khoa</span></div><div><span>24/11/2026</span><span>Đi muộn</span><span>Trần Ngọc Hà</span></div><div><span>19/11/2026</span><span>Thiếu bài tập · Reading</span><span>Trần Ngọc Hà</span></div></div></div>${tr('Bậc xử lý', doan(['WL 1 · kế tiếp', 'Nâng bậc', 'Không nâng'], 0), { i: 'Chọn khác bậc kế tiếp: Head duyệt trước khi báo PH.' })}<div class="hang2">${tr('Ngày', oNgay('30/11/2026'))}${tr('Người thực hiện', oChon('Trần Ngọc Hà'))}</div>${tr('Mô tả', oDai('Ví dụ: Đã nhắc HV, hẹn nộp bù', 'mt'))}${khoiTuyen(v.tuyen, v.id)}`, nut: 'Lưu xử lý' };
  },
  'xu-ly-lo'(v) {
    const hv = mang(v);
    return { tieu: `Xử lý vi phạm · ${hv.length} HV`, than: `<div class="hai-cot">${dsHv(hv, 0, { [hv[2]]: ['x', '✓'] })}<div class="khoi" style="display:grid;gap:12px"><div class="vp"><div><span>27/11/2026</span><span>Không làm bài · Grammar</span><span>Bùi Thu Ninh</span></div><div><span>20/11/2026</span><span>Nói chuyện riêng</span><span>Bùi Thu Ninh</span></div><div><span>17/11/2026</span><span>Đi muộn</span><span>Bùi Thu Ninh</span></div></div>${tr('Bậc xử lý', doan(['Nhắc nhở · kế tiếp', 'Nâng bậc', 'Không nâng'], 0))}${tr('Mô tả', oDai('Ví dụ: Đã nhắc HV, hẹn nộp bù', 'mt'))}<section class="tn"><div class="tn-dau"><h3>Tuyến</h3><span class="ten-tn">Vi phạm · ${hv[0]}</span></div><ol class="tn-ds"><li class="tb dang dau-ds"><span class="tb-dau"></span><span class="tb-ten">Xử lý vi phạm</span><span class="tb-ct"></span><span class="tb-ng">${ten(v.giu)}</span><span class="tb-ngay qua">28/11/2026</span><span></span><span class="tb-phu2">${ten(v.giu)}</span></li><li class="tb cho cuoi-ds"><span class="tb-dau"></span><span class="tb-ten">Báo PH</span><span class="tb-ct">sau khi lưu</span><span class="tb-ng">Phan Mai</span><span class="tb-ngay"></span><span></span><span class="tb-phu2">Phan Mai</span></li></ol></section></div></div>`, nut: 'Lưu · HV tiếp ›' };
  },
  'da-thuc-hien'(v) {
    return { than: canCu([['Quyết định', 'WL 2'], ['Head duyệt', '27/11/2026']]) + `<div class="hang2">${tr('Ngày thực hiện', oNgay(''), { bb: 1 })}${tr('Người thực hiện', oChon('Trần Ngọc Hà'))}</div>${tr('Ghi chú', oDai('Ví dụ: Đã gặp HV sau giờ học', 'gc'))}<label class="nw" style="display:inline-flex;gap:8px;align-items:center"><input type="checkbox" class="tick"> PH có mặt</label>${khoiTuyen(v.tuyen, v.id)}`, nut: 'Đã thực hiện' };
  },
  'tra-lai'(v) {
    const ai = ten(v.giao);
    return { tieu: `${v.caLan ? 'Lần xử lý bị trả lại' : 'Vi phạm bị trả lại'} · ${mang(v)[0]}`, than: `<div class="khoi"><h4>${ai} trả lại · 29/11/2026</h4><div class="doc khung">PH nói hôm 26/11 HV có nộp bài qua email. Nhờ thầy cô kiểm lại.</div></div>${tr('Cách xử lý', doan(v.caLan ? ['Sửa rồi gửi lại', 'Giữ nguyên', 'Xoá', 'Thu hồi'] : ['Sửa rồi gửi lại', 'Giữ nguyên', 'Xoá vi phạm'], 0))}<div class="hang2">${tr('Ngày vi phạm', oNgay('26/11/2026'))}${tr('Môn', oChon('Writing'))}</div>${tr('Mô tả vi phạm', oDai('', 'mt', { ten: 'Mô tả vi phạm', gt: nhapCua(v.id).mt == null ? 'Thiếu bài tập Task 1 tuần W4 NOV.' : '' }))}${khoiTuyen(v.tuyen, v.id)}`, nut: 'Gửi lại', i: 'Trong lúc chờ, hạn Báo PH tạm dừng. Gửi lại thì TVV có lại 5 ngày.' };
  },
  'khai-bac'(v) {
    return { tieu: `Cấp bậc HV cũ · ${mang(v).length} HV`, than: `<div class="lo">${mang(v).map((h) => `<div><span></span><b>${h}</b><span>${oChon('Chưa có vi phạm')}</span><span>${oChu('mm/yyyy', { lop: 'ngan', ten: 'Tháng' })}</span></div>`).join('')}</div>`, nut: `Xác nhận · ${mang(v).length} HV`, i: 'HV mới vào web: xác nhận bậc vi phạm HV đã tới ở sổ cũ. Việc không tính hạn, giữ tới khi xác nhận.' };
  },
  'tinh-hinh'(v) {
    return { than: `<div class="khoi"><h4>Phan Mai hỏi · 28/11/2026</h4><div class="doc khung">PH hỏi vì sao điểm Listening MT2 giảm. Cô cho em xin tình hình trên lớp.</div></div>${tr('Trả lời', oDai('Ví dụ: HV nghỉ 2 buổi, đang học bù', 'tl', { gt: S.tt === 'loi-luu' && nhapCua(v.id).tl == null ? 'HV nghỉ 2 buổi Listening, đang học bù.' : '' }), { bb: 1 })}${khoiTuyen(v.tuyen, v.id)}`, nut: 'Gửi trả lời' };
  },
  /* ---------- Phối hợp SOS: việc cha N91 + việc con ---------- */
  'sos-cha'(v) {
    const con = VIEC.filter((c) => c.cha === v.id); const mo = con.filter((c) => !c.xong).length;
    const xong = v.chaXong || S.tt === 'cha-xong';
    return { tieu: `SOS · ${mang(v)[0]}`, ct: v.ct, buoc: xong ? `Hoàn thành · còn ${mo} việc con` : '', than: (xong ? bao('xong', `Hoàn thành · còn ${mo} việc con`, 'Việc con giữ người nhận và hạn riêng.') : '') + vb('Mô tả', MO_TA_SOS(v), !RO) + khoiTuyen(v.tuyen, v.id) + (RO ? '' : `<button type="button" class="nut nut-ma nut-nho vc-them" data-a="them-con">${ic('plus')}Thêm việc con</button>`),
      nut: xong ? '' : 'Hoàn thành', phu: xong ? `<button type="button" class="nut" data-a="toast" data-t="Đã mở lại">Mở lại</button>` : '', i: 'Mô tả lập sẵn từ điểm lượt SOS, sửa được. Việc tự xong khi hết việc con. Gia hạn ở đây không dời hạn việc con.' };
  },
  'sos-con'(v) {
    const lo = mang(v).length > 1;
    const f = `<div class="hang2">${tr('Ngày làm', oNgay('30/11/2026'))}${tr('Người làm', oChon(ten(v.giu)))}</div>${tr('Ghi chú', oDai('Ví dụ: HV nhận ra lỗi, hẹn luyện thêm', 'gc'))}`;
    return { tieu: `${v.ct} · ${lo ? mang(v).length + ' HV' : mang(v)[0]}`, ct: '', than: moTaCha(v) + (lo ? `<div class="hai-cot">${dsHv(mang(v), 0)}<div class="khoi" style="display:grid;gap:12px">${f}</div></div>` : f) + (v.tuyen ? khoiTuyen(v.tuyen, v.id) : ''), nut: lo ? 'Xác nhận · HV tiếp ›' : 'Xác nhận đã làm', menu: [['Bỏ việc', 'toast', 'Đã bỏ việc · Hoàn tác']] };
  },
  'bao-ph'(v) {
    const xong = S.tt === 'da-bao';
    const doi = v.doiLich ? bao('', 'Lịch họp đổi 29/11/2026 15:10', '01/12/2026 17:30 → 02/12/2026 18:00 · Lương Thu Trang', xong ? `<button type="button" class="nut nut-nho nut-chinh" data-a="toast" data-t="Đã mở lại việc Báo PH · hạn 04/12/2026">Báo lại PH</button>` : '') : '';
    const cho = v.choGv ? bao('', 'Chờ GV sửa', 'Hạn tạm dừng tới khi GV gửi lại.', `<button type="button" class="nut nut-nho" data-a="toast" data-t="Đã rút yêu cầu trả lại · Hoàn tác">Rút</button>`) : '';
    return { than: doi + cho + moTaCha(v) + `<div class="khoi"><h4>Nội dung cần báo${ii('Máy điền từ nguồn sinh việc. TVV đọc cho PH, không cần chép lại.')}</h4><div class="doc khung">${v.ma === 'B1' ? 'HV bị xử lý WL 2 ngày 25/11/2026: 3 lần thiếu bài tập trong 2 tuần. GVCN đã nhắc trực tiếp.' : v.ma === 'B2' ? 'Lần xử lý WL 1 ngày 20/11/2026 đã thu hồi. Báo lại để PH nắm.' : v.ma === 'B3' ? 'GV gửi: HV nghỉ 2 buổi Listening, đang học bù.' : 'HV lên SOS 3 sau MT2. Trung tâm mời PH họp với CX / GĐCN ngày 02/12/2026 18:00.'}</div></div>` + (v.lan ? `<div class="khoi"><h4>Lần trước</h4><ul class="ls"><li><time>26/11/2026</time><span>Chưa liên hệ được · gọi 2 cuộc, PH không nghe máy</span></li></ul></div>` : '') + (xong ? `<div class="khoi"><h4>Đã báo PH · 30/11/2026 · Phan Mai</h4><div class="doc khung">PH đồng ý dự họp, xin dời 30 phút.</div></div>` : tr(`Kết quả${v.lan ? ' · lần ' + v.lan : ''}`, doan(['Đã báo PH', 'Chưa liên hệ được'], 0)) + `<div class="hang2">${tr('Ngày', oNgay('30/11/2026'))}<div class="truong"><span class="lb">PH</span><span class="nw"><b>Nguyễn Văn Sơn</b> · <a href="#" data-a="toast" data-t="Gọi 09xx xxx 214">09xx xxx 214</a></span></div></div>` + tr('Nội dung', oDai('Ví dụ: PH đã nắm, hẹn gọi lại thứ Sáu', 'nd', { lop: S.tt === 'loi-o' ? 'loi' : '', toi: 'nd' }), { bb: 1, duoi: S.tt === 'loi-o' ? '<span class="duoi"><span class="loi-chu">Cần nội dung để lưu</span></span>' : '' })) + (v.tuyen ? khoiTuyen(v.tuyen, v.id) : ''),
      tieu: `Báo PH · ${mang(v)[0]}`, nut: xong ? '' : 'Lưu', phu: xong ? `<button type="button" class="nut" data-a="toast" data-t="Đã hoàn tác · việc mở lại">Hoàn tác</button>` : '', menu: xong ? [] : (v.ma === 'B1' ? [['Trả lại', 'toast', 'Mở lý do trả lại (ít nhất 8 ký tự)']] : []).concat([['Bỏ việc', 'toast', 'Đã bỏ việc · Hoàn tác']]) };
  },
  'bao-ph-lo'(v) {
    const hv = mang(v);
    return { tieu: `Báo PH · ${hv.length} HV`, than: `<div class="hai-cot">${dsHv(hv, 0, { [hv[1]]: ['x'], [hv[2]]: ['', 'lần 2'] })}<div class="khoi" style="display:grid;gap:12px"><div><h4>Nội dung cần báo</h4><div class="doc khung" style="margin-top:6px">${v.ma === 'B6' ? 'HV chuyển sang MB BE 05 từ W2 DEC (thứ Hai 07/12/2026). Final: 82 % · đạt.' : 'Progress W4 NOV: 14/25 · chưa đạt môn Grammar. GVBM sẽ bổ trợ 4 buổi.'}</div></div>${tr('Kết quả', doan(['Đã báo PH', 'Chưa liên hệ được'], 0))}${tr('Ngày', oNgay('30/11/2026'))}${tr('Nội dung', oDai('Ví dụ: PH đã nắm lịch lớp mới', 'nd'), { bb: 1 })}</div></div>` + (v.tuyen ? khoiTuyen(v.tuyen, v.id) : ''), nut: 'Lưu · HV tiếp ›' };
  },
  /* ---------- Họp ---------- */
  'xep-lich'(v) {
    const [ngay, gio] = (v.lich || ' ').split(' '); const co = !!v.lich;
    return { than: moTaCha(v) + canCu([['HV', 'SOS 3'], ['PH', 'Nguyễn Văn Sơn'], ['GVCN ghi', 'PH rảnh sau 17:00']]) + `<div class="hang-sat">${tr('Ngày họp', oNgay(ngay.trim(), 'Ngày họp'), { i: 'Ngày giờ họp không bắt buộc. Đổi lịch sau khi đã báo PH: TVV và GVCN nhận tin Cập nhật.' })}${tr('Giờ', oChu('hh:mm', { lop: 'ngan', gt: gio || '', ten: 'Giờ họp' }))}</div>${tr('Ghi chú', oDai('Ví dụ: Phòng họp tầng 2', 'gc'))}` + (v.tuyen ? khoiTuyen(v.tuyen, v.id) : ''),
      nut: co ? 'Lưu lịch mới' : 'Hoàn thành', menu: co ? [['Huỷ họp', 'hoi-huy-hop']] : [] };
  },
  'ket-qua-hop'(v) {
    return { than: moTaCha(v) + canCu([['Lịch họp', lichCua(v) || (v.ct.includes('Họp') ? '03/12/2026 17:30' : 'chưa xếp')], ['Xếp lịch', 'Lương Thu Trang']]) + vb('Kết quả', nhapCua(v.id).kq || '', !RO, 'Ghi kết quả họp') + (v.tuyen ? khoiTuyen(v.tuyen, v.id) : ''), nut: 'Hoàn thành', i: 'TVV của HV nhập hộ được; nhật ký ghi người nhập thật. Kết quả xong thì Xếp lịch họp tự xong.' };
  },
  'nhan-tin'(v) {
    const b = v.doiGv ? `<div class="lo"><div><span></span><b>Reading</b><span class="dim">Dương Ngọc Ánh → Trần Ngọc Hà · từ W1 DEC</span><span></span></div></div>` : `<div class="lo">${mang(v).map((h) => `<div><span></span><b>${h}</b><span class="dim">MB FOU 23 → MB BE 05 · vào W2 DEC</span><span class="tt-lo">đi theo HV</span></div>`).join('')}</div>`;
    return { tieu: `Nhận thông tin · ${v.doiGv ? 'Đổi GV' : 'Chuyển lớp'}`, than: canCu(v.doiGv ? [['Lớp', v.lop], ['Lưu bởi', 'Nguyễn Khánh Vy']] : [['Lớp đích', v.lop], ['Ra lệnh', 'Nguyễn Khánh Vy · 29/11/2026'], ['Lịch lớp đích', 'T2 · T4 · T6 18:00']]) + b + (v.tuyen ? khoiTuyen(v.tuyen, v.id) : ''), nut: 'Xác nhận đã nhận' };
  },
  /* ---------- Báo cáo PH ---------- */
  bcph(v) {
    const hv = mang(v); const phan = v.ct.includes('Chung') ? ['Chung', 'Listening', 'Reading'] : [v.ct.split(' · ')[1]];
    const tc = ['Chuyên cần', 'Làm bài tập', 'Tiến bộ kỹ năng'].map((t, i) => `<span>${t}</span>${doan(['Xuất sắc', 'Tốt', 'Khá', 'Trung bình', 'Yếu'], S.tt === 'nhap' || v.nhap ? [1, -1, 2][i] : -1)}`).join('');
    return { tieu: `Báo cáo PH · ${v.lop}`, than: `<div class="hai-cot">${dsHv(hv, 0, { [hv[0]]: ['n', 'nháp'], [hv[1]]: ['n', 'nháp'], [hv[hv.length - 1]]: ['x', '✓ đủ'] })}<div class="khoi" style="display:grid;gap:12px">${phan.length > 1 ? `<div class="tabs" role="tablist" style="margin:0">${phan.map((p, i) => `<button type="button" class="tab" role="tab" aria-selected="${i === 0}" data-a="tab-gia">${p}${i === 1 ? dauXong('Đủ phần này') : ''}</button>`).join('')}</div>` : ''}<div class="tieu-chi">${tc}</div>${tr('Nhận xét', oDai('Viết cho phụ huynh: HV cần cải thiện gì, ở nhà giúp thế nào', 'nx'))}<button type="button" class="nut nut-ma nut-nho" style="justify-self:start" data-a="toast" data-t="Đã đặt mức 3 cho ô còn trống của HV này · Hoàn tác">Đặt nhanh · ô trống</button></div></div>`,
      luu: `<span class="luu" data-luu>còn <b class="so">${hv.length - 1}</b> / ${hv.length} HV</span>`, nut: 'Lưu · HV tiếp ›', i: 'Đủ phần của bạn cho mọi HV thì việc xong. Nháp chưa tính là đủ. Viền vàng: HV có nháp. ✓: đủ.' };
  },
  'bcph-nhac'(v) {
    return { tieu: `Báo cáo PH quá hạn · ${v.lop}`, than: canCu([['Đợt', 'Progress · W3 NOV'], ['Hạn đợt', '20/11/2026', 'chua'], ['Lớp', 'thiếu 2 HV']]) + `<div class="lo"><div><span></span><b>Bùi Thu Ninh</b><span class="dim">Chung · còn 2 HV</span><span><button type="button" class="nut nut-nho" data-a="toast" data-t="Đã nhắc Bùi Thu Ninh">Nhắc</button> <button type="button" class="nut nut-nho nut-chinh" data-a="toast" data-t="Mở đúng phần Chung của Bùi Thu Ninh · HV Hoàng Bảo Ngọc">Viết</button></span></div><div><span></span><b>Lê Minh Khoa</b><span class="dim">Writing · còn 1 HV</span><span><button type="button" class="nut nut-nho" data-a="toast" data-t="Đã nhắc Lê Minh Khoa">Nhắc</button> <button type="button" class="nut nut-nho nut-chinh" data-a="toast" data-t="Mở đúng phần Writing của Lê Minh Khoa">Viết</button></span></div></div>`, i: 'GV vẫn giữ việc viết. Việc này xong khi lớp đủ.' };
  },
  'bcph-xuat'(v) {
    if (v.thieu) return { tieu: `Xuất báo cáo PH · ${v.lop}`, than: bao('loi', 'Chưa xuất được: lớp thiếu 2 HV', 'Bùi Thu Ninh · phần Chung. Sau 7 ngày quá hạn, Head nhận việc nhắc.', `<button type="button" class="nut nut-nho" data-mo="r2">Xem phần thiếu</button>`) };
    return { tieu: `Xuất báo cáo PH · ${v.lop}`, than: (v.xong ? bao('xong', 'Đã xuất 28/11/2026 · Lý Thanh Tâm', 'PDF cả lớp (.zip)') : '') + canCu([['Đợt', v.ct.split(' · ')[0]], ['Đủ', `${mang(v).length}/${mang(v).length} HV`, 'dat']]) + `<div class="lo">${mang(v).map((h) => `<div><span></span><b>${h}</b><span class="dim">đủ ${v.ct.includes('Final') ? '26/11/2026' : '27/11/2026'}</span><span><button type="button" class="nut nut-nho" data-a="toast" data-t="Đã tải PDF của ${h}">PDF</button></span></div>`).join('')}</div>`, nut: v.xong ? 'Xuất lại' : 'Xuất PDF cả lớp', phu: `<button type="button" class="nut" data-a="toast" data-t="Đã tải Excel">Excel</button>`, i: 'Việc xong khi đã xuất ít nhất một lần sau ngày lớp đủ.' };
  },
  /* ---------- Bàn giao ---------- */
  'ban-giao'(v) {
    const hv = mang(v); const chan = S.tt === 'chan';
    return { tieu: `Bàn giao · ${v.lop} → MB BE 05`, ct: 'GVCN', buoc: '2/5 HV đã xác nhận', than: `<div class="hai-cot">${dsHv([hv[4], hv[0], hv[2], hv[1], hv[3]], 0, { [hv[1]]: ['x', '✓'], [hv[3]]: ['x', '✓'], [hv[0]]: ['n', 'nháp'] })}<div class="khoi" style="display:grid;gap:12px">
      <div><h4>Cần lưu ý</h4><div class="can-cu" style="margin-top:6px"><span><span class="lb">Việc dở</span><b>1 bài Final chưa chấm</b></span><span><span class="lb">Case</span><b>Reading · đang bổ trợ</b></span></div></div>
      <div><h4>Môn cần bàn giao</h4><div class="mon-bg" style="margin-top:6px"><div><span>L + S</span><span class="cung">Cùng GV ở lớp mới · không cần bàn giao</span></div><div><span>R + W</span><span>${S.tt === 'bo-sung' ? 'Lê Minh Khoa <span class="dim">bổ sung 02/12/2026:</span> Viết câu đơn ổn, cần luyện nối ý.' : '<span class="dim">Lê Minh Khoa chưa ghi · 01/12/2026</span>'}</span></div></div></div>
      ${tr('Nhận xét', oDai('Ví dụ: HV chăm, ngại nói trước lớp. Mẹ theo sát, liên hệ qua Zalo.', 'nx', { lop: chan ? 'loi' : '', toi: 'nx' }), { bb: 1, duoi: `<span class="duoi">${chan ? '<span class="loi-chu">Cần ít nhất 8 ký tự</span>' : ''}<span class="dem-kt">0 / 500</span></span>` })}
      <details class="gap" data-nho="bg-ct"><summary><span class="ten-gap">Chi tiết</span><span class="tom"><span>Kết quả khoá</span><span>Ý thức</span></span>${chev('')}</summary><div class="gap-than"><div class="kv3"><span>Kết quả</span><span>Final 82 % · đạt</span><span>Ý thức</span><span>Chưa có xử lý</span><span>Lệnh</span><span>→ MB BE 05 từ W2 DEC</span></div></div></details>
    </div></div>`, luu: chan ? `<span class="luu loi">Thiếu nhận xét · <button type="button" class="nut nut-ma" data-a="toi-o" data-o="nx">Tới ô</button></span>` : '<span class="luu" data-luu>Tự lưu khi rời ô</span>', nut: 'Xác nhận · 1 HV', i: 'Xác nhận từng HV. Môn GVBM chưa ghi vẫn xác nhận được; GVBM ghi sau thành câu bổ sung. Viền vàng: HV có nháp. ✓: đã xác nhận.' };
  },
  'ban-giao-mon'(v) {
    const hv = mang(v); const mon = v.doiGv ? ['Reading'] : ['R', 'W'];
    return { tieu: v.doiGv ? `Bàn giao · ${v.lop} · Reading` : `Bàn giao môn · ${v.lop} → MB BE 05`, ct: v.doiGv ? 'Đổi GV' : 'môn R · W', buoc: `0/${hv.length} HV`, than: (S.tt === 'bo-sung' ? bao('', 'GVCN đã xác nhận 2 HV', 'Câu của bạn vào phiếu dạng bổ sung.') : '') + `<div class="lo">${hv.map((h, i) => `<div class="bg-mon" style="grid-template-columns:minmax(max-content,2fr) minmax(0,5fr);align-items:start;padding:8px 0"><b style="padding-top:10px">${h}</b><span style="display:grid;gap:6px">${mon.map((m) => `<span class="o"><span class="mo3 nw">${m}</span><input placeholder="${i ? '' : m === 'W' ? 'Ví dụ: Câu đơn ổn, cần luyện nối ý' : 'Ví dụ: HV đọc chậm, cần luyện skimming'}" aria-label="${m} · ${h}" data-nhap="m${i}${m}"></span>`).join('')}</span></div>`).join('')}</div>`, luu: '<span class="luu" data-luu>Tự lưu khi rời ô</span>', nut: 'Việc tiếp ›', i: v.doiGv ? 'GV cũ ghi cho GV mới, mỗi HV một câu.' : 'Mỗi môn một câu cho GV lớp mới. Môn cùng GV ở lớp mới không cần ghi.' };
  },
  /* ---------- Lộ trình ---------- */
  'chot-lo-trinh'(v) {
    const hv = mang(v);
    return { tieu: `${v.m} · ${v.lop}`, than: `<div class="lo">${hv.map((h, i) => `<div><span></span><b>${h}</b><span>${oChon(v.xetLai ? 'Giữ lệnh · MB FT 105' : i < 2 ? 'Lên FT · MB FT 105' : 'Chọn hướng')}</span><span class="tt-lo ${i < 2 && !v.xetLai ? 'x' : ''}">${v.xetLai ? 'Mini Test 55 %' : i < 2 ? '✓ có lệnh' : 'Final 78 %'}</span></div>`).join('')}</div>`, nut: v.xetLai ? 'Quyết · 1 HV' : 'Ra lệnh · 2 HV', i: 'Hạn: thứ Năm tuần trước Final. Quá hạn không chặn.' };
  },
  'ngay-thi'(v) { return { than: canCu([['Dự kiến', '12/2026'], ['Target', '6.5'], ['MT gần nhất', '6.0']]) + `<div class="hang2">${tr('Ngày thi', oNgay(''), { bb: 1 })}${tr('Chưa chốt được', `<button type="button" class="nut" data-a="toast" data-t="Đã dời dự kiến sang 01/2027 · Hoàn tác">Dời sang 01/2027</button>`)}</div>`, nut: 'Lưu' }; },
  'thi-that'(v) { return { than: canCu([['Ngày thi', '28/11/2026'], ['Target', '6.5']]) + `<div class="lc" style="--n:5"><div class="h dau"><span></span><span>L</span><span>R</span><span>W</span><span>S</span><span>Overall</span></div><div class="h"><span>Điểm</span>${[0, 1, 2, 3].map(() => `<span class="od"><input inputmode="decimal" aria-label="Điểm" data-diem></span>`).join('')}<span class="ovr">–</span></div></div>`, nut: 'Lưu', phu: `<button type="button" class="nut" data-a="toast" data-t="Đã ghi Không thi · Hoàn tác">Không thi</button>`, i: 'Điểm 0–9, bước 0.5. Đủ 4 kỹ năng thì có việc Chọn bước tiếp.' }; },
  'buoc-tiep'(v) { return { than: canCu([['Overall', '6.5', 'dat'], ['Target', '6.5'], ['Ngày thi', '22/11/2026']]) + tr('Bước tiếp', doan(['Kết thúc', 'Học tiếp', 'Lộ trình mới'], -1), { bb: 1 }) + tr('Ghi chú', oDai('Ví dụ: PH muốn học tiếp lên 7.0', 'gc')), nut: 'Chốt' }; },
  'lich-mt'(v) {
    const can = v.sauThi ? 3 : v.ct.includes('MT2') ? 1 : 2;
    return { tieu: `${v.sauThi ? 'MT sau ngày thi' : 'Xếp lịch MT'} · ${mang(v)[0]}`, than: canCu(v.sauThi ? [['Ngày thi', '12/12/2026']] : [['PA', 'Bổ trợ Reading'], ['Chờ mốc', 'MT' + (can + 1)]]) + `<div class="lo">${['W2 OCT', 'W4 NOV', 'W3 DEC', 'W1 JAN'].map((w, i) => `<div style="${i === can ? 'background:var(--accent-soft);box-shadow:-12px 0 0 var(--accent-soft), 12px 0 0 var(--accent-soft)' : ''}"><span></span><b>MT${i + 1}</b><span>${i === can ? `<span class="doan"><button type="button" aria-label="Tuần trước">‹</button><button type="button" class="on">${v.sauThi ? w : 'Chọn tuần'}</button><button type="button" aria-label="Tuần sau">›</button></span>` : i < can ? `<span class="chip tuan">${w}</span>` : '<span class="dim">chưa xếp</span>'}</span><span class="tt-lo ${i < can ? 'x' : ''}">${i < can ? '✓ đã thi' : i === can ? (v.sauThi ? 'sau ngày thi' : 'cần xếp') : ''}</span></div>`).join('')}</div>`, nut: 'Lưu lịch', menu: [['Bỏ qua việc này', 'toast', 'Đã bỏ qua việc này · Khôi phục']] };
  },
  'bo-sung'(v) { const hv = mang(v); return { tieu: `Bổ sung hồ sơ · ${hv.length} HV`, than: `<div class="hai-cot">${dsHv(hv, 0, { [hv[0]]: ['', 'Email'], [hv[1]]: ['', 'Target'], [hv[2]]: ['', 'Email · Target'] })}<div class="khoi" style="display:grid;gap:12px">${tr('Email', oChu('ten@email.com', { lop: 'go' }), { bb: 1 })}${tr('Target', oChu('6.5', { lop: 'ngan', gt: '6.5' }))}</div></div>`, nut: 'Lưu · HV tiếp ›', phu: `<button type="button" class="nut" data-a="chon-hv-tiep">Bỏ qua ›</button>` }; },
  'phan-cong'(v) { return { tieu: `${v.chonNguoi ? 'Chọn người phụ trách' : 'Phân công GV Speaking'} · ${v.lop}`, than: canCu(v.chonNguoi ? [['Case', 'Reading · SOS 1'], ['HV', mang(v)[0]]] : [['Lớp', v.lop], ['Case chờ', '1 · ' + mang(v)[0]]]) + tr(v.chonNguoi ? 'Người phụ trách' : 'GV Speaking', oChu('Tìm GV', { lop: 'go' }), { bb: 1 }) + `<div class="lo">${['Hoàng Thị Hà', 'Phạm Thanh Xuân', 'Bùi Thu Ninh'].map((g, i) => `<label><input type="radio" name="gv" class="tick"><b>${g}</b><span class="dim">${['GV Speaking · 4 lớp', 'GV Speaking · 2 lớp', 'GVCN MB BE 03'][i]}</span><span></span></label>`).join('')}</div>`, nut: 'Phân công' }; },
  /* ---------- Việc tay / Vận hành: Mô tả · Kết quả · việc con nhiều tầng · lặp ---------- */
  tay(v) {
    const chau = (id, tang) => VIEC.filter((c) => c.cha === id).flatMap((c) => [[c, tang], ...chau(c.id, tang + 1)]);
    const conMo = chau(v.id, 0).filter(([c]) => !c.xong);
    const xong = S.tt === 'cha-xong' && v.laCha; const tam = v.ct.includes('Tạm');
    return { tieu: v.ten ? `${v.ten} · ${mang(v)[0]}` : mang(v)[0], ct: '', buoc: xong ? `Hoàn thành · còn ${conMo.length} việc con` : '',
      hoi: S.tt === 'dung-cha' ? `<div class="hoi" role="alertdialog" aria-label="Dừng việc"><b>Dừng việc này và ${conMo.length} việc con đang mở?</b><ul>${conMo.map(([c, t]) => `<li style="margin-left:${t * 16}px">${tenViec(c)} · ${ten(c.giu)} · ${fmt(c.han)}</li>`).join('')}</ul><div class="hang"><button type="button" class="nut" data-a="bo-tt">Không dừng</button><button type="button" class="nut nut-chinh" data-a="toast" data-t="Đã dừng ${conMo.length + 1} việc · Hoàn tác">Dừng cả ${conMo.length + 1} việc</button></div></div>` : '',
      than: (xong ? bao('xong', `Hoàn thành · còn ${conMo.length} việc con`, 'Việc con giữ người nhận và hạn riêng.') : '') +
        `<div class="hang2">${tr('Tiến độ', oChon(tam ? 'Tạm ngưng · xem lại 02/12/2026' : 'Đang làm'))}${v.lop ? tr('Liên quan', `<a href="#" data-a="toast" data-t="Mở hồ sơ lớp ${v.lop}">${v.lop}</a>`) : tr('Nhóm', `<span>${v.m}</span>`)}</div>` +
        vb('Mô tả', v.id === 'v1' ? '<p>Workshop cho PH lớp FT, <b>thứ Bảy 12/12/2026</b>.</p><ul><li>Trình bày kết quả MT 3 tháng</li><li>Hỏi đáp lộ trình thi</li></ul>' : v.id === 'v7' ? 'Chờ đề mới từ P. Học thuật.\nIn 30 bộ, kẹp sẵn phiếu trả lời.' : v.id === 'gt1' ? '<p>PH muốn gặp GVCN về việc trả lại vi phạm. Xếp <i>trước 05/12/2026</i>.</p>' : '', !RO && (S.ql || v.giao === toi() || v.giu === toi()), 'Thêm mô tả') +
        vb('Kết quả', nhapCua(v.id).kq || (v.xong ? '<p>Đã xong.</p>' : ''), !RO, 'Ghi kết quả') + viecCon(v, !v.xong) +
        (v.lap ? `<div class="nguon"><span class="lb">Lặp lại</span><span class="gt"><b>Hằng tuần · thứ Hai</b><button type="button" class="nut nut-nho" data-a="toast" data-t="Đã dừng lặp · Hoàn tác">Dừng lặp</button></span><span class="lb">Tệp</span><span class="gt"><a href="#" class="tep" data-a="toast" data-t="Tải checklist-loa.pdf">${ic('tep')}checklist-loa.pdf</a></span></div>` : ''),
      nut: xong ? '' : 'Hoàn thành', menu: xong ? [] : [['Dừng việc', 'dung-viec']], i: v.laCha ? 'Hoàn thành việc này không đóng việc con. Dừng thì dừng cả việc con đang mở.' : '' };
  },
  /* ---------- Đang theo dõi: tuyến chỉ xem ---------- */
  'theo-doi'(t, tid) {
    return { tieu: t.ten, buoc: t.xong ? 'Xong ' + t.xong : '', than: khoiTuyen(tid, null, true), phu: `<button type="button" class="nut" data-a="toast" data-t="Đã bỏ theo dõi tuyến · Hoàn tác">Bỏ theo dõi</button>` };
  },
};
