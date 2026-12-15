import { NextResponse } from "next/server";
import db, { withTransaction } from "@/lib/db";
import { resolveLocalTimestamp } from "@/utils/dateformat";

export async function POST(req) {
  try {
    const { idAsset, problem, uid, clientTime } = await req.json();
    if (!idAsset || !problem) {
      return NextResponse.json({ error: 1, message: "ID Aset dan uraian masalah wajib diisi." }, { status: 400 });
    }

    const [users] = await db.query("SELECT Name FROM User WHERE Uid = ?", [uid]);
    const username = users[0]?.Name || "Staff";

    const created = resolveLocalTimestamp(clientTime);
    const idRegister = created.replace(/[-: ]/g, "");

    await withTransaction(async (conn) => {
      await conn.query(
        `INSERT INTO Request (ID_Request, ID_Asset, Time_Request, Maintenance_Type, Problem, Requestor, Step, ID_Requestor)
         VALUES (?, ?, ?, 'CM', ?, ?, 1, ?)`,
        [idRegister, idAsset, created, problem, username, uid]
      );

      await conn.query("UPDATE Assets SET Reserve = 1 WHERE ID_Asset = ?", [idAsset]);
    });

    return NextResponse.json({
      error: 0,
      message: "Laporan perbaikan darurat (CM) berhasil dibuat.",
      idRequest: idRegister,
    });
  } catch (err) {
    console.error("Error in /api/createservice:", err);
    return NextResponse.json({ error: 1, message: err.message }, { status: 500 });
  }
}
