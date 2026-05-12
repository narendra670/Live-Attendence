"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function () { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function () { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.allWs = exports.activeSession = void 0;
var express_1 = require("express");
var mongoose_1 = require("mongoose");
var jsonwebtoken_1 = require("jsonwebtoken");
var types_js_1 = require("./types.js");
var model_js_1 = require("./model.js");
var middleware_js_1 = require("./middleware.js");
var express_ws_1 = require("express-ws");
var ws_1 = require("ws");
var dotenv_1 = require("dotenv");
dotenv_1.default.config();
var app = (0, express_1.default)();
var wsInstance = (0, express_ws_1.default)(app);
var PORT = process.env.PORT || 3000;
var activeSession = null;
exports.activeSession = activeSession;
var allWs = [];
exports.allWs = allWs;
wsInstance.app.ws("/ws", function (ws, req) {
    ws.isAlive = true;
    var url = new URL(req.url || "", "http://".concat(req.headers.host));
    var token = url.searchParams.get("token");
    if (!token) {
        ws.send(JSON.stringify({ event: "ERROR", data: { message: "Unauthorized or invalid token" } }));
        ws.close();
        return;
    }
    try {
        var decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_PASSWORD);
        ws.user = {
            userId: decoded.userId,
            role: decoded.role
        };
        if (!allWs.find(function (w) { return w === ws; })) {
            allWs.push(ws);
        }
    }
    catch (_a) {
        ws.send(JSON.stringify({ event: "ERROR", data: { message: "Unauthorized or invalid token" } }));
        ws.close();
        return;
    }
    ws.on("message", function (msg) {
        return __awaiter(this, void 0, void 0, function () {
            var parsed, event_1, data_1, _a, present_1, absent_1, status_1, attendance_1, today, classObjectId, finalPresent_1, finalAbsent_1, totalStudents_1, e_1;
            var _b, _c, _d, _e;
            return __generator(this, function (_f) {
                switch (_f.label) {
                    case 0:
                        _f.trys.push([0, 8, , 9]);
                        parsed = void 0;
                        try {
                            parsed = JSON.parse(msg.toString());
                        }
                        catch (_g) {
                            ws.send(JSON.stringify({ event: "ERROR", data: { message: "Invalid message format" } }));
                            return [2 /*return*/];
                        }
                        event_1 = parsed.event, data_1 = parsed.data;
                        if (!event_1) {
                            ws.send(JSON.stringify({ event: "ERROR", data: { message: "Unknown event" } }));
                            return [2 /*return*/];
                        }
                        _a = event_1;
                        switch (_a) {
                            case "ATTENDANCE_MARKED": return [3 /*break*/, 1];
                            case "TODAY_SUMMARY": return [3 /*break*/, 2];
                            case "MY_ATTENDANCE": return [3 /*break*/, 3];
                            case "DONE": return [3 /*break*/, 4];
                        }
                        return [3 /*break*/, 6];
                    case 1:
                        if (((_b = ws.user) === null || _b === void 0 ? void 0 : _b.role) !== "teacher") {
                            ws.send(JSON.stringify({ event: "ERROR", data: { message: "Forbidden, teacher event only" } }));
                            return [2 /*return*/];
                        }
                        if (!activeSession) {
                            ws.send(JSON.stringify({ event: "ERROR", data: { message: "No active attendance session" } }));
                            return [2 /*return*/];
                        }
                        activeSession.attendance[data_1.studentId] = data_1.status;
                        allWs.forEach(function (client) {
                            if (client.readyState === ws_1.WebSocket.OPEN) {
                                client.send(JSON.stringify({
                                    event: "ATTENDANCE_MARKED",
                                    data: { studentId: data_1.studentId, status: data_1.status }
                                }));
                            }
                        });
                        return [3 /*break*/, 7];
                    case 2:
                        if (((_c = ws.user) === null || _c === void 0 ? void 0 : _c.role) !== "teacher") {
                            ws.send(JSON.stringify({ event: "ERROR", data: { message: "Forbidden, teacher event only" } }));
                            return [2 /*return*/];
                        }
                        if (!activeSession) {
                            ws.send(JSON.stringify({ event: "ERROR", data: { message: "No active attendance session" } }));
                            return [2 /*return*/];
                        }
                        present_1 = 0, absent_1 = 0;
                        Object.values(activeSession.attendance).forEach(function (s) {
                            if (s === "present")
                                present_1++;
                            else
                                absent_1++;
                        });
                        allWs.forEach(function (client) {
                            if (client.readyState === ws_1.WebSocket.OPEN) {
                                client.send(JSON.stringify({
                                    event: "TODAY_SUMMARY",
                                    data: { present: present_1, absent: absent_1, total: present_1 + absent_1 }
                                }));
                            }
                        });
                        return [3 /*break*/, 7];
                    case 3:
                        if (((_d = ws.user) === null || _d === void 0 ? void 0 : _d.role) !== "student") {
                            ws.send(JSON.stringify({ event: "ERROR", data: { message: "Forbidden, student event only" } }));
                            return [2 /*return*/];
                        }
                        if (!activeSession) {
                            ws.send(JSON.stringify({ event: "ERROR", data: { message: "No active attendance session" } }));
                            return [2 /*return*/];
                        }
                        status_1 = activeSession.attendance[ws.user.userId] || "not yet updated";
                        ws.send(JSON.stringify({ event: "MY_ATTENDANCE", data: { status: status_1 } }));
                        return [3 /*break*/, 7];
                    case 4:
                        if (((_e = ws.user) === null || _e === void 0 ? void 0 : _e.role) !== "teacher") {
                            ws.send(JSON.stringify({ event: "ERROR", data: { message: "Forbidden, teacher event only" } }));
                            return [2 /*return*/];
                        }
                        if (!activeSession) {
                            ws.send(JSON.stringify({ event: "ERROR", data: { message: "No active attendance session" } }));
                            return [2 /*return*/];
                        }
                        attendance_1 = activeSession.attendance;
                        activeSession.studentIds.forEach(function (studentId) {
                            if (!attendance_1[studentId]) {
                                attendance_1[studentId] = "absent";
                            }
                        });
                        today = new Date().toISOString().split("T")[0];
                        classObjectId = new mongoose_1.default.Types.ObjectId(activeSession.classId);
                        return [4 /*yield*/, model_js_1.AttendanceModel.findOneAndUpdate({ classId: classObjectId, date: today, isActive: true }, { isActive: false, attendance: attendance_1 }, { new: true })];
                    case 5:
                        _f.sent();
                        finalPresent_1 = 0, finalAbsent_1 = 0;
                        Object.values(attendance_1).forEach(function (s) {
                            if (s === "present")
                                finalPresent_1++;
                            else
                                finalAbsent_1++;
                        });
                        totalStudents_1 = activeSession.studentIds.length;
                        allWs.forEach(function (client) {
                            if (client.readyState === ws_1.WebSocket.OPEN) {
                                client.send(JSON.stringify({
                                    event: "DONE",
                                    data: { message: "Attendance persisted", present: finalPresent_1, absent: finalAbsent_1, total: totalStudents_1 }
                                }));
                            }
                        });
                        exports.activeSession = activeSession = null;
                        return [3 /*break*/, 7];
                    case 6:
                        ws.send(JSON.stringify({ event: "ERROR", data: { message: "Unknown event" } }));
                        _f.label = 7;
                    case 7: return [3 /*break*/, 9];
                    case 8:
                        e_1 = _f.sent();
                        ws.send(JSON.stringify({ event: "ERROR", data: { message: "Unknown event" } }));
                        return [3 /*break*/, 9];
                    case 9: return [2 /*return*/];
                }
            });
        });
    });
    ws.on("close", function () {
        exports.allWs = allWs = allWs.filter(function (w) { return w !== ws; });
    });
    ws.on("pong", function () {
        ws.isAlive = true;
    });
});
var pingInterval = setInterval(function () {
    allWs.forEach(function (ws) {
        if (!ws.isAlive) {
            ws.terminate();
            return;
        }
        ws.isAlive = false;
        ws.ping();
    });
}, 30000);
wsInstance.getWss().on("close", function () {
    clearInterval(pingInterval);
});
app.use(express_1.default.json());
app.post("/auth/signup", function (req, res) {
    return __awaiter(void 0, void 0, void 0, function () {
        var _a, success, data, user, userDB;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _a = types_js_1.SignupSchema.safeParse(req.body), success = _a.success, data = _a.data;
                    if (!success) {
                        return [2 /*return*/, res.status(400).json({
                            success: false,
                            error: "Invalid request schema",
                        })];
                    }
                    return [4 /*yield*/, model_js_1.UserModel.findOne({ email: data.email })];
                case 1:
                    user = _b.sent();
                    if (user) {
                        return [2 /*return*/, res.status(400).json({
                            success: false,
                            error: "Email already exists",
                        })];
                    }
                    return [4 /*yield*/, model_js_1.UserModel.create({
                        email: data.email,
                        password: data.password,
                        name: data.name,
                        role: data.role
                    })];
                case 2:
                    userDB = _b.sent();
                    res.status(201).json({
                        success: true,
                        data: {
                            _id: userDB._id,
                            name: userDB.name,
                            email: userDB.email,
                            role: userDB.role
                        }
                    });
                    return [2 /*return*/];
            }
        });
    });
});
app.post("/auth/login", function (req, res) {
    return __awaiter(void 0, void 0, void 0, function () {
        var _a, success, data, userDb, token;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _a = types_js_1.SigninSchema.safeParse(req.body), success = _a.success, data = _a.data;
                    if (!success) {
                        return [2 /*return*/, res.status(400).json({
                            success: false,
                            error: "Invalid request schema",
                        })];
                    }
                    return [4 /*yield*/, model_js_1.UserModel.findOne({ email: data.email })];
                case 1:
                    userDb = _b.sent();
                    if (!userDb || userDb.password !== data.password) {
                        return [2 /*return*/, res.status(400).json({
                            success: false,
                            error: "Invalid email or password",
                        })];
                    }
                    token = jsonwebtoken_1.default.sign({
                        role: userDb.role,
                        userId: userDb._id
                    }, process.env.JWT_PASSWORD);
                    res.json({
                        success: true,
                        data: { token: token }
                    });
                    return [2 /*return*/];
            }
        });
    });
});
app.get("/auth/me", middleware_js_1.authMiddleware, function (req, res) {
    return __awaiter(void 0, void 0, void 0, function () {
        var userDb;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, model_js_1.UserModel.findOne({ _id: req.userId })];
                case 1:
                    userDb = _a.sent();
                    if (!userDb) {
                        return [2 /*return*/, res.status(404).json({ message: "User not found" })];
                    }
                    res.json({
                        success: true,
                        data: {
                            _id: userDb._id,
                            name: userDb.name,
                            email: userDb.email,
                            role: userDb.role
                        }
                    });
                    return [2 /*return*/];
            }
        });
    });
});
app.post("/class", middleware_js_1.authMiddleware, middleware_js_1.teacherRoleMiddleware, function (req, res) {
    return __awaiter(void 0, void 0, void 0, function () {
        var _a, success, data, classDb;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _a = types_js_1.CreateClassSchema.safeParse(req.body), success = _a.success, data = _a.data;
                    if (!success) {
                        return [2 /*return*/, res.status(400).json({
                            success: false,
                            error: "Invalid request schema",
                        })];
                    }
                    return [4 /*yield*/, model_js_1.ClassModel.create({
                        className: data.className,
                        teacherId: req.userId
                    })];
                case 1:
                    classDb = _b.sent();
                    res.status(201).json({
                        success: true,
                        data: {
                            _id: classDb._id,
                            className: classDb.className,
                            teacherId: classDb.teacherId,
                            studentIds: []
                        }
                    });
                    return [2 /*return*/];
            }
        });
    });
});
app.post("/class/:id/add-student", middleware_js_1.authMiddleware, middleware_js_1.teacherRoleMiddleware, function (req, res) {
    return __awaiter(void 0, void 0, void 0, function () {
        var _a, success, data, classDb, student;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _a = types_js_1.AddStudentToClassSchema.safeParse(req.body), success = _a.success, data = _a.data;
                    if (!success) {
                        return [2 /*return*/, res.status(400).json({
                            success: false,
                            error: "Invalid request schema",
                        })];
                    }
                    return [4 /*yield*/, model_js_1.ClassModel.findOne({ _id: req.params.id })];
                case 1:
                    classDb = _b.sent();
                    if (!classDb) {
                        return [2 /*return*/, res.status(404).json({
                            success: false,
                            error: "Class not found",
                        })];
                    }
                    if (classDb.teacherId.toString() !== req.userId) {
                        return [2 /*return*/, res.status(403).json({
                            success: false,
                            error: "Forbidden, not class teacher",
                        })];
                    }
                    return [4 /*yield*/, model_js_1.UserModel.findOne({ _id: data.studentId, role: "student" })];
                case 2:
                    student = _b.sent();
                    if (!student) {
                        return [2 /*return*/, res.status(404).json({
                            success: false,
                            error: "Student not found",
                        })];
                    }
                    if (!!classDb.studentIds.map(function (s) { return s.toString(); }).includes(data.studentId)) return [3 /*break*/, 4];
                    classDb.studentIds.push(new mongoose_1.default.Types.ObjectId(data.studentId));
                    return [4 /*yield*/, classDb.save()];
                case 3:
                    _b.sent();
                    _b.label = 4;
                case 4:
                    res.json({
                        success: true,
                        data: {
                            _id: classDb._id,
                            className: classDb.className,
                            teacherId: classDb.teacherId,
                            studentIds: classDb.studentIds
                        }
                    });
                    return [2 /*return*/];
            }
        });
    });
});
app.get("/class/:id", middleware_js_1.authMiddleware, function (req, res) {
    return __awaiter(void 0, void 0, void 0, function () {
        var classDb, students;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, model_js_1.ClassModel.findOne({ _id: req.params.id })];
                case 1:
                    classDb = _a.sent();
                    if (!classDb) {
                        return [2 /*return*/, res.status(404).json({
                            success: false,
                            error: "Class not found",
                        })];
                    }
                    if (classDb.teacherId.toString() !== req.userId && !classDb.studentIds.map(function (s) { return s.toString(); }).includes(req.userId)) {
                        return [2 /*return*/, res.status(403).json({
                            success: false,
                            error: "Forbidden, not class teacher",
                        })];
                    }
                    return [4 /*yield*/, model_js_1.UserModel.find({ _id: { $in: classDb.studentIds } })];
                case 2:
                    students = _a.sent();
                    return [2 /*return*/, res.json({
                        success: true,
                        data: {
                            _id: classDb._id,
                            className: classDb.className,
                            teacherId: classDb.teacherId,
                            studentIds: classDb.studentIds,
                            students: students.map(function (s) {
                                return ({
                                    _id: s._id,
                                    name: s.name,
                                    email: s.email
                                });
                            })
                        }
                    })];
            }
        });
    });
});
app.get("/students", middleware_js_1.authMiddleware, middleware_js_1.teacherRoleMiddleware, function (req, res) {
    return __awaiter(void 0, void 0, void 0, function () {
        var students;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, model_js_1.UserModel.find({ role: "student" })];
                case 1:
                    students = _a.sent();
                    res.json({
                        success: true,
                        data: students.map(function (user) {
                            return ({
                                _id: user._id,
                                name: user.name,
                                email: user.email,
                                role: user.role
                            });
                        })
                    });
                    return [2 /*return*/];
            }
        });
    });
});
app.get("/class/:id/my-attendance", middleware_js_1.authMiddleware, function (req, res) {
    return __awaiter(void 0, void 0, void 0, function () {
        var classDb, isTeacher, isStudent, attendance, status, attendanceData;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, model_js_1.ClassModel.findOne({ _id: req.params.id })];
                case 1:
                    classDb = _a.sent();
                    if (!classDb) {
                        return [2 /*return*/, res.status(404).json({
                            success: false,
                            error: "Class not found",
                        })];
                    }
                    isTeacher = classDb.teacherId.toString() === req.userId;
                    isStudent = classDb.studentIds.map(function (s) { return s.toString(); }).includes(req.userId);
                    if (isTeacher) {
                        return [2 /*return*/, res.status(403).json({
                            success: false,
                            error: "Forbidden, student access required",
                        })];
                    }
                    if (!isStudent) {
                        return [2 /*return*/, res.status(403).json({
                            success: false,
                            error: "Forbidden, not enrolled in class",
                        })];
                    }
                    return [4 /*yield*/, model_js_1.AttendanceModel.findOne({
                        classId: classDb._id,
                        date: new Date().toISOString().split("T")[0]
                    })];
                case 2:
                    attendance = _a.sent();
                    status = null;
                    if (attendance) {
                        attendanceData = attendance.attendance instanceof Map
                            ? Object.fromEntries(attendance.attendance)
                            : attendance.attendance;
                        status = attendanceData[req.userId] || null;
                    }
                    res.json({
                        success: true,
                        data: {
                            classId: classDb._id,
                            status: status
                        }
                    });
                    return [2 /*return*/];
            }
        });
    });
});
app.post("/attendance/start", middleware_js_1.authMiddleware, middleware_js_1.teacherRoleMiddleware, function (req, res) {
    return __awaiter(void 0, void 0, void 0, function () {
        var _a, success, data, classDb, today;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _a = types_js_1.AttendanceStartSchema.safeParse(req.body), success = _a.success, data = _a.data;
                    if (!success) {
                        return [2 /*return*/, res.status(400).json({
                            success: false,
                            error: "Invalid request schema",
                        })];
                    }
                    return [4 /*yield*/, model_js_1.ClassModel.findOne({ _id: data.classId })];
                case 1:
                    classDb = _b.sent();
                    if (!classDb) {
                        return [2 /*return*/, res.status(404).json({
                            success: false,
                            error: "Class not found",
                        })];
                    }
                    if (classDb.teacherId.toString() !== req.userId) {
                        return [2 /*return*/, res.status(403).json({
                            success: false,
                            error: "Forbidden, not class teacher",
                        })];
                    }
                    exports.activeSession = activeSession = null;
                    exports.activeSession = activeSession = {
                        classId: classDb._id.toString(),
                        startedAt: new Date(),
                        attendance: {},
                        studentIds: classDb.studentIds.map(function (s) { return s.toString(); })
                    };
                    today = new Date().toISOString().split("T")[0];
                    return [4 /*yield*/, model_js_1.AttendanceModel.create({
                        classId: classDb._id,
                        date: today,
                        isActive: true,
                        attendance: {}
                    })];
                case 2:
                    _b.sent();
                    res.json({
                        success: true,
                        data: {
                            classId: classDb._id,
                            startedAt: activeSession.startedAt.toISOString()
                        }
                    });
                    return [2 /*return*/];
            }
        });
    });
});
app.delete("/attendance/reset", function (req, res) {
    exports.activeSession = activeSession = null;
    res.json({ success: true });
});
app.post("/attendance/stop", middleware_js_1.authMiddleware, middleware_js_1.teacherRoleMiddleware, function (req, res) {
    return __awaiter(void 0, void 0, void 0, function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!activeSession) {
                        return [2 /*return*/, res.status(400).json({
                            success: false,
                            error: "No active session",
                        })];
                    }
                    return [4 /*yield*/, model_js_1.AttendanceModel.findOneAndUpdate({ classId: activeSession.classId, isActive: true }, { isActive: false })];
                case 1:
                    _a.sent();
                    exports.activeSession = activeSession = null;
                    res.json({
                        success: true,
                        data: { message: "Attendance session stopped" }
                    });
                    return [2 /*return*/];
            }
        });
    });
});
var connectDB = function () {
    return __awaiter(void 0, void 0, void 0, function () {
        var error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    return [4 /*yield*/, mongoose_1.default.connect(process.env.DATABASE_URL || "mongodb://localhost:27017/live-attendance")];
                case 1:
                    _a.sent();
                    console.log("MongoDB connected");
                    return [3 /*break*/, 3];
                case 2:
                    error_1 = _a.sent();
                    console.error("MongoDB connection error:", error_1);
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    });
};
app.listen(PORT, function () {
    console.log("Server running on port ".concat(PORT));
    connectDB();
});
