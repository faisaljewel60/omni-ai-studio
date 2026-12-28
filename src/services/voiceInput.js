export function isSpeechRecognitionSupported() {
  return Boolean(
    typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

/**
 * Starts browser speech recognition with rock-solid Bangla (bn-BD -> bn-IN -> bn) fallback,
 * Android Chrome onresult/onend race-condition protection, and clean final transcript delivery.
 */
export function startUniversalVoiceInput({ lang = 'bn-BD', onResult, onError, onEnd }) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    onError?.('unsupported');
    return null;
  }

  const langChain =
    lang === 'bn-BD'
      ? ['bn-BD', 'bn-IN', 'bn']
      : lang === 'bn-IN'
      ? ['bn-IN', 'bn-BD', 'bn']
      : [lang];

  let attemptIdx = 0;
  let stoppedManually = false;
  let activeRecognition = null;
  let bestTranscript = '';
  let endedDispatched = false;

  const finishOnce = () => {
    if (endedDispatched) return;
    endedDispatched = true;
    onEnd?.(bestTranscript.trim());
  };

  const launch = () => {
    const recognition = new SpeechRecognition();
    activeRecognition = recognition;
    recognition.lang = langChain[attemptIdx] || lang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = 0; i < event.results.length; i++) {
        const piece = event.results[i]?.[0]?.transcript || '';
        if (event.results[i]?.isFinal) {
          finalTranscript += piece;
        } else {
          interimTranscript += piece;
        }
      }

      const combined = (finalTranscript + interimTranscript).trim();
      // Guard against Android Chrome emitting an empty interim right before onend
      if (combined) {
        bestTranscript = combined;
        onResult?.({
          text: combined,
          isFinal: Boolean(finalTranscript) && !interimTranscript,
        });
      }
    };

    recognition.onerror = (e) => {
      const code = e?.error || 'unknown';
      if (stoppedManually) return;

      // Auto-fallback bn-BD -> bn-IN -> bn if browser lacks bn-BD pack
      if (
        (code === 'language-not-supported' || code === 'service-not-allowed') &&
        attemptIdx + 1 < langChain.length
      ) {
        attemptIdx += 1;
        try {
          recognition.abort();
        } catch {
          // ignore
        }
        setTimeout(() => {
          if (!stoppedManually) launch();
        }, 80);
        return;
      }

      onError?.(code);
    };

    recognition.onend = () => {
      // Only dispatch onEnd if we didn't just trigger a fallback retry
      if (activeRecognition === recognition) {
        finishOnce();
      }
    };

    try {
      recognition.start();
    } catch (err) {
      onError?.(err?.message || 'start-failed');
    }
  };

  launch();

  return {
    stop: () => {
      stoppedManually = true;
      try {
        activeRecognition?.stop?.();
      } catch {
        // ignore
      }
    },
    abort: () => {
      stoppedManually = true;
      try {
        activeRecognition?.abort?.();
      } catch {
        // ignore
      }
    },
  };
}

function getSupportedRecorderMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported?.(type)) || '';
}

export async function startWhisperRecorder({ onBlobReady, onError }) {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    onError?.('mic-unavailable');
    return null;
  }

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    onError?.(err?.name || 'permission-denied');
    return null;
  }

  const mimeType = getSupportedRecorderMime();
  const chunks = [];
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

  const cleanupTracks = () => {
    stream.getTracks().forEach((track) => track.stop());
  };

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  recorder.onerror = (e) => {
    cleanupTracks();
    onError?.(e?.error?.message || 'recorder-error');
  };

  recorder.onstop = () => {
    cleanupTracks();
    const finalType = mimeType || 'audio/webm';
    const blob = new Blob(chunks, { type: finalType });
    onBlobReady?.(blob, finalType);
  };

  recorder.start();

  return {
    stop: () => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      } else {
        cleanupTracks();
      }
    },
  };
}

export async function transcribeWithWhisper(audioBlob, openAiKey, langCode = 'bn-BD') {
  if (!openAiKey) throw new Error('OpenAI API Key is required for Whisper.');

  const ext = audioBlob.type?.includes('mp4')
    ? 'mp4'
    : audioBlob.type?.includes('ogg')
    ? 'ogg'
    : 'webm';

  const formData = new FormData();
  formData.append('file', audioBlob, `recording.${ext}`);
  formData.append('model', 'whisper-1');

  const isoLang = langCode.split('-')[0];
  if (isoLang && isoLang.length === 2) {
    formData.append('language', isoLang);
  }

  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${openAiKey.trim()}` },
    body: formData,
  });

  const text = await res.text();
  let data = {};
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Whisper HTTP ${res.status}`);
  }

  if (!res.ok) {
    throw new Error(data?.error?.message || 'Whisper transcription failed');
  }
  return (data.text || '').trim();
}
