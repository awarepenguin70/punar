import assert from "node:assert/strict";
import { relay } from "./stream.mjs";
import { KEY_NAME, catalog } from "./client.mjs";
// Node lacks the edge runtime's WebSocketPair and 101 Response.
class Socket extends EventTarget {
  sent = [];
  accept() {}
  send(message) {
    this.sent.push(message);
  }
  close() {
    this.closed = true;
  }
  receive(data) {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}
let down, up, endpoint;
globalThis.WebSocketPair = class {
  constructor() {
    return [new Socket(), (down = new Socket())];
  }
};
globalThis.Response = class {
  constructor(_, init) {
    Object.assign(this, init);
  }
};
const env = {
  [KEY_NAME]: "fixture",
  VOICE_END: "2099-01-01",
  DB: { prepare: () => ({ bind: () => ({ first: () => ({ used: 1 }) }) }) },
};
globalThis.fetch = async (url, options) => {
  assert.equal(options.headers["api-subscription-key"], env[KEY_NAME]);
  endpoint = new URL(url);
  return { webSocket: (up = new Socket()) };
};
const tick = () => new Promise((resolve) => setTimeout(resolve, 1));
await relay(env, "or", catalog.voices.or, true);
await tick();
assert.equal(endpoint.searchParams.get("language_code"), "or-IN");
down.receive(btoa("a".repeat(3200)));
assert.equal(JSON.parse(up.sent[0]).event, "audio_input");
up.receive(
  JSON.stringify({
    event: "transcript.final",
    text: "rangoli",
    utterance_idx: 2,
  }),
);
assert.equal(JSON.parse(down.sent[0]).idx, 2);
down.dispatchEvent(new Event("close"));
assert(up.closed);
await relay(env, "en", catalog.voices.en, false);
down.receive("Hello");
await tick();
assert.deepEqual(
  up.sent.map((x) => JSON.parse(x).type),
  ["config", "text", "flush"],
);
up.receive(JSON.stringify({ type: "audio", data: { audio: "AAAA" } }));
assert.equal(down.sent[0], "AAAA");
up.receive(JSON.stringify({ type: "event", data: { event_type: "final" } }));
assert(down.closed);
console.log("Both audio relays, transcript forwarding and disconnects passed");

await relay(env, "hi", catalog.voices.hi, true, true);
await tick();
assert.equal(endpoint.searchParams.get("language_code"), "auto");
up.receive(
  JSON.stringify({ event: "transcript.partial", text: "मुझे", utterance_idx: 0 }),
);
assert.equal(JSON.parse(down.sent[0]).text, "मुझे");
down.dispatchEvent(new Event("close"));
