import http from "http";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import { setSocketServer } from "./utils/socket.js";

const boot = async () => {
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL?.split(",") ?? "*"
    }
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next();
      }

      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch (error) {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    if (socket.user?.id) {
      socket.join(`user:${socket.user.id}`);
      socket.join(`role:${socket.user.role}`);
    }

    socket.on("location:update", (payload) => {
      if (!socket.user?.id) {
        return;
      }

      const locationPayload = {
        userId: socket.user.id,
        role: socket.user.role,
        ...payload
      };

      io.emit("user:location", locationPayload);

      if (socket.user.role === "volunteer") {
        io.emit("volunteer:location", locationPayload);
      }
    });

    socket.on("disconnect", () => {
      if (socket.user?.id) {
        io.emit("volunteer:offline", { userId: socket.user.id });
      }
    });
  });

  setSocketServer(io);

  const port = process.env.PORT || 5000;
  server.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
};

boot().catch((error) => {
  console.error("Server failed to start", error);
  process.exit(1);
});
