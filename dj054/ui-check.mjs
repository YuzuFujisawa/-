import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
class Element {
  constructor(id='',name='div') {this.id=id;this.name=name;this.children=[];this.parent=null;this.dataset={};this.attr={};this.events={};this.scrollTop=10;this.classList={contains:()=>false};}
  insertBefore(el,before){const i=this.children.indexOf(before);assert.notEqual(i,-1);this.children.splice(i,0,el);el.parent=this}
  append(...items){for(const el of items){if(el.parent){el.parent.children.splice(el.parent.children.indexOf(el),1)}el.parent=this;this.children.push(el)}}
  querySelectorAll(selector){assert.equal(selector,'button');return this.children.filter(el=>el.name==='button')}
  addEventListener(type,fn){this.events[type]=fn}
  setAttribute(key,value){this.attr[key]=String(value)}
  contains(target){return this===target||this.children.some(child=>child.contains(target))}
  closest(selector){return selector==='button'&&this.name==='button'?this:null}
}
const panel=new Element('panel'),tabs=new Element('tabs','nav'),rows=new Element('rows');
const groups=Object.fromEntries(['eyeModes','presets','views','mouthPicks','fitViews','oralSet','banks53'].map(id=>[id,new Element(id)]));
const buttons=Array.from({length:4},()=>new Element('','button'));tabs.append(...buttons);panel.append(tabs,rows,...Object.values(groups));
groups.eyeModes.append(...Array.from({length:3},()=>new Element('','button')));
groups.oralSet.append(...Array.from({length:5},()=>new Element('','button')));
const html=fs.readFileSync(new URL('../V9.1-Preview.html',import.meta.url),'utf8');
const js=fs.readFileSync(new URL('ui-mobile.js',import.meta.url),'utf8');
const model=fs.readFileSync(new URL('app.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('ui-mobile.css',import.meta.url),'utf8');
const payload=html.match(/<script id="studio-wasm" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const builtApp=html.match(/<script id="studio-app" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const previewModel=model.replace("const autosave='dj053:arch:1'","const autosave='mogusha:v9-preview:1'")
 .replace(/localStorage.getItem\(autosave\)(?:\|\|localStorage.getItem\('[^']+'\))+/, 'localStorage.getItem(autosave)');
assert.equal(builtApp.replace('const solidBytes=()=>document.getElementById("studio-wasm").textContent;','const solidBytes="'+payload+'";').replace('atob(solidBytes())','atob(solidBytes)'),previewModel);
assert.ok(html.includes('<script id="studio-ui-script" type="text/plain">'+js+'</script>'));
assert.ok(html.includes(css));
assert.ok(css.includes('#panel[data-preview-expanded="true"] > :not(.panel-switch)'));
const document={getElementById:id=>id==='previewToggle'?panel.children[0].children.find(x=>x.id===id):({panel,tabs,...groups}[id]||null),createElement:name=>new Element('',name)};
let observer;
class MutationObserver{constructor(callback){this.callback=callback;observer=this}observe(){}}
vm.runInNewContext(js,{document,MutationObserver,Set});
const toolbar=panel.children[0],toggle=toolbar.children[1];
assert.equal(toolbar.children[0],tabs);
assert.deepEqual(tabs.children,buttons,'tab order must stay intact');
assert.equal(groups.oralSet.children.length,5,'oral indices must stay intact');
assert.equal(toggle.attr['aria-expanded'],'true');
assert.equal(panel.dataset.previewExpanded,'false');
toggle.events.click();assert.equal(panel.dataset.previewExpanded,'true');
assert.equal(toggle.attr['aria-expanded'],'false');
tabs.events.click({target:buttons[3]});
assert.equal(panel.dataset.previewExpanded,'false');
assert.equal(toggle.attr['aria-expanded'],'true');
assert.equal(panel.scrollTop,0);
buttons[3].classList.contains=()=>true;
observer.callback([{target:buttons[3]}]);
assert.equal(buttons[3].attr['aria-pressed'],'true');
assert.equal(buttons[0].attr['aria-pressed'],'false');
console.log('PASS: UI helper toggle, tab restore, aria state, model payload, and untouched tool order');
