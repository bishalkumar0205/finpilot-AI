const fs = require("fs");
const path = require("path");
const mysql = require("mysql2");
require("dotenv").config();

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port:Number(process.env.DB_PORT) || 3306,
  ssl: process.env.DB_SSL === "true"
  ? {
      ca: fs.readFileSync(
        path.join(__dirname, "../certs/raff-ca.crt")
      ),
      rejectUnauthorized: true
    }
  : undefined,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

db.getConnection((error, connection) => {
  if (error) {
    console.error("MySQL connection failed:", error.message);
    return;
  }

  console.log("MySQL connection pool created successfully!");
  connection.release();
});

module.exports = db;
