// Simple team-ready JSON API for TripTakerz Tracker
const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5173;
const DATA_FILE = path.join(__dirname, 'data', 'cases.json');

app.use(cors());
app.use(express.json({limit:'2mb'}));
app.use(express.static(__dirname)); // serve index & assets

function readCases(){
  try{
    const txt = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(txt || '[]');
  }catch(e){ return []; }
}
function writeCases(cases){
  fs.writeFileSync(DATA_FILE, JSON.stringify(cases, null, 2));
}

app.get('/api/health', (req,res)=> res.json({ok:true}));

app.get('/api/cases', (req,res)=>{
  res.json(readCases());
});

app.post('/api/cases', (req,res)=>{
  const cases = readCases();
  const payload = req.body || {};
  if (!payload.clientId) {
    payload.clientId = 'CL-' + new Date().toISOString().slice(0,10).replaceAll('-','') + '-' + Math.random().toString(36).slice(2,6).toUpperCase();
  }
  if (!payload.createdAt) payload.createdAt = new Date().toISOString();
  if (cases.some(c => c.clientId === payload.clientId)) return res.status(409).json({error:'Client ID exists'});
  cases.unshift(payload);
  writeCases(cases);
  res.json(payload);
});

app.put('/api/cases/:id', (req,res)=>{
  const id = req.params.id;
  const cases = readCases();
  const idx = cases.findIndex(c => c.clientId === id);
  if (idx === -1) return res.status(404).json({error:'Not found'});
  cases[idx] = {...cases[idx], ...req.body};
  writeCases(cases);
  res.json(cases[idx]);
});

app.delete('/api/cases/:id', (req,res)=>{
  const id = req.params.id;
  const cases = readCases();
  const next = cases.filter(c => c.clientId !== id);
  if (next.length === cases.length) return res.status(404).json({error:'Not found'});
  writeCases(next);
  res.json({ok:true});
});

app.listen(PORT, ()=> {
  console.log(`TripTakerz server running at http://localhost:${PORT}`);
  console.log('Open index.html directly for Local Mode, or set Team Mode to this URL.');
});
