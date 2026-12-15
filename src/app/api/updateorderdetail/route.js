import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function POST(request) {
  let conn;
  try {
    const body = await request.json();
    const { idRegister, id, amount, seller, budget_pos, list } = body;

    if (!idRegister) {
      return NextResponse.json({ error: 'idRegister is required' }, { status: 400 });
    }

    conn = await pool.getConnection();
    await conn.beginTransaction();

    if (Array.isArray(list) && list.length > 0) {
      for (const item of list) {
        const rawAmt = Number(String(item.amount ?? 0).replace(/[^0-9.-]/g, ''));
        const safeAmt = Number.isFinite(rawAmt) ? rawAmt : 0;
        await conn.query(
          `UPDATE order_detail 
           SET amount = ?, seller = ?, budget_pos = COALESCE(?, budget_pos)
           WHERE id_register = ? AND ids = ?`,
          [safeAmt, item.seller || '', item.budget || item.budget_pos || null, idRegister, item.id || item.ids]
        );
      }
      await conn.commit();
      return NextResponse.json({ success: true, message: 'Data harga dan supplier berhasil diperbarui' });
    }

    if (id !== undefined) {
      const rawAmt = Number(String(amount ?? 0).replace(/[^0-9.-]/g, ''));
      const safeAmt = Number.isFinite(rawAmt) ? rawAmt : 0;
      await conn.query(
        `UPDATE order_detail 
         SET amount = ?, seller = ?, budget_pos = COALESCE(?, budget_pos)
         WHERE id_register = ? AND ids = ?`,
        [safeAmt, seller || '', budget_pos || null, idRegister, id]
      );
      await conn.commit();
      return NextResponse.json({ success: true, message: 'Data item berhasil diperbarui' });
    }

    await conn.rollback();
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  } catch (error) {
    if (conn) {
      try {
        await conn.rollback();
      } catch (rbErr) {
        console.error('updateorderdetail rollback error:', rbErr);
      }
    }
    console.error('updateorderdetail error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  } finally {
    if (conn) conn.release();
  }
}

