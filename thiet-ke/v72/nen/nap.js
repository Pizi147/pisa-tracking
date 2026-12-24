/* Nạp hiện trạng + mọi phương án (tệp chưa có thì bỏ qua êm) rồi gắn khung. Bản đóng gói đã nhúng sẵn thì chỉ gắn. */
(function () {
  const G = window.V72_GOC || '', MA = ['lich-thi', 'lop-a', 'lop-b', 'lop-c', 'lop-x', 'ds-a', 'ds-b', 'ds-c', 'ds-x', 'pc-1', 'pc-2'];
  const js = (src) => new Promise((x) => { const s = document.createElement('script'); s.src = G + src; s.async = false; s.onload = s.onerror = x; document.head.append(s); });
  const css = (href) => new Promise((x) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = G + href; l.onload = l.onerror = x; document.head.append(l); });
  window.HIEN_TRANG_GOC = G + 'nen/hien-trang/';
  window.V72_SAN_SANG = (window.V72_DA_NHUNG ? Promise.resolve() : Promise.all([js('nen/hien-trang/muc-luc.js'), ...MA.flatMap((m) => [css(`pa/${m}.css`), js(`pa/${m}.js`)])])).then(() => { if (window.V72_KHONG_GAN) return; KHUNG.gan(); document.documentElement.dataset.san = '1'; });
})();
