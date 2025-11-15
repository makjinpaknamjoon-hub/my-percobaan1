// app.js — sederhana, LocalStorage
(function(){
  const LS_KEY = 'my-activity-manager-v1';
  const form = document.getElementById('form');
  const titleEl = document.getElementById('title');
  const descEl = document.getElementById('desc');
  const dateEl = document.getElementById('date');
  const timeEl = document.getElementById('time');
  const priorityEl = document.getElementById('priority');
  const categoryEl = document.getElementById('category');

  const listEl = document.getElementById('list');
  const emptyEl = document.getElementById('empty');
  const statsEl = document.getElementById('stats');
  const lsKeyEl = document.getElementById('lsKey');

  const searchEl = document.getElementById('search');
  const filterPriority = document.getElementById('filterPriority');
  const sortBy = document.getElementById('sortBy');

  const exportBtn = document.getElementById('exportBtn');
  const importBtn = document.getElementById('importBtn');
  const fileInput = document.getElementById('fileInput');
  const clearAllBtn = document.getElementById('clearAllBtn');

  lsKeyEl.textContent = LS_KEY;

  let tasks = load();

  // EVENTS
  form.addEventListener('submit', e=>{
    e.preventDefault();
    const t = createTaskFromForm();
    tasks.unshift(t);
    save();
    form.reset();
    titleEl.focus();
    render();
  });

  exportBtn.addEventListener('click', ()=>downloadJSON(tasks,'kegiatan_backup.json'));
  importBtn.addEventListener('click', ()=>fileInput.click());
  fileInput.addEventListener('change', handleImport);
  clearAllBtn.addEventListener('click', ()=> {
    if(confirm('Hapus semua kegiatan?')){ tasks=[]; save(); render(); }
  });

  searchEl.addEventListener('input', render);
  filterPriority.addEventListener('change', render);
  sortBy.addEventListener('change', render);

  // CORE
  function createTaskFromForm(){
    return {
      id: genId(),
      title: titleEl.value.trim() || 'Tanpa judul',
      description: descEl.value.trim(),
      date: dateEl.value || '',
      time: timeEl.value || '',
      priority: priorityEl.value || 'medium',
      category: categoryEl.value.trim() || 'Umum',
      done: false,
      createdAt: Date.now()
    };
  }

  function genId(){ return 'id_'+Math.random().toString(36).slice(2,9); }

  function save(){ localStorage.setItem(LS_KEY, JSON.stringify({v:1,ts:Date.now(),tasks})); }

  function load(){
    try{
      const raw = localStorage.getItem(LS_KEY);
      if(!raw) return [];
      const parsed = JSON.parse(raw);
      if(Array.isArray(parsed)) return parsed;
      if(parsed && parsed.tasks) return parsed.tasks;
      return [];
    }catch(e){ console.error(e); return []; }
  }

  function downloadJSON(obj, filename='data.json'){
    const blob = new Blob([JSON.stringify(obj,null,2)],{type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  function handleImport(e){
    const f = e.target.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = ()=> {
      try{
        const parsed = JSON.parse(r.result);
        let incoming = [];
        if(Array.isArray(parsed)) incoming = parsed;
        else if(parsed.tasks && Array.isArray(parsed.tasks)) incoming = parsed.tasks;
        else { alert('Format file tidak dikenali'); return; }
        if(confirm('Impor akan menambahkan ke data yang ada. Lanjutkan?')){ tasks = incoming.concat(tasks); save(); render(); }
      }catch(err){ alert('Gagal membaca file: '+err.message); }
    };
    r.readAsText(f); e.target.value='';
  }

  // render
  function render(){
    const view = filteredAndSorted();
    listEl.innerHTML = '';
    if(view.length === 0){ emptyEl.style.display = 'block'; } else { emptyEl.style.display = 'none'; }

    view.forEach(t=>{
      const el = document.createElement('div'); el.className = 'item';
      const left = document.createElement('div'); left.className = 'item-left';
      const checkbox = document.createElement('input'); checkbox.type='checkbox'; checkbox.checked = !!t.done;
      checkbox.addEventListener('change', ()=>{ t.done = checkbox.checked; save(); render(); });

      const meta = document.createElement('div');
      const title = document.createElement('h3'); title.textContent = t.title + (t.date ? ` · ${t.date}` : '');
      const desc = document.createElement('p'); desc.textContent = t.description || (t.category ? `${t.category} · Prioritas: ${t.priority}` : `Prioritas: ${t.priority}`);
      meta.appendChild(title); meta.appendChild(desc);

      left.appendChild(checkbox); left.appendChild(meta);

      const actions = document.createElement('div'); actions.className = 'item-actions';
      const editBtn = document.createElement('button'); editBtn.className='btn'; editBtn.textContent='Edit';
      editBtn.addEventListener('click', ()=>openEdit(t));
      const delBtn = document.createElement('button'); delBtn.className='btn ghost'; delBtn.textContent='Hapus';
      delBtn.addEventListener('click', ()=>{ if(confirm('Hapus kegiatan ini?')){ tasks = tasks.filter(x=>x.id!==t.id); save(); render(); } });

      actions.appendChild(editBtn); actions.appendChild(delBtn);

      el.appendChild(left); el.appendChild(actions);
      listEl.appendChild(el);
    });

    const total = tasks.length;
    const done = tasks.filter(t=>t.done).length;
    statsEl.textContent = `${total} kegiatan · ${done} selesai · ${total - done} aktif`;
  }

  function filteredAndSorted(){
    let arr = tasks.slice();
    const q = searchEl.value.trim().toLowerCase();
    if(q) arr = arr.filter(t => (t.title||'').toLowerCase().includes(q) || (t.description||'').toLowerCase().includes(q) || (t.category||'').toLowerCase().includes(q));
    const fp = filterPriority.value;
    if(fp) arr = arr.filter(t=>t.priority === fp);
    const s = sortBy.value;
    if(s === 'created_desc') arr.sort((a,b)=>b.createdAt - a.createdAt);
    if(s === 'date_asc') arr.sort((a,b)=> {
      const ta = a.date ? new Date(a.date + 'T' + (a.time || '00:00')).getTime() : Infinity;
      const tb = b.date ? new Date(b.date + 'T' + (b.time || '00:00')).getTime() : Infinity;
      return ta - tb;
    });
    if(s === 'priority'){ const score = p => p==='high'?0:(p==='medium'?1:2); arr.sort((a,b)=>score(a.priority)-score(b.priority)); }
    return arr;
  }

  function openEdit(t){
    const newTitle = prompt('Judul', t.title); if(newTitle === null) return;
    t.title = newTitle.trim() || t.title;
    const newDesc = prompt('Deskripsi', t.description || ''); if(newDesc !== null) t.description = newDesc.trim();
    const newDate = prompt('Tanggal (YYYY-MM-DD) kosong untuk hapus', t.date || ''); if(newDate !== null) t.date = newDate.trim();
    const newTime = prompt('Waktu (HH:MM) kosong untuk hapus', t.time || ''); if(newTime !== null) t.time = newTime.trim();
    const newCat = prompt('Kategori', t.category || ''); if(newCat !== null) t.category = newCat.trim();
    const newPr = prompt('Prioritas (low / medium / high)', t.priority || 'medium'); if(newPr !== null && ['low','medium','high'].includes(newPr)) t.priority = newPr;
    save(); render();
  }

  // initial
  if(!localStorage.getItem(LS_KEY)) save();
  render();

  // expose for debug (optional)
  window._ACT = { tasks, save, load, LS_KEY };
})();

let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  // cegah prompt otomatis
  e.preventDefault();
  deferredPrompt = e;
  // tampilkan tombol instal custom (kamu harus menambahkannya di UI)
  const installBtn = document.getElementById('installBtn');
  if (installBtn) installBtn.style.display = 'inline-block';
});

function showInstallPrompt() {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  deferredPrompt.userChoice.then(choice => {
    if (choice.outcome === 'accepted') {
      console.log('User accepted the install prompt');
    } else {
      console.log('User dismissed the install prompt');
    }
    deferredPrompt = null;
  });
}

// contoh: hubungkan dengan tombol
// document.getElementById('installBtn').addEventListener('click', showInstallPrompt);
