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
  const parts = heard.split(" ");
  if (heard.length < 16 || parts.length < 3) return false;
  const reply = " " + normalize(spoken) + " ";
  if (reply.includes(" " + heard + " ")) return true;
  // Allow one mistranscribed word in a long playback fragment.
  // Keep interruptions that introduce a new choice or correction.
  if (
    parts.length < 7 ||
    /\b(no|not|stop|wait|already|instead|actually|but|i|my|dont)\b|नहीं|रुको/u.test(
      heard,
    )
  )
    return false;
  const source = reply.trim().split(" ");
  return source.some((_, i) => {
    if (i + parts.length > source.length) return false;
    let misses = 0;
    for (let j = 0; j < parts.length; j++) {
      if (parts[j] !== source[i + j] && ++misses > 1) return false;
    }
    return true;
  });
}
