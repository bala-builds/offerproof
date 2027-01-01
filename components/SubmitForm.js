'use client';
import { isBrowserStore, loadCases, saveCaseLocal } from '../lib/client-store';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const SAMPLES = [
  { id: 'OP-SMPL1', label: 'Fee + UPI + 10-minute deadline' },
  { id: 'OP-SMPL2', label: 'Same UPI, different company' },
  { id: 'OP-SMPL3', label: 'Clean offer, real company' },
];

const TELUGU_EXAMPLE = `హాయ్, మీకు Nexora Technologies లో Web Development Internship అవకాశం ఇచ్చాము.
Stipend Rs 25,000 per month.
సీటు కన్ఫర్మ్ చేయడానికి రిజిస్ట్రేషన్ ఫీజు రూ. 999 వెంటనే చెల్లించండి.
UPI: nexora.hr@ybl
ఆధార్ కార్డు ఫోటో పంపండి. 10 నిమిషాల్లో payment రాకపోతే seat వేరే వాళ్ళకి ఇస్తాము.
Regards,
Ravi Kumar, HR Manager
hr.nexora.tech@gmail.com`;

let tesseractLoading = null;
function loadTesseract() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (tesseractLoading) return tesseractLoading;
  tesseractLoading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/tesseract/tesseract.min.js';
    script.async = true;
    script.onload = () => resolve(window.Tesseract);
    script.onerror = () => reject(new Error('OCR engine could not load'));
    document.head.appendChild(script);
  });
  return tesseractLoading;
}

