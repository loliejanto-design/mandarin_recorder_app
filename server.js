const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// ensure uploads dir exists
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

// simple DB file to store metadata and grades
const DB_FILE = path.join(__dirname, 'db.json');
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({ submissions: [] }, null, 2));

// sanitize filename parts
function sanitize(s) {
  return (s || 'unknown').toString().replace(/[\/\?%*:|"<>]/g, '-').replace(/\s+/g, '_');
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const name = sanitize(req.body.name);
    const nrp = sanitize(req.body.nrp);
    const ts = Date.now();
    cb(null, `${nrp}_${name}_${ts}.wav`);
  }
});
const upload = multer({ storage });

// upload endpoint
app.post('/upload', upload.single('audio'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, error: 'no file' });

  const db = JSON.parse(fs.readFileSync(DB_FILE));
  db.submissions.unshift({
    filename: req.file.filename,
    name: req.body.name || '',
    nrp: req.body.nrp || '',
    instruksi: req.body.instruksi || '',
    timestamp: new Date().toISOString(),
    nilai: null,
    komentar: null
  });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  res.json({ success: true, filename: req.file.filename });
});

// list submissions (for dashboard)
app.get('/list', (req, res) => {
  const db = JSON.parse(fs.readFileSync(DB_FILE));
  res.json(db.submissions);
});

// save grade & comment
app.post('/grade', (req, res) => {
  const { filename, nilai, komentar } = req.body;
  const db = JSON.parse(fs.readFileSync(DB_FILE));
  const idx = db.submissions.findIndex(s => s.filename === filename);
  if (idx === -1) return res.status(404).json({ success: false, error: 'not found' });
  db.submissions[idx].nilai = nilai;
  db.submissions[idx].komentar = komentar;
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  res.json({ success: true });
});

// serve uploads
app.use('/uploads', express.static(UPLOAD_DIR));

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
