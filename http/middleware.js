"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.teacherRoleMiddleware = exports.authMiddleware = void 0;
var jsonwebtoken_1 = require("jsonwebtoken");
var authMiddleware = function (req, res, next) {
    var token = req.headers.authorization;
    if (!token) {
        res.status(401).json({
            "success": false,
            "error": "Unauthorized, token missing or invalid"
        });
        return;
    }
    try {
        var decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_PASSWORD);
        req.userId = decoded.userId;
        req.role = decoded.role;
        next();
    }
    catch (e) {
        res.status(401).json({
            "success": false,
            "error": "Unauthorized, token missing or invalid"
        });
    }
};
exports.authMiddleware = authMiddleware;
var teacherRoleMiddleware = function (req, res, next) {
    if (!req.role || req.role != "teacher") {
        res.status(403).json({
            "success": false,
            "error": "forbidden, teacher access required"
        });
        return;
    }
    next();
};
exports.teacherRoleMiddleware = teacherRoleMiddleware;
