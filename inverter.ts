// Use the native Bun WebSocket API; no import needed

// Replace with your LAN UI IP
const host = "10.0.40.225";

// If your firmware needs a cookie-based session, do a prior login fetch and pass headers here.
const ws = new WebSocket(`ws://${host}:8082/ws/home/overview`);

const payload = {
    lang: "en_us",
    service: "runtime",
  };

ws.addEventListener("open", () => {
  ws.send(JSON.stringify(payload));
});

ws.addEventListener("message", (event) => {
  try {
    const msg = JSON.parse(event.data);
    console.log("MSG:", msg);
    console.log("data:", msg.result_data);
  } catch {
    console.log("RAW:", event.data);
  }
});

ws.addEventListener("error", (e) => console.error("WS error", e));