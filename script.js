/* =========================================================

SMART PAS – Interactive Digital Assessment System

Full Application Logic

========================================================= */

/* ---------- STATE ---------- */

const LS_KEY = 'smartpas_state_v1';

let state = {

identity:{school:'',subject:'',class:'',semester:'Ganjil',year:'',teacher:'',logo:''},

documents:[], // {id,name,type,size,text,image}

questions:[], // {id,num,text,image,duration}

timer:{mode:'uniform',unit:'sec',uniform:60,sound:true},

ai:{provider:'openai',model:'gpt-4o-mini',key:'',endpoint:''},

history:[]

};

let editingIndex = -1;

let examState = {running:false,paused:false,current:0,remaining:0,intervalId:null,lastTick:0,soundEnabled:true,startTs:0};

/* ---------- PERSISTENCE ---------- */

function saveState(){try{localStorage.setItem(LS_KEY,JSON.stringify(state))}catch(e){console.warn(e)}}

function loadState(){

try{

const raw = localStorage.getItem(LS_KEY);

if(raw){const s=JSON.parse(raw);state={...state,...s};state.identity={...{school:'',subject:'',class:'',semester:'Ganjil',year:'',teacher:'',logo:''},...s.identity};state.timer={...{mode:'uniform',unit:'sec',uniform:60,sound:true},...s.timer};state.ai={...{provider:'openai',model:'gpt-4o-mini',key:'',endpoint:''},...s.ai}}

}catch(e){console.warn(e)}

}

/*

---------- CLOCK ---------- */

function updateClock(){

const d=new Date();

const days=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];

const months=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

document.getElementById('clockDate').textContent = `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;

document.getElementById('clockTime').textContent = d.toTimeString().slice(0,8);

}

setInterval(updateClock,1000);updateClock();

/* ---------- NAVIGATION ---------- */

const pageInfo = {

dashboard:{title:'Dashboard',sub:'Ringkasan sistem SMART PAS'},

identity:{title:'Identitas Ujian',sub:'Atur informasi sekolah dan ujian'},

upload:{title:'Upload Dokumen',sub:'Unggah dokumen sumber soal'},

generate:{title:'Generate Soal',sub:'Buat soal otomatis dari dokumen'},

manage:{title:'Kelola Soal',sub:'Edit, tambah, dan atur soal'},

timer:{title:'Pengaturan Timer',sub:'Atur durasi per soal'},

preview:{title:'Preview Ujian',sub:'Lihat simulasi tampilan ujian'},

start:{title:'Mulai Penilaian',sub:'Jalankan ujian di layar penuh'},

history:{title:'Riwayat / Konfigurasi',sub:'Kelola konfigurasi tersimpan'}

};

function goPage(p){

document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));

document.querySelectorAll('.nav-item').forEach(x=>x.classList.remove('active'));

document.getElementById('page-'+p).classList.add('active');

document.querySelector(`.nav-item[data-page="${p}"]`).classList.add('active');

document.getElementById('pageTitle').textContent = pageInfo[p].title;

document.getElementById('pageSub').textContent = pageInfo[p].sub;

if(p==='dashboard')renderDashboard();

if(p==='identity')loadIdentityForm();

if(p==='upload')renderFiles();

if(p==='generate')renderGenSources();

if(p==='manage')renderQuestions();

if(p==='timer')renderTimerSettings();

if(p==='preview')renderPreview();

if(p==='start')renderStart();

if(p==='history')renderHistory();

window.scrollTo({top:0,behavior:'smooth'});

}

document.querySelectorAll('.nav-item').forEach(el=>el.addEventListener('click',()=>goPage(el.dataset.page)));

/* ---------- TOAST ---------- */

function toast(msg,type='info'){

const t=document.createElement('div');t.className='toast '+type;t.textContent=msg;

document.getElementById('toastWrap').appendChild(t);

setTimeout(()=>{t.style.opacity='0';t.style.transform='translateX(120%)';t.style.transition='.3s';setTimeout(()=>t.remove(),300)},3200);

}

/* ---------- MODAL ---------- */

function openModal(id){document.getElementById(id).classList.add('show')}

function closeModal(id){document.getElementById(id).classList.remove('show')}

function confirmDialog(title,msg,onOk){

document.getElementById('confirmTitle').textContent=title;

document.getElementById('confirmMsg').textContent=msg;

const btn=document.getElementById('confirmOk');

const nb=btn.cloneNode(true);btn.parentNode.replaceChild(nb,btn);

nb.addEventList

ener('click',()=>{closeModal('modalConfirm');onOk()});

openModal('modalConfirm');

}

/* ---------- DASHBOARD ---------- */

function renderDashboard(){

document.getElementById('stQuestions').textContent = state.questions.length;

const totalSec = state.questions.reduce((a,q)=>a+(q.duration||0),0);

document.getElementById('stDuration').textContent = totalSec>=60?Math.round(totalSec/60)+' mnt':totalSec+' dtk';

document.getElementById('stDocs').textContent = state.documents.length;

document.getElementById('stStatus').textContent = state.questions.length>0?'Siap Ujian':'Belum Siap';

document.getElementById('stStatus').style.color = state.questions.length>0?'var(--success)':'var(--danger)';

const i=state.identity;

document.getElementById('dashInfo').innerHTML = `

