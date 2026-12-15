import { NextResponse } from 'next/server';
import pool, { withTransaction } from '@/lib/db';
import { registerFifoIn } from '@/lib/fifo';
import { ensureServiceSchema } from '@/lib/serviceSchema';
import { resolveLocalTimestamp } from '@/utils/dateformat';

export async function POST(request) {
  try {
    await ensureServiceSchema(pool);

    const body = await request.json();
    const { idRegister, date: receive_date, uid: receiver, list: lists, clientTime } = body;

    const created = resolveLocalTimestamp(clientTime);

    const alreadyReceived = await withTransaction(async (conn) => {
      // Atomic guard: klaim status service dari 0 -> 1 agar double-submit tidak memproses 2x
      const [claimRes] = await conn.query(
        `UPDATE service SET date_received = ?, status = 1 WHERE id_register = ? AND (status IS NULL OR status = 0)`,
        [receive_date || created, idRegister]
      );

      if (!claimRes || claimRes.affectedRows === 0) {
        return true;
      }

      if (Array.isArray(lists)) {
        for (const s of lists) {
          await conn.query(
            `UPDATE service_detail 
             SET amount = ?, budget_pos = ?, supplier = ?
             WHERE id_register = ? AND ids = ?`,
            [s.amount, s.budget, s.seller, idRegister, s.id]
          );

          const [sdRows] = await conn.query(
            `SELECT * FROM service_detail WHERE id_register = ? AND ids = ?`,
            [idRegister, s.id]
          );

          if (sdRows.length > 0 && sdRows[0].id_part) {
            const sd = sdRows[0];
            const qty = Number(sd.quantity) || 1;
            const totalAmt = Number(s.amount) || Number(sd.amount) || 0;
            const unitPrice = qty > 0 ? (totalAmt / qty) : 0;
            const id_stockin = `DPS${Date.now()}${Math.floor(Math.random() * 1000)}`;

            await conn.query(
              `INSERT INTO stock_in (id_register, id_order, id_part, quantity, id_user, created_at)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [id_stockin, idRegister, sd.id_part, qty, receiver, created]
            );

            await conn.query(
              `INSERT INTO stock_transaction (id_part, id_transaction, quantity, type, created_at, id_register, created_by, date)
               VALUES (?, ?, ?, 'in', ?, ?, ?, ?)`,
              [sd.id_part, id_stockin, qty, created, idRegister, receiver, receive_date || created]
            );

            await registerFifoIn(conn, {
              batchId: id_stockin,
              idPart: sd.id_part,
              idOrder: idRegister,
              dateReceived: receive_date || created,
              quantity: qty,
              unitPrice: unitPrice,
              totalAmount: totalAmt,
              seller: s.seller || sd.supplier || 'Bengkel Luar',
              source: 'DPS',
            });
          }
        }
      }

      return false;
    });

    if (alreadyReceived) {
      return NextResponse.json({
        success: true,
        response: 'Penerimaan servis sudah dikonfirmasi sebelumnya.',
      });
    }

    return NextResponse.json({
      success: true,
      response: 'Penerimaan servis berhasil dikonfirmasi dan stok gudang telah diperbarui.',
    });
  } catch (error) {
    console.error('getservicereceived error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
