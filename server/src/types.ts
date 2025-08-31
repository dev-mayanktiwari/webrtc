import { WebSocket } from "ws";

export type Message =
  | {
      type: "join";
      roomId: string;
      senderId: string;
    }
  | {
      type: "offer";
      roomId: string;
      senderId: string;
      payload: any;
    }
    | {
        type: "answer";
        roomId: string;
        senderId: string;
        payload: any;  
    } |
    {
        type: "ice";
        roomId: string;
        senderId: string;
        payload: any;  
    } 
    |
    {
        type: "leave";
        roomId: string;
        senderId: string
    };


export type Client = {
    id: string;
    ws: WebSocket
}