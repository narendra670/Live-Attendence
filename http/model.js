"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttendanceModel = exports.ClassModel = exports.UserModel = void 0;
var mongoose_1 = require("mongoose");
var UserSchema = new mongoose_1.default.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    role: String
});
var ClassSchema = new mongoose_1.default.Schema({
    className: String,
    teacherId: {
        type: mongoose_1.default.Types.ObjectId,
        ref: "user"
    },
    studentIds: [{
            type: mongoose_1.default.Types.ObjectId,
            ref: "user"
        }]
});
var AttendanceSchema = new mongoose_1.default.Schema({
    status: String,
    date: String,
    isActive: Boolean,
    attendance: {
        type: Map,
        of: String
    },
    classId: {
        type: mongoose_1.default.Types.ObjectId,
        ref: "Class"
    }
});
exports.UserModel = mongoose_1.default.model("user", UserSchema);
exports.ClassModel = mongoose_1.default.model("Class", ClassSchema);
exports.AttendanceModel = mongoose_1.default.model("Attendance", AttendanceSchema);
