import type { NextFunction } from "express";
import jwt from "jsonwebtoken";

export const authMiddleware = (req: any, res: any, next: NextFunction) => {
    const token = req.headers.authorization;
    if (!token) {
        res.status(401).json({
            "success": false,
            "error": "Unauthorized, token missing or invalid"
        })
        return;
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_PASSWORD!) as any;
        req.userId = decoded.userId;
        req.role = decoded.role;
        next()

    } catch (e) {
        res.status(401).json({
            "success": false,
            "error": "Unauthorized, token missing or invalid"

        })

    }
}

export const teacherRoleMiddleware = (req: any, res: any, next: NextFunction) => {
    if (!req.role || req.role != "teacher") {
        res.status(403).json({
            "success": false,
            "error": "forbidden, teacher access required"
        })
        return;

    }
    next();

}