<div><strong>🏫 Sekolah:</strong> ${i.school||'-'}</div>

<div><strong>📚 Mata Pelajaran:</strong> ${i.subject||'-'}</div>

<div><strong>🎓 Kelas/Fase:</strong> ${i.class||'-'}</div>

<div><strong>📅 Semester:</strong> ${i.semester}</div>

<div><strong>🗓️ Tahun Pelajaran:</strong> ${i.year||'-'}</div>

<div><strong>👨‍🏫 Guru:</strong> ${i.teacher||'-'}</div>

`;

}

/* ---------- IDENTITY ---------- */

function loadIdentityForm(){

const i=state.identity;

document.getElementById('idSchool').value=i.school;

document.getElementById('idSubject').value=i.subject;

document.getElementById('idClass').value=i.class;

document.getElementById('idSemester').value=i.semester;

document.getElementById('idYear').value=i.year;

document.getElementById('idTeacher').value=i.teacher;

const prev=document.getElementById('idLogoPreview');

if(i.logo){prev.innerHTML=`<img src="${i.logo}" style="width:100%;height:100%;object-fit:cover"/>`}

else{prev.innerHTML='<span style="font-size:11px;color:#8a98ad">No Logo</span>'}

}

document.getElementById('idLogoFile').addEventListener('change',e=>{

const f=e.target.files[0];if(!f)return;

const r=new FileReader();

r.onload=ev=>{state.identity.logo=ev.target.result;document.getElementById('idLogoPreview').innerHTML=`<img src="${ev.target.result}" style="width:100%;height:100%;object-fit:cover"/>`;saveState()};

r.readAsDataURL(f);

});

function saveIdentity(){

state.identity.school=document.getElementById('idSchool').value.trim();

state.identity.subject=document.getElementById('idSubject').value.trim();

state.identity.class=document.getElementById('idClass').value.trim();

state.identity.year=document.getElementById('idYear').value.trim();

state.identity.teacher=document.getElementById('idTeacher').value.trim();

saveState();toast('Identitas berhasil disimpan','success');

}

function resetIdentity(){

confirmDialog('Reset Identitas','Hapus semua data identitas?',()=>{

state.identity={school:'',subject:'',class:'',semester:'Ganjil',year:'',teacher:'',logo:''};

saveState();loadIdentityForm();toast('Identitas direset','success');

});

}

/* ---------- UPLOAD ---------- */

const dz=document.getElementById('dropzone');

const fi=document.getElementById('fi

leInput');

dz.addEventListener('click',()=>fi.click());

dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('drag')});

dz.addEventListener('dragleave',()=>dz.classList.remove('drag'));

dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('drag');handleFiles(e.dataTransfer.files)});

fi.addEventListener('change',e=>handleFiles(e.target.files));

async function handleFiles(files){

for(const f of files){

const doc={id:Date.now()+'_'+Math.random().toString(36).slice(2,8),name:f.name,type:f.name.split('.').pop().toLowerCase(),size:f.size,text:'',image:null};

try{

if(doc.type==='txt'){doc.text=await f.text()}

else if(doc.type==='pdf'){doc.text=await readPDF(f)}

else if(doc.type==='docx'||doc.type==='doc'){doc.text=await readDOCX(f)}

else if(doc.type==='pptx'){doc.text=await readPPTX(f)}

else if(['jpg','jpeg','png'].includes(doc.type)){doc.image=await readImage(f);doc.text='[Gambar: '+f.name+']'}

else{throw new Error('Format tidak didukung')}

state.documents.push(doc);saveState();

toast('✓ '+f.name+' berhasil diproses','success');

}catch(err){

console.error(err);

toast('✗ Gagal memproses '+f.name+': '+err.message,'error');

}

}

renderFiles();renderGenSources();

}

async function readPDF(file){

if(!window.pdfjsLib)throw new Error('PDF library belum termuat');

pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

const buf=await file.arrayBuffer();

const pdf=await pdfjsLib.getDocument({data:buf}).promise;

let text='';

for(let i=1;i<=pdf.numPages;i++){

const page=await pdf.getPage(i);

const c=await page.getTextContent();

text+=c.items.map(x=>x.str).join(' ')+'\n\n';

}

return text.trim();

}

async function readDOCX(file){

if(!window.mammoth)throw new Error('DOCX library belum termuat');

const buf=await file.arrayBuffer();

const r=await mammoth.extractRawText({arrayBuffer:buf});

return r.value;

}

async function readPPTX(file){

if(!window.JSZip)throw new Error('JSZip belum termuat');

const buf=await file.arrayBuffer();

const zip=await JSZip.loadAsync(buf);

const slides=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort();

let text='';

for(const s of slides){

const xml=await zip.files[s].async('string');

const matches=[...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)];

text+=matches.map(m=>m[1]).join(' ')+'\n\n';

}

return text.trim();

}

function readImage(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=e=>res(e.target.result);r.onerror=rej;r.readAsDataURL(file)})}

function renderFiles(){

const list=document.getElementById('fileList');

if(state.documents.length===0){list.innerHTML='';return}

list.innerHTML=state.documents.map(d=>`

