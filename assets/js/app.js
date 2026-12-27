(() => {
  const home=document.getElementById('home-view'), quality=document.getElementById('quality-view');
  const categories=document.getElementById('quality-categories'), formats=document.getElementById('quality-formats');
  const formView=document.getElementById('reception-form-view'), list=document.getElementById('format-list');
  const catalog={
    'materia-prima':{title:'Reportes de materia prima',description:'Selecciona el formato de evaluación de materia prima.',items:[
      ['Evaluación de recepción de MP','Registro de evaluación durante la recepción de materia prima.','reception'],
      ['Evaluación de cámaras','Control de maduración por cámara, variedad y fecha de ingreso.'],
      ['Monitoreo de inyección de etileno','Seguimiento de ciclos, tiempos y estados de las cámaras.']]},
    'acondicionado':{title:'Reportes de acondicionado',description:'Selecciona el formato correspondiente al proceso de acondicionado.',items:[
      ['Evaluación de corte','Registro de medidas de corte, Brix y resultado.'],
      ['Verificación de balanzas','Registro de verificación con pesa patrón.']]},
    'producto-terminado':{title:'Reportes de producto terminado',description:'Categoría preparada para incorporar los formatos que Calidad defina.',items:[]}
  };
  document.getElementById('open-quality').addEventListener('click',()=>{home.hidden=true;quality.hidden=false;window.scrollTo(0,0)});
  document.getElementById('back-home').addEventListener('click',()=>{quality.hidden=true;home.hidden=false;categories.hidden=false;formats.hidden=true;formView.hidden=true;window.scrollTo(0,0)});
  document.querySelectorAll('[data-category]').forEach(button=>button.addEventListener('click',()=>{
    const c=catalog[button.dataset.category];document.getElementById('category-title').textContent=c.title;
    document.getElementById('category-description').textContent=c.description;list.replaceChildren();
    if(!c.items.length){const p=document.createElement('p');p.textContent='No hay formatos incorporados todavía.';list.append(p)}
    c.items.forEach(([name,desc,action])=>{
      const card=document.createElement('article');card.className='format-card';
      const ico=document.createElement('span');ico.className='format-icon';ico.textContent='▤';
      const info=document.createElement('div');info.className='format-info';
      const title=document.createElement('strong');title.textContent=name;
      const detail=document.createElement('small');detail.textContent=desc;info.append(title,detail);
      const btn=document.createElement('button');btn.type='button';btn.className=action==='reception'?'format-open-button':'format-state';
      btn.textContent=action==='reception'?'Abrir formulario →':'Por implementar';
      if(action==='reception')btn.addEventListener('click',openReception);
      card.append(ico,info,btn);list.append(card);
    });
    categories.hidden=true;formats.hidden=false;formView.hidden=true;window.scrollTo(0,0);
  }));
  document.getElementById('back-categories').addEventListener('click',()=>{formats.hidden=true;categories.hidden=false;formView.hidden=true;window.scrollTo(0,0)});
  function openReception(){formats.hidden=true;formView.hidden=false;setDefaultDateTime();window.scrollTo(0,0)}
  document.getElementById('back-formats').addEventListener('click',()=>{formView.hidden=true;formats.hidden=false;window.scrollTo(0,0)});
  function setDefaultDateTime(){const now=new Date();const local=new Date(now.getTime()-now.getTimezoneOffset()*60000);document.getElementById('fecha-eval').value=local.toISOString().slice(0,10);document.getElementById('hora-eval').value=local.toISOString().slice(11,16)}
  const total=document.getElementById('total-unidades');
  const maturityInputs=[...document.querySelectorAll('.maturity-count')];
  const countInputs=[...document.querySelectorAll('.count-input')];
  function updatePercentages(){
    const denominator=Number(total.value)||0;
    countInputs.forEach(input=>{
      const count=Math.max(0,Number(input.value)||0);
      const output=document.querySelector(`[data-percent="${input.name}"]`);
      output.textContent=denominator?`${(count/denominator*100).toFixed(1)} %`:'—';
      input.setCustomValidity(denominator&&count>denominator?'No puede superar el total de unidades evaluadas.':'');
    });
    const maturitySum=maturityInputs.reduce((sum,input)=>sum+(Number(input.value)||0),0);
    const hint=document.getElementById('maturity-validation');
    if(!denominator){hint.textContent='Ingresa el total y distribuye las unidades por estado.';hint.className='validation-hint'}
    else if(maturitySum===denominator){hint.textContent=`Distribución correcta: ${maturitySum} de ${denominator} unidades (100 %).`;hint.className='validation-hint valid'}
    else{hint.textContent=`La suma de maduración es ${maturitySum}; debe coincidir con ${denominator} unidades.`;hint.className='validation-hint warning'}
  }
  total.addEventListener('input',updatePercentages);countInputs.forEach(input=>input.addEventListener('input',updatePercentages));
  document.getElementById('reception-form').addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget;
    updatePercentages();
    if(!form.reportValidity())return;
    const data=Object.fromEntries(new FormData(form).entries());
    const totalUnits=Number(data.totalUnidades);
    const maturitySum=Number(data.maduracionVerde)+Number(data.maduracionPinto)+Number(data.maduracionMaduro);
    if(maturitySum!==totalUnits){document.getElementById('maturity-validation').scrollIntoView({behavior:'smooth',block:'center'});return}
    const record={id:crypto.randomUUID(),formType:'EVALUACION_RECEPCION_MP',createdAt:new Date().toISOString(),status:'PENDIENTE_SINCRONIZACION',data};
    try{
      await window.SIGDatabase.savePending(record);
      document.getElementById('save-message').textContent='Registro guardado en este dispositivo y pendiente de sincronización. Aún no se ha enviado a Google Sheets.';
      form.reset();setDefaultDateTime();updatePercentages();refreshStatus();
    }catch(error){document.getElementById('save-message').textContent='No se pudo guardar localmente. Verifica que el navegador permita almacenamiento.';console.error(error)}
  });
  const icon=document.getElementById('sync-icon'),label=document.getElementById('sync-label'),button=document.getElementById('sync-status');
  async function refreshStatus(){if(!navigator.onLine){icon.textContent='☁';label.textContent='Sin conexión';return}let n=0;try{n=await window.SIGDatabase.countPending()}catch(_){}icon.textContent=n?'⇧':'✓';label.textContent=n?`${n} pendiente(s)`:'Con conexión'}
  addEventListener('online',refreshStatus);addEventListener('offline',refreshStatus);button.addEventListener('click',refreshStatus);
  window.SIGOffline.registerServiceWorker();refreshStatus();setDefaultDateTime();updatePercentages();
})();