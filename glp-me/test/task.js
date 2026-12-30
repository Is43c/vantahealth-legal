'use strict';
// Regions match the unchanged 598 × 1300 Today screenshot.
function area(x, y) {
  if (x<0 || x>598 || y<0 || y>1300) return 11;
  if (y>=1158 && y<=1258) {
    if (x<15) return 11;
    if (x<142) return 0;
    if (x<266) return 1;
    if (x<395) return 2;
    if (x<492) return 3;
    return 4;
  }
  if (y>=78 && y<160 && x>=395 && x<580) return x>=485 ? 9 : 10;
  if (y>=170 && y<=350) return 5;
  if (y>=365 && y<=628) return 6;
  if (y>=650 && y<=945) return 7;
  if (y>=958 && y<1158) return 8;
  return 11;
}
function setup() {
  const el=id=>document.getElementById(id);
  const choice=el('choice'), phone=el('phone'), reply=el('reply');
  const mail='mailto:glpmeapp@gmail.com?subject=GLP%20Me%20iPhone%20test&body=';
  function show(value, focus) {
    choice.value=value;
    reply.hidden=choice.value==='';
    if (reply.hidden) {
      el('compose').removeAttribute('href');
      el('picked').textContent='';
      return;
    }
    const label=choice.options[choice.selectedIndex].text;
    const answer=choice.value==='12' ? 'I wasn’t sure where to tap.' :
      choice.value==='11' ? 'I looked somewhere else first.' : 'My first choice was “'+label+'”.';
    el('picked').textContent=answer;
    el('compose').href=mail+encodeURIComponent('I tried the sample Today screen. '+answer);
    if (focus) el('picked').focus();
  }
  phone.addEventListener('click',event=>{
    if (!event.detail) { choice.focus(); return; }
    const rect=phone.getBoundingClientRect();
    const x=(event.clientX-rect.left)*598/rect.width;
    const y=(event.clientY-rect.top)*1300/rect.height;
    show(String(area(x,y)),true);
    el('answer').scrollIntoView({block:'center'});
  });
  choice.addEventListener('change',()=>show(choice.value,false));
  el('reset').addEventListener('click',()=>{ show('',false); phone.focus(); });
  show('',false);
  phone.disabled=false;
  el('interactive').hidden=false;
}
if (typeof document!=='undefined') setup();
