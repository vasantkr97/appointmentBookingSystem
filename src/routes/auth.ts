import type { Request, Response } from "express";
import { signupSchema, loginSchema } from "../utils/zod";
import { handleError } from "../utils/errors";
import dotenv from "dotenv";
import { prisma } from "../db";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "vasanth";

export const signup = async (req: Request, res: Response) => {
    const validate = signupSchema.safeParse(req.body);

    if (!validate.success) {
        return res.status(400).json({
            success: false,
            data: null,
            error: "INVALID_REQUEST"
        });
    }

    const { name, email, password, role, bio, skills, hourlyRate } = validate.data;

    try {
        const existingUser = await prisma.user.findFirst({
            where: {
                email
            }
        });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                data: null,
                error: "EMAIL_ALREADY_EXISTS"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: role === "freelancer" ? "freelancer" : "client",
                bio: bio || "",
                skills: skills || [],
                hourly_rate: hourlyRate || 0,
                profile_image: ""
            }
        });

        const responseData: any = {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role
        };
        if (bio !== undefined) {
            responseData.bio = newUser.bio;
        }
        if (skills !== undefined) {
            responseData.skills = newUser.skills;
        }
        if (hourlyRate !== undefined) {
            responseData.hourlyRate = Number(newUser.hourly_rate);
        }

        return res.status(201).json({
            success: true,
            data: responseData,
            error: null
        });

    } catch (error) {
        return handleError(res, error);
    }
};

export const login = async (req: Request, res: Response) => {
    const validate = loginSchema.safeParse(req.body);

    if (!validate.success) {
        return res.status(400).json({
            success: false,
            data: null,
            error: "INVALID_REQUEST"
        });
    }

    const { email, password } = validate.data;

    try {
        const existingUser = await prisma.user.findFirst({
            where: {
                email
            }
        });

        if (!existingUser) {
            return res.status(401).json({
                success: false,
                data: null,
                error: "INVALID_CREDENTIALS"
            });
        }

        const checkPassword = await bcrypt.compare(password, existingUser.password);

        if (!checkPassword) {
            return res.status(401).json({
                success: false,
                data: null,
                error: "INVALID_CREDENTIALS"
            });
        }

        const token = jwt.sign({ userId: existingUser.id, role: existingUser.role }, JWT_SECRET);

        return res.status(200).json({
            success: true,
            data: {
                token: token,
                user: {
                    id: existingUser.id,
                    name: existingUser.name,
                    email: existingUser.email,
                    role: existingUser.role
                }
            },
            error: null
        });

    } catch (error: any) {
        return handleError(res, error);
    }
};