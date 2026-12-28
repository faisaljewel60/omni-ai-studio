export function isSpeechRecognitionSupported() {
  return Boolean(
    typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

export function startUniversalVoiceInput({ lang = 'en-US', onResult, onError, onEnd }) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    onError?.('unsupported');
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = lang;
  recognition.continuous = false;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let finalTranscript = '';
    let interimTranscript = '';

    for (let i = 0; i < event.results.length; i++) {
      const piece = event.results[i][0]?.transcript || '';
      if (event.results[i].isFinal) {
        finalTranscript += piece;
      } else {
        interimTranscript += piece;
      }
    }

    onResult?.({
      text: (finalTranscript + interimTranscript).trim(),
      isFinal: Boolean(finalTranscript) && !interimTranscript,
    });
  };

  recognition.onerror = (e) => {
    onError?.(e.error || 'unknown');
  };

  recognition.onend = () => {
    onEnd?.();
  };

  try {
    recognition.start();
    return recognition;
  } catch (err) {
    onError?.(err?.message || 'start-failed');
    return null;
  }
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

export async function transcribeWithWhisper(audioBlob, openAiKey, langCode = 'en') {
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
