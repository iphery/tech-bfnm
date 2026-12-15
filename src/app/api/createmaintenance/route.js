import { NextResponse } from 'next/server';
import pool, { withTransaction } from '@/lib/db';
import { resolveLocalTimestamp } from '@/utils/dateformat';

export async function POST(request) {
  try {
    const body = await request.json();
    const { idAsset, uid, clientTime } = body;

    let username = 'User';
    if (uid) {
      const [users] = await pool.query('SELECT Name FROM User WHERE Uid = ?', [uid]);
      if (users.length > 0) {
        username = users[0].Name;
      }
    }

    const timeRequest = resolveLocalTimestamp(clientTime);
    const idRegister = timeRequest.replace(/[-: ]/g, '');

    await withTransaction(async (conn) => {
      await conn.query(
        `INSERT INTO Request (ID_Request, ID_Asset, Time_Request, Maintenance_Type, Problem, Requestor, Step, ID_Requestor)
         VALUES (?, ?, ?, 'PM', 'Perawatan rutin...', ?, 1, ?)`,
        [idRegister, idAsset, timeRequest, username, uid]
      );

      await conn.query(
        `UPDATE Assets SET Reserve = 1, View = 1 WHERE ID_Asset = ?`,
        [idAsset]
      );
    });

    return NextResponse.json({ error: 0, message: 'Successfull' });
  } catch (error) {
    console.error('createmaintenance error:', error);
    return NextResponse.json({ error: 1, message: error.message }, { status: 500 });
  }
}
