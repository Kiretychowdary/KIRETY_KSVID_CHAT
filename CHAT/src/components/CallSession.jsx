import { useEffect, useRef, useState } from "react";
import Peer from "simple-peer";
import Avatar from "./Avatar";
import Dialog from "./Dialog";
import {
  FiMic,
  FiMicOff,
  FiVideo,
  FiVideoOff,
  FiVolume2,
  FiVolumeX,
  FiPhoneOff,
} from "react-icons/fi";

// Both call types share one signaling and media lifecycle.
export default function CallSession({
  socket,
  currentUser,
  currentChat,
  onEndCall,
  isIncoming = false,
  callerSignal = null,
  video = false,
}) {
  const localMedia = useRef(null);
  const remoteMedia = useRef(null);
  const streamRef = useRef(null);
  const endCallback = useRef(onEndCall);
  const [status, setStatus] = useState("Requesting media access…");
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [speakerOff, setSpeakerOff] = useState(false);
  useEffect(() => {
    endCallback.current = onEndCall;
  }, [onEndCall]);

  useEffect(() => {
    const connection = socket.current;
    let disposed = false;
    let peer;
    let localStream;
    const stopMedia = () =>
      localStream?.getTracks().forEach((track) => track.stop());
    const fail = (message) => {
      if (disposed) return;
      clearTimeout(timeout);
      setStatus(message);
      stopMedia();
      peer?.destroy();
      connection?.emit("end-call", {
        to: currentChat._id,
        from: currentUser._id,
      });
    };
    const accepted = ({ signal, from }) => {
      if (from !== currentChat._id || !signal || disposed) return;
      try {
        peer?.signal(signal);
      } catch {
        fail("Could not connect the call. Please try again.");
      }
    };
    const ended = ({ from }) => {
      if (from === currentChat._id) endCallback.current();
    };
    connection?.on("call-accepted", accepted);
    connection?.on("call-ended", ended);
    connection?.on("call-rejected", ended);
    const timeout = setTimeout(
      () => fail("No connection after 60 seconds. Close and try again."),
      60000,
    );

    async function start() {
      try {
        if (!connection?.connected)
          throw new Error(
            "Chat connection unavailable. Reconnect and try again.",
          );
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error("Calling requires HTTPS and a supported browser.");
        localStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video,
        });
        if (disposed) {
          stopMedia();
          return;
        }
        streamRef.current = localStream;
        if (localMedia.current) localMedia.current.srcObject = localStream;
        setStatus(isIncoming ? "Connecting…" : "Calling…");
        peer = new Peer({
          initiator: !isIncoming,
          trickle: false,
          stream: localStream,
        });
        peer.on("signal", (signal) => {
          connection.emit(
            isIncoming ? "accept-call" : video ? "video-call" : "voice-call",
            {
              to: currentChat._id,
              from: currentUser._id,
              callerName: currentUser.username,
              signal,
            },
          );
        });
        peer.on("stream", (remoteStream) => {
          if (remoteMedia.current) remoteMedia.current.srcObject = remoteStream;
        });
        peer.on("connect", () => {
          clearTimeout(timeout);
          setStatus("Connected");
        });
        peer.on("error", () =>
          fail("Call connection failed. Close and try again."),
        );
        if (isIncoming) {
          if (!callerSignal)
            throw new Error(
              "The incoming call offer is missing. Please ask the caller to retry.",
            );
          peer.signal(callerSignal);
        }
      } catch (error) {
        fail(
          error.name === "NotAllowedError"
            ? "Camera or microphone permission was denied."
            : error.message,
        );
      }
    }
    start();
    return () => {
      disposed = true;
      clearTimeout(timeout);
      connection?.off("call-accepted", accepted);
      connection?.off("call-ended", ended);
      connection?.off("call-rejected", ended);
      peer?.destroy();
      stopMedia();
      streamRef.current = null;
    };
  }, [
    socket,
    currentChat._id,
    currentUser._id,
    currentUser.username,
    isIncoming,
    callerSignal,
    video,
  ]);

  const end = () => {
    socket.current?.emit("end-call", {
      to: currentChat._id,
      from: currentUser._id,
    });
    onEndCall();
  };
  const toggleMic = () => {
    streamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = muted;
    });
    setMuted(!muted);
  };
  const toggleCamera = () => {
    streamRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = cameraOff;
    });
    setCameraOff(!cameraOff);
  };
  return (
    <Dialog
      className="call-dialog"
      onClose={end}
      label={video ? "Video call" : "Voice call"}
    >
      <div className="call-topline">
        <span className="eyebrow">
          KSVID / {video ? "VIDEO CALL" : "VOICE CALL"}
        </span>
        <span className="call-status-pill">
          {status === "Connected"
            ? "Connected"
            : ["Requesting media access…", "Calling…", "Connecting…"].includes(
                  status,
                )
              ? "Connecting"
              : "Call unavailable"}
        </span>
      </div>
      <div className="call-person">
        <Avatar user={currentChat} size="large" />
        <h2>{currentChat.username}</h2>
        <p role="status">{status}</p>
      </div>
      {video ? (
        <div className="call-videos">
          <div className="remote-video">
            <video
              ref={remoteMedia}
              autoPlay
              playsInline
              muted={speakerOff}
              aria-label="Other participant"
            />
            <span>{currentChat.username}</span>
          </div>
          <div className="local-video">
            <video
              ref={localMedia}
              autoPlay
              playsInline
              muted
              aria-label="Your camera"
              style={{ opacity: cameraOff ? 0 : 1 }}
            />
            <span>{cameraOff ? "Camera off" : "You"}</span>
          </div>
        </div>
      ) : (
        <>
          <div className="voice-visual" aria-hidden="true">
            {Array.from({ length: 17 }, (_, index) => (
              <i key={index} style={{ height: 12 + (index % 5) * 9 }} />
            ))}
          </div>
          <audio ref={remoteMedia} autoPlay muted={speakerOff} />
        </>
      )}
      <div className="call-controls">
        <button onClick={toggleMic} aria-pressed={muted}>
          <span>{muted ? <FiMicOff /> : <FiMic />}</span>
          {muted ? "Unmute" : "Mute"}
        </button>
        {video && (
          <button onClick={toggleCamera} aria-pressed={cameraOff}>
            <span>{cameraOff ? <FiVideoOff /> : <FiVideo />}</span>
            {cameraOff ? "Camera on" : "Camera off"}
          </button>
        )}
        <button
          onClick={() => setSpeakerOff(!speakerOff)}
          aria-pressed={speakerOff}
        >
          <span>{speakerOff ? <FiVolumeX /> : <FiVolume2 />}</span>
          {speakerOff ? "Speaker on" : "Speaker off"}
        </button>
        <button className="end-call-control" onClick={end}>
          <span>
            <FiPhoneOff />
          </span>
          End call
        </button>
      </div>
    </Dialog>
  );
}
