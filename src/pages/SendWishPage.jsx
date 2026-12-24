import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { playWishSentSound } from '../utils/sound.js';
import { MAX_AUDIO_DURATION_SECONDS, MAX_MESSAGE_LENGTH } from '../../lib/rules.js';

export default function SendWishPage() {
  const { user, eventStatus, pollSummary } = useAuth();
  const { soundEnabled, volume } = usePreferences();

  const [recipients, setRecipients] = useState([]);
  const [loadingRecipients, setLoadingRecipients] = useState(true);
  const [recipientId, setRecipientId] = useState('');
  const [messageText, setMessageText] = useState('');

  // MediaRecorder voice state
  const [recState, setRecState] = useState('idle'); // idle | recording | paused | stopped
  const [recSeconds, setRecSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState('');
  const [audioMimeType, setAudioMimeType] = useState('audio/webm');
  const [uploadProgress, setUploadProgress] = useState(0);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState('');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    let active = true;
    apiRequest('/api/recipients')
      .then((data) => {
        if (active) setRecipients(data.recipients || []);
      })
      .catch(() => {
        if (active) setError('Could not load registered friends.');
      })
      .finally(() => {
        if (active) setLoadingRecipients(false);
      });

    return () => {
      active = false;
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    };
  }, [audioPreviewUrl]);

  const stopTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const pickSupportedMime = () => {
    const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
    if (typeof MediaRecorder === 'undefined') return '';
    return candidates.find((c) => MediaRecorder.isTypeSupported?.(c)) || '';
  };

  const startRecording = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return setError('Voice recording is not supported in this browser. You can still send a written wish!');
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = pickSupportedMime();
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      chunksRef.current = [];
      mediaRecorderRef.current = recorder;
      setAudioMimeType((recorder.mimeType || mime || 'audio/webm').split(';')[0]);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const finalMime = (recorder.mimeType || mime || 'audio/webm').split(';')[0];
        const blob = new Blob(chunksRef.current, { type: finalMime });
        if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
        setAudioBlob(blob);
        setAudioMimeType(finalMime);
        setAudioPreviewUrl(URL.createObjectURL(blob));
        setRecState('stopped');
        stopTimer();
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
      };

      recorder.start(250);
      setRecSeconds(0);
      setRecState('recording');
      timerRef.current = window.setInterval(() => {
        setRecSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_AUDIO_DURATION_SECONDS) {
            recorder.stop();
          }
          return next;
        });
      }, 1000);
    } catch {
      setError('Microphone permission was denied. Allow microphone access to record a voice wish.');
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.pause();
      stopTimer();
      setRecState('paused');
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current?.state === 'paused') {
      mediaRecorderRef.current.resume();
      setRecState('recording');
      timerRef.current = window.setInterval(() => {
        setRecSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_AUDIO_DURATION_SECONDS) {
            mediaRecorderRef.current?.stop();
          }
          return next;
        });
      }, 1000);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const discardRecording = () => {
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioBlob(null);
    setAudioPreviewUrl('');
    setRecSeconds(0);
    setRecState('idle');
    setUploadProgress(0);
  };

  const uploadAudioWithProgress = async (blob, targetRecipientId) => {
    setUploadProgress(12);
    const authData = await apiRequest('/api/uploads/audio/authorize', {
      method: 'POST',
      body: {
        recipientId: targetRecipientId,
        mimeType: audioMimeType,
        sizeBytes: blob.size,
        durationSeconds: Math.max(1, recSeconds),
      },
    });
    setUploadProgress(35);

    await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', authData.uploadUrl, true);
      if (authData.headers && typeof authData.headers === 'object') {
        Object.entries(authData.headers).forEach(([k, v]) => {
          if (k.toLowerCase() !== 'host') xhr.setRequestHeader(k, String(v));
        });
      }
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          setUploadProgress(35 + Math.round((event.loaded / event.total) * 55));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error('Voice upload to private storage failed. Please try again.'));
      };
      xhr.onerror = () => reject(new Error('Network error while uploading your voice wish.'));
      xhr.send(blob);
    });

    setUploadProgress(95);
    return {
      audioObjectKey: authData.objectKey,
      audioMimeType: authData.contentType || audioMimeType,
      audioSizeBytes: blob.size,
      audioDurationSeconds: Math.max(1, recSeconds),
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setConfirmation('');

    if (!recipientId) return setError('Please pick a friend to receive your wish.');
    if (!messageText.trim() && !audioBlob) {
      return setError('Write a Christmas message, record a voice greeting, or include both.');
    }

    setSubmitting(true);
    try {
      let audioMeta = {};
      if (audioBlob) {
        audioMeta = await uploadAudioWithProgress(audioBlob, recipientId);
      }

      const res = await apiRequest('/api/messages', {
        method: 'POST',
        body: {
          recipientId,
          messageText: messageText.trim(),
          ...audioMeta,
        },
      });

      setUploadProgress(100);
      setConfirmation(res.confirmation || 'Your Christmas wish has boarded the Express!');
      if (soundEnabled) playWishSentSound(volume);
      setMessageText('');
      discardRecording();
      await pollSummary();
    } catch (err) {
      setError(err.message || 'Could not deliver your wish.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="relative z-20 mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="mb-6">
        <p className="text-xs font-medium tracking-wide text-[#E8BC70]">
          Sending as {user?.name} · Sealed until 25 Dec 2026, 00:00 IST
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
          Send a Secret Christmas Wish
        </h1>
        <p className="mt-2 text-sm text-[#FFF9EE]/70">
          Send text, a voice recording, or both. Your identity stays completely hidden until midnight.
        </p>
      </div>

      <AnimatePresence>
        {confirmation && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            role="status"
            className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#2F9E74]/50 bg-[#123D30]/85 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#E8BC70]" />
              <div>
                <p className="font-display text-lg font-semibold text-[#FFF9EE]">{confirmation}</p>
                <p className="text-xs text-[#FFF9EE]/75">
                  The Christmas Village just glowed a little brighter. Want to surprise another friend?
                </p>
              </div>
            </div>
            <Link to="/mailbox" className="text-xs font-semibold text-[#E8BC70] hover:underline whitespace-nowrap">
              View Mailbox &rarr;
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="ce-surface rounded-2xl p-6 sm:p-8">
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#C62835]/60 bg-[#C62835]/20 px-4 py-3 text-sm text-[#FFF9EE]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FCA5A5]" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div>
            <label htmlFor="wish-recipient" className="block text-sm font-medium text-[#FFF9EE]/90">
              Recipient
            </label>
            <select
              id="wish-recipient"
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              disabled={loadingRecipients}
              className="ce-input mt-2"
              required
            >
              <option value="">
                {loadingRecipients ? 'Loading passengers...' : 'Choose a registered friend'}
              </option>
              {recipients.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            {!loadingRecipients && recipients.length === 0 && (
              <p className="mt-2 text-xs text-[#E8BC70]">
                No other friends have registered yet. Once another passenger joins, they will appear here.
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="wish-message" className="block text-sm font-medium text-[#FFF9EE]/90">
                Written Wish
              </label>
              <span className="font-mono text-xs tabular-nums text-[#FFF9EE]/50">
                {messageText.length} / {MAX_MESSAGE_LENGTH}
              </span>
            </div>
            <textarea
              id="wish-message"
              rows={5}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Write a heartfelt note, an inside joke, or a wish for 2027..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="ce-input mt-2 resize-y leading-relaxed"
            />
          </div>

          {/* Voice Recording Studio */}
          <div className="rounded-xl border border-[#E8BC70]/20 bg-[#091815]/65 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#FFF9EE]">Voice Recording (Optional)</h2>
                <p className="text-xs text-[#FFF9EE]/58">
                  Up to 90 seconds · Max 10 MB · Stored privately in Upstash Blob
                </p>
              </div>
              <span className="font-mono text-sm tabular-nums text-[#E8BC70]">
                {formatTimer(recSeconds)} / 01:30
              </span>
            </div>

            {!eventStatus.blobConfigured && (
              <p className="mt-3 text-xs text-[#E8BC70]/90">
                Note: Voice upload storage (`UPSTASH_BLOB_TOKEN`) is not yet connected on this server. Written wishes work immediately.
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              {recState === 'idle' && (
                <button
                  type="button"
                  onClick={startRecording}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E8BC70]/35 bg-[#123D30] px-4 py-2.5 text-xs font-semibold text-[#FFF9EE] hover:bg-[#195140] transition-colors"
                >
                  <Mic className="h-4 w-4 text-[#E8BC70]" />
                  <span>Start Recording</span>
                </button>
              )}

              {recState === 'recording' && (
                <>
                  <button
                    type="button"
                    onClick={pauseRecording}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E8BC70]/35 bg-[#101D35] px-4 py-2.5 text-xs font-semibold text-[#FFF9EE]"
                  >
                    <Pause className="h-4 w-4 text-[#E8BC70]" />
                    <span>Pause</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="ce-btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>Stop</span>
                  </button>
                  <span className="text-xs text-[#FCA5A5]">Recording in progress...</span>
                </>
              )}

              {recState === 'paused' && (
                <>
                  <button
                    type="button"
                    onClick={resumeRecording}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E8BC70]/35 bg-[#123D30] px-4 py-2.5 text-xs font-semibold text-[#FFF9EE]"
                  >
                    <Play className="h-4 w-4 text-[#E8BC70]" />
                    <span>Resume</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="ce-btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>Stop</span>
                  </button>
                  <span className="text-xs text-[#E8BC70]">Paused</span>
                </>
              )}

              {recState === 'stopped' && audioPreviewUrl && (
                <div className="w-full space-y-3">
                  <audio controls src={audioPreviewUrl} className="w-full" />
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#FFF9EE]/60">
                      Ready ({(audioBlob.size / 1024).toFixed(0)} KB · {audioMimeType})
                    </span>
                    <button
                      type="button"
                      onClick={discardRecording}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E8BC70] hover:underline"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Re-record</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {uploadProgress > 0 && submitting && (
              <div className="mt-4">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#123D30]">
                  <div
                    className="h-full bg-[#E8BC70] transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="mt-1 text-right font-mono text-[11px] tabular-nums text-[#E8BC70]">
                  Uploading {uploadProgress}%
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <Link to="/dashboard" className="text-sm text-[#FFF9EE]/65 hover:text-[#FFF9EE]">
              &larr; Back to Dashboard
            </Link>
            <button
              type="submit"
              disabled={submitting || recState === 'recording' || recState === 'paused'}
              className="ce-btn-primary inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Boarding Wish...' : 'Send Secret Wish'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