<div class="file-item">

<div style="font-size:22px">${iconForType(d.type)}</div>

<div class="fname">${d.name}</div>

<div class="ftype">${d.type}</div>

<div class="fsize">${(d.size/1024).toFixed(1)} KB</div>

<button class="btn btn-danger b

tn-sm" onclick="deleteDoc('${d.id}')">🗑️</button>

</div>

`).join('');

renderProcessedDocs();

}

function iconForType(t){return {pdf:'📕',docx:'📘',doc:'📘',pptx:'📙',txt:'📄',jpg:'🖼️',jpeg:'🖼️',png:'🖼️'}[t]||'📁'}

function deleteDoc(id){

confirmDialog('Hapus Dokumen','Yakin ingin menghapus dokumen ini?',()=>{

state.documents=state.documents.filter(d=>d.id!==id);saveState();renderFiles();renderGenSources();toast('Dokumen dihapus','success');

});

}

function renderProcessedDocs(){

const el=document.getElementById('processedDocs');

if(state.documents.length===0){el.innerHTML='<p style="color:#8a98ad;font-size:13px">Belum ada dokumen.</p>';return}

el.innerHTML=state.documents.map(d=>`

<div style="padding:12px;background:#f7faff;border-radius:10px;margin-bottom:8px;border:1px solid #eef3fa">

<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">

<strong style="font-size:13px">${iconForType(d.type)} ${d.name}</strong>

<span style="font-size:11px;color:#8a98ad">${(d.text||'').length} karakter</span>

</div>

<div style="font-size:12px;color:#475569;max-height:80px;overflow:auto;white-space:pre-wrap;line-height:1.5">${escapeHtml((d.text||'').slice(0,500))}${(d.text||'').length>500?'...':''}</div>

<button class="btn btn-ghost btn-sm" style="margin-top:6px" onclick="viewDoc('${d.id}')">👁️ Lihat Teks Lengkap</button>

</div>

