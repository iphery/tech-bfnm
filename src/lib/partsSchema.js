import pool from "@/lib/db";

let branchEnsured = false;
let opnameBranchEnsured = false;

/**
 * Ensure parts table has branch column (default 'DPS').
 */
export async function ensurePartsSchema(connection = pool) {
  if (branchEnsured) return;
  try {
    const [dbRows] = await connection.query("SELECT DATABASE() AS current_db");
    const currentDb = dbRows[0]?.current_db;
    if (!currentDb) return;

    const [existingCols] = await connection.query(
      `SELECT COLUMN_NAME
       FROM information_schema.columns
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'parts' AND COLUMN_NAME = 'branch'`,
      [currentDb]
    );

    if (existingCols.length === 0) {
      await connection.query(
        "ALTER TABLE `parts` ADD COLUMN `branch` VARCHAR(10) NOT NULL DEFAULT 'DPS'"
      );
    }
    branchEnsured = true;
  } catch (err) {
    console.error("ensurePartsSchema error:", err);
  }
}

/**
 * Ensure stock_opname table has branch column (default 'DPS').
 */
export async function ensureStockOpnameSchema(connection = pool) {
  if (opnameBranchEnsured) return;
  try {
    const [dbRows] = await connection.query("SELECT DATABASE() AS current_db");
    const currentDb = dbRows[0]?.current_db;
    if (!currentDb) return;

    const [existingCols] = await connection.query(
      `SELECT COLUMN_NAME
       FROM information_schema.columns
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'stock_opname' AND COLUMN_NAME = 'branch'`,
      [currentDb]
    );

    if (existingCols.length === 0) {
      await connection.query(
        "ALTER TABLE `stock_opname` ADD COLUMN `branch` VARCHAR(10) NOT NULL DEFAULT 'DPS'"
      );
    }
    opnameBranchEnsured = true;
  } catch (err) {
    console.error("ensureStockOpnameSchema error:", err);
  }
}
