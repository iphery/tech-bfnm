import { NextResponse } from 'next/server';
import { withTransaction } from '@/lib/db';
import { allocateFifoOut } from '@/lib/fifo';
import { resolveLocalTimestamp } from '@/utils/dateformat';

export async function POST(request) {
  try {
    const body = await request.json();
    const { date, receiver, serviceId: id_service, assetId: id_asset, category, order: orders, uid, clientTime } = body;

    const created = resolveLocalTimestamp(clientTime);
    const baseId = created.replace(/[-: ]/g, '');

    if (Array.isArray(orders) && orders.length > 0) {
      await withTransaction(async (conn) => {
        for (let i = 0; i < orders.length; i++) {
          const order = orders[i];
          const id_register = `SO${baseId}${i}`;

          await conn.query(
            `INSERT INTO stock_out (id_register, date, id_part, quantity, receiver, id_service, id_asset, category, id_user, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              id_register,
              date,
              order.id_part,
              order.quantity,
              receiver,
              id_service,
              id_asset,
              category,
              uid,
              created,
            ]
          );

          await conn.query(
            `INSERT INTO stock_transaction (id_transaction, id_part, quantity, type, created_at, id_register, created_by, date)
             VALUES (?, ?, ?, 'out', ?, '', ?, ?)`,
            [id_register, order.id_part, order.quantity, created, uid, date]
          );

          await allocateFifoOut(conn, {
            idStockOut: id_register,
            idPart: order.id_part,
            quantity: order.quantity,
            date,
          });
        }
      });
    }

    return NextResponse.json({ response: 'Selected part has been sent out.' });
  } catch (error) {
    console.error('transout error:', error);
    const detail = error?.sqlMessage || error?.message || 'Terjadi kesalahan pada database';
    return NextResponse.json(
      { error: `Gagal menyimpan Stock Out: ${detail}` },
      { status: 500 }
    );
  }
}
