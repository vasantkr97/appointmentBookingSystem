import type { Response } from "express";
import { createServiceSchema } from "../utils/zod";
import { handleError } from "../utils/errors";
import { prisma } from "../db";
import type { AuthRequest } from "../middleware/authentication";

export const createService = async (req: AuthRequest, res: Response) => {
    const validate = createServiceSchema.safeParse(req.body);

    if (!validate.success) {
        return res.status(400).json({
            success: false,
            data: null,
            error: "INVALID_REQUEST"
        });
    }

    const { title, description, category, pricingType, price, deliveryDays } = validate.data;
    const userId = req.user?.userId;

    if (!userId) {
        return res.status(401).json({
            success: false,
            data: null,
            error: "UNAUTHORIZED"
        });
    }

    try {
        const newService = await prisma.service.create({
            data: {
                freelancer_id: userId,
                title,
                description,
                category,
                pricing_type: pricingType,
                price,
                delivery_days: deliveryDays,
                rating: 0.0,
                total_reviews: 0
            }
        });

        return res.status(201).json({
            success: true,
            data: {
                id: newService.id,
                freelancerId: newService.freelancer_id,
                title: newService.title,
                description: newService.description,
                category: newService.category,
                pricingType: newService.pricing_type,
                price: Number(newService.price),
                deliveryDays: newService.delivery_days,
                rating: Number(newService.rating),
                totalReviews: newService.total_reviews
            },
            error: null
        });

    } catch (error) {
        return handleError(res, error);
    }
};


