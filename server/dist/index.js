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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./db");
require("dotenv/config");
const ws_1 = require("ws");
const express_1 = __importDefault(require("express"));
const mongoose_1 = __importDefault(require("mongoose"));
const cors_1 = __importDefault(require("cors"));
const wss = new ws_1.WebSocketServer({ port: 8080 });
const app = (0, express_1.default)();
let corsOptions = {
    "origin": "http://localhost:5173",
    "methods": "GET,HEAD,PUT,PATCH,POST,DELETE",
    "preflightContinue": false,
    "optionsSuccessStatus": 204
};
app.use(express_1.default.json());
app.use((0, cors_1.default)(corsOptions));
app.post("/signup", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const data = req.body;
    try {
        const response = yield db_1.usermodel.create({
            name: data.name,
            username: data.username,
            password: data.password
        });
        if (response) {
            res.json({
                message: "Signup Successfull",
                uId: response._id
            });
        }
        else {
            res.json({
                error: "Soomething went wrong"
            });
        }
    }
    catch (error) {
        res.json({
            error: error
        });
    }
}));
app.post("/signin", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const data = req.body;
    try {
        const response = yield db_1.usermodel.findOne({
            username: data.username,
            password: data.password
        });
        if (response) {
            res.json({
                message: "Signin Done",
                uId: response._id
            });
        }
        else {
            res.json({
                error: "Something went wrong"
            });
        }
    }
    catch (error) {
        res.json({
            error: error
        });
    }
}));
app.post("/me", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const data = req.body;
    const response = yield db_1.usermodel.findOne({
        _id: data.uId
    });
    const users = yield db_1.usermodel.find({
        _id: {
            $in: response === null || response === void 0 ? void 0 : response.friends
        }
    });
    res.json({
        user: users.map(user => ({ id: user._id, name: user.name }))
    });
}));
app.get("/user/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const userId = req.params.id;
    const user = yield db_1.usermodel.findOne({
        _id: userId
    });
    res.json({
        user: user === null || user === void 0 ? void 0 : user.name
    });
}));
app.post("/chat", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const data = req.body;
    const response = yield db_1.chatmodel.find({
        from: data.from,
        to: data.to
    }).sort({ $natural: -1 }).limit(10);
    res.json({
        msg: response
    });
}));
const allSocket = new Map();
let pendingUser = null;
wss.on('connection', (ws) => {
    let uId = null;
    ws.on('message', (data) => __awaiter(void 0, void 0, void 0, function* () {
        const msg = JSON.parse(data.toString());
        if (msg.type == "register") {
            uId = msg.uId;
            allSocket.set(msg.uId, ws);
            console.log(uId);
            return;
        }
        if (msg.type == "chat") {
            const receiverSocket = allSocket.get(msg.to);
            receiverSocket === null || receiverSocket === void 0 ? void 0 : receiverSocket.send(JSON.stringify({
                type: "chat",
                from: uId,
                text: msg.text
            }));
        }
        if (msg.type == "typing") {
            const receiverSocket = allSocket.get(msg.to);
            receiverSocket === null || receiverSocket === void 0 ? void 0 : receiverSocket.send(JSON.stringify({
                type: "typing",
                from: uId
            }));
        }
        if (msg.type == "get_user") {
            console.log(uId);
            console.log(pendingUser);
            if (pendingUser == null) {
                pendingUser = uId;
                return;
            }
            else if (pendingUser) {
                if (uId == null || pendingUser == uId) {
                    return;
                }
                const user1 = allSocket.get(pendingUser);
                const user2 = allSocket.get(uId);
                user1 === null || user1 === void 0 ? void 0 : user1.send(JSON.stringify({
                    type: "user_got",
                    from: pendingUser,
                    to: uId,
                    text: "Start Chat"
                }));
                user2 === null || user2 === void 0 ? void 0 : user2.send(JSON.stringify({
                    type: "user_got",
                    from: uId,
                    to: pendingUser,
                    text: "Start Chat"
                }));
                pendingUser = null;
                return;
            }
        }
        if (msg.type == "friend_req") {
            const receiverSocket = allSocket.get(msg.to);
            receiverSocket === null || receiverSocket === void 0 ? void 0 : receiverSocket.send(JSON.stringify({
                type: "friend_req",
                from: uId,
                text: "Friend Request"
            }));
            return;
        }
        if (msg.type == "req_accept") {
            if (uId == null) {
                return;
            }
            const receiverSocket = allSocket.get(msg.to);
            const senderSocket = allSocket.get(uId);
            try {
                const user1 = yield db_1.usermodel.findByIdAndUpdate({
                    _id: uId
                }, {
                    $push: {
                        friends: msg.to
                    }
                });
                const user2 = yield db_1.usermodel.findByIdAndUpdate({
                    _id: msg.to
                }, {
                    $push: {
                        friends: uId
                    }
                });
                receiverSocket === null || receiverSocket === void 0 ? void 0 : receiverSocket.send(JSON.stringify({
                    type: "req_accept",
                    from: uId,
                    to: msg.to,
                    text: "accepted"
                }));
                senderSocket === null || senderSocket === void 0 ? void 0 : senderSocket.send(JSON.stringify({
                    type: "req_accept",
                    text: "accepted"
                }));
            }
            catch (error) {
                receiverSocket === null || receiverSocket === void 0 ? void 0 : receiverSocket.send(JSON.stringify({
                    type: "req_error",
                    text: "Something went wrong try again"
                }));
                senderSocket === null || senderSocket === void 0 ? void 0 : senderSocket.send(JSON.stringify({
                    type: "req_error",
                    text: "Something went wrong try again"
                }));
            }
            return;
        }
        if (msg.type == "req_reject") {
            if (uId == null) {
                return;
            }
            const receiverSocket = allSocket.get(msg.to);
            const senderSocket = allSocket.get(uId);
            receiverSocket === null || receiverSocket === void 0 ? void 0 : receiverSocket.send(JSON.stringify({
                type: "req_reject",
                from: uId,
                to: msg.to,
                text: "rejected"
            }));
            senderSocket === null || senderSocket === void 0 ? void 0 : senderSocket.send(JSON.stringify({
                type: "req_reject",
                text: "rejected"
            }));
            return;
        }
        if (msg.type == "friend_chat") {
            if (!uId) {
                return;
            }
            const response = yield db_1.chatmodel.create({
                from: uId,
                to: msg.to,
                text: msg.text
            });
            const receiverSocket = allSocket.get(msg.to);
            const senderSocket = allSocket.get(uId);
            receiverSocket === null || receiverSocket === void 0 ? void 0 : receiverSocket.send(JSON.stringify({
                type: "friend_chat",
                text: msg.text,
                from: uId
            }));
            senderSocket === null || senderSocket === void 0 ? void 0 : senderSocket.send(JSON.stringify({
                type: "friend_chat_send",
                text: msg.text,
            }));
        }
        if (msg.type == "skipped") {
            if (!uId) {
                return;
            }
            const receiverSocket = allSocket.get(msg.to);
            receiverSocket === null || receiverSocket === void 0 ? void 0 : receiverSocket.send(JSON.stringify({
                type: "skipped"
            }));
            const senderSocket = allSocket.get(uId);
            if (pendingUser == null) {
                pendingUser = uId;
                return;
            }
            if (pendingUser != uId && pendingUser != null) {
                const newuser = allSocket.get(pendingUser);
                senderSocket === null || senderSocket === void 0 ? void 0 : senderSocket.send(JSON.stringify({
                    type: "user_got",
                    from: uId,
                    to: pendingUser,
                    text: "Start Chat"
                }));
                newuser === null || newuser === void 0 ? void 0 : newuser.send(JSON.stringify({
                    type: "user_got",
                    from: pendingUser,
                    to: uId,
                    text: "Start Chat"
                }));
                pendingUser = null;
                return;
            }
        }
    }));
    ws.on("close", () => {
        if (uId == null) {
            return;
        }
        allSocket.delete(uId);
    });
});
const MONGO = process.env.MONGO_URL;
function main() {
    return __awaiter(this, void 0, void 0, function* () {
        const PORT = 3000;
        yield mongoose_1.default.connect(MONGO);
        app.listen(PORT, () => {
            console.log(`http://localhost:${PORT}`);
        });
    });
}
main();
