import db from "../utils/db.js";
import { createWallet } from '../models/Wallet.js';
import { createTransaction } from '../models/Transaction.js';
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from 'dotenv';

dotenv.config();

export const register = async (req, res) => {
    try {
        console.log("Register request received");

        const name = (req.body.name || '').trim();
        const email = (req.body.email || '').trim().toLowerCase();
        const password = req.body.password || '';
        const phoneNo = (req.body.phone_no || '').trim();

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email, and password are required"
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                message: "Please enter a valid email address"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters long"
            });
        }

        // CHECK IF USER EXISTS (Check by email or username)
        const checkUserQuery = "SELECT COUNT(*) AS count FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(name) = LOWER(?)";
        const [rows] = await db.execute(checkUserQuery, [email, name]);

        if (Number(rows[0]?.count || 0) > 0) {
            return res.status(400).json({ message: "User with this email or username already exists" });
        }

        // Encrypt password
        const salt = bcrypt.genSaltSync(10);
        const hash = bcrypt.hashSync(password, salt);

        // INSERT NEW USER
        const insertUserQuery = "INSERT INTO users (name, email, password, phone_no) VALUES (?, ?, ?, ?)";
        const values = [name, email, hash, phoneNo || null];

        await db.execute(insertUserQuery, values);

        return res.status(201).json({ message: "Account created successfully. You can now log in." });

    } catch (error) {
        console.error("Error:", error);
        return res.status(500).json({ error: "Database error", details: error.message });
    }
};

export const login = async (req, res) => {
    try {
        const identifier = (req.body.name || req.body.email || '').trim();
        const passwordInput = req.body.password || '';

        if (!identifier || !passwordInput) {
            return res.status(400).json({
                success: false,
                message: "Username/Email and password are required"
            });
        }

        const q = "SELECT user_id, name, email, password FROM users WHERE LOWER(name) = LOWER(?) OR LOWER(email) = LOWER(?)";
        const [data] = await db.execute(q, [identifier, identifier]);

        if (!data || data.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const user = data[0];
        const isPasswordCorrect = bcrypt.compareSync(passwordInput, user.password);
        
        if (!isPasswordCorrect) {
            return res.status(400).json({
                success: false,
                message: "Wrong username or password"
            });
        }

        // Generate JWT Token
        const token = jwt.sign({ id: user.user_id }, process.env.JWT_SECRET || "jwtKey");

        // Exclude password before sending user details
        const { password, ...userData } = user;

        // Cookie options (must be sameSite: 'none' and secure: true in production for cross-domain requests)
        const isProd = process.env.NODE_ENV === "production";
        const cookieOptions = {
            httpOnly: true,
            secure: isProd,
            sameSite: isProd ? "none" : "lax"
        };

        // Send token as a cookie & return user data (including token for Authorization header fallback)
        res.cookie("accessToken", token, cookieOptions).status(200).json({
            success: true,
            user: userData,
            token: token,
            message: "Login successful"
        });

    } catch (err) {
        console.error("Error:", err);
        res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

export const logout = (req, res) => {
    const isProd = process.env.NODE_ENV === "production";
    res.clearCookie("accessToken", {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : "lax"
    }).status(200).json({
        success: true,
        message: "User successfully logged out"
    });
};

export const checkAuth = (req, res) => {
    res.status(200).json({
        success: true,
        user: req.user
    });
};
