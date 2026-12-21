let voicesCache: SpeechSynthesisVoice[] = []
function voices() {
  if (!('speechSynthesis' in window)) return []
  if (!voicesCache.length) voicesCache = window.speechSynthesis.getVoices()
  return voicesCache
}
if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    voicesCache = window.speechSynthesis.getVoices()
  }
}

export const canSpeak = () => 'speechSynthesis' in window

export function speak(text: string, lang: 'th-TH' | 'de-CH' | 'de-DE' | 'fr-FR' | 'en-GB' = 'th-TH', onEnd?: () => void, onError?:()=>void) {
  if (!canSpeak()) return false
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  const base = lang.slice(0, 2)
  const v = voices().find((x) => x.lang === lang) ?? voices().find((x) => x.lang.startsWith(base))
  if (v) u.voice = v
  if(onError) u.onerror=onError
  u.rate = base === 'th' ? 1 : 0.85
  if (onEnd) {
    u.onend = onEnd
    u.onerror = onEnd
  }
  window.speechSynthesis.speak(u)
  return true
}

export function stopSpeak() {
  if (canSpeak()) window.speechSynthesis.cancel()
}

export function hasVoice(lang: string) {
  return voices().some((v) => v.lang.startsWith(lang.slice(0, 2)))
}
