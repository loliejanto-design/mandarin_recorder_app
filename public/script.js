// Recording flow using MediaRecorder -> decode -> encode WAV -> upload
const btnStart = document.getElementById('btnStart');
const btnStop = document.getElementById('btnStop');
const btnUpload = document.getElementById('btnUpload');
const statusEl = document.getElementById('status');
const player = document.getElementById('player');

let mediaRecorder;
let chunks = [];
let lastWavBlob = null;

function setStatus(t) { statusEl.textContent = t; }

async function startRecording() {
  const nama = document.getElementById('nama').value.trim();
  const nrp = document.getElementById('nrp').value.trim();
  if (!nama || !nrp) { alert("Silakan isi Nama dan NRP terlebih dahulu."); return; }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    chunks = [];

    mediaRecorder.ondataavailable = e => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      setStatus("Mengonversi rekaman ke WAV...");
      try {
        const webmBlob = new Blob(chunks, { type: chunks[0]?.type || 'audio/webm' });
        const wavBlob = await convertBlobToWav(webmBlob);
        lastWavBlob = wavBlob;

        const url = URL.createObjectURL(wavBlob);
        player.src = url;
        btnUpload.disabled = false;
        setStatus("Rekaman siap. Anda bisa memutar atau mengirim jawaban.");
      } catch (err) {
        console.error(err);
        setStatus("Gagal mengonversi rekaman: " + err.message);
      }
    };

    mediaRecorder.start();
    btnStart.disabled = true;
    btnStop.disabled = false;
    setStatus("Merekam... klik 'Berhenti Rekam' untuk selesai.");
  } catch (err) {
    console.error(err);
    alert("Gagal mengakses mikrofon: " + err.message);
  }
}

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
    btnStart.disabled = false;
    btnStop.disabled = true;
  }
}

async function convertBlobToWav(inputBlob) {
  const arrayBuffer = await inputBlob.arrayBuffer();
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

  const wavBuffer = encodeWAV(audioBuffer);
  const wavBlob = new Blob([wavBuffer], { type: 'audio/wav' });
  return wavBlob;
}

function encodeWAV(audioBuffer) {
  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;

  let interleaved;
  if (numChannels === 1) {
    interleaved = audioBuffer.getChannelData(0);
  } else {
    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = audioBuffer.getChannelData(1);
    interleaved = new Float32Array(ch0.length * 2);
    let idx = 0;
    for (let i = 0; i < ch0.length; i++) {
      interleaved[idx++] = ch0[i];
      interleaved[idx++] = ch1[i];
    }
  }

  const buffer = new ArrayBuffer(44 + interleaved.length * 2);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + interleaved.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, interleaved.length * 2, true);

  floatTo16BitPCM(view, 44, interleaved);

  return view;
}

function floatTo16BitPCM(output, offset, input) {
  for (let i = 0; i < input.length; i++, offset += 2) {
    let s = Math.max(-1, Math.min(1, input[i]));
    s = s < 0 ? s * 0x8000 : s * 0x7FFF;
    output.setInt16(offset, s, true);
  }
}

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

async function uploadWav() {
  if (!lastWavBlob) { alert("Belum ada rekaman untuk dikirim."); return; }
  const nama = document.getElementById('nama').value.trim();
  const nrp = document.getElementById('nrp').value.trim();
  const instruksi = document.getElementById('instruksi').value.trim();

  const form = new FormData();
  form.append('audio', lastWavBlob, 'rekaman.wav');
  form.append('name', nama);
  form.append('nrp', nrp);
  form.append('instruksi', instruksi);

  setStatus("Mengirim rekaman ke server...");
  btnUpload.disabled = true;

  try {
    const res = await fetch('/upload', { method: 'POST', body: form });
    const j = await res.json();
    if (res.ok) {
      setStatus("✅ Rekaman terkirim. Anda bisa menutup halaman atau merekam ulang.");
      // reset for next recording
      lastWavBlob = null;
      btnUpload.disabled = true;
    } else {
      setStatus("❌ Gagal mengirim: " + (j.error || JSON.stringify(j)));
      btnUpload.disabled = false;
    }
  } catch (err) {
    console.error(err);
    setStatus("❌ Error saat mengirim: " + err.message);
    btnUpload.disabled = false;
  }
}

document.getElementById('btnStart').addEventListener('click', startRecording);
document.getElementById('btnStop').addEventListener('click', stopRecording);
document.getElementById('btnUpload').addEventListener('click', uploadWav);
