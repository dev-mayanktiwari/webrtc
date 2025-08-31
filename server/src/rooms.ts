import { Client } from "./types";

const rooms: Map<string, Client[]> = new Map();

export function joinRoom(roomId: string, client: Client) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, []);
  }
  rooms.get(roomId)!.push(client);
}

export function leaveRoom(roomId: string, clientId: string) {
  const clients = rooms.get(roomId);
  if (!clients) return;

  const filtered = clients.filter((c) => c.id !== clientId);
  if (filtered.length === 0) {
    rooms.delete(roomId);
  } else {
    rooms.set(roomId, filtered);
  }
}

export function getPeers(roomId: string, senderId: string): Client[] {
  const clients = rooms.get(roomId);
  if (!clients) return [];
  const filtered = clients.filter((c) => c.id !== senderId);
  return filtered;
}

export function leaveRoomFromAll(clientId: string) {
    for (const [roomId, clients] of rooms) {
        if (clients.some(c => c.id === clientId)) {
            leaveRoom(roomId, clientId)
        }
    }
}