import React, { useEffect, useRef, useState } from "react";

// ---- Types matching backend ----
type Message =
  | { type: "join"; roomId: string; senderId: string }
  | { type: "offer"; roomId: string; senderId: string; payload: RTCSessionDescriptionInit }
  | { type: "answer"; roomId: string; senderId: string; payload: RTCSessionDescriptionInit }
  | { type: "ice"; roomId: string; senderId: string; payload: RTCIceCandidateInit };

function App() {
  const [roomId, setRoomId] = useState("room1");
  const [joined, setJoined] = useState(false);

  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  // unique id per client
  const clientId = useRef<string>(crypto.randomUUID());

  useEffect(() => {
    async function init() {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideo.current) {
        localVideo.current.srcObject = stream;
      }
    }
    init();
  }, []);

  const join = () => {
    const socket = new WebSocket("ws://localhost:8080");
    socketRef.current = socket;

    socket.onopen = () => {
      console.log("Connected to signaling");
      const joinMsg: Message = { type: "join", roomId, senderId: clientId.current };
      socket.send(JSON.stringify(joinMsg));
    };

    socket.onmessage = async (event) => {
      const msg: Message = JSON.parse(event.data);
      const pc = pcRef.current;

      if (!pc) return;

      switch (msg.type) {
        case "offer":
          await pc.setRemoteDescription(new RTCSessionDescription(msg.payload));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.send(
            JSON.stringify({
              type: "answer",
              roomId,
              senderId: clientId.current,
              payload: answer,
            } as Message)
          );
          break;

        case "answer":
          await pc.setRemoteDescription(new RTCSessionDescription(msg.payload));
          break;

        case "ice":
          await pc.addIceCandidate(new RTCIceCandidate(msg.payload));
          break;
      }
    };

    // Setup RTCPeerConnection
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    pcRef.current = pc;

    // Add local tracks
    localStreamRef.current?.getTracks().forEach((track) =>
      pc.addTrack(track, localStreamRef.current as MediaStream)
    );

    // Remote stream
    pc.ontrack = (event) => {
      if (remoteVideo.current) {
        remoteVideo.current.srcObject = event.streams[0];
      }
    };

    // ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        const iceMsg: Message = {
          type: "ice",
          roomId,
          senderId: clientId.current,
          payload: event.candidate.toJSON(),
        };
        socketRef.current.send(JSON.stringify(iceMsg));
      }
    };

    setJoined(true);
  };

  const call = async () => {
    const pc = pcRef.current;
    const socket = socketRef.current;
    if (!pc || !socket) return;

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    const offerMsg: Message = {
      type: "offer",
      roomId,
      senderId: clientId.current,
      payload: offer,
    };
    socket.send(JSON.stringify(offerMsg));
  };

  return (
    <div style={{ textAlign: "center", marginTop: "2rem" }}>
      <h2>WebRTC Demo</h2>
      <input value={roomId} onChange={(e) => setRoomId(e.target.value)} />
      {!joined ? (
        <button onClick={join}>Join Room</button>
      ) : (
        <button onClick={call}>Start Call</button>
      )}
      <div style={{ display: "flex", justifyContent: "center", marginTop: "2rem" }}>
        <video ref={localVideo} autoPlay playsInline muted style={{ width: "300px", border: "1px solid gray" }} />
        <video ref={remoteVideo} autoPlay playsInline style={{ width: "300px", border: "1px solid gray" }} />
      </div>
    </div>
  );
}

export default App;