`).join('');

}

function viewDoc(id){

const d=state.documents.find(x=>x.id===id);if(!d)return;

const m=document.getElementById('modalEditor');

document.getElementById('editorTitle').textContent='Isi Dokumen: '+d.name;

document.getElementById('edNum').parentElement.style.display='none';

document.getElementById('edText').value=d.text||'[Tidak ada teks - hanya gambar]';

document.getElementById('edText').rows=16;

document.getElementById('edImage').parentElement.style.display='none';

document.getElementById('edDuration').parentElement.style.display='none';

document.querySelector('#modalEditor .btn-primary').style.display='none';

openModal('modalEditor');

const closer=()=>{

document.getElementById('edNum').parentElement.style.display='';

document.getElementById('edText').rows=8;

document.getElementById('edImage').parentElement.style.display='';

document.getElementById('edDuration').parentElement.style.display='';

document.querySelector('#modalEditor .btn-primary').style.display='';

closeModal('modalEditor');

document.querySelector('#modalEditor .btn-primary').removeEventListener('click',closer);

};

document.querySelector('#modalEditor .btn-primary').addEventListener('click',closer);

}

/* ---------- GENERATE ---------- */

function renderGenSources(){

const sel=document.getElementById('genSource');

sel.innerHTML='<option value="">-- Pilih dokumen --</option>'+state.documents.map(d=>`<option value="${d.id}">${iconForType(d.type)} ${d.name}</option>`).join('');

const ai=state.ai;

document.getElementById('aiProvider').value=ai.provider;

document.getElementById('aiModel

').value=ai.model;

document.getElementById('aiKey').value=ai.key;

document.getElementById('aiEndpoint').value=ai.endpoint;

}

function saveAIConfig(){

state.ai.provider=document.getElementById('aiProvider').value;

state.ai.model=document.getElementById('aiModel').value;

state.ai.key=document.getElementById('aiKey').value;

state.ai.endpoint=document.getElementById('aiEndpoint').value;

saveState();toast('Pengaturan AI disimpan','success');

}

async function generateQuestions(){

const srcId=document.getElementById('genSource').value;

const method=document.getElementById('genMethod').value;

const count=parseInt(document.getElementById('genCount').value)||10;

const type=document.getElementById('genType').value;

const prompt=document.getElementById('genPrompt').value;

if(method!=='manual' && !srcId){toast('Pilih dokumen sumber dulu','error');return}

const doc=state.documents.find(d=>d.id===srcId);

const text=doc?doc.text||'':'';

let newQs=[];

try{

if(method==='extract'){newQs=extractQuestions(text)}

else if(method==='split'){newQs=splitToQuestions(text,count)}

else if(method==='ai'){newQs=await generateWithAI(text,count,type,prompt)}

else if(method==='manual'){

newQs=[{num:state.questions.length+1,text:prompt||'Soal baru',image:null,duration:state.timer.uniform}];

}

}catch(e){console.error(e);toast('Gagal generate: '+e.message,'error');return}

if(newQs.length===0){toast('Tidak ada soal berhasil dibuat','warn');return}

// Assign ID & duration

newQs.forEach((q,i)=>{

q.id=Date.now()+'_'+i+'_'+Math.random().toString(36).slice(2,6);

q.num = state.questions.length+i+1;

q.duration = q.duration || state.timer.uniform;

if(doc && doc.image && !q.image)q.image=doc.image;

});

state.questions = state.questions.concat(newQs);

renumberQuestions();

saveState();

toast(`✓ ${newQs.length} soal berhasil dibuat`,'success');

goPage('manage');

}

function extractQuestions(text){

// Detect numbered questions: "1.", "1)", "Soal 1", etc.

const lines=text.split(/\n+/).map(l=>l.trim()).filter(Boolean);

const qs=[];let cur=null;

const re=/^(\d+)[\.\)]\s+(.*)$/;

for(const l of lines){

const m=l.match(re);

if(m){

if(cur)qs.push(cur);

cur={text:m[2]};

}else if(cur){

cur.text += '\n'+l;

}

}

if(cur)qs.push(cur);

return qs.map(q=>({text:q.text.trim()})).filter(q=>q.text.length>5);

}

function splitToQuestions(text,count){

const paras=text.split(/\n\s*\n/).map(p=>p.trim()).filter(p=>p.length>10);

if(paras.length===0)return [];

const out=[];

const per=Math.max(1,Math.ceil(paras.length/count));

for(let i=0;i<count && i*per<paras.length;i++){

const chunk=paras.slice(i*per,i*per+per).join('\n\n');

out.push({text:chunk});

}

return out;

}

async function generateWithAI(text,count,type,prompt){

const ai=state.ai;

if(!ai.key){throw new Error('API Key belum diisi. Buka tab Generate > Pengaturan AI')}

const sysPrompt = `Anda adalah guru ahli yang membuat soal penilaian. Buat exactly ${count} soal bentuk ${type} berdasarkan materi

berikut. Kembalikan HANYA JSON array: [{"text":"soal"}]. Jangan ada teks lain di luar JSON.`;

const userPrompt = `Materi/Sumber:\n${text.slice(0,6000)}\n\nInstruksi tambahan: ${prompt||'Buat soal sesuai materi di atas.'}`;

let endpoint=ai.endpoint;

let body={};

if(ai.provider==='openai' || ai.provider==='custom'){

if(!endpoint)endpoint='https://api.openai.com/v1/chat/completions';

body={model:ai.model,messages:[{role:'system',content:sysPrompt},{role:'user',content:userPrompt}],temperature:0.7};

}else if(ai.provider==='gemini'){

if(!endpoint)endpoint=`https://generativelanguage.googleapis.com/v1beta/models/${ai.model}:generateContent?key=${ai.key}`;

body={contents:[{parts:[{text:sysPrompt+'\n\n'+userPrompt}]}]};

}

const headers={'Content-Type':'application/json'};

if(ai.provider!=='gemini')headers['Authorization']='Bearer '+ai.key;

const res=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(body)});

if(!res.ok){const t=await res.text();throw new Error('API error '+res.status+': '+t.slice(0,200))}

const data=await res.json();

let content='';

if(ai.provider==='gemini'){content=data.candidates?.[0]?.content?.parts?.[0]?.text||''}

else{content=data.choices?.[0]?.message?.content||''}

const m=content.match(/\[[\s\S]*\]/);

if(!m)throw new Error('Respons AI tidak valid');

const arr=JSON.parse(m[0]);

return arr.map(x=>({text:x.text||x.soal||''})).filter(x=>x.text);

}

/* ---------- MANAGE QUESTIONS ---------- */

