// Ask the browser for the user's position, with a clear message when it can't be had.
// Resolves { latitude, longitude }; rejects with an Error whose message is safe to show in the UI.
// `hint` is appended to the message, e.g. "Pick a city below." where the page offers another way.

const MESSAGES = {
  insecure: "Browser location only works on https:// or localhost.",
  unsupported: "This browser can't share its location.",
  1: "Location access is blocked for this site. Allow it from the icon in the address bar, then try again.",
  2: "Your device couldn't work out where you are.",
  3: "Finding your location took too long. Try again.",
};

const fail = (key, hint) => new Error(hint ? `${MESSAGES[key]} ${hint}` : MESSAGES[key]);

const getPosition = (options) =>
  new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));

export async function requestBrowserLocation({ hint = "" } = {}) {
  if (typeof window === "undefined") throw fail("unsupported", hint);
  if (window.isSecureContext === false) throw fail("insecure", hint);
  if (!("geolocation" in navigator)) throw fail("unsupported", hint);

  let pos;
  try {
    // A quick network-based fix first; a recent cached position is fine for finding nearby shops.
    pos = await getPosition({ enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 });
  } catch (err) {
    if (err?.code === 1) throw fail(1, hint);
    // Unavailable or timed out: try once more with GPS-level accuracy before giving up.
    try {
      pos = await getPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    } catch (err2) {
      console.warn("Geolocation failed:", err2);
      throw fail(MESSAGES[err2?.code] ? err2.code : 2, hint);
    }
  }
  return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
}
