(() => {
  const home = document.getElementById('home-view');
  const quality = document.getElementById('quality-view');
  const categories = document.getElementById('quality-categories');
  const formats = document.getElementById('quality-formats');
  const list = document.getElementById('format-list');
  const catalog = {
    'materia-prima': { title:'Reportes de materia prima', description:'Selecciona el formato de evaluación de materia prima.', items:[
      ['Evaluación de recepción de MP','Registro de evaluación durante la recepción de materia prima.'],
      ['Evaluación de cámaras','Control de maduración por cámara, variedad y fecha de ingreso.'],
      ['Monitoreo de inyección de etileno','Seguimiento de ciclos, tiempos y estados de las cámaras.']]},
    'acondicionado': { title:'Reportes de acondicionado', description:'Selecciona el formato correspondiente al proceso de acondicionado.', items:[
      ['Evaluación de corte','Registro de medidas de corte, Brix y resultado de evaluación.'],
      ['Verificación de balanzas','Registro de verificación con pesa patrón.']]},
    'producto-terminado': { title:'Reportes de producto terminado', description:'Categoría preparada para incorporar los formatos que Calidad defina.', items:[] }
  };
  document.getElementById('open-quality').addEventListener('click', () => { home.hidden=true; quality.hidden=false; window.scrollTo(0,0); });
  document.getElementById('back-home').addEventListener('click', () => { quality.hidden=true; home.hidden=false; categories.hidden=false; formats.hidden=true; window.scrollTo(0,0); });
  document.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
    const c = catalog[button.dataset.category];
    document.getElementById('category-title').textContent=c.title;
    document.getElementById('category-description').textContent=c.description;
    list.replaceChildren();
    if (!c.items.length) { const p=document.createElement('p'); p.textContent='No hay formatos incorporados todavía.'; list.append(p); }
    c.items.forEach(([name,desc]) => {
      const card=document.createElement('article'); card.className='format-card';
      const ico=document.createElement('span'); ico.className='format-icon'; ico.textContent='▤';
      const info=document.createElement('div'); info.className='format-info';
      const title=document.createElement('strong'); title.textContent=name;
      const detail=document.createElement('small'); detail.textContent=desc; info.append(title,detail);
      const state=document.createElement('span'); state.className='format-state'; state.textContent='Por implementar';
      card.append(ico,info,state); list.append(card);
    });
    categories.hidden=true; formats.hidden=false; window.scrollTo(0,0);
  }));
  document.getElementById('back-categories').addEventListener('click',()=>{formats.hidden=true;categories.hidden=false;window.scrollTo(0,0);});
  const icon=document.getElementById('sync-icon'), label=document.getElementById('sync-label'), button=document.getElementById('sync-status');
  async function refreshStatus(){if(!navigator.onLine){icon.textContent='☁';label.textContent='Sin conexión';return;}let n=0;try{n=await window.SIGDatabase.countPending();}catch(_){}icon.textContent=n?'⇧':'✓';label.textContent=n?`${n} pendiente(s)`:'Con conexión';}
  addEventListener('online',refreshStatus); addEventListener('offline',refreshStatus); button.addEventListener('click',refreshStatus);
  window.SIGOffline.registerServiceWorker(); refreshStatus();
})();
