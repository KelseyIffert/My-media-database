"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { classifyBarcode, type BarcodeMatch } from "@/lib/draft";
import { Icon } from "./Icons";

interface DetectedBarcode {
  rawValue: string;
}

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>;
}

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike;
type BarcodeDetectorGlobal = BarcodeDetectorCtor & {
  getSupportedFormats?: () => Promise<string[]>;
};

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e"];

function errorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera access was blocked. Allow the camera for this site in your browser settings, or type the ISBN instead.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "No camera is available on this device. Type the ISBN instead.";
  }
  if (name === "NotReadableError" || name === "AbortError") {
    return "The camera is busy in another app. Close it and try again, or type the ISBN instead.";
  }
  return "The camera couldn’t start. Type the ISBN instead.";
}

export function BarcodeScanner({
  onDetected,
  autoOpen = false,
}: {
  onDetected: (result: BarcodeMatch) => void;
  autoOpen?: boolean;
}) {
  const [open, setOpen] = useState(autoOpen);
  const [status, setStatus] = useState("Requesting camera…");
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const finishedRef = useRef(false);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const stop = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    finishedRef.current = false;
    setError(null);
    setStatus("Requesting camera…");

    async function handleRaw(raw: string) {
      if (finishedRef.current || cancelled) return;
      const result = classifyBarcode(raw);
      if (!result) {
        setStatus("That barcode isn’t an ISBN or UPC. Line it up in the frame and try again.");
        return;
      }
      finishedRef.current = true;
      stop();
      if (typeof navigator.vibrate === "function") navigator.vibrate(60);
      setOpen(false);
      onDetectedRef.current(result);
    }

    async function start() {
      const video = videoRef.current;
      if (!video) return;
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setError("The camera needs an HTTPS connection and a browser with camera support. Type the ISBN instead.");
        return;
      }

      try {
        const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorGlobal }).BarcodeDetector;
        if (Detector) {
          let formats: string[] = [];
          try {
            const supported = Detector.getSupportedFormats
              ? await Detector.getSupportedFormats()
              : ["ean_13"];
            formats = FORMATS.filter((format) => supported.includes(format));
          } catch {
            formats = ["ean_13"];
          }
          if (formats.length) {
            let detector: BarcodeDetectorLike | null = null;
            try {
              detector = new Detector({ formats });
            } catch {
              detector = null;
            }
            if (detector) {
              const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: "environment" } },
                audio: false,
              });
              if (cancelled || finishedRef.current) {
                stream.getTracks().forEach((track) => track.stop());
                return;
              }
              stopRef.current = () => stream.getTracks().forEach((track) => track.stop());
              video.srcObject = stream;
              await video.play();
              setStatus("Hold the barcode inside the frame.");
              const scan = async () => {
                if (cancelled || finishedRef.current) return;
                try {
                  const codes = await detector?.detect(video);
                  if (codes?.length && codes[0]?.rawValue) {
                    await handleRaw(codes[0].rawValue);
                    return;
                  }
                } catch {
                  /* A failed frame is normal while the camera focuses. */
                }
                window.setTimeout(scan, 240);
              };
              void scan();
              return;
            }
          }
        }

        // Safari and other browsers without BarcodeDetector use the JS decoder.
        setStatus("Starting camera…");
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: "environment" } }, audio: false },
          video,
          (result) => {
            if (result) void handleRaw(result.getText());
          },
        );
        if (cancelled || finishedRef.current) {
          controls.stop();
          return;
        }
        stopRef.current = () => controls.stop();
        setStatus("Hold the barcode inside the frame.");
      } catch (err) {
        if (cancelled) return;
        stop();
        setError(errorMessage(err));
      }
    }

    void start();
    return () => {
      cancelled = true;
      stop();
    };
  }, [open, stop]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}>
        <Icon name="scan" size={14} />
        Scan barcode
      </button>
      {open ? (
        <div
          className="scanner-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="scanner-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="scanner-panel">
            <div className="scanner-head">
              <Icon name="scan" size={16} />
              <span className="scanner-title" id="scanner-title">
                Scan a barcode
              </span>
              <button
                type="button"
                className="icon-btn scanner-close"
                onClick={() => setOpen(false)}
                aria-label="Close scanner"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="scanner-stage">
              <video ref={videoRef} muted playsInline autoPlay />
              <div className="scanner-frame" aria-hidden="true" />
            </div>
            <div className="scanner-body">
              {error ? (
                <p className="scanner-error" role="alert">
                  {error}
                </p>
              ) : (
                <>
                  <p className="scanner-status" aria-live="polite">
                    {status}
                  </p>
                  <p className="scanner-hint">
                    The code is read on this device and saved with the entry. No lookup service is contacted.
                  </p>
                </>
              )}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
                {error ? "Close" : "Type it instead"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