function renderQuestions(){

const tb=document.getElementById('qTableBody');

const empty=document.getElementById('qEmpty');

if(state.questions.length===0){tb.innerHTML='';empty.style.display='block';return}

empty.style.display='none';

tb.innerHTML=state.questions.map((q,i)=>`

<tr>

<td>${q.num}</td>

<td class="q-text">${escapeHtml(q.text).slice(0,200)}${q.text.length>200?'...':''}</td>

<td>${q.image?`<img src="${q.image}" class="q-img"/>`:'-'}</td>

<td><input type="number" value="${q.duration}" min="5" style="width:80px;padding:6px;border:1px solid #dbe5f1;border-radius:6px" onchange="updateQDur(${i},this.value)"/></td>

<td style="white-space:nowrap">

<button class="btn btn-ghost btn-sm" onclick="editQuestion(${i})">✏️</button>

<button class="btn btn-ghost btn-sm" onclick="moveQ(${i},-1)">▲</button>

<button class="btn btn-ghost btn-sm" onclick="moveQ(${i},1)">▼</button>

<button class="btn btn-danger btn-sm" onclick="deleteQuestion(${i})">🗑️</button>

</td>

</tr>

`).join('');

}

function updateQDur(i,v){state.questions[i].duration=Math.max(5,parseInt(v)||60);saveState()}

function editQuestion(i){editingIndex=i;const q=state.questions[i];openQuestionEditor(q)}

function openQuestionEditor(q){

document.getElementById('editorTitle').textContent = q?'Edit Soal':'Tambah Soal';

document.getElementById('edNum').value = q?q.num:(state.questions.length+1);

document.getElementById('edText').value = q?q.text:'';

document.getElementById('edDuration').value = q?q.duration:state.timer.uniform;

documen

t.getElementById('edImagePreview').innerHTML = q&&q.image?`<img src="${q.image}" style="max-width:200px;border-radius:8px"/>`:'<span style="color:#8a98ad;font-size:12px">Belum ada gambar</span>';

document.getElementById('edImage').value='';

openModal('modalEditor');

}

document.getElementById('edImage').addEventListener('change',e=>{

const f=e.target.files[0];if(!f)return;

const r=new FileReader();

r.onload=ev=>{document.getElementById('edImagePreview').innerHTML=`<img src="${ev.target.result}" style="max-width:200px;border-radius:8px"/>`;document.getElementById('edImage').dataset.val=ev.target.result};

r.readAsDataURL(f);

});

function saveQuestion(){

const num=parseInt(document.getElementById('edNum').value)||1;

const text=document.getElementById('edText').value.trim();

const dur=parseInt(document.getElementById('edDuration').value)||60;

const img=document.getElementById('edImage').dataset?.val || (editingIndex>=0?state.questions[editingIndex].image:null);

if(!text){toast('Teks soal tidak boleh kosong','error');return}

if(editingIndex>=0){

state.questions[editingIndex]={...state.questions[editingIndex],num,text,duration:dur,image:img||null};

}else{

state.questions.push({id:Date.now()+'',num,text,duration:dur,image:img||null});

renumberQuestions();

}

saveState();renderQuestions();closeModal('modalEditor');

document.getElementById('edImage').dataset.val='';

toast('Soal disimpan','success');

editingIndex=-1;

}

function deleteQuestion(i){

confirmDialog('Hapus Soal','Yakin ingin menghapus soal nomor '+state.questions[i].num+'?',()=>{

state.questions.splice(i,1);renumberQuestions();saveState();renderQuestions();toast('Soal dihapus','success');

});

}

function moveQ(i,dir){

const j=i+dir;if(j<0||j>=state.questions.length)return;

[state.questions[i],state.questions[j]]=[state.questions[j],state.questions[i]];

renumberQuestions();saveState();renderQuestions();

}

function renumberQuestions(){state.questions.forEach((q,i)=>q.num=i+1)}

function shuffleQuestions(){

if(state.questions.length<2){toast('Minimal 2 soal untuk diacak','warn');return}

for(let i=state.questions.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[state.questions[i],state.questions[j]]=[state.questions[j],state.questions[i]]}

renumberQuestions();saveState();renderQuestions();toast('Urutan soal diacak','success');

}

function clearAllQuestions(){

confirmDialog('Hapus Semua Soal','Semua soal akan dihapus. Lanjutkan?',()=>{

state.questions=[];saveState();renderQuestions();toast('Semua soal dihapus','success');

});

}

function exportQuestions(){

const data=JSON.stringify({identity:state.identity,questions:state.questions,timer:state.timer},null,2);

const blob=new Blob([data],{type:'application/json'});

const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='smartpas-soal.json';a.click();

toast('File JSON diunduh','success');

}

function importQuestions(e){

const f=e.target.files[0];if(!f)return;

const r=new

FileReader();

r.onload=ev=>{

try{

const d=JSON.parse(ev.target.result);

if(d.questions){state.questions=d.questions;renumberQuestions()}

if(d.identity)state.identity={...state.identity,...d.identity};

if(d.timer)state.timer={...state.timer,...d.timer};

saveState();renderQuestions();toast('Soal berhasil diimpor','success');

}catch(err){toast('File tidak valid','error')}

};

r.readAsText(f);

}

/* ---------- TIMER SETTINGS ---------- */

