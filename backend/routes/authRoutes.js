const db = require("../config/db");
const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const authenticateToken= require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
    }
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "please enter valid name and email",
      });
    }
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }
    const [existingUsers] = await db
      .promise()
      .execute("SELECT id FROM users WHERE email=?", [cleanEmail]);
    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const [result] = await db
      .promise()
      .execute("INSERT INTO users (name , email, password) VALUES (?,?,?)", [
        cleanName,
        cleanEmail,
        hashedPassword,
      ]);
    return res.status(201).json({
      success: true,
      message: "User registration successfully.",
      user: {
        id: result.insertId,
        name: cleanName,
        email: cleanEmail,
      },
    });
  } catch (error) {
    console.error("REGISTRATION ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to register user right now.",
    });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email != "string" ||
      typeof password != "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and Password are required.",
      });
    }
    const cleanEmail = email.trim().toLowerCase();

    const [users] = await db
      .promise()
      .execute("SELECT id, name, email, password FROM users WHERE email=?", [
        cleanEmail,
      ]);
    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "invalid email or password.",
      });
    }
    const user = users[0];

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPRRES_IN || "1d",
    });

    return res.status(200).json({
      success: true,
      message: "login successful",
      token: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "unable to login right now.",
    });
  }
});

router.get("/profile", authenticateToken, async(req, res)=>{
  try{
    const [users]= await db.promise().execute(
      "SELECT id, name , email FROM users Where id=?",[req.user.id]
    );
    if(users.length===0){
      return res.status(404).json({
        success:false,
        message:"User not found."
      });
    }

    return res.status(200).json({
      success:true,
      message:"User profile retrieved successfully.",
      user:users[0]
    });
  }
  catch(error){
    console.error("PROFILE ERROR:", error);

    return res.status(500).json({
      success:false,
      message:"unable to retrieve profile."
    })
  }
})
module.exports = router;
