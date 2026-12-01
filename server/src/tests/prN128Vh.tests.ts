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

  check('N128④-1 · Head giao việc cho GV → Tất cả của Head + QT có (đứng tên GV, làm thay được); Head CN khác không; GV thấy là của mình; xong thì hết', () => {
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
      conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ?`).run(v.id);
      assert(!dong(P.admin, 'tat-ca').some((x) => x.key === k), 'việc đã xong không còn ở Tất cả');
    } finally { conn.exec('ROLLBACK'); }
  });
}
