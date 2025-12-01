import { useRef } from "react";

let globalSocket: WebSocket | null = null;  

export const useSocket = () => {
  const socketRef = useRef<WebSocket | null>(null);

  if (!socketRef.current) {
    if (!globalSocket) {
      globalSocket = new WebSocket("ws://localhost:8080");

      globalSocket.onopen = () => {
        console.log("WebSocket connected!");
      };

      globalSocket.onclose = () => {
        console.log("WebSocket disconnected.");
      };
    }

    socketRef.current = globalSocket;
  }

  return socketRef.current;
};