function renderTimerSettings(){

const mode=document.getElementById('timerMode').value;

state.timer.mode=mode;

state.timer.unit=document.getElementById('timerUnit').value;

state.timer.sound=document.getElementById('soundEnabled').value==='1';

document.getElementById('uniformField').style.display = mode==='uniform'?'':'none';

const list=document.getElementById('timerList');

if(state.questions.length===0){list.innerHTML='<p style="color:#8a98ad;font-size:13px">Belum ada soal.</p>';return}

list.innerHTML=state.questions.map((q,i)=>`

<div style="display:flex;align-items:center;gap:12px;padding:10px;background:#f7faff;border-radius:10px;margin-bottom:6px;border:1px solid #eef3fa">

<div style="font-weight:700;color:var(--navy);min-width:50px">Soal ${q.num}</div>

<div style="flex:1;font-size:13px;color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(q.text).slice(0,80)}</div>

<input type="number" value="${q.duration}" min="5" style="width:90px;padding:7px;border:1px solid #dbe5f1;border-radius:6px" onchange="state.questions[${i}].duration=Math.max(5,parseInt(this.value)||60);saveState()"/>

<span style="font-size:11px;color:#8a98ad">detik</span>

</div>

`).join('');

saveState();

}

function applyUniform(){

const v=parseInt(document.getElementById('uniformDuration').value)||60;

const unit=document.getElementById('timerUnit').value;

const sec = unit==='min'?v*60:v;

state.timer.uniform=sec;

state.questions.forEach(q=>q.duration=sec);

saveState();renderTimerSettings();toast(`Durasi seragam ${sec} detik diterapkan ke ${state.questions.length} soal`,'success');

}

/* ---------- PREVIEW ---------- */

let previewIdx=0;

function renderPreview(){

previewIdx=0;showPreviewQ();

}

function showPreviewQ(){

const f=document.getElementById('previewFrame');

if(state.questions.length===0){f.innerHTML='<div style="text-align:center;padding:40px;color:#9ec3ea">Belum ada soal untuk dipreview.</div>';return}

const q=state.questions[previewIdx];

f.innerHTML=`

<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">

<div style="font-family:Poppins;font-weight:700;color:var(--gold);font-size:16px">SOAL ${String(q.num).padStart(2,'0')} DARI ${String(state.questions.length).padStart(2,'0')}</div>

<div style="font-family:Poppins;font-weight:800;font-size:24px;background:rgba(0,0,0,.3);padding:8px 18px;border-radius:10px">${formatTime(q.duration)}</div>

</div>

<div style="display:inline-block;background:linear-gradient(135deg,var(--gold)

,#f5c400);color:var(--navy);font-family:Poppins;font-weight:800;font-size:18px;padding:6px 16px;border-radius:20px;margin-bottom:18px">SOAL ${String(q.num).padStart(2,'0')}</div>

<div style="font-family:Poppins;font-weight:500;font-size:24px;line-height:1.55;white-space:pre-wrap">${escapeHtml(q.text)}${q.image?`<br><img src="${q.image}" style="max-width:100%;max-height:300px;border-radius:10px;margin-top:14px;border:2px solid rgba(255,215,0,.3)"/>`:''}</div>

`;

}

function previewPrev(){if(state.questions.length===0)return;previewIdx=(previewIdx-1+state.questions.length)%state.questions.length;showPreviewQ()}

function previewNext(){if(state.questions.length===0)return;previewIdx=(previewIdx+1)%state.questions.length;showPreviewQ()}

/* ---------- START ---------- */

function renderStart(){

const i=state.identity;

const totalSec=state.questions.reduce((a,q)=>a+(q.duration||0),0);

document.getElementById('startSummary').innerHTML=`

<div class="stat"><div class="stat-icon">🏫</div><div class="stat-label">Sekolah</div><div class="stat-value" style="font-size:16px">${i.school||'-'}</div></div>

<div class="stat"><div class="stat-icon">📚</div><div class="stat-label">Mata Pelajaran</div><div class="stat-value" style="font-size:16px">${i.subject||'-'}</div></div>

<div class="stat"><div class="stat-icon">🎓</div><div class="stat-label">Kelas</div><div class="stat-value" style="font-size:16px">${i.class||'-'}</div></div>

<div class="stat"><div class="stat-icon">📝</div><div class="stat-label">Jumlah Soal</div><div class="stat-value">${state.questions.length}</div></div>

<div class="stat"><div class="stat-icon">⏱️</div><div class="stat-label">Total Durasi</div><div class="stat-value">${formatTime(totalSec)}</div></div>

<div class="stat"><div class="stat-icon">👨‍🏫</div><div class="stat-label">Guru</div><div class="stat-value" style="font-size:16px">${i.teacher||'-'}</div></div>

`;

}

function saveConfig(){

const cfg={

id:Date.now()+'',

ts:new Date().toISOString(),

identity:{...state.identity},

questions:state.questions.length,

duration:state.questions.reduce((a,q)=>a+(q.duration||0),0),

name:`${state.identity.subject||'Ujian'} - ${state.identity.class||''}`

};

state.history.unshift(cfg);

if(state.history.length>20)state.history=state.history.slice(0,20);

saveState();toast('Konfigurasi disimpan ke riwayat','success');

}

