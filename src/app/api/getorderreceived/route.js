import { NextResponse } from 'next/server';
import { withTransaction } from '@/lib/db';
import { registerFifoIn } from '@/lib/fifo';
import { resolveLocalTimestamp } from '@/utils/dateformat';

export async function POST(request) {
  try {
    const body = await request.json();
    const { idRegister, date: receive_date, uid: receiver, list: lists, clientTime } = body;

    const created = resolveLocalTimestamp(clientTime);

    const alreadyReceived = await withTransaction(async (conn) => {
      // Atomic guard: klaim status order dari 0 -> 1 agar double-submit tidak memproses 2x
      const [claimRes] = await conn.query(
        `UPDATE order_main SET receive_date = ?, receiver = ?, status = 1 WHERE id_register = ? AND (status IS NULL OR status = 0)`,
        [receive_date, receiver, idRegister]
      );

      if (!claimRes || claimRes.affectedRows === 0) {
        return true;
      }

      if (Array.isArray(lists)) {
        for (const item of lists) {
          const id = item.id;
          const type = item.stock;

          await conn.query(
            `UPDATE order_detail 
             SET amount = ?, budget_pos = ?, seller = ?
             WHERE id_register = ? AND ids = ?`,
            [item.amount, item.budget, item.seller, idRegister, id]
          );

          if (type === 'Stock') {
            const [orderRows] = await conn.query(
              `SELECT * FROM order_detail WHERE id_register = ? AND ids = ? AND stock = 'Stock'`,
              [idRegister, id]
            );

            for (const od of orderRows) {
              const id_stockin = `PO${Date.now()}${Math.floor(Math.random() * 1000)}`;

              await conn.query(
                `INSERT INTO stock_in (id_register, id_order, id_part, quantity, id_user, created_at)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [id_stockin, idRegister, od.id_part, od.quantity, receiver, created]
              );

              await conn.query(
                `INSERT INTO stock_transaction (id_part, id_transaction, quantity, type, created_at, id_register, created_by, date)
                 VALUES (?, ?, ?, 'in', ?, ?, ?, ?)`,
                [od.id_part, id_stockin, od.quantity, created, idRegister, receiver, receive_date]
              );

              const unitPrice = Number(od.quantity) > 0 ? (Number(od.amount) / Number(od.quantity)) : 0;
              await registerFifoIn(conn, {
                batchId: id_stockin,
                idPart: od.id_part,
                idOrder: idRegister,
                dateReceived: receive_date || created,
                quantity: od.quantity,
                unitPrice,
                totalAmount: od.amount,
                seller: item.seller || od.seller,
                source: 'PO',
              });
            }
          }
        }
      }

      return false;
    });

    if (alreadyReceived) {
      return NextResponse.json({ response: 'Order sudah diterima sebelumnya.' });
    }

    return NextResponse.json({ response: 'Yey.. your order has been received.' });
  } catch (error) {
    console.error('getorderreceived error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
