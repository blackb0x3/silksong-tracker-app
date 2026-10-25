// Original palette experiment; does not import or modify the running application.
import assert from 'node:assert/strict';
const classic = { canvas:'#091a20', surface:'#16292f', raised:'#20343b', inset:'#0d2026', text:'#eee3cc', muted:'#b8c5c5', accent:'#d0a576', border:'#8c7863', focus:'#f6c88d', success:'#b3d39b', danger:'#f0a398', selected:'#65472e', hover:'#29424a' };
const palettes = {
  classic,
  steelAccent: {...classic, accent:'#b9d5e5', border:'#8099a8', focus:'#dfedff', selected:'#314958'},
  steelFull: {...classic, canvas:'#101820', surface:'#1b2835', raised:'#243747', inset:'#14212c', text:'#e7eef4', muted:'#bbcbd8', accent:'#b9d5e5', border:'#8099a8', focus:'#dfedff', selected:'#314958', hover:'#2b4354'},
};
function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b) { const [x,y]=[luminance(a),luminance(b)].sort((a,b)=>b-a); return (x+.05)/(y+.05); }
const round=v=>Math.round(v*100)/100;
const measurements=Object.fromEntries(Object.entries(palettes).map(([name,p])=>{
  const backgrounds=['canvas','surface','raised','inset','selected','hover'];
  const min=token=>Math.min(...backgrounds.map(bg=>contrast(p[token],p[bg])));
  const result={text:round(min('text')),muted:round(min('muted')),accent:round(min('accent')),success:round(min('success')),danger:round(min('danger')),focus:round(min('focus')),panelBorder:round(Math.min(...['canvas','surface','raised'].map(bg=>contrast(p.border,p[bg]))))};
  for(const token of ['text','muted','success',...(name==='classic'?[]:['danger'])])assert.ok(min(token)>=4.5,`${name}.${token}`);
  assert.ok(min('focus')>=3,`${name}.focus`);
  if(name!=='classic')assert.ok(min('accent')>=4.5,`${name}.accent`);
  return [name,result];
}));
console.log(JSON.stringify({method:'WCAG sRGB relative luminance; opaque foreground/background pairs, minimum over six ordinary surfaces',palettes,minimumContrast:measurements},null,2));