function renderHistory(){

const el=document.getElementById('historyList');

if(state.history.length===0){el.innerHTML='<p style="color:#8a98ad;font-size:13px">Belum ada konfigurasi tersimpan.</p>';return}

el.innerHTML=state.history.map((h,i)=>`

<div class="history-item">

<div class="history-info">

<h4>${escapeHtml(h.name||'Ujian')}</h4>

<p>${new Date(h.ts).toLocaleString('id-ID')} • ${h.questions} soal • ${formatTime(h.duration)}</p>

</div>

<div style="display:flex;gap:6px">

<button class="btn btn-ghost btn-sm" onclick="loadHistory(${i})">📂 Muat</button>

<button class="btn btn-danger btn-sm" onclick="deleteHi

story(${i})">🗑️</button>

</div>

</div>

`).join('');

}

function loadHistory(i){

const h=state.history[i];

confirmDialog('Muat Konfigurasi','Konfigurasi saat ini akan ditimpa. Lanjutkan?',()=>{

state.identity={...state.identity,...h.identity};

saveState();toast('Konfigurasi dimuat','success');goPage('dashboard');

});

}

function deleteHistory(i){state.history.splice(i,1);saveState();renderHistory()}

/* =========================================================

EXAM ENGINE

========================================================= */

function startExam(fullscreen=true){

if(state.questions.length===0){toast('Belum ada soal. Tambahkan soal terlebih dahulu.','error');goPage('manage');return}

examState.current=0;

examState.running=false;

examState.paused=false;

examState.soundEnabled=state.timer.sound;

examState.startTs=Date.now();

document.getElementById('tpSound').checked=examState.soundEnabled;

populateExamUI();

document.getElementById('examStage').classList.add('show');

document.getElementById('teacherPanel').classList.add('show');

document.getElementById('examEnd').classList.remove('show');

showExamQuestion(0);

if(fullscreen){

const el=document.documentElement;

if(el.requestFullscreen)el.requestFullscreen().catch(()=>{});

}

}

function populateExamUI(){

const i=state.identity;

document.getElementById('examSchool').textContent=i.school||'Sekolah';

document.getElementById('examSubject').textContent=i.subject||'Mata Pelajaran';

document.getElementById('examClass').textContent=i.class||'-';

document.getElementById('examSemester').textContent='Semester '+i.semester;

document.getElementById('examYear').textContent=i.year||'-';

document.getElementById('examTeacher').textContent='Guru: '+(i.teacher||'-');

const logo=document.getElementById('examLogo');

if(i.logo){logo.innerHTML=`<img src="${i.logo}"/>`}else{logo.innerHTML='<span class="fallback">SP</span>'}

}

function showExamQuestion(idx){

if(idx<0||idx>=state.questions.length){endExam();return}

examState.current=idx;

const q=state.questions[idx];

const total=state.questions.length;

document.getElementById('examQNum').textContent=`SOAL ${String(idx+1).padStart(2,'0')} DARI ${String(total).padStart(2,'0')}`;

document.getElementById('examQNumBig').textContent=`SOAL ${String(idx+1).padStart(2,'0')}`;

document.getElementById('examProgress').style.width=((idx+1)/total*100)+'%';

const qt=document.getElementById('examQText');

qt.innerHTML = escapeHtml(q.text).replace(/\n/g,'<br>') + (q.image?`<br><img src="${q.image}"/>`:'');

// Auto font sizing based on text length

const len=q.text.length;

let fs=42;

if(len>400)fs=34;

if(len>800)fs=28;

if(len>1500)fs=24;

qt.style.fontSize=fs+'px';

const qEl=document.getElementById('examQuestion');

qEl.classList.remove('show');

setTimeout(()=>qEl.classList.add('show'),50);

// Reset timer for this question

examState.remaining=q.duration;

updateTimerDisplay();

if(examState.running && !examState.paused){startTimerLoop(

)}

}

function startTimerLoop(){

clearInterval(examState.intervalId);

examState.lastTick=Date.now();

examState.intervalId=setInterval(tickTimer,100);

}

function tickTimer(){

if(!examState.running||examState.paused)return;

const now=Date.now();

const delta=(now-examState.lastTick)/1000;

examState.lastTick=now;

examState.remaining-=delta;

if(examState.remaining<=0){

examState.remaining=0;

updateTimerDisplay();

clearInterval(examState.intervalId);

// Move to next

setTimeout(()=>{

if(examState.current<state.questions.length-1){showExamQuestion(examState.current+1)}

else{endExam()}

},300);

return;

}

updateTimerDisplay();

// Warning sounds

const r=Math.ceil(examState.remaining);

if(examState.soundEnabled){

if(r===10||r===5||r===3||r===2||r===1)playBeep(r<=3?880:440,120);

}

}

