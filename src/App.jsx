import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Copy, Camera } from "lucide-react";

export default function App() {
  const [upiId, setUpiId] = useState("");
  const [rawData, setRawData] = useState("");
  const [error, setError] = useState("");
  const [cameras, setCameras] = useState([]);
  const [currentCamera, setCurrentCamera] = useState("");
  const fileInputRef = useRef(null);
  const html5QrCodeRef = useRef(null);

  // 🔹 Initialize camera list
  useEffect(() => {
    Html5Qrcode.getCameras()
      .then((devices) => {
        if (devices.length) {
          setCameras(devices);
          setCurrentCamera(devices[0].id);
          startScanner(devices[0].id);
        } else {
          setError("No camera found");
        }
      })
      .catch(() => setError("Camera access denied"));
    return () => stopScanner();
  }, []);

  // 🔹 Start the QR scanner
  const startScanner = async (cameraId) => {
    try {
      stopScanner();
      const qr = new Html5Qrcode("reader");
      html5QrCodeRef.current = qr;
      await qr.start(
        { deviceId: { exact: cameraId } },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          setRawData(decodedText);
          extractUpi(decodedText);
        },
        (err) => console.warn("Scan error", err)
      );
    } catch (err) {
      setError("Unable to start camera");
    }
  };

  const stopScanner = async () => {
    if (html5QrCodeRef.current) {
      try {
        await html5QrCodeRef.current.stop();
        await html5QrCodeRef.current.clear();
      } catch (_) {}
    }
  };

  // 🔹 Extract UPI ID
  const extractUpi = (text) => {
    if (!text.startsWith("upi://")) {
      setUpiId("❌ Not a valid UPI QR");
      return;
    }
    try {
      const params = new URLSearchParams(text.split("?")[1]);
      const pa = params.get("pa");
      setUpiId(pa || "❌ UPI ID not found");
    } catch {
      setUpiId("❌ Parsing error");
    }
  };

  // 🔹 Handle file upload scanning
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const qr = new Html5Qrcode("reader");
    try {
      const result = await qr.scanFile(file, true);
      setRawData(result);
      extractUpi(result);
    } catch (err) {
      setUpiId("❌ Could not read QR from image");
    }
  };

  const copyToClipboard = () => navigator.clipboard.writeText(upiId);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="bg-white shadow-lg rounded-2xl p-8 w-full max-w-md text-center">
        <h1 className="text-2xl font-bold mb-2 text-indigo-600">
          🔍 UPI QR Code Scanner
        </h1>
        <p className="text-gray-500 text-sm mb-4">
          Scan Google Pay / PhonePe / Paytm QR to extract UPI ID
        </p>

        <div
          id="reader"
          className="w-full max-w-xs mx-auto border-2 border-indigo-200 rounded-xl overflow-hidden"
        ></div>

        <div className="mt-4 flex justify-center items-center gap-2">
          <select
            value={currentCamera}
            onChange={(e) => {
              setCurrentCamera(e.target.value);
              startScanner(e.target.value);
            }}
            className="border rounded-lg p-2 text-sm"
          >
            {cameras.map((cam, i) => (
              <option key={i} value={cam.id}>
                {cam.label || `Camera ${i + 1}`}
              </option>
            ))}
          </select>

          <button
            onClick={() => fileInputRef.current.click()}
            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 px-3 py-2 rounded-lg text-sm flex items-center gap-1"
          >
            <Camera size={16} /> Upload QR
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {upiId && (
          <div className="mt-6 bg-gray-50 border border-gray-200 rounded-xl p-4 text-left">
            <h3 className="font-semibold text-gray-700 mb-1">UPI ID:</h3>
            <div className="flex items-center justify-between">
              <span className="text-indigo-700 font-medium break-all">
                {upiId}
              </span>
              {!upiId.startsWith("❌") && (
                <button
                  onClick={copyToClipboard}
                  className="text-gray-500 hover:text-indigo-600"
                  title="Copy"
                >
                  <Copy size={18} />
                </button>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-2 break-all">
              Raw Data: {rawData}
            </p>
          </div>
        )}

        {error && <p className="text-red-500 mt-4 text-sm">{error}</p>}
      </div>

      <p className="mt-6 text-xs text-gray-400">
        Made with 💙 React + Tailwind + html5-qrcode
      </p>
    </div>
  );
}
