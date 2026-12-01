/**
 * PHÉP KIỂM N128 ④ (chủ SP 02/12 — bỏ trang "Bảng giao việc", việc giao tay MỘT nơi: Công việc): "Tất cả" của người quản lý Vận hành có MỌI việc Vận hành
 * đang mở của người khác trong phạm vi (đứng tên người giữ, làm thay / sửa hạn được — cùng hàm `quanLyVanHanh`); Head chi nhánh khác không thấy; người
 * được giao vẫn thấy là việc của mình; "Của tôi" không đổi; việc đã xong không hiện.
 */
export async function runPrN128VhTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const mg: any = await import('../worklist/mgmttasks.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN128 ④ · việc Vận hành của mọi người ở "Tất cả" (bỏ Bảng giao việc)');
  const MB = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  const dong = (p: any, nguoi?: 'tat-ca') => { xoaNho(); return (mw.myWork(p, { nguoi, tachCuaToi: nguoi === 'tat-ca' }).items as any[]); };

  check('N128④-1 · Head giao việc cho GV → Tất cả của Head + QT có (đứng tên GV, làm thay được); Head CN khác / lọc CN khác không; việc con / việc nguồn Ý thức không; GV thấy là của mình; xong thì hết', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      const gv = P.coreTeacher;
      const v = mg.createMgmtTask(P.mbManager, { title: 'N128 việc giao GV', branchId: MB, assigneeUserId: gv.userId, due: addDays(TODAY, 4) });
      const k = `mgmt:${v.id}`;
      for (const [ten, p] of [['Head MB', P.mbManager], ['QT', P.admin]] as const) {
        const it = dong(p, 'tat-ca').find((x) => x.key === k);
        assert(it, `${ten}: Tất cả phải có ${k}`);
        assert(it.mine === false && it.ownerId === gv.userId && it.lamThay === true, `${ten}: đứng tên GV, làm thay được (${it.mine}, ${it.ownerId}, ${it.lamThay})`);
      }
      assert(!dong(P.mbManager).some((x) => x.key === k), 'Của tôi của Head không có việc của GV');
      assert(!dong(P.cpManager, 'tat-ca').some((x) => x.key === k), 'Head chi nhánh khác không thấy');
      const cuaGv = dong(gv).find((x) => x.key === k);
      assert(cuaGv?.mine === true, 'GV được giao: việc của mình');
      assert(dong(P.mbManager, 'tat-ca').filter((x) => x.key === k).length === 1, 'không trùng dòng');
      /* Rà bảo mật PTA #2554: cùng tập bảng cũ — việc con (xem trong panel việc chính) và việc con của Ý thức / nguồn khác (`cha_loai`) KHÔNG lên Tất cả;
         lọc một chi nhánh khác → không có. */
      const con = mg.createMgmtTask(P.mbManager, { title: 'N128 việc con', parentTaskId: v.id, assigneeUserId: P.w1Teacher.userId, due: addDays(TODAY, 3) });
      assert(!dong(P.admin, 'tat-ca').some((x) => x.key === `mgmt:${con.id}`), 'việc con không thành dòng riêng ở Tất cả');
      const yt = mg.createMgmtTask(P.mbManager, { title: 'N128 việc nguồn Ý thức', branchId: MB, assigneeUserId: P.w1Teacher.userId, due: addDays(TODAY, 3) });
      conn.prepare(`UPDATE tasks SET cha_loai = 'bao_ph', cha_id = 1 WHERE id = ?`).run(yt.id);
      assert(!dong(P.mbManager, 'tat-ca').some((x) => x.key === `mgmt:${yt.id}`), 'việc con của Ý thức (cha_loai) không lên Tất cả');
      const CP = (conn.prepare(`SELECT id FROM branches WHERE code = 'CP'`).get() as any).id as number;
      xoaNho();
      assert(!(mw.myWork(P.admin, { nguoi: 'tat-ca', tachCuaToi: true, branchId: CP }).items as any[]).some((x) => x.key === k), 'lọc chi nhánh CP: không có việc MB');
      conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ?`).run(v.id);
      assert(!dong(P.admin, 'tat-ca').some((x) => x.key === k), 'việc đã xong không còn ở Tất cả');
    } finally { conn.exec('ROLLBACK'); }
  });
}
