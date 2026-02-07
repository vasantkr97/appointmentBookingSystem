import type { Response } from "express";

const ERROR_MAP: Record<string, number> = {
    "INVALID_REQUEST": 400,
    "FORBIDDEN": 403,
    "PROPOSAL_ALREADY_EXISTS": 400,
    "PROJECT_NOT_OPEN": 400,
    "PROJECT_NOT_FOUND": 404,
    "EMAIL_ALREADY_EXISTS": 400,
    "INVALID_CREDENTIALS": 401,
    "UNAUTHORIZED": 401,
};

export const handleError = (res: Response, error: any) => {
    const message = error.message || "INTERNAL_SERVER_ERROR";
    const status = ERROR_MAP[message] || 500;

    return res.status(status).json({
        success: false,
        data: null,
        error: status === 500 ? "INTERNAL_SERVER_ERROR" : message
    });
};
