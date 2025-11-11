const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true
  },
});

app.use(cors());
app.use(express.json());

let users = {};
let onlineUsers = new Set();

io.on("connection", (socket) => {
  console.log("A user connected", socket.id);
  socket.emit("userOnline", Array.from(onlineUsers));

  socket.on("setUsername", (username) => {
    users[socket.id] = username;
    onlineUsers.add(username);
    console.log("User set username:", username);

    socket.broadcast.emit("userJoined", username);
  });

  socket.on("userJoined", (username) => {
    onlineUsers.add(username);
    socket.broadcast.emit("userJoined", username);
  });

  socket.on("sendMessage", (messageData) => {
    console.log("Message received from:", messageData.username);

    socket.broadcast.emit("receiveMessage", messageData);
    setTimeout(() => {
      socket.broadcast.emit("messageDelivered", messageData.id);
    }, 500);
  });

  socket.on("messageDelivered", (messageId) => {
    socket.broadcast.emit("messageDelivered", messageId);
  });

  socket.on("messageSeen", (messageId) => {
    socket.broadcast.emit("messageSeen", messageId);
  });

  socket.on("disconnect", () => {
    const username = users[socket.id];
    console.log("User disconnected:", username || socket.id);
    
    if (username) {
      onlineUsers.delete(username);
      socket.broadcast.emit("userLeft", username);
    }
    
    delete users[socket.id];
  });
});

server.listen(3000, () => {
  console.log("🚀 Server listening on *:3000");
});