import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { allocateFifoOut, registerFifoIn } from "@/lib/fifo";
import { ensurePartsSchema } from "@/lib/partsSchema";
import { resolveLocalTimestamp } from "@/utils/dateformat";

export async function POST(request) {
  let conn;
  try {
    await ensurePartsSchema(pool);

    const body = await request.json();
    const {
      sourceIdPart,
      targetIdPart,
      quantity,
      note = "",
      uid = "",
      clientTime,
    } = body;

    const qty = Number(quantity);
    if (!sourceIdPart || !targetIdPart || sourceIdPart === targetIdPart || !qty || qty <= 0) {
      return NextResponse.json(
        { error: "Part asal, part tujuan, dan jumlah migrasi yang valid wajib diisi" },
        { status: 400 }
      );
    }

    conn = await pool.getConnection();
    await conn.beginTransaction();

    // 1. Cek stok tersedia di part asal
    const [sourceRows] = await conn.query(
      `SELECT p.id_part, p.description, p.branch,
        (COALESCE(p.initial_stock, 0)
         + COALESCE((SELECT SUM(qty) FROM stockin WHERE stockin.id_part = p.id_part), 0)
         - COALESCE((SELECT SUM(qty) FROM stockout WHERE stockout.id_part = p.id_part), 0)
        ) as available
       FROM parts p
       WHERE p.id_part = ?
       LIMIT 1`,
      [sourceIdPart]
    );

    if (!sourceRows || sourceRows.length === 0) {
      await conn.rollback();
      return NextResponse.json({ error: "Part asal tidak ditemukan" }, { status: 404 });
    }

    const sourcePart = sourceRows[0];
    const available = Number(sourcePart.available || 0);
    if (qty > available) {
      await conn.rollback();
      return NextResponse.json(
        { error: `Stok part asal tidak mencukupi (tersedia: ${available})` },
        { status: 400 }
      );
    }

    // 2. Cek part tujuan
    const [targetRows] = await conn.query(
      `SELECT id_part, description, branch FROM parts WHERE id_part = ? LIMIT 1`,
      [targetIdPart]
    );

    if (!targetRows || targetRows.length === 0) {
      await conn.rollback();
      return NextResponse.json({ error: "Part tujuan tidak ditemukan" }, { status: 404 });
    }

    const targetPart = targetRows[0];
    const created = resolveLocalTimestamp(clientTime);
    const baseId = created.replace(/[-: ]/g, "");
    const dateOnly = created.slice(0, 10);
    const idOut = `MG${baseId}O`;
    const idIn = `MG${baseId}I`;

    const cleanNote = String(note || "").trim();
    const outSubject = cleanNote
      ? `Migrasi ke ${targetPart.description} (${targetPart.branch || "DPS"}) - ${cleanNote}`
      : `Migrasi ke ${targetPart.description} (${targetPart.branch || "DPS"})`;

    // 3. Keluarkan stok dari part asal
    await conn.query(
      `INSERT INTO stock_out (id_register, date, id_part, quantity, receiver, id_service, id_asset, category, id_user, created_at)
       VALUES (?, ?, ?, ?, ?, '', '', 'Migrasi', ?, ?)`,
      [idOut, dateOnly, sourceIdPart, qty, outSubject, uid, created]
    );

    await conn.query(
      `INSERT INTO stock_transaction (id_transaction, id_part, quantity, type, created_at, id_register, created_by, date)
       VALUES (?, ?, ?, 'out', ?, ?, ?, ?)`,
      [idOut, sourceIdPart, qty, created, outSubject, uid, dateOnly]
    );

    const fifoOut = await allocateFifoOut(conn, {
      idStockOut: idOut,
      idPart: sourceIdPart,
      quantity: qty,
      date: dateOnly,
    });

    // 4. Masukkan stok ke part tujuan
    await conn.query(
      `INSERT INTO stock_in (id_register, id_order, id_part, quantity, id_user, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [idIn, idOut, targetIdPart, qty, uid, created]
    );

    await conn.query(
      `INSERT INTO stock_transaction (id_part, id_transaction, quantity, type, created_at, id_register, created_by, date)
       VALUES (?, ?, ?, 'in', ?, ?, ?, ?)`,
      [targetIdPart, idIn, qty, created, idOut, uid, dateOnly]
    );

    await registerFifoIn(conn, {
      batchId: idIn,
      idPart: targetIdPart,
      idOrder: idOut,
      dateReceived: created,
      quantity: qty,
      unitPrice: fifoOut?.unitCost || 0,
      totalAmount: fifoOut?.totalCost || 0,
      seller: `Migrasi dari ${sourcePart.description} (${sourcePart.branch || "DPS"})`,
      source: "MIGRASI",
    });

    await conn.commit();

    return NextResponse.json({
      success: true,
      response: `Berhasil migrasi ${qty} ke ${targetPart.description} (${targetPart.branch || "DPS"})`,
    });
  } catch (error) {
    if (conn) {
      try {
        await conn.rollback();
      } catch {}
    }
    console.error("migratepart error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  } finally {
    if (conn) conn.release();
  }
}
