'use strict';
// Store hundredths in memory and draw only relative changes.
function parseSeries(raw) {
  const tokens = raw.trim().split(/\s+/);
  if (tokens.length > 365) throw Error('Please use 365 entries or fewer.');
  const numbers = tokens.map((token, index) => {
    if (!/^\d{1,4}([.,]\d{1,2})?$/.test(token) || Number(token.replace(',', '.')) <= 0) {
      throw Error('Check entry ' + (index + 1) + '. Use a positive number with up to two decimal places, such as 180.25. Separate entries with spaces or line breaks.');
    }
    return Math.round(Number(token.replace(',', '.')) * 100);
  });
  if (numbers.length < 2) throw Error('Enter at least two weights to see your trend.');
  return numbers.map(value => value - numbers[0]);
}
function changeText(delta, unit) {
  return (delta > 0 ? '+' : delta < 0 ? '−' : '') + Math.abs(delta) / 100 + ' ' + unit;
}
function paint(ctx, series, change, sample, credit) {
  const gradient = ctx.createLinearGradient(0,0,1200,900);
  gradient.addColorStop(0,'#211f46');
  gradient.addColorStop(1,'#3b2679');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,1200,900);
  function label(text,x,y,size,colour,align='left',weight=500) {
    ctx.fillStyle = colour;
    ctx.font = weight + ' ' + size + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = align;
    ctx.fillText(text,x,y,1020);
  }
  const light = '#d2cafc';
  label('WEIGHT TREND',76,93,32,light,'left',650);
  if (sample) label('SAMPLE',1124,93,32,light,'right',650);
  label(change || 'My progress',72,218,94,'#fff','left',650);
  const low = Math.min(...series), high = Math.max(...series);
  const x = i => 80 + 1040 * i / (series.length - 1);
  const y = v => high === low ? 494 : 304 + 380 * (high - v) / (high - low);
  for (let i=0; i<5; i++) {
    ctx.fillStyle='#ffffff24';
    ctx.fillRect(80,303+95*i,1040,2);
  }
  const area = ctx.createLinearGradient(0,300,0,710);
  area.addColorStop(0,'#8bf1df58');
  area.addColorStop(1,'#8bf1df00');
  ctx.beginPath();
  ctx.moveTo(80,710);
  series.forEach((v,i) => ctx.lineTo(x(i),y(v)));
  ctx.lineTo(1120,710);
  ctx.closePath();
  ctx.fillStyle=area;
  ctx.fill();
  ctx.beginPath();
  series.forEach((v,i) => i ? ctx.lineTo(x(i),y(v)) : ctx.moveTo(x(i),y(v)));
  ctx.lineJoin='round';
  ctx.strokeStyle='#95f5df';
  ctx.lineWidth=series.length>75?5:9;
  ctx.stroke();
  series.forEach((v,i) => {
    const end = !i || i===series.length-1;
    if (!end && series.length>30) return;
    ctx.beginPath();
    ctx.arc(x(i),y(v),end?15:9,0,2*Math.PI);
    ctx.fillStyle=end?'#fff':'#302564';
    ctx.fill();
    ctx.lineWidth=5;
    ctx.stroke();
  });
  label('First entry',76,762,36,light);
  label('Latest',1124,762,36,light,'right');
  if (credit) label('Made with GLP Me',600,848,32,'#fff','center',650);
}
function initMaker() {
  const el = id => document.getElementById(id);
  const canvas = el('plot'), ctx = canvas.getContext('2d');
  if (!ctx) return;
  const weights = el('weights'), save = el('save'), send = el('send');
  const sampleSeries = [0,-42,-100,-72,-160,-225,-194,-245,-300];
  let shareFile, revision = 0;
  function update() {
    const current = ++revision;
    shareFile = null;
    send.hidden = true;
    save.disabled = true;
    el('feedback').textContent = '';
    el('error').textContent = '';
    weights.setAttribute('aria-invalid','false');
    el('clear').disabled = !weights.value;
    const sample = !weights.value.trim();
    let series;
    try {
      series = sample ? sampleSeries : parseSeries(weights.value);
    } catch(error) {
      weights.setAttribute('aria-invalid','true');
      el('count').textContent = 'Preview paused';
      el('error').textContent = error.message;
      el('status').textContent = 'Your chart will appear here once the entries are valid.';
      canvas.hidden = true;
      canvas.removeAttribute('aria-label');
      ctx.clearRect(0,0,canvas.width,canvas.height);
      return;
    }
    canvas.hidden = false;
    const delta = series[series.length-1];
    const change = el('amount').checked ? changeText(delta,el('units').value) : '';
    const caption = (sample ? 'Sample chart' : 'Your chart') + ' · ' +
      (change || 'Total change hidden') + ' · No exact weights or dates';
    el('count').textContent = sample ? 'Showing sample data' : series.length + ' entries';
    el('status').textContent = caption;
    canvas.setAttribute('aria-label',caption + '. ' + (delta>0?'Up':delta<0?'Down':'Unchanged') + ' overall.');
    paint(ctx,series,change,sample,el('credit').checked);
    save.disabled = false;
    if (navigator.share && navigator.canShare && canvas.toBlob && typeof File === 'function') {
      canvas.toBlob(blob => {
        if (!blob || revision !== current) return;
        const file = new File([blob],'trend.png',{type:'image/png'});
        if (navigator.canShare({files:[file]})) {
          shareFile = file;
          send.hidden = false;
        }
      },'image/png');
    }
  }
  function clear() {
    weights.value = '';
    el('amount').checked = true;
    el('credit').checked = false;
    update();
  }
  weights.addEventListener('input',update);
  for (const id of ['units','amount','credit']) el(id).addEventListener('change',update);
  el('clear').addEventListener('click',() => { clear(); weights.focus(); });
  window.addEventListener('pagehide',clear);
  window.addEventListener('pageshow',e=>{ if(e.persisted) clear(); });
  save.addEventListener('click',()=>{
    if (save.disabled) return;
    const link=document.createElement('a');
    link.href=canvas.toDataURL('image/png');
    link.download='trend.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
    el('feedback').textContent='Check your downloads. If the image opened instead, press and hold it to save.';
  });
  send.addEventListener('click',async()=>{
    if (!shareFile) return;
    try { await navigator.share({files:[shareFile]}); }
    catch(error) {
      if (error.name!=='AbortError') el('feedback').textContent='Sharing is unavailable. Save the PNG to share it manually.';
    }
  });
  clear();
  el('maker').hidden=false;
}
if (typeof document !== 'undefined') initMaker();
