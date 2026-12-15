import { NextResponse } from "next/server";
import pool, { withTransaction } from "@/lib/db";
import { ensureServiceSchema } from "@/lib/serviceSchema";
import { resolveLocalTimestamp } from "@/utils/dateformat";

export async function POST(request) {
  try {
    await ensureServiceSchema(pool);

    const body = await request.json();
    const { date, list, uid, clientTime } = body;

    const created_at = resolveLocalTimestamp(clientTime);
    const baseId = created_at.replace(/[-: ]/g, "");
    const yy = baseId.slice(2, 4);
    const mm = baseId.slice(4, 6);
    const dd = baseId.slice(6, 8);
    const hh = baseId.slice(8, 10);
    const min = baseId.slice(10, 12);
    const ss = baseId.slice(12, 14);

    const id_register = `DPS${yy}${mm}${dd}${hh}${min}${ss}`;

    await withTransaction(async (conn) => {
      await conn.query(
        `INSERT INTO service (id_register, date_issued, status, created_by, created_at)
         VALUES (?, ?, 0, ?, ?)`,
        [id_register, date || created_at.slice(0, 10), uid, created_at]
      );

      if (Array.isArray(list)) {
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          const ids = `SD${yy}${mm}${dd}${hh}${min}${ss}${i}`;

          let finalIdRequest = null;
          let finalIdAsset = null;
          let finalIdPart = null;

          if (item.idPart) {
            finalIdPart = item.idPart;
          } else if (item.idRequest) {
            finalIdRequest = item.idRequest;
          } else if (item.idAsset) {
            finalIdAsset = item.idAsset;
          }

          await conn.query(
            `INSERT INTO service_detail (ids, id_register, item, unit, quantity, required_date, remark, id_request, id_asset, id_part)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              ids,
              id_register,
              item.item || "",
              item.unit || "",
              Number(item.quantity) || 0,
              item.date || null,
              item.remark || "",
              finalIdRequest,
              finalIdAsset,
              finalIdPart,
            ]
          );
        }
      }
    });

    return NextResponse.json({
      success: true,
      id_register: id_register,
      response: "Order service (DPS) berhasil dibuat.",
    });
  } catch (error) {
    console.error("newservice error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