export default function SubmitForm() {
  const router = useRouter();
  const [mode, setMode] = useState('message');
  const [text, setText] = useState('');
  const [company, setCompany] = useState('');
  const [website, setWebsite] = useState('');
  const [url, setUrl] = useState('');
  const [ocrLang, setOcrLang] = useState('eng+tel');
  const [preview, setPreview] = useState('');
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const reset = () => {
    setError('');
    setStatus('');
    setProgress(0);
  };

  async function runOcr(file) {
    reset();
    setBusy(true);
    setStatus('Starting the OCR engine');
    try {
      const Tesseract = await loadTesseract();
      const worker = await Tesseract.createWorker(ocrLang, 1, {
        workerPath: '/tesseract/worker.min.js',
        corePath: '/tesseract-core',
        langPath: '/tessdata',
        logger: (m) => {
          if (m.status === 'recognizing text') setProgress(Math.round((m.progress || 0) * 100));
          else setStatus(m.status === 'loading language traineddata' ? 'Loading language data' : m.status);
        },
      });
      const { data } = await worker.recognize(file);
      await worker.terminate();
      const clean = (data?.text || '').replace(/[ \t]+\n/g, '\n').trim();
      if (!clean) throw new Error('No text was found in that image. Try a sharper screenshot.');
      setText(clean);
      setStatus(`Text read from the screenshot (${clean.split(/\s+/).length} words). Check it before submitting.`);
    } catch (err) {
      setError(err.message || 'OCR failed.');
      setStatus('');
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }

  async function handleFile(file) {
    if (!file) return;
    setPreview(file.type.startsWith('image/') ? URL.createObjectURL(file) : '');
    if (file.type === 'application/pdf') {
      reset();
      setBusy(true);
      setStatus('Reading the PDF');
      try {
        const form = new FormData();
        form.append('file', file);
        const res = await fetch('/api/pdf', { method: 'POST', body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'The PDF could not be read.');
        setText(data.text);
        setStatus(`Text pulled from the PDF (${data.pages} page${data.pages === 1 ? '' : 's'}). A scanned PDF with no text layer should be uploaded as a screenshot instead.`);
      } catch (err) {
        setError(err.message);
      } finally {
        setBusy(false);
      }
      return;
    }
    if (file.type.startsWith('image/')) {
      setMode('screenshot');
      await runOcr(file);
    }
  }

  async function submit() {
    reset();
    const payloadText = mode === 'link' ? text : text;
    if (!payloadText.trim()) {
      setError(mode === 'link' ? 'Add a website link first.' : 'Add the message or offer letter first.');
      return;
    }
    setBusy(true);
    setStatus('Checking the company, the website and the recruiter');
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          text: payloadText,
          company,
          website: mode === 'link' ? url : website,
          kind: mode === 'screenshot' ? 'screenshot' : mode === 'pdf' ? 'pdf' : mode === 'link' ? 'link' : 'text',
          existing: isBrowserStore ? loadCases().filter((c) => !c.isSample).slice(0, 40) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'The check failed.');
      if (isBrowserStore && data.record) saveCaseLocal(data.record);
      router.push(`/case/${data.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
      setStatus('');
    }
  }

  async function submitLink() {
    reset();
    if (!/\./.test(url)) {
      setError('That does not look like a link. Add something like example.com/careers.');
      return;
    }
    setBusy(true);
    setStatus('Opening the link and reading the page');
    try {
      const res = await fetch('/api/link', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'That page could not be opened.');
      const res2 = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: data.text, website: data.finalUrl || url, company, kind: 'link' }),
      });
      const analyzed = await res2.json();
      if (!res2.ok) throw new Error(analyzed.error || 'The check failed.');
      router.push(`/case/${analyzed.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
      setStatus('');
    }
  }

  return (
    <div className="submit">
      <div className="tabs" role="tablist">
        {[
          ['message', 'Message or email'],
          ['screenshot', 'Screenshot'],
          ['pdf', 'Offer letter PDF'],
          ['link', 'Website link'],
        ].map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={mode === key}
            className="tab"
            onClick={() => {
              setMode(key);
              reset();
            }}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'message' && (
        <>
          <label className="field">
            <span>What the student received</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={'Paste the WhatsApp message, the email, or the offer letter text.\nTelugu, English or a mix of both is fine.'}
            />
          </label>
          <p className="hint">
            Only the text you paste is read. Nothing is sent anywhere except the company website and domain lookups.
          </p>
        </>
      )}

      {mode === 'screenshot' && (
        <>
          <div className="form-row" style={{ marginBottom: 14 }}>
            <label className="field" style={{ marginBottom: 0 }}>
              <span>Language in the screenshot</span>
              <select value={ocrLang} onChange={(e) => setOcrLang(e.target.value)} disabled={busy}>
                <option value="eng+tel">Telugu + English</option>
                <option value="eng">English only</option>
                <option value="tel">Telugu only</option>
              </select>
            </label>
            <label className="field" style={{ marginBottom: 0 }}>
              <span>Screenshot file</span>
              <input
                ref={fileRef}
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => handleFile(e.target.files?.[0])}
                disabled={busy}
                style={{ paddingTop: 9 }}
              />
            </label>
          </div>
          {preview && <img src={preview} alt="Submitted screenshot" className="thumb" />}
          {busy && (
            <div className="progress" role="progressbar" aria-label="OCR progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
              <span style={{ width: `${progress}%` }} />
            </div>
          )}
          <label className="field" style={{ marginTop: 14 }}>
            <span>Text read from the image (editable)</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Upload a screenshot and the recognised text lands here."
            />
          </label>
        </>
      )}

      {mode === 'pdf' && (
        <>
          <label className="field">
            <span>Offer letter (PDF)</span>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => handleFile(e.target.files?.[0])}
              disabled={busy}
            />
          </label>
          <label className="field">
            <span>Text pulled from the PDF (editable)</span>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Upload a PDF and its text appears here." />
          </label>
        </>
      )}

      {mode === 'link' && (
        <>
          <label className="field">
            <span>Website or careers link</span>
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://company.com/careers" />
          </label>
          <p className="hint">The page is opened from this server, its text is read, and the domain is checked against the public registry.</p>
        </>
      )}

      <div className="form-row" style={{ marginTop: 4 }}>
        <label className="field">
          <span>Company name (optional)</span>
          <input type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Nexora Technologies" />
        </label>
        <label className="field">
          <span>Website (optional)</span>
          <input type="text" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="company.com" />
        </label>
      </div>

      {status && <p className="hint" role="status" aria-live="polite">{status}</p>}
      {error && <p className="error">{error}</p>}

      <div className="form-actions">
        <button className="button" onClick={mode === 'link' ? submitLink : submit} disabled={busy} type="button">
          {busy ? 'Working…' : 'Check this offer'}
        </button>
        {mode === 'message' && (
          <button
            className="button secondary small"
            type="button"
            onClick={() => {
              setText(TELUGU_EXAMPLE);
              setError('');
            }}
          >
            Fill with a Telugu + English example
          </button>
        )}
      </div>

      <div className="samples">
        <span className="tiny muted" style={{ alignSelf: 'center', marginRight: 4 }}>Sample cases:</span>
        {SAMPLES.map((s) => (
          <Link key={s.id} href={`/case/${s.id}`} className="sample-btn" style={{ textDecoration: 'none' }}>
            {s.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
