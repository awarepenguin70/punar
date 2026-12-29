// A late transcript can arrive well after playback stopped. Compare whole
// phrases, keeping short answers and interruptions with new words intact.
function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/['’]/gu, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

export function isPlaybackEcho(words: string, spoken: string) {
  const heard = normalize(words);
  return (
    heard.length >= 16 &&
    heard.split(" ").length >= 3 &&
    (" " + normalize(spoken) + " ").includes(" " + heard + " ")
  );
}
