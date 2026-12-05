import { Pause, Play, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { speechSentences } from '@/lib/speech-text'

type Phase = 'idle' | 'playing' | 'paused'

function preferredVoice() {
  const voices = window.speechSynthesis.getVoices()
  return (
    voices.find((voice) => voice.lang.toLowerCase().startsWith('pt-br')) ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith('pt')) ??
    null
  )
}

export function NewsListen({
  title,
  summary,
  body,
}: {
  title: string
  summary: string
  body: string
}) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const sentences = speechSentences(title, summary, body)
  const [phase, setPhase] = useState<Phase>('idle')
  const [index, setIndex] = useState(0)
  const indexRef = useRef(0)
  const stopRef = useRef(false)

  useEffect(() => {
    if (!supported) return
    const prime = () => {
      window.speechSynthesis.getVoices()
    }
    prime()
    window.speechSynthesis.addEventListener('voiceschanged', prime)
    return () => {
      stopRef.current = true
      window.speechSynthesis.cancel()
      window.speechSynthesis.removeEventListener('voiceschanged', prime)
    }
  }, [supported])

  function speakAt(start: number) {
    stopRef.current = false
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(sentences[start])
    utterance.lang = 'pt-BR'
    utterance.rate = 1
    const voice = preferredVoice()
    if (voice) utterance.voice = voice
    utterance.onend = () => {
      if (stopRef.current) return
      const next = start + 1
      if (next < sentences.length) {
        indexRef.current = next
        setIndex(next)
        speakAt(next)
      } else {
        indexRef.current = 0
        setIndex(0)
        setPhase('idle')
      }
    }
    utterance.onerror = () => {
      if (stopRef.current) return
      setPhase('idle')
    }
    window.speechSynthesis.speak(utterance)
    setPhase('playing')
  }

  function play() {
    if (phase === 'paused') {
      window.speechSynthesis.resume()
      setPhase('playing')
      window.setTimeout(() => {
        if (!window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          speakAt(indexRef.current)
        }
      }, 250)
      return
    }
    speakAt(indexRef.current)
  }

  function pause() {
    window.speechSynthesis.pause()
    setPhase('paused')
  }

  function stop() {
    stopRef.current = true
    window.speechSynthesis.cancel()
    indexRef.current = 0
    setIndex(0)
    setPhase('idle')
  }

  if (!supported) {
    return (
      <p className="news-listen-fallback">
        A leitura em voz alta não está disponível neste navegador.
      </p>
    )
  }

  const progress = sentences.length === 0 ? 0 : Math.round((index / sentences.length) * 100)
  const current = phase === 'idle' ? '' : sentences[index]

  return (
    <div className="news-listen">
      <div className="news-listen-controls">
        {phase === 'playing' ? (
          <button type="button" className="news-listen-btn" onClick={pause}>
            <Pause aria-hidden="true" size={18} />
            Pausar
          </button>
        ) : (
          <button type="button" className="news-listen-btn news-listen-btn-primary" onClick={play}>
            <Play aria-hidden="true" size={18} />
            {phase === 'paused' ? 'Continuar' : 'Ouvir notícia'}
          </button>
        )}
        {phase !== 'idle' ? (
          <button type="button" className="news-listen-btn" onClick={stop}>
            <Square aria-hidden="true" size={16} />
            Parar
          </button>
        ) : null}
      </div>
      {phase !== 'idle' ? (
        <>
          <div
            className="news-listen-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-label="Progresso da leitura"
          >
            <span style={{ width: `${progress}%` }} />
          </div>
          <p className="news-listen-current" aria-live="polite">
            {current}
          </p>
        </>
      ) : null}
    </div>
  )
}