function updateTimerDisplay(){

const el=document.getElementById('examTimer');

el.textContent=formatTime(Math.max(0,Math.ceil(examState.remaining)));

const r=Math.ceil(examState.remaining);

el.classList.remove('warn','critical');

if(r<=3)el.classList.add('critical');

else if(r<=10)el.classList.add('warn');

}

function formatTime(s){s=Math.max(0,Math.round(s));const m=Math.floor(s/60);const ss=s%60;return String(m).padStart(2,'0')+':'+String(ss).padStart(2,'0')}

function playBeep(freq=440,dur=120){

try{

const ctx=new (window.AudioContext||window.webkitAudioContext)();

const o=ctx.createOscillator();const g=ctx.createGain();

o.type='sine';o.frequency.value=freq;

g.gain.setValueAtTime(0.3,ctx.currentTime);

g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+dur/1000);

o.connect(g);g.connect(ctx.destination);

o.start();o.stop(ctx.currentTime+dur/1000);

}catch(e){}

}

/* Teacher panel actions */

function tpStartPause(){

const btn=document.getElementById('tpStart');

if(!examState.running){

examState.running=true;examState.paused=false;

examState.lastTick=Date.now();

startTimerLoop();

btn.textContent='⏸️ JEDA';btn.classList.remove('primary');btn.classList.add('gold');

}else if(examState.paused){

examState.paused=false;

examState.lastTick=Date.now();

startTimerLoop();

btn.textContent='⏸️ JEDA';btn.classList.remove('primary');btn.classList.add('gold');

}else{

examState.paused=true;

clearInterval(examState.intervalId);

btn.textContent='▶️ LANJUT';btn.classList.remove('gold');btn.classList.add('primary');

}

}

function tpPrev(){if(examState.current>0){clearInterval(examState.intervalId);showExamQuestion(examState.current-1);if(examState.running && !examState.paused){examState.lastTick=Date.now();startTimerLoop()}}}

function tpNext(){if(examState.current<state.questions.length-1){clearInterval(examState.intervalId);showExamQuestion(examState.current+1);if(examState.running && !examState.paused){examState.lastTick=Date.now();startTimerLoop()}}}

function tpRepeat(){clearInterval(examState.intervalId);examState.remaining=state.questions[examState.current].duration;updateTimerDisplay();if(examState.running && !examState.pause

d){examState.lastTick=Date.now();startTimerLoop()}}

function tpAddTime(){examState.remaining+=30;updateTimerDisplay();toast('+30 detik','success')}

function tpEnd(){

confirmDialog('Akhiri Ujian','Yakin ingin mengakhiri ujian sekarang?',()=>{clearInterval(examState.intervalId);endExam()});

}

document.getElementById('tpSound').addEventListener('change',e=>{examState.soundEnabled=e.target.checked});

function endExam(){

clearInterval(examState.intervalId);

examState.running=false;

document.getElementById('examStage').classList.remove('show');

document.getElementById('teacherPanel').classList.remove('show');

const i=state.identity;

const totalSec=state.questions.reduce((a,q)=>a+(q.duration||0),0);

document.getElementById('endSchool').textContent=i.school||'-';

document.getElementById('endSubject').textContent=i.subject||'-';

document.getElementById('endCount').textContent=state.questions.length;

document.getElementById('endDuration').textContent=formatTime(totalSec);

document.getElementById('examEnd').classList.add('show');

if(document.fullscreenElement){document.exitFullscreen().catch(()=>{})}

}

function restartExam(){document.getElementById('examEnd').classList.remove('show');startExam(!!document.fullscreenElement)}

function backToDashboard(){document.getElementById('examEnd').classList.remove('show');document.getElementById('examStage').classList.remove('show');document.getElementById('teacherPanel').classList.remove('show');goPage('dashboard')}

function exitExam(){

confirmDialog('Keluar Ujian','Kembali ke aplikasi? Ujian akan dihentikan.',()=>{clearInterval(examState.intervalId);examState.running=false;document.getElementById('examStage').classList.remove('show');document.getElementById('teacherPanel').classList.remove('show');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})});

}

function toggleFullscreen(){

if(!document.fullscreenElement){document.documentElement.requestFullscreen().catch(()=>{})}

else{document.exitFullscreen().catch(()=>{})}

}

/* ---------- UTIL ---------- */

function escapeHtml(s){return (s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

/* ---------- INIT ---------- */

loadState();

renderDashboard();

goPage('dashboard');

/* Keyboard shortcuts in exam */

document.addEventListener('keydown',e=>{

if(!document.getElementById('examStage').classList.contains('show'))return;

if(e.key==='ArrowRight')tpNext();

else if(e.key==='ArrowLeft')tpPrev();

else if(e.key===' '){e.preventDefault();tpStartPause()}

else if(e.key==='Escape')exitExam();

});
