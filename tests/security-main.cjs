const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const source=fs.readFileSync(path.join(__dirname,'../electron/main/security.ts'),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const context={exports:{},URL};vm.runInNewContext(code,context);
const {trustedRenderer,validateStore}=context.exports;
test('native operations reject foreign senders, subframes and unexpected URLs',()=>{
  const frame={url:'file:///application/index.html'};
  const sender={mainFrame:frame};
  const win={isDestroyed:()=>false,webContents:sender};
  const event={sender,senderFrame:frame};
  assert.doesNotThrow(()=>trustedRenderer(event,win,frame.url));
  assert.throws(()=>trustedRenderer({...event,sender:{}},win,frame.url),/Untrusted/);
  assert.throws(()=>trustedRenderer({...event,senderFrame:{url:frame.url}},win,frame.url),/Untrusted/);
  assert.throws(()=>trustedRenderer(event,win,'file:///attacker/index.html'),/Untrusted/);
  assert.throws(()=>trustedRenderer(event,null,frame.url),/Untrusted/);
});
test('native persistence accepts a valid legacy state and rejects malformed payloads',()=>{
  const language={id:'javascript',language:'Javascript',defaultCode:'',snippets:[]};
  const valid=JSON.stringify({languages:[language],selectedLanguage:language,selectedSnippet:null,crudMode:'ADD'});
  assert.equal(validateStore(valid),valid);
  for(const invalid of [null,{},'not json','{}','x'.repeat(5*1024*1024+1)])assert.throws(()=>validateStore(invalid));
});
