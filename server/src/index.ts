import { WebSocketServer } from "ws";
import { v4 as uuid } from "uuid";
import { Client, Message } from "./types";
import { getPeers, joinRoom, leaveRoom, leaveRoomFromAll } from "./rooms";

const wss = new WebSocketServer({
  port: 8080,
});

wss.on("connection", (ws) => {
  const clientId = uuid();
  const client: Client = {
    id: clientId,
    ws: ws,
  };

  console.log("Client connected", client);

  ws.on("message", (data) => {
    const msg: Message = JSON.parse(data.toString());
    try {
      switch (msg.type) {
        case "join":
          joinRoom(msg.roomId, client);
          console.log(`Client ${clientId} joined room ${msg.roomId}`);
          break;

        case "offer":
        case "answer":
        case "ice":
          getPeers(msg.roomId, clientId).forEach((peer) => {
            if (peer.ws.readyState === peer.ws.OPEN) {
              peer.ws.send(JSON.stringify(msg));
            }
          });
          break;

        case "leave":
          leaveRoom(msg.roomId, clientId);
          break;

        default:
          console.warn("Unknown message type:", msg);
      }
    } catch (e) {
      console.error("Invalid message:", e);
    }
  });

  ws.on("close", () => {
    leaveRoomFromAll(clientId);
    console.log(`Client disconnected: ${clientId}`);
  });
});

console.log("WebSocket signaling server running on ws://localhost:8080");
