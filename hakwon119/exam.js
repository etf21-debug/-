(function(){
  'use strict';

  /* ══════════════ 0. 기본 도우미 ══════════════ */
  function $(s,r){ return (r||document).querySelector(s); }
  function $$(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"'`]/g,function(m){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;'}[m]; }); }
  function cleanText(s, max){ return String(s==null?'':s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').slice(0, max||200); }
  function fmtBytes(b){ b=+b||0; if(b>=1073741824) return (b/1073741824).toFixed(2)+'GB'; if(b>=1048576) return (b/1048576).toFixed(1)+'MB'; if(b>=1024) return Math.round(b/1024)+'KB'; return b+'B'; }
  function readBlobBuffer(blob){ return new Promise(function(res, rej){ try{ var fr=new FileReader(); fr.onload=function(){ res(fr.result); }; fr.onerror=function(){ rej(fr.error || new Error('read')); }; fr.readAsArrayBuffer(blob); }catch(e){ rej(e); } }); }
  /* 매직 바이트(파일 헤더) 검사 — 확장자·MIME을 위장한 실행파일·스크립트 차단 */
  function detectMagic(b){
    if(!b || b.length<4) return '';
    if(b.length>=5 && b[0]===0x25 && b[1]===0x50 && b[2]===0x44 && b[3]===0x46 && b[4]===0x2D) return 'pdf';
    if(b[0]===0xFF && b[1]===0xD8 && b[2]===0xFF) return 'jpg';
    if(b.length>=8 && b[0]===0x89 && b[1]===0x50 && b[2]===0x4E && b[3]===0x47 && b[4]===0x0D && b[5]===0x0A && b[6]===0x1A && b[7]===0x0A) return 'png';
    if(b.length>=12 && b[0]===0x52 && b[1]===0x49 && b[2]===0x46 && b[3]===0x46 && b[8]===0x57 && b[9]===0x45 && b[10]===0x42 && b[11]===0x50) return 'webp';
    return '';
  }
  function uid(p){ return p + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
  function pad2(n){ return (n<10?'0':'')+n; }
  function fmtDate(iso){
    try{ var d=new Date(iso); if(isNaN(d.getTime())) return ''; return (d.getMonth()+1)+'.'+pad2(d.getDate())+' '+pad2(d.getHours())+':'+pad2(d.getMinutes()); }catch(e){ return ''; }
  }
  function dateStamp(){ var d=new Date(); return ''+d.getFullYear()+pad2(d.getMonth()+1)+pad2(d.getDate())+'_'+pad2(d.getHours())+pad2(d.getMinutes()); }
  function fmt(sec){ sec=Math.max(0,Math.round(sec||0)); var m=Math.floor(sec/60), s=sec%60; return pad2(m)+':'+pad2(s); }
  function clampInt(v,min,max){ v=Math.round(+v||0); if(!isFinite(v)) v=min; if(v<min) v=min; if(v>max) v=max; return v; }
  function circle(v){ return ['','①','②','③','④','⑤'][+v] || String(v==null?'—':v); }

  /* ── 여수시 전체 학교 96곳 (2026 교육부 나이스 NEIS 학교기본정보 기준 · 분교장 포함) ──
     초등학교 55 · 중학교 25 · 고등학교 15 · 특수학교 1 = 96곳 (중복·오타 0) */
  var YEOSU_SCHOOLS={
    elem:['거문초등학교','경호초등학교','관기초등학교','나진초등학교','도원초등학교','돌산초등학교','돌산초등학교두라분교장','돌산초등학교월호분교장','동백초등학교','무선초등학교','백초초등학교','봉덕초등학교','상암초등학교','상암초등학교묘도분교장','성산초등학교','소라초등학교','소라초등학교사곡분교장','소라초등학교소라남분교장','소호초등학교','시전초등학교','신기초등학교','신풍초등학교','쌍봉초등학교','안심초등학교','안일초등학교','안일초등학교백야분교장','여남초등학교','여도초등학교','여수구봉초등학교','여수남산초등학교','여수남초등학교','여수동초등학교','여수문수초등학교','여수미평초등학교','여수봉산초등학교','여수부영초등학교','여수북초등학교','여수서초등학교','여수송현초등학교','여수신월초등학교','여수양지초등학교','여수여문초등학교','여수종고초등학교','여수좌수영초등학교','여수중앙초등학교','여수진남초등학교','여수한려초등학교','여천초등학교','예울초등학교','웅천초등학교','율촌초등학교','율촌초등학교상봉분교장','죽림초등학교','화양초등학교','화정초등학교'],
    mid:['거문중학교','돌산중앙중학교','돌산중학교','무선중학교','안산중학교','여남중학교','여도중학교','여선중학교','여수개도중학교','여수구봉중학교','여수문수중학교','여수삼일중학교','여수아리울중학교','여수웅천중학교','여수종고중학교','여수중앙중학교','여수중학교','여수진남중학교','여수진성중학교','여양중학교','여천중학교','율촌중학교','충덕중학교','화양중학교','화양중학교화양남분교장'],
    high:['부영여자고등학교','여남고등학교','여수고등학교','여수공업고등학교','여수석유화학고등학교','여수여자고등학교','여수정보과학고등학교','여수중앙여자고등학교','여수충무고등학교','여수해양과학고등학교','여수화양고등학교','여양고등학교','여천고등학교','진성여자고등학교','한영고등학교'],
    spec:['여수여명학교']
  };
  var SCHOOL_TYPE_META=[
    { key:'all', short:'전체', full:'전체', group:'전체' },
    { key:'elem', short:'초등', full:'초등학교', group:'초등학교' },
    { key:'mid', short:'중등', full:'중학교', group:'중학교' },
    { key:'high', short:'고등', full:'고등학교', group:'고등학교' },
    { key:'spec', short:'특수', full:'특수학교', group:'특수학교' }
  ];
  var SCHOOL_TYPE_KEYS=['elem','mid','high','spec'];
  var GRADE_GROUPS=[
    { key:'elem', label:'초등학교', list:['초1','초2','초3','초4','초5','초6'] },
    { key:'mid', label:'중학교', list:['중1','중2','중3'] },
    { key:'high', label:'고등학교', list:['고1','고2','고3'] }
  ];
  var GRADES=['초1','초2','초3','초4','초5','초6','중1','중2','중3','고1','고2','고3','기타'];
  function schoolTypeCount(k){ return (YEOSU_SCHOOLS[k]||[]).length; }
  function schoolTypeTotal(){ var n=0; SCHOOL_TYPE_KEYS.forEach(function(k){ n+=schoolTypeCount(k); }); return n; }
  function schoolTypeMeta(k){ for(var i=0;i<SCHOOL_TYPE_META.length;i++) if(SCHOOL_TYPE_META[i].key===k) return SCHOOL_TYPE_META[i]; return null; }
  function schoolTypeOf(name){
    var n=String(name||'');
    if(n.indexOf('초등학교')>=0) return 'elem';
    if(n.indexOf('중학교')>=0) return 'mid';
    if(n.indexOf('고등학교')>=0) return 'high';
    if(n.indexOf('여명학교')>=0) return 'spec';
    return '';
  }
  function defaultGradeFor(schoolName){
    var t=schoolTypeOf(schoolName);
    return t==='elem'? '초1' : (t==='mid'? '중1' : (t==='high'? '고1' : (t==='spec'? '기타' : '고2')));
  }
  function gradeOpts(schoolName, sel){
    var t=schoolTypeOf(schoolName);
    var order = t==='high'? ['high','mid','elem'] : (t==='mid'? ['mid','elem','high'] : ['elem','mid','high']);
    var h='', found=false;
    order.forEach(function(k){
      var g=null; for(var i=0;i<GRADE_GROUPS.length;i++) if(GRADE_GROUPS[i].key===k) g=GRADE_GROUPS[i];
      if(!g) return;
      h+='<optgroup label="'+esc(g.label)+'">'+g.list.map(function(x){ var on=(x===sel); if(on) found=true; return '<option value="'+esc(x)+'"'+(on?' selected':'')+'>'+esc(x)+'</option>'; }).join('')+'</optgroup>';
    });
    var extra=(sel && !found && GRADES.indexOf(sel)<0)? sel : '';
    h+='<optgroup label="기타">';
    if(extra) h+='<option value="'+esc(extra)+'" selected>'+esc(extra)+'</option>';
    h+='<option value="기타"'+(sel==='기타'?' selected':'')+'>기타 (특수·자유 입력)</option></optgroup>';
    return h;
  }
  var TERMS=['1학기 중간','1학기 기말','2학기 중간','2학기 기말','기타'];
  var SUBJECTS=['수학','영어','국어','과학','사회','한국사','기타'];
  var REASONS=['계산 실수','개념 부족','시간 부족','선지 함정','기타'];
  var COMMON_UNITS=['다항식','방정식과 부등식','도형의 방정식','집합과 명제','함수와 그래프','경우의 수','지수함수와 로그함수','삼각함수','수열','미분','도함수의 활용','적분','확률','통계','기하','듣기','어휘','문법','독해','서술형','문학','독서','화법과 작문','언어와 매체','물리','화학','생명과학','지구과학','사회문화','생활과 윤리','한국지리','세계사','경제','기타'];

  function opts(list, sel){ return list.map(function(x){ return '<option value="'+esc(x)+'"'+(x===sel?' selected':'')+'>'+esc(x)+'</option>'; }).join(''); }
  function reasonOpts(sel){ return REASONS.map(function(x){ return '<option value="'+esc(x)+'"'+(x===sel?' selected':'')+'>'+esc(x)+'</option>'; }).join(''); }
  function reasonKey(r){ return r==='계산 실수'?'calc': r==='개념 부족'?'concept': r==='시간 부족'?'time': r==='선지 함정'?'trap':'etc'; }

  /* ══════════════ 1. 토스트 · 확인창 ══════════════ */
  var toastTimer=null;
  function toast(msg){
    var t=$('#toast'); if(!t) return;
    t.textContent=msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer=setTimeout(function(){ t.classList.remove('show'); }, 2800);
  }
  var cfmResolve=null;
  function confirmBox(msg, okText){
    return new Promise(function(res){
      cfmResolve=res;
      $('#cfmMsg').textContent=msg;
      $('#cfmYes').textContent=okText||'삭제';
      $('#cfmOv').hidden=false;
      try{ $('#cfmYes').focus(); }catch(e){}
    });
  }
  function closeCfm(ok){
    $('#cfmOv').hidden=true;
    if(cfmResolve){ var r=cfmResolve; cfmResolve=null; r(!!ok); }
  }
  $('#cfmYes').addEventListener('click', function(){ closeCfm(true); });
  $('#cfmNo').addEventListener('click', function(){ closeCfm(false); });
  $('#cfmOv').addEventListener('click', function(e){ if(e.target===$('#cfmOv')) closeCfm(false); });

  /* ══════════════ 2. 로컬 저장소 + 🔐 AES-256-GCM 암호화 금고 (100% 내 브라우저) ══════════════ */
  var LS_KEY='hk365_exam_v1';
  var SEC_KEY='hk365_exam_sec';
  var LOCK_KEY='hk365_exam_lock';
  var state = blankState();
  var storageOk = true;

  function blankState(){ return { v:2, schools:[], notes:[], exams:[], settings:{}, vaultFiles:[] }; }
  function normalizeState(o){
    var s=blankState();
    if(!o || typeof o!=='object') return s;
    s.schools = Array.isArray(o.schools)? o.schools.filter(function(x){return x && typeof x==='object';}) : [];
    s.schools.forEach(function(sc){
      if(!sc.id) sc.id=uid('s_');
      sc.id=cleanText(sc.id,60); sc.name=cleanText(sc.name||'학교',40)||'학교';
      if(!Array.isArray(sc.folders)) sc.folders=[];
      sc.folders=sc.folders.filter(function(f){return f && typeof f==='object';});
      sc.folders.forEach(function(f){
        if(!f.id) f.id=uid('f_');
        f.id=cleanText(f.id,60); f.grade=cleanText(f.grade,10); f.term=cleanText(f.term,20); f.subject=cleanText(f.subject,20); f.label=cleanText(f.label,24);
      });
    });
    s.notes = Array.isArray(o.notes)? o.notes.filter(function(x){return x && typeof x==='object';}) : [];
    s.notes.forEach(function(n){
      if(!n.id) n.id=uid('n_');
      n.id=cleanText(n.id,60);
      ['schoolId','schoolName','folderId','folderLabel','grade','term','subject','title','reason','source','examId'].forEach(function(k){ if(n[k]!=null) n[k]=cleanText(n[k], k==='title'?60:40); });
      n.unit=cleanText(n.unit||'미분류',40)||'미분류'; n.memo=cleanText(n.memo,300);
      n.qno=(n.qno!=null && isFinite(+n.qno))? +n.qno : null; n.reviewDone=!!n.reviewDone;
    });
    s.exams = Array.isArray(o.exams)? o.exams.filter(function(x){return x && typeof x==='object';}) : [];
    s.exams.forEach(function(ex){
      if(!ex.id) ex.id=uid('e_');
      ex.id=cleanText(ex.id,60);
      ['schoolId','schoolName','folderId','folderLabel','grade','term','subject','title'].forEach(function(k){ if(ex[k]!=null) ex[k]=cleanText(ex[k], k==='title'?60:40); });
    });
    s.vaultFiles = Array.isArray(o.vaultFiles)? o.vaultFiles.filter(function(x){return x && typeof x==='object' && x.id;}) : [];
    s.vaultFiles.forEach(function(vf){ vf.id=cleanText(vf.id,60); vf.name=cleanText(vf.name,80); vf.type=(vf.type==='pdf'?'pdf':'image'); vf.size=(isFinite(+vf.size)? +vf.size:0); });
    s.settings = (o.settings && typeof o.settings==='object')? o.settings : {};
    return s;
  }
  function loadLegacyState(){
    try{
      var raw=localStorage.getItem(LS_KEY);
      if(raw){ return normalizeState(JSON.parse(raw)); }
    }catch(e){ storageOk=false; }
    return blankState();
  }

  /* ── 🔐 보안 설정(비밀 아님) · 오입력 잠금 메타 ── */
  function defaultSec(){ return { autoLockMin:5, lockOnHide:true, watermark:true, suppressCopy:true, suppressPrint:true, lastLockAt:'' }; }
  function loadSec(){
    try{
      var o=JSON.parse(localStorage.getItem(SEC_KEY)||'null'); var d=defaultSec();
      if(o && typeof o==='object'){ for(var k in d){ if(o[k]!==undefined) d[k]=o[k]; } }
      d.autoLockMin=clampInt(d.autoLockMin||5,1,60);
      return d;
    }catch(e){ return defaultSec(); }
  }
  var sec = loadSec();
  function saveSec(){ try{ localStorage.setItem(SEC_KEY, JSON.stringify(sec)); }catch(e){} }
  var lockMeta = (function(){ try{ var o=JSON.parse(localStorage.getItem(LOCK_KEY)||'null'); if(o && typeof o==='object') return { fails: Math.max(0,+o.fails||0), until: Math.max(0,+o.until||0) }; }catch(e){} return { fails:0, until:0 }; })();
  function saveLockMeta(){ try{ localStorage.setItem(LOCK_KEY, JSON.stringify({ fails:lockMeta.fails, until:lockMeta.until })); }catch(e){} }
  function backoffMs(fails){ var lvl=Math.floor(fails/5)-1; var arr=[30000,120000,600000]; return arr[Math.max(0, Math.min(arr.length-1, lvl))]; }

  var VAULT = { db:'hk365_exam_vault', ver:1, metaStore:'meta', fileStore:'files', metaKey:'vault', KDF_ITER:210000, SALT_LEN:16, IV_LEN:12, AAD_STATE:'hk365-exam-vault:v2', AAD_FILE:'hk365-exam-file:v2', MAX_FILE:10*1024*1024, MAX_TOTAL:60*1024*1024, MAX_PAPER:25*1024*1024, MAX_IMPORT:3*1024*1024 };
  var cryptoOk = !!(window.crypto && window.crypto.subtle && window.crypto.getRandomValues);
  var vault = { exists:false, locked:false, key:null, rec:null, kdfMeta:null, updatedAt:'' };
  var vaultUi = { mode:'idle' };
  var vaultSaveChain = Promise.resolve();
  var vaultDirty = false;
  var legacyLeftover = false;
  var lockEpoch = 0;
  var lastActivity = Date.now();
  var pickerGuardUntil = 0;
  var lockTickTimer = null;

  function te(s){ return new TextEncoder().encode(String(s)); }
  function td(u8){ return new TextDecoder().decode(u8); }
  function b64FromBytes(u8){ u8=new Uint8Array(u8); var s='', CH=0x8000; for(var i=0;i<u8.length;i+=CH){ s+=String.fromCharCode.apply(null, u8.subarray(i, Math.min(u8.length, i+CH))); } return btoa(s); }
  function bytesFromB64(b64){ var bin=atob(String(b64||'')), u8=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) u8[i]=bin.charCodeAt(i); return u8; }
  function randBytes(n){ var u=new Uint8Array(n); crypto.getRandomValues(u); return u; }
  function deriveVaultKey(pass, saltBytes, iterations){
    return crypto.subtle.importKey('raw', te(String(pass).normalize('NFKC')), 'PBKDF2', false, ['deriveKey']).then(function(base){
      return crypto.subtle.deriveKey({ name:'PBKDF2', salt:saltBytes, iterations:iterations, hash:'SHA-256' }, base, { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
    });
  }
  function aesGcmEncrypt(key, bytes, aadStr){
    var iv=randBytes(VAULT.IV_LEN);
    return crypto.subtle.encrypt({ name:'AES-GCM', iv:iv, additionalData:te(aadStr), tagLength:128 }, key, bytes).then(function(buf){ return { iv:iv, ct:new Uint8Array(buf) }; });
  }
  function aesGcmDecrypt(key, ivBytes, ctBytes, aadStr){
    return crypto.subtle.decrypt({ name:'AES-GCM', iv:ivBytes, additionalData:te(aadStr), tagLength:128 }, key, ctBytes).then(function(buf){ return new Uint8Array(buf); });
  }

  /* ── IndexedDB (암호문 금고 저장소) ── */
  function idbOpen(){
    return new Promise(function(res, rej){
      if(!window.indexedDB) return rej(new Error('no-idb'));
      var r; try{ r=indexedDB.open(VAULT.db, VAULT.ver); }catch(e){ return rej(e); }
      r.onupgradeneeded=function(){ var db=r.result;
        if(!db.objectStoreNames.contains(VAULT.metaStore)) db.createObjectStore(VAULT.metaStore, { keyPath:'k' });
        if(!db.objectStoreNames.contains(VAULT.fileStore)) db.createObjectStore(VAULT.fileStore, { keyPath:'id' });
      };
      r.onsuccess=function(){ res(r.result); };
      r.onerror=function(){ rej(r.error || new Error('idb-open')); };
      r.onblocked=function(){ rej(new Error('idb-blocked')); };
    });
  }
  function idbDo(store, mode, fn){
    return idbOpen().then(function(db){
      return new Promise(function(res, rej){
        var out;
        var tx=db.transaction(store, mode);
        var rq=fn(tx.objectStore(store));
        if(rq){ rq.onsuccess=function(){ out=rq.result; }; }
        tx.oncomplete=function(){ try{ db.close(); }catch(e){} res(out); };
        tx.onerror=function(){ try{ db.close(); }catch(e){} rej(tx.error || new Error('idb-tx')); };
        tx.onabort=function(){ try{ db.close(); }catch(e){} rej(tx.error || new Error('idb-abort')); };
      });
    });
  }
  function idbGet(store,key){ return idbDo(store,'readonly', function(st){ return st.get(key); }); }
  function idbPut(store,val){ return idbDo(store,'readwrite', function(st){ return st.put(val); }); }
  function idbDel(store,key){ return idbDo(store,'readwrite', function(st){ return st.delete(key); }); }
  function idbAll(store){ return idbDo(store,'readonly', function(st){ return st.getAll(); }); }
  function idbDeleteDb(){ return new Promise(function(res){ try{ var r=indexedDB.deleteDatabase(VAULT.db); r.onsuccess=function(){ res(); }; r.onerror=function(){ res(); }; r.onblocked=function(){ res(); }; }catch(e){ res(); } }); }

  /* ── 저장: 금고가 있으면 오직 암호문으로만 (평문 저장 절대 금지) ── */
  function saveState(){
    if(vault.exists){
      if(vault.key && !vault.locked) queueVaultSave();
      return;
    }
    try{ localStorage.setItem(LS_KEY, JSON.stringify(state)); }
    catch(e){
      if(storageOk){ storageOk=false; toast('⚠️ 이 브라우저에서는 자동 저장이 막혀 있어요. [오답노트] 탭에서 JSON 백업을 받아 두세요.'); }
    }
  }
  function queueVaultSave(){
    if(!vault.exists || !vault.key || vault.locked) return Promise.resolve();
    vaultDirty = true;
    vaultSaveChain = vaultSaveChain.then(function(){
      if(!vaultDirty || !vault.key || vault.locked) return;
      vaultDirty = false;
      return writeVaultNow().catch(function(){
        vaultDirty = true;
        toast('⚠️ 암호화 저장에 실패했어요 — 저장 공간을 확인하세요');
      });
    });
    return vaultSaveChain;
  }
  function writeVaultNow(){
    var key = vault.key; if(!key) return Promise.resolve();
    var snapshot = JSON.stringify(state);
    return aesGcmEncrypt(key, te(snapshot), VAULT.AAD_STATE).then(function(enc){
      if(!vault.exists || vault.key!==key) return;
      var rec = { k:VAULT.metaKey, v:2, kdf:{ name:'PBKDF2', hash:'SHA-256', iterations:vault.kdfMeta.iterations, salt:vault.kdfMeta.salt }, iv:b64FromBytes(enc.iv), ct:b64FromBytes(enc.ct), updatedAt:new Date().toISOString() };
      return idbPut(VAULT.metaStore, rec).then(function(){
        vault.rec = rec; vault.updatedAt = rec.updatedAt;
        renderSecPanel();
      });
    });
  }
  function flushVault(){
    if(!vault.exists || !vault.key || vault.locked) return Promise.resolve();
    vaultDirty = true;
    return queueVaultSave();
  }

  function initVault(){
    return idbGet(VAULT.metaStore, VAULT.metaKey).then(function(rec){
      if(rec && rec.kdf && rec.ct){
        vault.exists = true; vault.locked = true; vault.rec = rec; vault.updatedAt = rec.updatedAt || '';
        vault.kdfMeta = { iterations: Math.max(150000, +rec.kdf.iterations||VAULT.KDF_ITER), salt: rec.kdf.salt };
        sec.lastLockAt = new Date().toISOString(); saveSec();   /* 페이지를 열면 잠금 상태로 시작 → 마지막 잠금 시각 기록 */
        try{ legacyLeftover = !!localStorage.getItem(LS_KEY); }catch(e){}
      }else{
        vault.exists = false; vault.locked = false;
        state = loadLegacyState();
      }
    }).catch(function(){
      vault.exists = false; vault.locked = false;
      state = loadLegacyState();
    });
  }

  function tryUnlock(pass){
    if(!vault.exists || !vault.rec) return Promise.resolve({ ok:false });
    var rec = vault.rec;
    var iter = Math.max(150000, +rec.kdf.iterations || VAULT.KDF_ITER);
    var salt = bytesFromB64(rec.kdf.salt);
    var iv = bytesFromB64(rec.iv), ct = bytesFromB64(rec.ct);
    return deriveVaultKey(pass, salt, iter).then(function(key){
      return aesGcmDecrypt(key, iv, ct, VAULT.AAD_STATE).then(function(pt){
        var obj = null;
        try{ obj = JSON.parse(td(pt)); }catch(e){ obj = null; }
        try{ pt.fill(0); }catch(e){}
        if(!obj) return { ok:false };
        vault.key = key; vault.locked = false; lockEpoch++;
        state = normalizeState(obj);
        lockMeta.fails = 0; lockMeta.until = 0; saveLockMeta();
        if(legacyLeftover){ try{ localStorage.removeItem(LS_KEY); legacyLeftover=false; }catch(e){} }
        return { ok:true };
      }).catch(function(){ return { ok:false }; });
    }).catch(function(){ return { ok:false }; });
  }

  function createVault(pass){
    if(!cryptoOk) return Promise.resolve(false);
    var salt = randBytes(VAULT.SALT_LEN);
    var iter = VAULT.KDF_ITER;
    state = normalizeState(state);
    return deriveVaultKey(pass, salt, iter).then(function(key){
      return aesGcmEncrypt(key, te(JSON.stringify(state)), VAULT.AAD_STATE).then(function(enc){
        var kdfMeta = { iterations: iter, salt: b64FromBytes(salt) };
        var rec = { k:VAULT.metaKey, v:2, kdf:{ name:'PBKDF2', hash:'SHA-256', iterations:iter, salt:kdfMeta.salt }, iv:b64FromBytes(enc.iv), ct:b64FromBytes(enc.ct), updatedAt:new Date().toISOString() };
        return idbPut(VAULT.metaStore, rec).then(function(){
          vault.exists = true; vault.locked = false; vault.key = key; vault.rec = rec; vault.kdfMeta = kdfMeta; vault.updatedAt = rec.updatedAt;
          legacyLeftover = false;
          try{ localStorage.removeItem(LS_KEY); }catch(e){}
          return true;
        });
      });
    }).catch(function(){ return false; });
  }

  async function changePassphrase(oldPass, newPass){
    if(!vault.exists || !vault.key) return { ok:false, msg:'잠금 해제 상태에서만 바꿀 수 있습니다' };
    var oldKey = vault.key;
    var oldRec = vault.rec;
    var probe;
    try{
      var chkKey = await deriveVaultKey(oldPass, bytesFromB64(oldRec.kdf.salt), oldRec.kdf.iterations);
      probe = await aesGcmDecrypt(chkKey, bytesFromB64(oldRec.iv), bytesFromB64(oldRec.ct), VAULT.AAD_STATE);
    }catch(e){ return { ok:false, msg:'현재 비밀번호가 올바르지 않습니다' }; }
    try{ probe.fill(0); }catch(e){}
    var salt = randBytes(VAULT.SALT_LEN);
    var newKey = await deriveVaultKey(newPass, salt, VAULT.KDF_ITER);
    var files = [];
    try{ files = await idbAll(VAULT.fileStore) || []; }catch(e){ files = []; }
    for(var i=0;i<files.length;i++){
      var f = files[i];
      try{
        var pt = await aesGcmDecrypt(oldKey, bytesFromB64(f.iv), new Uint8Array(f.ct), VAULT.AAD_FILE);
        var enc = await aesGcmEncrypt(newKey, pt, VAULT.AAD_FILE);
        try{ pt.fill(0); }catch(e){}
        f.iv = b64FromBytes(enc.iv); f.ct = enc.ct.buffer;
        await idbPut(VAULT.fileStore, f);
      }catch(e){ /* 손상된 파일은 건너뜀 */ }
    }
    var encState = await aesGcmEncrypt(newKey, te(JSON.stringify(state)), VAULT.AAD_STATE);
    var rec = { k:VAULT.metaKey, v:2, kdf:{ name:'PBKDF2', hash:'SHA-256', iterations:VAULT.KDF_ITER, salt:b64FromBytes(salt) }, iv:b64FromBytes(encState.iv), ct:b64FromBytes(encState.ct), updatedAt:new Date().toISOString() };
    await idbPut(VAULT.metaStore, rec);
    vault.key = newKey; vault.rec = rec; vault.kdfMeta = { iterations: VAULT.KDF_ITER, salt: rec.kdf.salt }; vault.updatedAt = rec.updatedAt;
    return { ok:true };
  }

  /* ── 잠금: 메모리 키 소거 → 평문 state 폐기 → DOM 비움 → 잠금 오버레이 ── */
  async function lockApp(reason){
    if(!vault.exists || vault.locked) return;
    var myEpoch = ++lockEpoch;
    showLockOverlay(reason||'manual');
    try{ await flushVault(); }catch(e){}
    if(myEpoch !== lockEpoch) return;
    vault.key = null; vault.locked = true;
    sec.lastLockAt = new Date().toISOString(); saveSec();
    wipeSensitiveMemory();
    clearSensitiveDom();
    renderSecPanel();
  }

  function wipeSensitiveMemory(){
    try{ viewer.files.forEach(function(x){ try{ URL.revokeObjectURL(x.url); }catch(e){} }); }catch(e){}
    if(typeof viewer==='object' && viewer){ viewer.files=[]; viewer.active=-1; viewer.page=1; viewer.zoom=100; viewer.rotate=0; }
    try{ omr.answers={}; omr.key={}; omr.subjWritten={}; omr.subjMarks={}; omr.graded=null; omr.lastAutoTitle=''; }catch(e){}
    try{ savedWrong={}; wrongDraft={}; }catch(e){}
    try{ ui.editSchool=null; ui.editFolder=null; ui.addFolderFor=null; }catch(e){}
    try{ if(timer.iv){ clearInterval(timer.iv); timer.iv=null; } timer.running=false; timer.done=false; timer.remaining=timer.total; }catch(e){}
    state = blankState();
  }

  function clearSensitiveDom(){
    ['#schoolList','#noteList','#historyList','#resultBox','#weakBox','#reasonBox','#omrGrid','#keyGrid','#fileChips','#vaultFileChips','#secStatus'].forEach(function(sel){ var el=$(sel); if(el) el.innerHTML=''; });
    ['#fileChips','#vaultFileChips','#vaultFilesHead'].forEach(function(sel){ var el=$(sel); if(el) el.hidden=true; });
    var rs=$('#resultSec'); if(rs) rs.hidden=true;
    ['#schoolEmpty','#noteEmpty','#historyEmpty'].forEach(function(sel){ var el=$(sel); if(el) el.hidden=false; });
    var st=$('#vwStage'); if(st) st.innerHTML='<div class="vw-empty" id="vwEmpty">🔒 잠금 상태 — 잠금을 해제하면 다시 표시됩니다.</div>';
    ['#hsSchool','#hsNote','#hsExam'].forEach(function(s){ var e=$(s); if(e) e.textContent='0'; });
    var c=$('#tabNoteCnt'); if(c) c.hidden=true;
    ['#schoolCount','#noteCount','#histCount','#vwMeta','#vwPage','#vwZoom'].forEach(function(s){ var e=$(s); if(e) e.textContent=''; });
    var nc=$('#noteCount'); if(nc) nc.textContent='';
    try{ syncSelects(); }catch(e){}
  }

  function cspConnectBlocked(){
    try{ var m=document.querySelector('meta[http-equiv="Content-Security-Policy"]'); return !!(m && /connect-src\s+'none'/.test(m.getAttribute('content')||'')); }catch(e){ return false; }
  }
  var secStorageTxt = '—';
  function refreshStorageEstimate(){
    try{
      if(navigator.storage && navigator.storage.estimate){
        navigator.storage.estimate().then(function(est){
          secStorageTxt = fmtBytes(est.usage||0) + ' / ' + fmtBytes(est.quota||0);
          var el=$('#s2Storage'); if(el) el.textContent = secStorageTxt;
        }).catch(function(){});
      } else { secStorageTxt='지원 안 함'; }
    }catch(e){}
  }


  /* ══════════════ 3. 데이터 조작 (학교 · 폴더) ══════════════ */
  var ui={ editSchool:null, editFolder:null, addFolderFor:null };

  function schoolById(id){ for(var i=0;i<state.schools.length;i++) if(state.schools[i].id===id) return state.schools[i]; return null; }
  function folderLabel(f){ if(!f) return ''; return [f.grade,f.term,f.subject].filter(Boolean).join(' ') + (f.label? ' · '+f.label : ''); }
  function normName(s){ return String(s||'').replace(/\s+/g,' ').trim(); }

  function addSchool(name){
    name=normName(name);
    if(!name){ toast('학교명을 입력하세요'); return null; }
    if(name.length>40) name=name.slice(0,40);
    var key=name.replace(/\s+/g,'').toLowerCase();
    if(state.schools.some(function(s){ return s.name.replace(/\s+/g,'').toLowerCase()===key; })){ toast('이미 등록된 학교예요: '+name); return null; }
    var sc={ id:uid('s_'), name:name, createdAt:new Date().toISOString(), folders:[] };
    state.schools.push(sc); saveState();
    return sc;
  }
  function addFolderTo(sc, grade, term, subject, label){
    grade=grade||'고2'; term=term||'1학기 기말'; subject=subject||'수학'; label=normName(label).slice(0,24);
    if(sc.folders.some(function(f){ return f.grade===grade && f.term===term && f.subject===subject && (f.label||'')===label; })){ toast('같은 폴더가 이미 있어요'); return null; }
    var f={ id:uid('f_'), grade:grade, term:term, subject:subject, label:label, createdAt:new Date().toISOString() };
    sc.folders.push(f); saveState();
    return f;
  }

  /* ══════════════ 3-B. 여수시 학교 빠른 선택 (검색·구분 탭·드롭다운·퀵칩) ══════════════ */
  var schoolPick={ type:'all', q:'' };
  function filteredYeosuSchools(){
    var q=normName(schoolPick.q).replace(/\s+/g,'').toLowerCase();
    var types = schoolPick.type==='all'? SCHOOL_TYPE_KEYS : [schoolPick.type];
    var out=[];
    types.forEach(function(k){ (YEOSU_SCHOOLS[k]||[]).forEach(function(nm){ if(!q || nm.replace(/\s+/g,'').toLowerCase().indexOf(q)>=0) out.push({ name:nm, type:k }); }); });
    return out;
  }
  function renderSchoolPicker(){
    var sel=$('#schoolPick'), box=$('#schoolQuick'), cnt=$('#schoolPickCount');
    var list=filteredYeosuSchools();
    var total=schoolTypeTotal();
    var tabs=$$('#schoolTypeTabs [data-stype]');
    tabs.forEach(function(b){
      var k=b.getAttribute('data-stype');
      var n=(k==='all')? total : schoolTypeCount(k);
      var bEl=b.querySelector('b'); if(bEl) bEl.textContent=String(n);
      var on=(k===schoolPick.type);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on?'true':'false');
    });
    if(sel){
      var cur=sel.value;
      var h='<option value="">여수시 학교 선택 — '+list.length+'곳</option>';
      if(schoolPick.type==='all'){
        SCHOOL_TYPE_KEYS.forEach(function(k){
          var meta=schoolTypeMeta(k);
          var arr=list.filter(function(x){ return x.type===k; });
          if(!arr.length) return;
          h+='<optgroup label="'+esc(meta.full)+' '+arr.length+'곳">'+arr.map(function(x){ return '<option value="'+esc(x.name)+'">'+esc(x.name)+'</option>'; }).join('')+'</optgroup>';
        });
      }else{
        list.forEach(function(x){ h+='<option value="'+esc(x.name)+'">'+esc(x.name)+'</option>'; });
      }
      sel.innerHTML=h;
      var keep=false; for(var i=0;i<sel.options.length;i++) if(sel.options[i].value===cur){ keep=true; break; }
      sel.value = keep? cur : '';
    }
    if(box){
      if(!list.length) box.innerHTML='<span class="qc-lab">검색 결과가 없어요 — 위 “학교명” 칸에 직접 입력해 추가하세요.</span>';
      else box.innerHTML=list.map(function(x){ return '<button type="button" class="qchip" data-name="'+esc(x.name)+'" data-type="'+esc(x.type)+'">'+esc(x.name)+'</button>'; }).join('');
    }
    if(cnt){
      var meta2=schoolTypeMeta(schoolPick.type);
      cnt.textContent='표시 '+(schoolPick.type==='all'? '전체 ' : (meta2? meta2.short+' ' : ''))+list.length+' / '+total+'곳'+(schoolPick.q? ' · “'+schoolPick.q+'” 검색' : '');
    }
  }
  function quickAddSchool(name){
    name=normName(name); if(!name) return;
    var key=name.replace(/\s+/g,'').toLowerCase();
    var ex=null; state.schools.forEach(function(s){ if(s.name.replace(/\s+/g,'').toLowerCase()===key) ex=s; });
    if(ex){ ui.addFolderFor=ex.id; ui.editSchool=null; refreshAll(); toast('이미 등록된 학교예요 — “'+ex.name+'” 폴더를 열었어요'); return; }
    var sc=addSchool(name);
    if(sc){ ui.addFolderFor=sc.id; refreshAll(); toast('“'+sc.name+'” 학교를 추가했어요 — 학년·학기·과목 폴더를 추가하세요'); }
  }

  /* ══════════════ 4. 학교 폴더 렌더링 ══════════════ */
  function renderSchools(){
    var box=$('#schoolList'); if(!box) return;
    var h='';
    state.schools.forEach(function(sc){
      var noteCnt=0, examCnt=0;
      state.notes.forEach(function(n){ if(n.schoolId===sc.id) noteCnt++; });
      state.exams.forEach(function(ex){ if(ex.schoolId===sc.id) examCnt++; });
      var editing = ui.editSchool===sc.id;
      h+='<div class="sch-card" data-sid="'+esc(sc.id)+'">';
      h+='<div class="sch-head">';
      if(editing){
        h+='<input class="inp sm sch-edit-inp" data-role="sch-name-inp" value="'+esc(sc.name)+'" maxlength="40" aria-label="학교명 수정">';
        h+='<div class="sch-btns"><button type="button" class="mini gold" data-act="save-school">저장</button><button type="button" class="mini ghost" data-act="cancel-school">취소</button></div>';
      }else{
        h+='<div class="sch-title"><span class="sch-ic" aria-hidden="true">🏫</span><div><b class="sch-name">'+esc(sc.name)+'</b><span class="sch-meta">'+(schoolTypeMeta(schoolTypeOf(sc.name))? esc(schoolTypeMeta(schoolTypeOf(sc.name)).short)+' · ' : '')+'폴더 '+sc.folders.length+' · 오답 '+noteCnt+' · 채점 '+examCnt+'</span></div></div>';
        h+='<div class="sch-btns"><button type="button" class="mini ghost" data-act="edit-school" aria-label="'+esc(sc.name)+' 이름 수정">✎ 수정</button><button type="button" class="mini ghost danger" data-act="del-school" aria-label="'+esc(sc.name)+' 삭제">삭제</button></div>';
      }
      h+='</div>';

      if(sc.folders.length){
        h+='<ul class="fld-list">';
        sc.folders.forEach(function(f){
          var fkey=sc.id+':'+f.id;
          if(ui.editFolder===fkey){
            h+='<li class="fld-row editing" data-fid="'+esc(f.id)+'"><div class="fld-edit">'
              +'<div class="fld-frow">'
              +'<select class="inp sm" data-role="ef-grade" aria-label="학년">'+gradeOpts(sc.name, f.grade||defaultGradeFor(sc.name))+'</select>'
              +'<select class="inp sm" data-role="ef-term" aria-label="학기">'+opts(TERMS,f.term)+'</select>'
              +'<select class="inp sm" data-role="ef-subject" aria-label="과목">'+opts(SUBJECTS,f.subject)+'</select>'
              +'</div>'
              +'<input class="inp sm" data-role="ef-label" value="'+esc(f.label||'')+'" placeholder="세부 이름 (선택) 예) 기말 범위" maxlength="24" aria-label="세부 이름">'
              +'<div class="fld-edit-btns"><button type="button" class="mini gold" data-act="save-folder">저장</button><button type="button" class="mini ghost" data-act="cancel-folder">취소</button></div>'
              +'</div></li>';
          }else{
            h+='<li class="fld-row" data-fid="'+esc(f.id)+'">'
              +'<span class="fld-tag">'+esc(f.grade||'-')+'</span>'
              +'<span class="fld-txt">'+esc([f.term,f.subject].filter(Boolean).join(' · ')) + (f.label? ' <small>· '+esc(f.label)+'</small>':'') +'</span>'
              +'<span class="fld-acts">'
              +'<button type="button" class="fmin go" data-act="go-omr">▶ OMR</button>'
              +'<button type="button" class="fmin" data-act="edit-folder" aria-label="폴더 수정">✎</button>'
              +'<button type="button" class="fmin" data-act="del-folder" aria-label="폴더 삭제">🗑</button>'
              +'</span></li>';
          }
        });
        h+='</ul>';
      }else{
        h+='<p class="fld-none">아직 폴더가 없어요. 학년·학기·과목 폴더를 추가해 보세요.</p>';
      }

      if(ui.addFolderFor===sc.id){
        h+='<div class="fld-form">'
          +'<div class="fld-frow">'
          +'<select class="inp sm" data-role="nf-grade" aria-label="학년">'+gradeOpts(sc.name, defaultGradeFor(sc.name))+'</select>'
          +'<select class="inp sm" data-role="nf-term" aria-label="학기">'+opts(TERMS,'1학기 기말')+'</select>'
          +'<select class="inp sm" data-role="nf-subject" aria-label="과목">'+opts(SUBJECTS,'수학')+'</select>'
          +'</div>'
          +'<div class="fld-frow2"><input class="inp sm" data-role="nf-label" placeholder="세부 이름 (선택) 예) 기말 범위" maxlength="24" aria-label="세부 이름"><button type="button" class="mini gold" data-act="add-folder">＋ 추가</button><button type="button" class="mini ghost" data-act="cancel-folder">닫기</button></div>'
          +'</div>';
      }else{
        h+='<button type="button" class="btn-line" data-act="toggle-add-folder">＋ 학년·학기·과목 폴더 추가</button>';
      }
      h+='</div>';
    });
    box.innerHTML=h;
    $('#schoolEmpty').hidden = state.schools.length>0;
    var fldTotal=0; state.schools.forEach(function(s){ fldTotal+=s.folders.length; });
    $('#schoolCount').textContent = state.schools.length? ('학교 '+state.schools.length+'곳 · 폴더 '+fldTotal+'개') : '';
    syncSelects();
  }

  function refreshAll(){
    renderHeroStats();
    renderSchools();   // 내부에서 syncSelects 호출
    renderNotes();
    renderHistory();
  }

  function addSchoolFromInput(){
    var inp=$('#schoolName');
    var sc=addSchool(inp.value);
    if(sc){ inp.value=''; ui.addFolderFor=sc.id; refreshAll(); toast('“'+sc.name+'” 학교를 추가했어요 — 학년·학기·과목 폴더를 추가하세요'); }
  }
  $('#schoolAdd').addEventListener('click', addSchoolFromInput);
  $('#schoolName').addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); addSchoolFromInput(); } });
  var typeTabs=$('#schoolTypeTabs');
  if(typeTabs) typeTabs.addEventListener('click', function(e){
    var b=e.target.closest('[data-stype]'); if(!b) return;
    schoolPick.type=b.getAttribute('data-stype')||'all';
    renderSchoolPicker();
  });
  var sFilter=$('#schoolFilter');
  if(sFilter) sFilter.addEventListener('input', function(){ schoolPick.q=this.value||''; renderSchoolPicker(); });
  var sPick=$('#schoolPick');
  if(sPick) sPick.addEventListener('change', function(){
    var v=this.value; if(!v) return;
    this.value='';
    quickAddSchool(v);
  });
  $('#schoolQuick').addEventListener('click', function(e){
    var b=e.target.closest('.qchip'); if(!b) return;
    quickAddSchool(b.getAttribute('data-name')||'');
  });

  $('#schoolList').addEventListener('click', function(e){
    var t=e.target.closest('[data-act]'); if(!t) return;
    var act=t.getAttribute('data-act');
    var card=e.target.closest('.sch-card'); if(!card) return;
    var sc=schoolById(card.getAttribute('data-sid')); if(!sc) return;

    if(act==='edit-school'){ ui.editSchool=sc.id; ui.editFolder=null; renderSchools(); var inp=$('#schoolList [data-role="sch-name-inp"]'); if(inp){ inp.focus(); inp.select(); } return; }
    if(act==='cancel-school'){ ui.editSchool=null; renderSchools(); return; }
    if(act==='save-school'){
      var inp2=$('[data-role="sch-name-inp"]', card);
      var nm=normName(inp2?inp2.value:'');
      if(!nm){ toast('학교명을 입력하세요'); return; }
      var key=nm.replace(/\s+/g,'').toLowerCase();
      if(state.schools.some(function(s){ return s.id!==sc.id && s.name.replace(/\s+/g,'').toLowerCase()===key; })){ toast('이미 등록된 학교명이에요'); return; }
      sc.name=nm.slice(0,40); ui.editSchool=null; saveState(); refreshAll(); toast('학교 이름을 저장했어요'); return;
    }
    if(act==='del-school'){
      confirmBox('“'+sc.name+'” 학교 폴더를 삭제할까요? 안의 학년·학기·과목 폴더도 함께 지워지고, 오답노트·채점 기록은 남습니다.','삭제').then(function(ok){
        if(!ok) return;
        state.schools=state.schools.filter(function(s){ return s.id!==sc.id; });
        saveState(); refreshAll(); toast('학교 폴더를 삭제했어요');
      });
      return;
    }
    if(act==='toggle-add-folder'){ ui.addFolderFor = ui.addFolderFor===sc.id? null : sc.id; ui.editFolder=null; ui.editSchool=null; renderSchools(); return; }
    if(act==='cancel-folder'){ ui.addFolderFor=null; ui.editFolder=null; renderSchools(); return; }
    if(act==='add-folder'){
      var g=$('[data-role="nf-grade"]', card).value, tm=$('[data-role="nf-term"]', card).value, sb=$('[data-role="nf-subject"]', card).value;
      var lb=($('[data-role="nf-label"]', card).value||'');
      var nf=addFolderTo(sc,g,tm,sb,lb);
      if(nf){ ui.addFolderFor=null; refreshAll(); toast('폴더를 추가했어요: '+folderLabel(nf)); }
      return;
    }

    var row=e.target.closest('.fld-row'); if(!row) return;
    var fid=row.getAttribute('data-fid');
    var f=null; sc.folders.forEach(function(x){ if(x.id===fid) f=x; });
    if(!f) return;
    if(act==='edit-folder'){ ui.editFolder=sc.id+':'+f.id; ui.addFolderFor=null; ui.editSchool=null; renderSchools(); return; }
    if(act==='save-folder'){
      var g2=$('[data-role="ef-grade"]', row).value, t2=$('[data-role="ef-term"]', row).value, s2=$('[data-role="ef-subject"]', row).value;
      var l2=normName($('[data-role="ef-label"]', row).value).slice(0,24);
      var dup=sc.folders.some(function(x){ return x.id!==f.id && x.grade===g2 && x.term===t2 && x.subject===s2 && (x.label||'')===l2; });
      if(dup){ toast('같은 폴더가 이미 있어요'); return; }
      f.grade=g2; f.term=t2; f.subject=s2; f.label=l2;
      ui.editFolder=null; saveState(); refreshAll(); toast('폴더를 수정했어요: '+folderLabel(f)); return;
    }
    if(act==='del-folder'){
      confirmBox('“'+folderLabel(f)+'” 폴더를 삭제할까요?','삭제').then(function(ok){
        if(!ok) return;
        sc.folders=sc.folders.filter(function(x){ return x.id!==f.id; });
        saveState(); refreshAll(); toast('폴더를 삭제했어요');
      });
      return;
    }
    if(act==='go-omr'){
      $('#omrSchool').value=sc.id; fillFolderSelect(); $('#omrFolder').value=f.id; onFolderChange();
      ui.editFolder=null; ui.addFolderFor=null;
      setTab('omr'); window.scrollTo(0,0); toast('“'+folderLabel(f)+'” 폴더로 OMR을 시작해요');
      return;
    }
  });
  $('#schoolList').addEventListener('keydown', function(e){
    if(e.key!=='Enter') return;
    var inp=e.target.closest('[data-role="sch-name-inp"]'); if(!inp) return;
    e.preventDefault();
    var card=inp.closest('.sch-card'); var btn=card? $('[data-act="save-school"]', card):null;
    if(btn) btn.click();
  });

  /* ══════════════ 5. 셀렉트 동기화 ══════════════ */
  function fillSchoolSelect(el, opt){
    if(!el) return;
    opt=opt||{};
    var cur=el.value;
    var h='';
    if(opt.all) h+='<option value="">'+esc(opt.all)+'</option>';
    state.schools.forEach(function(s){ h+='<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>'; });
    if(opt.none) h+='<option value="__none__">(학교 미지정)</option>';
    if(!state.schools.length && !opt.all && !opt.none) h='<option value="">학교를 먼저 추가하세요</option>';
    el.innerHTML=h;
    var exists=$$('option', el).some(function(o){ return o.value===cur; });
    if(exists){ el.value=cur; }
    else{ el.value = opt.all? '' : (state.schools.length? state.schools[0].id : (opt.none? '__none__' : '')); }
  }
  function fillFolderSelect(){
    var sel=$('#omrFolder'); if(!sel) return;
    var cur=sel.value;
    var sc=schoolById($('#omrSchool').value);
    var h='<option value="">폴더 없음 (제목만 입력)</option>';
    if(sc) sc.folders.forEach(function(f){ h+='<option value="'+esc(f.id)+'">'+esc(folderLabel(f))+'</option>'; });
    sel.innerHTML=h;
    var exists=$$('option', sel).some(function(o){ return o.value===cur; });
    sel.value = exists? cur : '';
  }
  function syncUnitFilter(){
    var sel=$('#fUnit'); if(!sel) return;
    var cur=sel.value||'';
    var set={}; state.notes.forEach(function(n){ var u=((n.unit||'미분류').trim()||'미분류'); set[u]=1; });
    var arr=Object.keys(set).sort(function(a,b){ return a.localeCompare(b); });
    var sig=arr.join('|');
    if(sel.getAttribute('data-sig')!==sig){
      sel.innerHTML='<option value="">전체 단원</option>'+arr.map(function(u){ return '<option value="'+esc(u)+'">'+esc(u)+'</option>'; }).join('');
      sel.setAttribute('data-sig', sig);
    }
    sel.value = arr.indexOf(cur)>=0? cur : '';
  }
  function syncUnitDatalist(){
    var dl=$('#unitList'); if(!dl) return;
    var set={}; COMMON_UNITS.forEach(function(u){ set[u]=1; });
    state.notes.forEach(function(n){ var u=((n.unit||'').trim()); if(u) set[u]=1; });
    dl.innerHTML=Object.keys(set).map(function(u){ return '<option value="'+esc(u)+'"></option>'; }).join('');
  }
  function syncSelects(){
    fillSchoolSelect($('#omrSchool'), {});
    fillFolderSelect();
    fillSchoolSelect($('#weakSchool'), { all:'전체 학교', none:true });
    fillSchoolSelect($('#nSchool'), { none:true });
    fillSchoolSelect($('#fSchool'), { all:'전체 학교', none:true });
    syncUnitFilter();
    syncUnitDatalist();
  }

  $('#omrSchool').addEventListener('change', function(){ fillFolderSelect(); onFolderChange(); });
  $('#omrFolder').addEventListener('change', onFolderChange);
  function onFolderChange(){
    var sc=schoolById($('#omrSchool').value);
    var fid=$('#omrFolder').value;
    var f=null; if(sc) sc.folders.forEach(function(x){ if(x.id===fid) f=x; });
    var lbl=f? folderLabel(f):'';
    var t=$('#omrTitle');
    if(lbl && (!t.value.trim() || t.value.trim()===omr.lastAutoTitle)){ t.value=lbl; omr.lastAutoTitle=lbl; }
  }

  /* ══════════════ 6. 시험지 뷰어 (내 기기 파일 전용) ══════════════ */
  var viewer={ files:[], active:-1, zoom:100, page:1, rotate:0 };
  var fileSeq=0;
  var ZOOMS=[50,75,100,125,150,175,200,250,300];

  function fmtSize(b){ b=+b||0; if(b>=1048576) return (b/1048576).toFixed(1)+'MB'; if(b>=1024) return Math.round(b/1024)+'KB'; return b+'B'; }
  function activeFile(){ return viewer.active>=0? viewer.files[viewer.active] : null; }
  function imgIdxs(){ var a=[]; viewer.files.forEach(function(x,i){ if(x.type==='image') a.push(i); }); return a; }

  var PAPER_EXT={ pdf:1, jpg:1, jpeg:1, png:1, webp:1 };
  var MIME_BY_KIND={ pdf:'application/pdf', jpg:'image/jpeg', png:'image/png', webp:'image/webp' };
  async function openFiles(list){
    var arr=list? Array.prototype.slice.call(list):[];
    if(!arr.length) return;
    var added=0, skipped=0, blocked=0, big=0;
    for(var i=0;i<arr.length;i++){
      var file=arr[i]; if(!file) continue;
      if(viewer.files.length>=20){ skipped++; continue; }
      var name=file.name||'';
      var ext=((name.match(/\.([a-z0-9]+)$/i)||[])[1]||'').toLowerCase();
      if(!PAPER_EXT[ext]){ blocked++; continue; }                       /* 확장자 화이트리스트 */
      if((file.size||0) > VAULT.MAX_PAPER){ big++; continue; }          /* 크기 상한 25MB */
      var head=null;
      try{ head=new Uint8Array(await readBlobBuffer(file.slice(0, 16))); }catch(e){ skipped++; continue; }
      var kind=detectMagic(head);                                         /* 매직 바이트 검사 */
      if(!kind){ blocked++; continue; }
      var extOk = (kind==='jpg')? (ext==='jpg'||ext==='jpeg') : (ext===kind);
      if(!extOk){ blocked++; continue; }                                  /* 확장자 ↔ 실제 헤더 불일치 = 위장 파일 차단 */
      var isPdf = (kind==='pdf');
      var url=URL.createObjectURL(file);
      viewer.files.push({ id:'vf'+(++fileSeq), name:name||('시험지 '+(viewer.files.length+1)), type:isPdf?'pdf':'image', mime:MIME_BY_KIND[kind], size:file.size||0, url:url, blob:file });
      added++;
    }
    if(added){ viewer.active=viewer.files.length-1; viewer.zoom=100; viewer.page=1; viewer.rotate=0; }
    renderViewer();
    if(blocked) toast('🛡️ 허용된 파일(PDF·JPG·PNG·WEBP)만 열 수 있어요 — 위장·비허용 파일 '+blocked+'개 차단');
    else if(big) toast('⚠️ 25MB를 넘는 파일은 열 수 없어요 ('+big+'개 건너뜀)');
    else if(skipped) toast('PDF·사진 파일을 열지 못했어요 ('+skipped+'개 건너뜀)');
    else if(added) toast('내 기기에서만 열었어요 — 서버 전송 0건');
  }

  function updateVaultSaveBtn(){
    var vs=$('#vwVaultSave'); if(!vs) return;
    var f=activeFile();
    vs.disabled = !f || !!f.storedId;
    vs.textContent = (f && f.storedId)? '🔐 보관됨' : '🔐 금고에 보관';
  }

  function renderViewer(){
    var f=activeFile();
    var chips=$('#fileChips');
    if(viewer.files.length){
      chips.hidden=false;
      chips.innerHTML=viewer.files.map(function(x,i){
        return '<span class="fchip'+(i===viewer.active?' on':'')+'" data-idx="'+i+'">'
          +'<button type="button" class="fchip-main" data-vact="open"><span aria-hidden="true">'+(x.type==='pdf'?'📄':'🖼️')+'</span><span class="fchip-name">'+esc(x.name)+'</span><small>'+fmtSize(x.size)+'</small></button>'
          +'<button type="button" class="fchip-x" data-vact="close" aria-label="'+esc(x.name)+' 닫기">×</button></span>';
      }).join('');
    }else{ chips.hidden=true; chips.innerHTML=''; }

    var stage=$('#vwStage'), pageEl=$('#vwPage'), zoomEl=$('#vwZoom'), metaEl=$('#vwMeta'), openEl=$('#vwOpen'), rotEl=$('#vwRotate');
    if(!f){
      stage.innerHTML='<div class="vw-empty" id="vwEmpty">아직 연 시험지가 없어요.<br>위에서 내 기기의 PDF·사진을 선택하면 여기서 바로 열립니다.</div>';
      pageEl.textContent='—'; zoomEl.textContent='100%'; metaEl.textContent='';
      openEl.setAttribute('href','#'); openEl.classList.add('dis');
      $('#vwPrev').disabled=true; $('#vwNext').disabled=true;
      rotEl.style.display='none';
      updateVaultSaveBtn();
      return;
    }
    metaEl.textContent=(f.type==='pdf'?'PDF':'사진')+' · '+fmtSize(f.size)+' · 🔒 서버 전송 0건';
    zoomEl.textContent=viewer.zoom+'%';
    if(f.type==='pdf'){
      if(viewer.page<1) viewer.page=1; if(viewer.page>200) viewer.page=200;
      var frag='#page='+viewer.page+'&zoom='+viewer.zoom;
      stage.innerHTML='<iframe id="vwPdf" src="'+esc(f.url+frag)+'" title="'+esc(f.name)+' PDF 시험지">PDF 미리보기를 표시할 수 없어요 · [새 창에서 열기]를 눌러 주세요</iframe>';
      pageEl.textContent='PDF p.'+viewer.page;
      $('#vwPrev').disabled = viewer.page<=1;
      $('#vwNext').disabled = viewer.page>=200;
      rotEl.style.display='none';
      openEl.setAttribute('href', f.url+frag);
      openEl.classList.remove('dis');
    }else{
      var idxs=imgIdxs(); var pos=idxs.indexOf(viewer.active);
      stage.innerHTML='<img id="vwImg" src="'+esc(f.url)+'" alt="'+esc(f.name)+' 시험지 사진" style="width:'+viewer.zoom+'%;transform:rotate('+viewer.rotate+'deg)">';
      pageEl.textContent='사진 '+(pos+1)+' / '+idxs.length;
      $('#vwPrev').disabled = pos<=0;
      $('#vwNext').disabled = pos>=idxs.length-1;
      rotEl.style.display='';
      openEl.setAttribute('href', f.url);
      openEl.classList.remove('dis');
    }
    updateVaultSaveBtn();
  }

  /* ── 🔐 금고에 보관된 시험지 (AES-256-GCM 암호문 → 잠금 해제 중에만 복호화) ── */
  function renderVaultFiles(){
    var head=$('#vaultFilesHead'), box=$('#vaultFileChips'); if(!box || !head) return;
    var list=(state.vaultFiles||[]);
    if(!list.length){ head.hidden=true; box.hidden=true; box.innerHTML=''; return; }
    head.hidden=false; box.hidden=false;
    box.innerHTML=list.map(function(x){
      return '<span class="fchip vault" data-vid="'+esc(x.id)+'">'
        +'<button type="button" class="fchip-main" data-vf="open"><span aria-hidden="true">'+(x.type==='pdf'?'📄':'🖼️')+'</span><span class="fchip-name">'+esc(x.name)+'</span><small>'+fmtSize(x.size)+'</small></button>'
        +'<button type="button" class="fchip-x" data-vf="del" aria-label="'+esc(x.name)+' 금고에서 삭제">×</button></span>';
    }).join('');
  }
  async function saveActiveToVault(){
    var f=activeFile(); if(!f){ toast('먼저 시험지 PDF·사진을 열어 주세요'); return; }
    if(!vault.exists){ toast('🔐 먼저 [🔒 보안] 탭에서 AES-256-GCM 암호화 금고를 만들어 주세요'); setTab('sec'); return; }
    if(vault.locked || !vault.key){ toast('🔒 잠금을 먼저 해제해 주세요'); return; }
    if(!f.blob){ toast('이 파일은 금고에 보관할 수 없어요'); return; }
    if(f.storedId){ toast('이미 금고에 보관된 시험지예요'); return; }
    if((f.size||0) > VAULT.MAX_FILE){ toast('금고 보관은 1개 10MB 이하 파일만 가능해요'); return; }
    var total=0; (state.vaultFiles||[]).forEach(function(x){ total+=(x.size||0); });
    if(total + (f.size||0) > VAULT.MAX_TOTAL){ toast('금고 보관 용량(60MB)을 넘어요'); return; }
    var btn=$('#vwVaultSave'); if(btn){ btn.disabled=true; btn.textContent='🔐 암호화 중…'; }
    try{
      var buf=await readBlobBuffer(f.blob);
      var enc=await aesGcmEncrypt(vault.key, new Uint8Array(buf), VAULT.AAD_FILE);
      var fid='vf_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
      var mime=f.mime || (f.type==='pdf'?'application/pdf':'application/octet-stream');
      await idbPut(VAULT.fileStore, { id:fid, name:f.name, type:f.type, mime:mime, size:f.size||0, addedAt:new Date().toISOString(), iv:b64FromBytes(enc.iv), ct:enc.ct.buffer });
      state.vaultFiles=state.vaultFiles||[];
      state.vaultFiles.push({ id:fid, name:f.name, type:f.type, size:f.size||0, addedAt:new Date().toISOString() });
      f.storedId=fid;
      saveState(); renderVaultFiles(); renderSecPanel(); refreshStorageEstimate();
      toast('🔐 금고에 암호화 보관했어요 — 잠그면 가려지고 잠금 해제 후에만 열립니다');
    }catch(err){ toast('⚠️ 금고 보관에 실패했어요 — 저장 공간을 확인하세요'); }
    finally{ updateVaultSaveBtn(); }
  }
  async function openVaultFile(id){
    if(vault.locked || !vault.key){ toast('🔒 잠금을 먼저 해제해 주세요'); return; }
    if(viewer.files.length>=20){ toast('한 번에 20개까지 열 수 있어요'); return; }
    try{
      var rec=await idbGet(VAULT.fileStore, id); if(!rec) throw new Error('missing');
      var pt=await aesGcmDecrypt(vault.key, bytesFromB64(rec.iv), new Uint8Array(rec.ct), VAULT.AAD_FILE);
      var mime=rec.mime || (rec.type==='pdf'?'application/pdf':'application/octet-stream');
      var blob=new Blob([pt], { type:mime });
      try{ pt.fill(0); }catch(e){}
      var url=URL.createObjectURL(blob);
      viewer.files.push({ id:'vf'+(++fileSeq), name:rec.name||'금고 시험지', type:rec.type==='pdf'?'pdf':'image', mime:mime, size:rec.size||blob.size, url:url, blob:blob, storedId:rec.id });
      viewer.active=viewer.files.length-1; viewer.zoom=100; viewer.page=1; viewer.rotate=0;
      renderViewer();
      toast('🔓 금고에서 복호화해 열었어요 — 이 기기 메모리에서만');
    }catch(e){ toast('⚠️ 금고 파일을 복호화할 수 없어요'); }
  }
  function deleteVaultFile(id){
    confirmBox('이 금고 시험지를 삭제할까요? 저장된 암호문도 함께 삭제됩니다.','삭제').then(async function(ok){
      if(!ok) return;
      try{ await idbDel(VAULT.fileStore, id); }catch(e){}
      state.vaultFiles=(state.vaultFiles||[]).filter(function(x){ return x.id!==id; });
      for(var i=viewer.files.length-1;i>=0;i--){
        if(viewer.files[i].storedId===id){ try{ URL.revokeObjectURL(viewer.files[i].url); }catch(e){} viewer.files.splice(i,1); }
      }
      if(viewer.active>=viewer.files.length) viewer.active=viewer.files.length-1;
      saveState(); renderVaultFiles(); renderViewer(); renderSecPanel(); refreshStorageEstimate();
      toast('금고에서 시험지를 삭제했어요');
    });
  }
  (function(){
    var vf=$('#vaultFileChips');
    if(vf) vf.addEventListener('click', function(e){
      var b=e.target.closest('[data-vf]'); if(!b) return;
      var chip=e.target.closest('.fchip'); if(!chip) return;
      var id=chip.getAttribute('data-vid'); if(!id) return;
      if(b.getAttribute('data-vf')==='open') openVaultFile(id);
      else deleteVaultFile(id);
    });
    var vs=$('#vwVaultSave');
    if(vs) vs.addEventListener('click', function(){ saveActiveToVault(); });
  })();

  function setZoom(dir){
    var f=activeFile(); if(!f) return;
    var i=ZOOMS.indexOf(viewer.zoom); if(i<0) i=2;
    i=Math.max(0, Math.min(ZOOMS.length-1, i+dir));
    viewer.zoom=ZOOMS[i]; renderViewer();
  }
  $('#vwZoomIn').addEventListener('click', function(){ setZoom(1); });
  $('#vwZoomOut').addEventListener('click', function(){ setZoom(-1); });
  $('#vwRotate').addEventListener('click', function(){
    var f=activeFile(); if(!f || f.type!=='image') return;
    viewer.rotate=(viewer.rotate+90)%360; renderViewer();
  });
  $('#vwPrev').addEventListener('click', function(){
    var f=activeFile(); if(!f) return;
    if(f.type==='pdf'){ if(viewer.page>1){ viewer.page--; renderViewer(); } }
    else{ var idxs=imgIdxs(); var pos=idxs.indexOf(viewer.active); if(pos>0){ viewer.active=idxs[pos-1]; viewer.page=1; viewer.zoom=100; viewer.rotate=0; renderViewer(); } }
  });
  $('#vwNext').addEventListener('click', function(){
    var f=activeFile(); if(!f) return;
    if(f.type==='pdf'){ if(viewer.page<200){ viewer.page++; renderViewer(); } }
    else{ var idxs=imgIdxs(); var pos=idxs.indexOf(viewer.active); if(pos<idxs.length-1){ viewer.active=idxs[pos+1]; viewer.page=1; viewer.zoom=100; viewer.rotate=0; renderViewer(); } }
  });
  $('#fileChips').addEventListener('click', function(e){
    var b=e.target.closest('[data-vact]'); if(!b) return;
    var chip=e.target.closest('.fchip'); if(!chip) return;
    var i=+chip.getAttribute('data-idx'); if(isNaN(i) || !viewer.files[i]) return;
    if(b.getAttribute('data-vact')==='open'){
      if(viewer.active!==i){ viewer.active=i; viewer.zoom=100; viewer.page=1; viewer.rotate=0; renderViewer(); }
    }else{
      try{ URL.revokeObjectURL(viewer.files[i].url); }catch(x){}
      viewer.files.splice(i,1);
      if(viewer.active>=viewer.files.length) viewer.active=viewer.files.length-1;
      else if(viewer.active>i) viewer.active--;
      viewer.page=1; viewer.zoom=100; viewer.rotate=0; renderViewer();
    }
  });

  var dz=$('#dropZone');
  dz.addEventListener('click', function(){ pickerGuardUntil=Date.now()+180000; $('#fileInput').click(); });
  dz.addEventListener('keydown', function(e){ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); pickerGuardUntil=Date.now()+180000; $('#fileInput').click(); } });
  ['dragenter','dragover'].forEach(function(ev){ dz.addEventListener(ev, function(e){ e.preventDefault(); dz.classList.add('over'); }); });
  ['dragleave','drop'].forEach(function(ev){ dz.addEventListener(ev, function(e){ e.preventDefault(); dz.classList.remove('over'); }); });
  dz.addEventListener('drop', function(e){ var dt=e.dataTransfer; if(dt && dt.files && dt.files.length) openFiles(dt.files); });
  $('#fileInput').addEventListener('change', function(e){ pickerGuardUntil=0; openFiles(e.target.files); e.target.value=''; });
  window.addEventListener('dragover', function(e){ e.preventDefault(); });
  window.addEventListener('drop', function(e){ e.preventDefault(); });
  window.addEventListener('beforeunload', function(){
    viewer.files.forEach(function(x){ try{ URL.revokeObjectURL(x.url); }catch(e){} });
  });

  /* ══════════════ 7. 타이머 ══════════════ */
  var CIRC=2*Math.PI*104;
  var timer={ total:3000, remaining:3000, running:false, endsAt:0, iv:null, done:false };

  function setRing(frac){
    var c=$('#ringProg'); if(!c) return;
    c.style.strokeDasharray=CIRC.toFixed(2);
    c.style.strokeDashoffset=(CIRC*(1-Math.max(0,Math.min(1,frac)))).toFixed(2);
  }
  function renderTimer(){
    var t=$('#tTime'); if(!t) return;
    t.textContent=fmt(timer.remaining);
    setRing(timer.total? timer.remaining/timer.total : 0);
    var card=$('#timerCard');
    card.classList.toggle('warn', !timer.done && timer.remaining<=600 && timer.remaining>300);
    card.classList.toggle('low', !timer.done && timer.remaining<=300 && timer.remaining>0);
    card.classList.toggle('done', timer.done);
    $('#tStart').textContent = timer.running? '⏸ 일시정지' : (timer.done? '↺ 다시 시작' : (timer.remaining<timer.total? '▶ 계속하기' : '▶ 타이머 시작'));
    $('#tState').textContent = timer.done? '⏰ 시간 종료! OMR 채점을 눌러주세요' : (timer.running? '집중! 남은 시간이 줄어듭니다' : (timer.remaining<timer.total? '⏸ 일시정지됨' : '시작을 누르면 타이머가 작동해요'));
    var curMin=Math.round(timer.total/60);
    $$('.preset').forEach(function(b){
      var on=(+b.getAttribute('data-min')===curMin) && timer.remaining===timer.total && !timer.running;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on?'true':'false');
    });
    var tm=$('#tMode'); if(tm) tm.textContent=curMin+'분'+(timer.running?' · 진행 중':'');
  }
  function timerTick(){
    var rem=Math.max(0, Math.round((timer.endsAt-Date.now())/1000));
    timer.remaining=rem;
    if(rem<=0){
      timer.running=false; timer.done=true;
      if(timer.iv){ clearInterval(timer.iv); timer.iv=null; }
      renderTimer(); toast('⏰ 시간 종료! OMR를 채점해 보세요'); beep();
      return;
    }
    renderTimer();
  }
  function beep(){
    try{
      var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
      var ac=new AC(); var o=ac.createOscillator(); var g=ac.createGain();
      o.type='sine'; o.frequency.value=880; g.gain.value=0.08;
      o.connect(g); g.connect(ac.destination); o.start();
      setTimeout(function(){ try{ o.stop(); ac.close(); }catch(e){} }, 500);
    }catch(e){}
  }
  $('#tStart').addEventListener('click', function(){
    if(timer.running){
      timer.remaining=Math.max(0, Math.round((timer.endsAt-Date.now())/1000));
      timer.running=false; if(timer.iv){ clearInterval(timer.iv); timer.iv=null; }
      renderTimer(); return;
    }
    if(timer.done){ timer.done=false; timer.remaining=timer.total; }
    if(timer.remaining<=0) timer.remaining=timer.total;
    timer.running=true; timer.endsAt=Date.now()+timer.remaining*1000; timer.done=false;
    if(timer.iv) clearInterval(timer.iv);
    timer.iv=setInterval(timerTick, 250);
    renderTimer();
  });
  $('#tReset').addEventListener('click', function(){
    timer.running=false; if(timer.iv){ clearInterval(timer.iv); timer.iv=null; }
    timer.done=false; timer.remaining=timer.total; renderTimer();
  });
  function timerApplyMin(min){
    min=clampInt(min,1,180);
    timer.total=min*60; timer.remaining=min*60; timer.running=false; timer.done=false;
    if(timer.iv){ clearInterval(timer.iv); timer.iv=null; }
    renderTimer(); toast('⏱ '+min+'분 타이머로 설정했어요');
  }
  function timerUsedSec(){
    if(timer.running) return Math.max(0, timer.total - Math.max(0, Math.round((timer.endsAt-Date.now())/1000)));
    return Math.max(0, timer.total - timer.remaining);
  }
  $('#presets').addEventListener('click', function(e){
    var b=e.target.closest('.preset'); if(!b) return;
    timerApplyMin(+b.getAttribute('data-min'));
  });
  $('#customApply').addEventListener('click', function(){
    var v=$('#customMin').value;
    if(!v || isNaN(+v)){ toast('직접 설정할 분(1~180)을 입력하세요'); return; }
    timerApplyMin(+v);
  });
  $('#customMin').addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); $('#customApply').click(); } });

  /* ══════════════ 8. OMR · 정답 · 채점 ══════════════ */
  var omr={ qCount: clampInt(state.settings.qCount||25,1,60), answers:{}, key:{}, subjWritten:{}, subjMarks:{}, graded:null, lastAutoTitle:'' };
  var savedWrong={};
  var wrongDraft={};

  function renderOmr(){
    var g=$('#omrGrid'); if(!g) return;
    var h='';
    for(var q=1;q<=omr.qCount;q++){
      var isSubj=(omr.key[q]==='S');
      h+='<div class="omr-row'+(isSubj?' subj':'')+'" data-q="'+q+'">';
      h+='<span class="omr-qn">'+q+'</span>';
      if(isSubj){
        h+='<span class="subj-pill">✍ 서술형</span>';
        h+='<button type="button" class="subj-check'+(omr.subjWritten[q]?' on':'')+'" data-omr-act="subj" data-q="'+q+'" aria-pressed="'+(omr.subjWritten[q]?'true':'false')+'">'+(omr.subjWritten[q]?'✓ 작성함':'작성 체크')+'</button>';
      }else{
        for(var v=1;v<=5;v++){
          var on=(omr.answers[q]===v);
          h+='<button type="button" class="bub'+(on?' on':'')+'" data-omr-act="pick" data-q="'+q+'" data-v="'+v+'" aria-pressed="'+(on?'true':'false')+'" aria-label="'+q+'번 '+circle(v)+'">'+circle(v)+'</button>';
        }
      }
      h+='</div>';
    }
    g.innerHTML=h;
    updateOmrCount();
  }
  function renderKey(){
    var g=$('#keyGrid'); if(!g) return;
    var h='';
    for(var q=1;q<=omr.qCount;q++){
      var kv=omr.key[q];
      h+='<div class="omr-row key'+(kv==='S'?' subj':'')+'" data-q="'+q+'">';
      h+='<span class="omr-qn">'+q+'</span>';
      for(var v=1;v<=5;v++){
        var on=(kv===v);
        h+='<button type="button" class="bub gold'+(on?' on':'')+'" data-key-act="pick" data-q="'+q+'" data-v="'+v+'" aria-pressed="'+(on?'true':'false')+'" aria-label="'+q+'번 정답 '+circle(v)+'">'+circle(v)+'</button>';
      }
      h+='<button type="button" class="bub sbtn'+(kv==='S'?' on':'')+'" data-key-act="subj" data-q="'+q+'" aria-pressed="'+(kv==='S'?'true':'false')+'" aria-label="'+q+'번 서술형">✍서술</button>';
      h+='</div>';
    }
    g.innerHTML=h;
    updateOmrCount();
  }
  function updateOmrCount(){
    var a=0,k=0;
    for(var q=1;q<=omr.qCount;q++){
      if(omr.key[q]==='S'){ if(omr.subjWritten[q]) a++; }
      else if(omr.answers[q]!=null) a++;
      if(omr.key[q]!=null) k++;
    }
    var e1=$('#omrCount'); if(e1) e1.textContent='답안 '+a+' / '+omr.qCount;
    var e2=$('#keyCount'); if(e2) e2.textContent='정답 '+k+' / '+omr.qCount;
  }
  function setQCount(n){
    n=clampInt(n,1,60);
    omr.qCount=n; state.settings.qCount=n; saveState();
    Object.keys(omr.answers).forEach(function(k){ if(+k>n) delete omr.answers[k]; });
    Object.keys(omr.key).forEach(function(k){ if(+k>n) delete omr.key[k]; });
    Object.keys(omr.subjWritten).forEach(function(k){ if(+k>n) delete omr.subjWritten[k]; });
    Object.keys(omr.subjMarks).forEach(function(k){ if(+k>n) delete omr.subjMarks[k]; });
    $('#qCountInput').value=n;
    renderOmr(); renderKey();
    $$('#qChips .qchip').forEach(function(c){ c.classList.toggle('on', +c.getAttribute('data-n')===n); });
  }
  $('#qMinus').addEventListener('click', function(){ setQCount(omr.qCount-1); });
  $('#qPlus').addEventListener('click', function(){ setQCount(omr.qCount+1); });
  $('#qCountInput').addEventListener('change', function(e){ setQCount(e.target.value); });
  $('#qChips').addEventListener('click', function(e){
    var b=e.target.closest('.qchip'); if(!b) return;
    setQCount(+b.getAttribute('data-n'));
  });

  $('#omrGrid').addEventListener('click', function(e){
    var b=e.target.closest('[data-omr-act]'); if(!b) return;
    var q=b.getAttribute('data-q'); var act=b.getAttribute('data-omr-act');
    if(act==='pick'){ var v=+b.getAttribute('data-v'); if(omr.answers[q]===v) delete omr.answers[q]; else omr.answers[q]=v; }
    else if(act==='subj'){ if(omr.subjWritten[q]) delete omr.subjWritten[q]; else omr.subjWritten[q]=true; }
    renderOmr();
    var nb=$('#omrGrid [data-omr-act="'+act+'"][data-q="'+q+'"]'+(act==='pick'?'[data-v="'+b.getAttribute('data-v')+'"]':''));
    if(nb){ try{ nb.focus({preventScroll:true}); }catch(x){ nb.focus(); } }
  });
  $('#keyGrid').addEventListener('click', function(e){
    var b=e.target.closest('[data-key-act]'); if(!b) return;
    var q=b.getAttribute('data-q'); var act=b.getAttribute('data-key-act');
    if(act==='pick'){ var v=+b.getAttribute('data-v'); if(omr.key[q]===v) delete omr.key[q]; else { omr.key[q]=v; delete omr.subjWritten[q]; } }
    else if(act==='subj'){ if(omr.key[q]==='S') delete omr.key[q]; else { omr.key[q]='S'; delete omr.answers[q]; delete omr.subjWritten[q]; } }
    renderKey(); renderOmr();
    var nb2=$('#keyGrid [data-key-act="'+act+'"][data-q="'+q+'"]'+(act==='pick'?'[data-v="'+b.getAttribute('data-v')+'"]':''));
    if(nb2){ try{ nb2.focus({preventScroll:true}); }catch(x){ nb2.focus(); } }
  });
  $('#omrClear').addEventListener('click', function(){ omr.answers={}; omr.subjWritten={}; renderOmr(); toast('내 답안을 지웠어요'); });
  $('#keyClear').addEventListener('click', function(){ omr.key={}; omr.subjMarks={}; renderKey(); renderOmr(); toast('정답 입력을 지웠어요'); });

  function computeResultObj(rec){
    var key=rec.key||{}, answers=rec.answers||{}, marks=rec.subjMarks||{};
    var rows=[], total=0, correct=0, wrong=0, blank=0, subjCount=0, subjPts=0;
    var qn=clampInt(rec.qCount||0,0,60);
    for(var q=1;q<=qn;q++){
      var k=key[q]; if(k==null) continue;
      total++;
      var a=answers[q];
      var row={ q:q, key:k, my:(a==null? null : a) };
      if(k==='S'){
        subjCount++;
        var m=marks[q]||'zero';
        row.state='subj'; row.subj=m;
        if(m==='full'){ subjPts+=1; row.pts=1; }
        else if(m==='half'){ subjPts+=0.5; row.pts=0.5; }
        else row.pts=0;
      }else if(a==null){ row.state='blank'; blank++; }
      else if(String(a)===String(k)){ row.state='correct'; correct++; }
      else { row.state='wrong'; wrong++; }
      rows.push(row);
    }
    var score= total? Math.round(((correct+subjPts)/total*100)*10)/10 : 0;
    return { total:total, correct:correct, wrong:wrong, blank:blank, subjCount:subjCount, subjPts:subjPts, score:score, rows:rows };
  }
  function fmtScore(s){ return (Math.round(s)===s)? String(s) : (Math.round(s*10)/10).toFixed(1); }

  function doGrade(){
    var sc=schoolById($('#omrSchool').value);
    if(!sc){ toast('🏫 먼저 [학교 폴더] 탭에서 학교를 추가하세요'); setTab('schools'); return; }
    var tmp={ qCount:omr.qCount, key:omr.key, answers:omr.answers, subjMarks:omr.subjMarks };
    var res=computeResultObj(tmp);
    if(!res.total){ toast('③ 정답 입력에서 정답을 1개 이상 입력하세요'); var kg=$('#keyGrid'); if(kg && kg.scrollIntoView) kg.scrollIntoView({behavior:'smooth', block:'center'}); return; }
    var scFolders=sc.folders||[];
    var fid=$('#omrFolder').value;
    var f=null; scFolders.forEach(function(x){ if(x.id===fid) f=x; });
    var title=($('#omrTitle').value||'').trim().slice(0,60) || (f? folderLabel(f) : (sc.name+' 시험'));
    var used=Math.max(0, timerUsedSec());
    var rec={
      id:uid('e_'), createdAt:new Date().toISOString(),
      schoolId:sc.id, schoolName:sc.name,
      folderId:f?f.id:'', folderLabel:f?folderLabel(f):'', grade:f?f.grade:'', term:f?f.term:'', subject:f?f.subject:'',
      title:title, qCount:omr.qCount,
      total:res.total, correct:res.correct, wrong:res.wrong, blank:res.blank, subjCount:res.subjCount, subjPts:res.subjPts, score:res.score,
      usedSec:used, timerTotalSec:timer.total,
      answers:JSON.parse(JSON.stringify(omr.answers)),
      key:JSON.parse(JSON.stringify(omr.key)),
      subjMarks:JSON.parse(JSON.stringify(omr.subjMarks)),
      subjWritten:JSON.parse(JSON.stringify(omr.subjWritten))
    };
    state.exams.unshift(rec);
    if(state.exams.length>100) state.exams.length=100;
    saveState();
    omr.graded=rec; savedWrong={}; wrongDraft={};
    renderResult(); renderHistory(); renderHeroStats();
    var rs=$('#resultSec'); rs.hidden=false;
    if(rs.scrollIntoView) rs.scrollIntoView({behavior:'smooth', block:'start'});
    toast('채점 완료! '+fmtScore(res.score)+'점 — 내 기기에만 저장했어요');
  }
  $('#gradeBtn').addEventListener('click', doGrade);

  function tileHtml(n,label,cls){ return '<div class="r-tile '+cls+'"><b>'+n+'</b><small>'+label+'</small></div>'; }

  function renderResult(){
    var rec=omr.graded;
    if(!rec){ $('#resultSec').hidden=true; return; }
    var fresh=null; state.exams.forEach(function(e){ if(e.id===rec.id) fresh=e; });
    if(fresh){ rec=fresh; omr.graded=rec; }
    var res=computeResultObj(rec);
    rec.total=res.total; rec.correct=res.correct; rec.wrong=res.wrong; rec.blank=res.blank; rec.subjCount=res.subjCount; rec.subjPts=res.subjPts; rec.score=res.score;

    var msg = res.score>=90?'🏆 최고예요! 만점 페이스' : res.score>=80?'🌟 상위권 페이스예요' : res.score>=70?'💪 조금만 더! 약점 단원을 보완해요' : res.score>=60?'📚 기본은 잡혔어요 — 오답 정리로 뒤집어 봐요' : '🌱 오답노트부터 차근차근 쌓아요';
    var h='';
    h+='<div class="res-top"><div class="res-score"><b id="resScore">'+fmtScore(res.score)+'</b><small>점</small></div>'
      +'<div class="res-info"><span class="res-title">'+esc(rec.title||'시험')+'</span>'
      +'<span class="res-meta">'+esc(rec.schoolName||'')+(rec.folderLabel?' · '+esc(rec.folderLabel):'')+'</span>'
      +'<span class="res-msg">'+msg+'</span></div></div>';
    h+='<div class="res-tiles">'+tileHtml(res.correct,'맞음','ok')+tileHtml(res.wrong,'틀림','bad')+tileHtml(res.blank,'미응답','warn')+tileHtml(res.subjCount,'서술형','em')+'</div>';
    h+='<p class="res-sub">채점 문항 <b>'+res.total+'</b> / '+esc(rec.qCount)+'문항'+(rec.usedSec? ' · 소요 시간 <b>'+fmt(rec.usedSec)+'</b> ('+Math.max(1,Math.round(rec.usedSec/60))+'분)' : '')+' · <span id="resWhen">'+esc(fmtDate(rec.createdAt))+'</span></p>';

    if(res.subjCount){
      h+='<div class="subj-box"><h3 class="sub-h">✍ 서술형 자가 채점 <small>'+res.subjCount+'문항 · 기본 오답(0점)</small></h3><div class="subj-list">';
      res.rows.forEach(function(r){
        if(r.state!=='subj') return;
        h+='<div class="subj-row" data-q="'+r.q+'"><b>Q'+r.q+'</b><span class="subj-cur">'+(r.subj==='full'?'만점 (1점)': r.subj==='half'?'부분 (0.5점)':'오답 (0점)')+'</span>'
          +'<span class="subj-btns">'
          +'<button type="button" class="sbtn2'+(r.subj==='full'?' on':'')+'" data-subj-mark="full" data-q="'+r.q+'">만점</button>'
          +'<button type="button" class="sbtn2'+(r.subj==='half'?' on':'')+'" data-subj-mark="half" data-q="'+r.q+'">부분</button>'
          +'<button type="button" class="sbtn2'+(r.subj==='zero'?' on':'')+'" data-subj-mark="zero" data-q="'+r.q+'">오답</button>'
          +'</span></div>';
      });
      h+='</div><p class="hint">서술형은 자가 채점으로 점수에 바로 반영됩니다.</p></div>';
    }

    h+='<div class="sheet-wrap"><h3 class="sub-h">문항별 결과</h3><div class="sheet">';
    res.rows.forEach(function(r){
      var cls = r.state==='correct'?'ok' : r.state==='wrong'?'bad' : r.state==='blank'?'blank' : r.state==='subj'?'subj' : 'none';
      var mark = r.state==='correct'?'✓' : r.state==='wrong'?'✗' : r.state==='blank'?'–' : r.state==='subj'? (r.subj==='full'?'✓': r.subj==='half'?'±':'✍') : '';
      h+='<div class="sheet-c '+cls+'" title="'+r.q+'번"><b>Q'+r.q+'</b><span>'+mark+'</span></div>';
    });
    h+='</div></div>';

    var wrongRows=res.rows.filter(function(r){ return r.state==='wrong' || r.state==='blank'; });
    if(wrongRows.length){
      h+='<div class="wrong-box"><div class="wrong-head"><h3 class="sub-h">📝 틀린 문항 오답노트 정리 <small>'+wrongRows.length+'문항</small></h3><button type="button" class="btn-gold sm" id="saveAllWrong">전체 오답노트에 저장</button></div>';
      wrongRows.forEach(function(r){
        var done=!!savedWrong[r.q];
        var d = wrongDraft[r.q] || (savedWrong[r.q]? { unit:savedWrong[r.q].unit, reason:savedWrong[r.q].reason, memo:savedWrong[r.q].memo } : { unit:'', reason:'계산 실수', memo:'' });
        h+='<div class="wrow" data-q="'+r.q+'">';
        h+='<div class="wrow-top"><b class="wq">Q'+r.q+'</b><span class="wmy">내 답 '+(r.my==null?'—':circle(r.my))+'</span><span class="wkey">정답 '+circle(r.key)+'</span><span class="wbadge">'+(r.state==='blank'?'미응답':'오답')+'</span>'+(done?'<span class="wsaved">✓ 저장됨</span>':'')+'</div>';
        h+='<div class="row2"><input class="inp sm" data-wn="unit" list="unitList" placeholder="단원 (예: 도함수의 활용)" aria-label="Q'+r.q+' 단원" value="'+esc(d.unit)+'">'
          +'<select class="inp sm" data-wn="reason" aria-label="Q'+r.q+' 실수 유형">'+reasonOpts(d.reason)+'</select></div>';
        h+='<div class="wrow-bot"><input class="inp sm" data-wn="memo" placeholder="메모 (선택) — 틀린 지점·주의할 점" aria-label="Q'+r.q+' 메모" value="'+esc(d.memo)+'"><button type="button" class="mini gold" data-save-wrong="'+r.q+'"'+(done?' disabled':'')+'>'+(done?'✓ 저장됨':'저장')+'</button></div>';
        h+='</div>';
      });
      h+='<p class="hint">단원을 비워 두면 <b>미분류</b>로 저장돼요. 저장한 오답은 [📝 오답노트] 탭에서 학교별·단원별로 모아 보고 <b>약점 단원 TOP 3</b>에 반영됩니다.</p></div>';
    }else{
      h+='<p class="res-perfect">🎉 틀린 문항이 없어요! 이 시험은 완벽합니다.</p>';
    }
    $('#resultBox').innerHTML=h;
    $('#resDate').textContent=fmtDate(rec.createdAt);
    $('#resultSec').hidden=false;
  }

  function captureWrongDraft(el){
    if(!el || !el.getAttribute) return;
    var w=el.getAttribute('data-wn'); if(!w) return;
    var row=el.closest('.wrow'); if(!row) return;
    var q=row.getAttribute('data-q');
    if(!wrongDraft[q]) wrongDraft[q]={ unit:'', reason:'계산 실수', memo:'' };
    wrongDraft[q][w]=el.value;
  }
  function addNoteFromResult(rec, q, unitV, reasonV, memoV){
    state.notes.unshift({
      id:uid('n_'), schoolId:rec.schoolId||'', schoolName:rec.schoolName||'미지정',
      folderId:rec.folderId||'', folderLabel:rec.folderLabel||'', grade:rec.grade||'', term:rec.term||'', subject:rec.subject||'',
      title:rec.title||'', qno:+q, unit:unitV, reason:reasonV, memo:memoV, reviewDone:false,
      createdAt:new Date().toISOString(), source:'grading', examId:rec.id
    });
    savedWrong[q]={ unit:unitV, reason:reasonV, memo:memoV };
    wrongDraft[q]={ unit:unitV, reason:reasonV, memo:memoV };
  }
  function saveWrong(q){
    var rec=omr.graded; if(!rec) return;
    if(savedWrong[q]){ toast('이미 오답노트에 저장했어요'); return; }
    var row=document.querySelector('#resultBox .wrow[data-q="'+q+'"]'); if(!row) return;
    var unitV=((row.querySelector('[data-wn="unit"]')||{}).value||'').trim().slice(0,40)||'미분류';
    var reasonV=((row.querySelector('[data-wn="reason"]')||{}).value)||'계산 실수';
    var memoV=((row.querySelector('[data-wn="memo"]')||{}).value||'').trim().slice(0,300);
    addNoteFromResult(rec, q, unitV, reasonV, memoV);
    saveState(); renderResult(); renderNotes(); renderHeroStats();
    toast('Q'+q+' 오답노트에 저장했어요 (내 기기에만 저장)');
  }
  function saveAllWrong(){
    var rec=omr.graded; if(!rec) return;
    var rows=$$('#resultBox .wrow'); var n=0;
    rows.forEach(function(row){
      var q=row.getAttribute('data-q'); if(savedWrong[q]) return;
      var unitV=((row.querySelector('[data-wn="unit"]')||{}).value||'').trim().slice(0,40)||'미분류';
      var reasonV=((row.querySelector('[data-wn="reason"]')||{}).value)||'계산 실수';
      var memoV=((row.querySelector('[data-wn="memo"]')||{}).value||'').trim().slice(0,300);
      addNoteFromResult(rec, q, unitV, reasonV, memoV); n++;
    });
    if(!n){ toast('저장할 오답이 없어요'); return; }
    saveState(); renderResult(); renderNotes(); renderHeroStats();
    toast('틀린 문항 '+n+'개를 오답노트에 저장했어요');
  }
  $('#resultBox').addEventListener('click', function(e){
    var sb=e.target.closest('[data-subj-mark]');
    if(sb){
      var rec=omr.graded; if(!rec) return;
      var fresh=null; state.exams.forEach(function(x){ if(x.id===rec.id) fresh=x; });
      if(!fresh) return;
      fresh.subjMarks=fresh.subjMarks||{};
      fresh.subjMarks[sb.getAttribute('data-q')]=sb.getAttribute('data-subj-mark');
      saveState(); renderResult(); renderHistory();
      toast('서술형 자가 채점을 반영했어요 — '+fmtScore(computeResultObj(fresh).score)+'점');
      return;
    }
    var sw=e.target.closest('[data-save-wrong]');
    if(sw){ saveWrong(sw.getAttribute('data-save-wrong')); return; }
    if(e.target.closest('#saveAllWrong')){ saveAllWrong(); return; }
  });
  $('#resultBox').addEventListener('input', function(e){ captureWrongDraft(e.target); });
  $('#resultBox').addEventListener('change', function(e){ captureWrongDraft(e.target); });

  function loadExamResult(eid){
    var rec=null; state.exams.forEach(function(x){ if(x.id===eid) rec=x; });
    if(!rec) return;
    omr.graded=rec; savedWrong={}; wrongDraft={};
    state.notes.forEach(function(n){ if(n.examId===rec.id && n.qno!=null) savedWrong[n.qno]={ unit:n.unit, reason:n.reason, memo:n.memo }; });
    renderResult();
    var rs=$('#resultSec'); if(rs.scrollIntoView) rs.scrollIntoView({behavior:'smooth', block:'start'});
    toast('채점 기록 성적표를 열었어요');
  }
  function renderHistory(){
    var box=$('#historyList'); if(!box) return;
    var h='';
    state.exams.slice(0,30).forEach(function(e){
      var res=computeResultObj(e);
      h+='<div class="hist-item" data-eid="'+esc(e.id)+'">'
        +'<div class="hi-score"><b>'+fmtScore(res.score)+'</b><small>점</small></div>'
        +'<div class="hi-main"><b class="hi-title">'+esc(e.title||'시험')+'</b>'
        +'<span class="hi-meta">'+esc(e.schoolName||'')+(e.folderLabel?' · '+esc(e.folderLabel):'')+' · '+esc(fmtDate(e.createdAt))+'</span>'
        +'<span class="hi-sub">맞음 '+res.correct+' · 틀림 '+res.wrong+' · 미응답 '+res.blank+(res.subjCount?' · 서술형 '+res.subjCount:'')+(e.usedSec?' · '+fmt(e.usedSec):'')+'</span></div>'
        +'<div class="hi-btns"><button type="button" class="mini ghost" data-hist="load">성적표</button><button type="button" class="mini ghost danger" data-hist="del" aria-label="기록 삭제">삭제</button></div>'
        +'</div>';
    });
    box.innerHTML=h;
    $('#historyEmpty').hidden = state.exams.length>0;
    $('#histCount').textContent = state.exams.length? ('기록 '+state.exams.length+'건') : '';
  }
  $('#historyList').addEventListener('click', function(e){
    var b=e.target.closest('[data-hist]'); if(!b) return;
    var item=e.target.closest('.hist-item'); if(!item) return;
    var eid=item.getAttribute('data-eid');
    if(b.getAttribute('data-hist')==='load'){ loadExamResult(eid); return; }
    confirmBox('이 채점 기록을 삭제할까요?','삭제').then(function(ok){
      if(!ok) return;
      state.exams=state.exams.filter(function(x){ return x.id!==eid; });
      if(omr.graded && omr.graded.id===eid){ omr.graded=null; $('#resultSec').hidden=true; }
      saveState(); renderHistory(); renderHeroStats(); toast('채점 기록을 삭제했어요');
    });
  });

  /* ══════════════ 9. 오답노트 · 약점 단원 ══════════════ */
  var nStatus='all';

  function updateTabNoteCnt(){
    var c=$('#tabNoteCnt'); if(!c) return;
    var n=state.notes.length;
    if(n>0){ c.hidden=false; c.textContent=n>99? '99+' : String(n); } else { c.hidden=true; c.textContent='0'; }
  }
  function renderHeroStats(){
    $('#hsSchool').textContent=String(state.schools.length);
    $('#hsNote').textContent=String(state.notes.length);
    $('#hsExam').textContent=String(state.exams.length);
    updateTabNoteCnt();
  }

  function renderWeak(){
    var sel=$('#weakSchool');
    var sid=sel? sel.value : '';
    var arr=state.notes.filter(function(n){
      if(!sid) return true;
      if(sid==='__none__') return !n.schoolId;
      return n.schoolId===sid;
    });
    var map={}, reasons={};
    arr.forEach(function(n){
      var u=((n.unit||'미분류').trim()||'미분류');
      if(!map[u]) map[u]={ c:0, open:0 };
      map[u].c++; if(!n.reviewDone) map[u].open++;
      var rn=n.reason||'기타'; reasons[rn]=(reasons[rn]||0)+1;
    });
    var list=Object.keys(map).map(function(u){ return { u:u, c:map[u].c, open:map[u].open }; });
    list.sort(function(a,b){ return b.c-a.c || b.open-a.open || a.u.localeCompare(b.u); });
    var top=list.slice(0,3);
    var box=$('#weakBox');
    if(!arr.length){
      box.innerHTML='<p class="empty sm">오답노트를 기록하면 약점 단원 TOP 3가 자동으로 계산돼요.</p>';
    }else{
      var max=top.length? top[0].c : 1;
      var medals=['🥇','🥈','🥉'];
      var h='';
      top.forEach(function(t,i){
        h+='<div class="weak-row"><span class="weak-rank" aria-hidden="true">'+medals[i]+'</span>'
          +'<div class="weak-main"><div class="weak-top"><b>'+esc(t.u)+'</b><span>'+t.c+'건 <small>(복습 전 '+t.open+')</small></span></div>'
          +'<div class="weak-bar"><i style="width:'+Math.max(8,Math.round(t.c/max*100))+'%"></i></div></div></div>';
      });
      h+='<p class="hint">'+(sid? (sid==='__none__'?'학교 미지정':'선택한 학교') : '전체 학교')+' 오답노트 '+arr.length+'건 기준 · 오답이 많은 단원 순</p>';
      box.innerHTML=h;
    }
    var rb=$('#reasonBox');
    if(arr.length){
      rb.innerHTML='<span class="rb-lab">실수 유형</span>'+REASONS.filter(function(k){ return reasons[k]; }).map(function(k){
        return '<span class="rb-chip r-'+reasonKey(k)+'">'+esc(k)+' <b>'+reasons[k]+'</b></span>';
      }).join('');
    }else{ rb.innerHTML=''; }
  }

  function renderNotes(){
    var total=state.notes.length;
    var done=0; state.notes.forEach(function(n){ if(n.reviewDone) done++; });
    $('#sumTotal').textContent=total; $('#sumOpen').textContent=total-done; $('#sumDone').textContent=done;

    syncUnitFilter();
    syncUnitDatalist();

    var fs=$('#fSchool')? $('#fSchool').value : '';
    var fu=$('#fUnit')? $('#fUnit').value : '';
    var list=state.notes.filter(function(n){
      if(fs==='__none__'){ if(n.schoolId) return false; }
      else if(fs && n.schoolId!==fs) return false;
      if(fu && (((n.unit||'미분류').trim())||'미분류')!==fu) return false;
      if(nStatus==='open' && n.reviewDone) return false;
      if(nStatus==='done' && !n.reviewDone) return false;
      return true;
    });
    list.sort(function(a,b){ return String(b.createdAt||'').localeCompare(String(a.createdAt||'')); });

    var box=$('#noteList'); var h='';
    list.forEach(function(n){
      h+='<div class="note-card'+(n.reviewDone?' done':'')+'" data-nid="'+esc(n.id)+'">';
      h+='<div class="nc-top"><span class="nc-school">🏫 '+esc(n.schoolName||'미지정')+'</span>'+(n.subject?'<span class="nc-subj">'+esc(n.subject)+'</span>':'')+'<span class="nc-date">'+esc(fmtDate(n.createdAt))+'</span></div>';
      h+='<div class="nc-mid">'+(n.qno?'<b class="nc-q">Q'+esc(n.qno)+'</b>':'')+'<span class="nc-unit">'+esc(n.unit||'미분류')+'</span><span class="nc-reason r-'+reasonKey(n.reason)+'">'+esc(n.reason||'기타')+'</span>'+(n.reviewDone?'<span class="nc-done">✓ 복습 완료</span>':'')+'</div>';
      if(n.memo) h+='<p class="nc-memo">'+esc(n.memo)+'</p>';
      var meta=[];
      if(n.title) meta.push(n.title);
      if(n.folderLabel && n.folderLabel!==n.title) meta.push(n.folderLabel);
      else if(!n.title && !n.folderLabel){ var gl=[n.grade,n.term,n.subject].filter(Boolean).join(' '); if(gl) meta.push(gl); }
      if(meta.length) h+='<p class="nc-meta">'+esc(meta.join(' · '))+'</p>';
      h+='<div class="nc-btns"><button type="button" class="mini'+(n.reviewDone?' ghost':'')+'" data-nact="review">'+(n.reviewDone?'↩ 복습 되돌리기':'✓ 복습 완료')+'</button><button type="button" class="mini ghost danger" data-nact="del">삭제</button></div>';
      h+='</div>';
    });
    box.innerHTML=h;
    $('#noteEmpty').hidden = list.length>0;
    $('#noteCount').textContent = (list.length!==total)? ('표시 '+list.length+' / 전체 '+total+'건') : (total? total+'건':'');
    renderWeak();
  }

  $('#noteForm').addEventListener('submit', function(e){
    e.preventDefault();
    var sid=$('#nSchool').value;
    var sc=(sid && sid!=='__none__')? schoolById(sid) : null;
    var unit=($('#nUnit').value||'').trim().slice(0,40);
    if(!unit){ toast('단원을 입력하세요 (예: 도함수의 활용)'); $('#nUnit').focus(); return; }
    var qnoRaw=$('#nQno').value;
    var qno=(qnoRaw!=='' && !isNaN(+qnoRaw))? clampInt(qnoRaw,1,200) : null;
    var subject=$('#nSubject').value||'수학';
    var rc=$('#reasonRadios input[name="reason"]:checked');
    var reason=rc? rc.value : '계산 실수';
    var memo=($('#nMemo').value||'').trim().slice(0,300);
    state.notes.unshift({
      id:uid('n_'), schoolId: sc?sc.id:'', schoolName: sc?sc.name:'미지정',
      folderId:'', folderLabel:'', grade:'', term:'', subject:subject, title:'',
      qno:qno, unit:unit, reason:reason, memo:memo, reviewDone:false,
      createdAt:new Date().toISOString(), source:'manual'
    });
    saveState();
    $('#nUnit').value=''; $('#nQno').value=''; $('#nMemo').value='';
    renderNotes(); renderHeroStats();
    toast('오답노트에 저장했어요 — 내 기기에만 저장됩니다');
  });

  $('#noteList').addEventListener('click', function(e){
    var b=e.target.closest('[data-nact]'); if(!b) return;
    var card=e.target.closest('.note-card'); if(!card) return;
    var id=card.getAttribute('data-nid');
    var n=null; state.notes.forEach(function(x){ if(x.id===id) n=x; });
    if(!n) return;
    if(b.getAttribute('data-nact')==='review'){
      n.reviewDone=!n.reviewDone; saveState(); renderNotes();
      toast(n.reviewDone? '복습 완료로 표시했어요' : '복습 전으로 되돌렸어요');
    }else{
      confirmBox('이 오답노트를 삭제할까요?','삭제').then(function(ok){
        if(!ok) return;
        state.notes=state.notes.filter(function(x){ return x.id!==id; });
        saveState(); renderNotes(); renderHeroStats(); toast('오답노트를 삭제했어요');
      });
    }
  });
  $('#noteStatus').addEventListener('click', function(e){
    var b=e.target.closest('[data-st]'); if(!b) return;
    nStatus=b.getAttribute('data-st');
    $$('#noteStatus .fchipb').forEach(function(c){ var on=(c===b); c.classList.toggle('on',on); c.setAttribute('aria-pressed', on?'true':'false'); });
    renderNotes();
  });
  $('#fSchool').addEventListener('change', renderNotes);
  $('#fUnit').addEventListener('change', renderNotes);
  $('#weakSchool').addEventListener('change', renderWeak);

  /* ══════════════ 10. CSV · JSON 내보내기 / 가져오기 ══════════════ */
  function csvCell(v){ v=String(v==null?'':v); if(/[",\n\r]/.test(v)) v='"'+v.replace(/"/g,'""')+'"'; return v; }
  function parseCSV(text){
    text=String(text||'').replace(/^\uFEFF/,'');
    var rows=[], row=[], cur='', inQ=false;
    for(var i=0;i<text.length;i++){
      var c=text.charAt(i);
      if(inQ){
        if(c==='"'){ if(text.charAt(i+1)==='"'){ cur+='"'; i++; } else inQ=false; }
        else cur+=c;
      }else{
        if(c==='"') inQ=true;
        else if(c===','){ row.push(cur); cur=''; }
        else if(c==='\r'){ /* skip */ }
        else if(c==='\n'){ row.push(cur); rows.push(row); row=[]; cur=''; }
        else cur+=c;
      }
    }
    if(cur!=='' || row.length){ row.push(cur); rows.push(row); }
    return rows;
  }
  function downloadFile(name, mime, text){
    try{
      var blob=new Blob([text], { type:mime });
      var url=URL.createObjectURL(blob);
      var a=document.createElement('a'); a.href=url; a.download=name; a.rel='noopener noreferrer'; a.style.display='none';
      document.body.appendChild(a); a.click();
      setTimeout(function(){ try{ URL.revokeObjectURL(url); }catch(e){} if(a.parentNode) a.parentNode.removeChild(a); }, 5000);
    }catch(e){ toast('⚠️ 내보내기를 지원하지 않는 브라우저예요'); }
  }
  var CSV_HEAD=['id','학교','학년','학기','과목','시험','문항','단원','실수유형','메모','복습완료','생성일'];
  function exportCsv(){
    var rows=state.notes.map(function(n){
      return [n.id, n.schoolName||'', n.grade||'', n.term||'', n.subject||'', n.title||n.folderLabel||'', n.qno||'', n.unit||'', n.reason||'', n.memo||'', n.reviewDone?'Y':'N', n.createdAt||''];
    });
    var csv='\uFEFF'+[CSV_HEAD].concat(rows).map(function(r){ return r.map(csvCell).join(','); }).join('\r\n')+'\r\n';
    downloadFile('hakwon365_exam_notes_'+dateStamp()+'.csv', 'text/csv;charset=utf-8', csv);
    toast('오답노트 CSV를 내보냈어요 ('+state.notes.length+'건)');
  }
  function exportJson(){
    var data={ app:'hk365-exam', version:1, exportedAt:new Date().toISOString(), schools:state.schools, notes:state.notes, exams:state.exams, settings:state.settings };
    downloadFile('hakwon365_exam_backup_'+dateStamp()+'.json', 'application/json;charset=utf-8', JSON.stringify(data, null, 2));
    toast('전체 JSON 백업을 내보냈어요');
  }
  $('#expCsv').addEventListener('click', exportCsv);
  $('#expJson').addEventListener('click', exportJson);

  function mergeById(dst, src){
    var idx={}; dst.forEach(function(x){ if(x && x.id) idx[x.id]=x; });
    var added=0, updated=0;
    src.forEach(function(x){
      if(!x || typeof x!=='object') return;
      if(!x.id) x.id=uid('x_');
      if(idx[x.id]){
        for(var k in x){ if(k==='id') continue; idx[x.id][k]=x[k]; }
        updated++;
      }else{ dst.push(x); idx[x.id]=x; added++; }
    });
    return { added:added, updated:updated };
  }
  function mergeSchools(src){
    var added=0, updated=0;
    src.forEach(function(sc){
      if(!sc || typeof sc!=='object' || !normName(sc.name)) return;
      if(!Array.isArray(sc.folders)) sc.folders=[];
      sc.folders.forEach(function(f){ if(!f.id) f.id=uid('f_'); });
      if(!sc.id) sc.id=uid('s_');
      var ex=schoolById(sc.id);
      if(ex){ ex.name=normName(sc.name).slice(0,40)||ex.name; ex.folders=ex.folders||[]; mergeById(ex.folders, sc.folders); updated++; }
      else{ state.schools.push(sc); added++; }
    });
    return { added:added, updated:updated };
  }
  $('#impJsonBtn').addEventListener('click', function(){ pickerGuardUntil=Date.now()+180000; $('#impJson').click(); });
  $('#impJson').addEventListener('change', function(e){
    pickerGuardUntil=0;
    var f=e.target.files && e.target.files[0]; e.target.value='';
    if(!f) return;
    if(vault.exists && vault.locked){ toast('🔒 먼저 잠금을 해제해 주세요'); return; }
    var jext=((f.name||'').match(/\.([a-z0-9]+)$/i)||[])[1]||'';
    if(jext.toLowerCase()!=='json'){ toast('🛡️ JSON 백업 파일(.json)만 가져올 수 있어요'); return; }
    if((f.size||0) > VAULT.MAX_IMPORT){ toast('⚠️ JSON 파일이 너무 큽니다 (3MB 이하)'); return; }
    var fr=new FileReader();
    fr.onload=function(){
      try{
        var o=JSON.parse(String(fr.result||''));
        if(!o || typeof o!=='object' || (!Array.isArray(o.schools) && !Array.isArray(o.notes) && !Array.isArray(o.exams))) throw new Error('bad');
        var nS=Array.isArray(o.schools)? mergeSchools(o.schools) : { added:0, updated:0 };
        var nN=Array.isArray(o.notes)? mergeById(state.notes, o.notes) : { added:0, updated:0 };
        var nE=Array.isArray(o.exams)? mergeById(state.exams, o.exams) : { added:0, updated:0 };
        state=normalizeState(state); saveState();
        refreshAll(); renderOmr(); renderKey();
        toast('JSON 백업 가져오기 완료 — 학교 +'+nS.added+' · 오답 +'+nN.added+'건 · 채점 +'+nE.added+'건');
      }catch(err){ toast('⚠️ JSON 백업 파일을 읽을 수 없어요'); }
    };
    fr.onerror=function(){ toast('⚠️ 파일을 읽을 수 없어요'); };
    fr.readAsText(f,'utf-8');
  });

  $('#impCsvBtn').addEventListener('click', function(){ pickerGuardUntil=Date.now()+180000; $('#impCsv').click(); });
  $('#impCsv').addEventListener('change', function(e){
    pickerGuardUntil=0;
    var f=e.target.files && e.target.files[0]; e.target.value='';
    if(!f) return;
    if(vault.exists && vault.locked){ toast('🔒 먼저 잠금을 해제해 주세요'); return; }
    var cext=((f.name||'').match(/\.([a-z0-9]+)$/i)||[])[1]||'';
    if(cext.toLowerCase()!=='csv'){ toast('🛡️ CSV 파일(.csv)만 가져올 수 있어요'); return; }
    if((f.size||0) > VAULT.MAX_IMPORT){ toast('⚠️ CSV 파일이 너무 큽니다 (3MB 이하)'); return; }
    var fr=new FileReader();
    fr.onload=function(){
      try{
        var rows=parseCSV(String(fr.result||''));
        if(rows.length<2) throw new Error('empty');
        var head=rows[0].map(function(h){ return String(h||'').trim(); });
        function col(name){ var i=head.indexOf(name); return i; }
        var iId=col('id'), iSchool=col('학교'), iGrade=col('학년'), iTerm=col('학기'), iSubj=col('과목'), iTitle=col('시험'),
            iQ=col('문항'), iUnit=col('단원'), iReas=col('실수유형'), iMemo=col('메모'), iDone=col('복습완료'), iDate=col('생성일');
        if(iUnit<0) throw new Error('bad header');
        function get(row,i){ return i>=0? String(row[i]==null?'':row[i]).trim() : ''; }
        var added=0;
        for(var r=1;r<rows.length;r++){
          var row=rows[r]; if(!row || !row.length) continue;
          var nonzero=false; for(var c=0;c<row.length;c++){ if(String(row[c]||'').trim()){ nonzero=true; break; } }
          if(!nonzero) continue;
          var unit=get(row,iUnit); if(!unit) continue;
          var schoolName=get(row,iSchool)||'미지정';
          var sc=null;
          if(schoolName!=='미지정'){
            var key=schoolName.replace(/\s+/g,'').toLowerCase();
            sc=state.schools.filter(function(s){ return s.name.replace(/\s+/g,'').toLowerCase()===key; })[0]||null;
            if(!sc){ sc={ id:uid('s_'), name:schoolName.slice(0,40), createdAt:new Date().toISOString(), folders:[] }; state.schools.push(sc); }
          }
          var rowId=get(row,iId);
          var newId=(rowId && !state.notes.some(function(n){ return n.id===rowId; }))? rowId : uid('n_');
          var dt=get(row,iDate);
          state.notes.unshift({
            id:newId, schoolId: sc?sc.id:'', schoolName:schoolName,
            folderId:'', folderLabel:'', grade:get(row,iGrade), term:get(row,iTerm), subject:get(row,iSubj)||'수학',
            title:get(row,iTitle), qno: (get(row,iQ) && !isNaN(+get(row,iQ)))? Math.round(+get(row,iQ)) : null,
            unit:unit.slice(0,40), reason:get(row,iReas)||'기타', memo:get(row,iMemo).slice(0,300),
            reviewDone: /^(y|yes|true|1|o)$/i.test(get(row,iDone)),
            createdAt: (dt && !isNaN(Date.parse(dt)))? dt : new Date().toISOString(),
            source:'import'
          });
          added++;
        }
        if(!added) throw new Error('none');
        saveState(); refreshAll();
        toast('오답노트 CSV 가져오기 완료 — '+added+'건 추가');
      }catch(err){ toast('⚠️ CSV 파일을 읽을 수 없어요 (이 앱에서 내보낸 형식인지 확인하세요)'); }
    };
    fr.onerror=function(){ toast('⚠️ 파일을 읽을 수 없어요'); };
    fr.readAsText(f,'utf-8');
  });

  /* ══════════════ 11. 탭 전환 ══════════════ */
  var TABS=['schools','paper','omr','notes','sec'];
  function setTab(name){
    if(TABS.indexOf(name)<0) name='schools';
    $$('.tab').forEach(function(t){
      var on=(t.getAttribute('data-tab')===name);
      t.setAttribute('aria-selected', on?'true':'false');
      t.tabIndex=on?0:-1;
    });
    $$('.panel').forEach(function(p){ p.classList.toggle('active', p.id==='panel-'+name); });
    try{ history.replaceState(null,'','#'+name); }catch(e){}
  }
  $('.tabs').addEventListener('click', function(e){
    var t=e.target.closest('.tab'); if(!t) return;
    setTab(t.getAttribute('data-tab')); window.scrollTo(0,0);
  });
  $('.tabs').addEventListener('keydown', function(e){
    var tabs=$$('.tab'); var i=tabs.indexOf(document.activeElement); if(i<0) return;
    if(e.key==='ArrowRight' || e.key==='ArrowLeft'){
      e.preventDefault();
      var ni=(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      tabs[ni].focus(); setTab(tabs[ni].getAttribute('data-tab'));
    }
  });

  /* ══════════════ 12. 기본 보호 (입력·메모·복사는 자유 · 보안 설정에 따라 토글) ══════════════ */
  (function shield(){
    var ALLOW='input,textarea,select,option,[contenteditable="true"],.allow-select,a,button,label';
    function inAllow(t){ try{ return !!(t && t.closest && t.closest(ALLOW)); }catch(e){ return false; } }
    document.addEventListener('contextmenu', function(e){
      if(!sec.suppressCopy) return;
      if(inAllow(e.target)) return;
      e.preventDefault(); toast('🔒 무단 복제가 제한된 화면이에요 (내 메모 입력·복사는 자유)');
    });
    document.addEventListener('dragstart', function(e){ if(sec.suppressCopy && !inAllow(e.target)) e.preventDefault(); });
    document.addEventListener('copy', function(e){
      if(!sec.suppressCopy) return;
      if(inAllow(e.target)) return;
      e.preventDefault(); toast('🔒 본문 복사는 제한됩니다 — 내 메모·입력칸 복사는 자유');
    });
    document.addEventListener('keydown', function(e){
      var k=e.key? e.key.toLowerCase() : '';
      var mod=e.ctrlKey||e.metaKey;
      if(mod && k==='u'){ e.preventDefault(); }
      if(mod && k==='s'){ e.preventDefault(); toast('💾 내 기록은 [🔒 보안] 탭의 암호화 백업(.enc.json)이나 [오답노트] JSON 백업으로 저장하세요'); }
      if(mod && k==='p' && sec.suppressPrint){ e.preventDefault(); toast('🖨 인쇄가 제한되어 있어요 — [🔒 보안] 탭에서 해제할 수 있습니다'); }
      if(k==='f12'){ e.preventDefault(); }
    });
    /* 외부 iframe 도용 방어 (같은 출처·로컬 미리보기는 허용) — CSP frame-ancestors는 메타에서 무시되므로 JS로 보완 */
    try{
      if(window.top!==window.self){
        var same=false;
        try{ same=(window.top.location.origin===window.location.origin); }catch(x){ same=false; }
        if(!same){
          document.documentElement.style.display='none';
          try{ window.top.location=window.location.href; }catch(x){}
        }
      }
    }catch(e){}
  })();

  /* ══════════════ 12-B. 🔐 잠금 화면 · 자동 잠금 · 보안 현황 ══════════════ */
  function applyPrivacyClasses(){
    try{
      document.body.classList.toggle('sec-wm', !!sec.watermark);
      document.body.classList.toggle('sec-nocopy', !!sec.suppressCopy);
      document.body.classList.toggle('sec-noprint', !!sec.suppressPrint);
    }catch(e){}
  }
  function showPrivacy(){ var p=$('#privacyOv'); if(p) p.hidden=false; }
  function hidePrivacy(){ var p=$('#privacyOv'); if(p) p.hidden=true; }

  function showLockOverlay(reason){
    var ov=$('#lockOv'); if(!ov) return;
    ov.hidden=false;
    document.body.classList.add('is-locked');
    var p=$('#unlockPass'); if(p) p.value='';
    var m=$('#unlockMsg'); if(m) m.textContent='';
    var sub=$('#lockSub');
    if(sub) sub.textContent = (reason==='hidden') ? '탭을 벗어나서 자동으로 잠겼습니다 — 비밀번호를 입력하면 다시 복호화됩니다.' : (reason==='idle' ? ('입력이 없어 '+sec.autoLockMin+'분 뒤 자동으로 잠겼습니다 — 비밀번호를 입력해 주세요.') : '비밀번호(PIN·패스프레이즈)를 입력하면 이 기기의 시험 기록이 복호화됩니다.');
    updateLockoutUi();
    try{ if(!lockMeta.until || Date.now()>=lockMeta.until){ setTimeout(function(){ var p2=$('#unlockPass'); if(p2 && !$('#lockOv').hidden) p2.focus(); }, 80); } }catch(e){}
  }
  function hideLockOverlay(){
    var ov=$('#lockOv'); if(ov) ov.hidden=true;
    document.body.classList.remove('is-locked');
    if(lockTickTimer){ clearInterval(lockTickTimer); lockTickTimer=null; }
  }
  function updateLockoutUi(){
    var left = Math.ceil((lockMeta.until - Date.now())/1000);
    var inp=$('#unlockPass'), btn=$('#unlockBtn'), msg=$('#unlockMsg');
    if(left>0){
      if(inp) inp.disabled=true;
      if(btn) btn.disabled=true;
      if(msg) msg.textContent='🚫 연속 오입력 '+lockMeta.fails+'회 — '+left+'초 동안 입력이 잠깁니다.';
      if(!lockTickTimer){ lockTickTimer=setInterval(updateLockoutUi, 500); }
    }else{
      if(lockTickTimer){ clearInterval(lockTickTimer); lockTickTimer=null; }
      if(inp) inp.disabled=false;
      if(btn){ btn.disabled=false; btn.textContent='🔓 잠금 해제'; }
      if(msg && msg.textContent.indexOf('🚫')===0) msg.textContent='잠금이 풀렸어요 — 비밀번호를 다시 입력하세요.';
    }
  }

  var unlocking=false;
  async function doUnlock(){
    if(!vault.exists || unlocking) return;
    var left=Math.ceil((lockMeta.until - Date.now())/1000);
    if(left>0){ updateLockoutUi(); return; }
    var pass=$('#unlockPass')? $('#unlockPass').value : '';
    if(!pass){ if($('#unlockMsg')) $('#unlockMsg').textContent='비밀번호를 입력하세요'; return; }
    unlocking=true;
    var btn=$('#unlockBtn');
    if(btn){ btn.disabled=true; btn.textContent='🔐 키 유도·복호화 중… (PBKDF2 210,000회)'; }
    var res={ ok:false };
    try{ res = await tryUnlock(pass); }catch(e){ res={ ok:false }; }
    unlocking=false;
    if(res.ok){
      if(btn){ btn.disabled=false; btn.textContent='🔓 잠금 해제'; }
      hideLockOverlay();
      afterUnlock();
      toast('🔓 잠금 해제 — AES-256-GCM 복호화 완료');
    }else{
      lockMeta.fails++;
      var lockNow=false;
      if(lockMeta.fails>=5 && lockMeta.fails%5===0){ lockMeta.until=Date.now()+backoffMs(lockMeta.fails); lockNow=true; }
      saveLockMeta();
      if(btn){ btn.disabled=false; btn.textContent='🔓 잠금 해제'; }
      var m=$('#unlockMsg');
      if(lockNow){
        if(m) m.textContent='🚫 '+lockMeta.fails+'회 연속 오입력 — '+Math.round(backoffMs(lockMeta.fails)/1000)+'초 동안 입력이 잠깁니다.';
      }else{
        var nextLock=5-(lockMeta.fails%5);
        if(m) m.textContent='❌ 비밀번호가 올바르지 않습니다. (앞으로 '+nextLock+'회 더 틀리면 잠금)';
      }
      updateLockoutUi();
      try{ $('#unlockPass').select(); }catch(e){}
    }
  }

  function afterUnlock(){
    omr.qCount = clampInt((state.settings && state.settings.qCount) || 25, 1, 60);
    var qi=$('#qCountInput'); if(qi) qi.value=omr.qCount;
    omr.answers={}; omr.key={}; omr.subjWritten={}; omr.subjMarks={}; omr.graded=null; omr.lastAutoTitle='';
    savedWrong={}; wrongDraft={};
    refreshAll();
    renderOmr(); renderKey(); updateOmrCount();
    $$('#qChips .qchip').forEach(function(c){ c.classList.toggle('on', +c.getAttribute('data-n')===omr.qCount); });
    onFolderChange();
    renderViewer(); renderVaultFiles(); renderSecPanel(); applyPrivacyClasses();
    lastActivity=Date.now();
  }

  function secTile(cls,label,strong,em){ return '<div class="s2-tile '+cls+'"><b>'+label+'</b><strong>'+strong+'</strong>'+(em?'<em>'+em+'</em>':'')+'</div>'; }
  function renderSecPanel(){
    var st=$('#secStatus');
    if(st){
      var encCls, encTxt, encEm;
      if(!cryptoOk){ encCls='bad'; encTxt='Web Crypto 불가'; encEm='HTTPS에서만 작동'; }
      else if(vault.exists && !vault.locked){ encCls='ok'; encTxt='AES-256-GCM ON'; encEm='PBKDF2-SHA256 '+((vault.kdfMeta && +vault.kdfMeta.iterations)? (+vault.kdfMeta.iterations).toLocaleString('ko-KR') : '210,000')+'회 · 잠금 해제됨'; }
      else if(vault.exists && vault.locked){ encCls='warn'; encTxt='🔒 잠김 (암호문)'; encEm='AES-256-GCM · 비밀번호 대기'; }
      else { encCls='bad'; encTxt='🔓 평문 모드'; encEm='암호화 금고 미설정'; }
      var netOn=cspConnectBlocked();
      var autoTxt = vault.exists ? (sec.autoLockMin+'분' + (sec.lockOnHide?' · 탭 전환 즉시':'')) : '금고 설정 후 작동';
      var filesCnt=(state.vaultFiles||[]).length;
      var h='';
      h+=secTile(encCls,'🔐 암호화 금고', encTxt, encEm);
      h+=secTile(netOn?'ok':'warn','🚫 외부 통신', netOn?'차단 ON (0바이트)':'차단 확인 불가', "CSP connect-src 'none'");
      h+=secTile(vault.exists?'ok':'warn','⏱ 자동 잠금', esc(autoTxt), vault.exists? ('오입력 '+lockMeta.fails+'회 · 5회마다 지수 백오프') : '평문 모드');
      h+=secTile(vault.exists?'ok':'warn','🕒 마지막 잠금', sec.lastLockAt? esc(fmtDate(sec.lastLockAt)) : '기록 없음', '이 기기 안에서만');
      h+=secTile('','💾 저장 용량', '<span id="s2Storage">'+esc(secStorageTxt)+'</span>', 'IndexedDB + localStorage');
      h+=secTile('','🗂 금고 보관 파일', filesCnt+'개', 'PDF·사진 AES-256-GCM');
      st.innerHTML=h;
    }

    var vb=$('#vaultBox');
    if(vb){
      var vh='';
      if(!cryptoOk){
        vh+='<div class="vault-st plain"><span class="vs-ic">⚠️</span><div><b>이 환경에서는 암호화를 쓸 수 없습니다</b><small>HTTPS(또는 localhost)에서 Web Crypto가 필요합니다.</small></div></div>';
      }else if(!vault.exists){
        vh+='<div class="vault-st plain"><span class="vs-ic">🔓</span><div><b>아직 암호화 금고가 없습니다 — 지금은 평문(localStorage) 저장</b><small>비밀번호를 설정하면 이 기기의 폴더·오답노트·채점 기록을 AES-256-GCM 암호문으로만 저장합니다.</small></div></div>';
        vh+='<div class="pw-grid">'
          +'<label class="pw-lab" for="setPass1">새 비밀번호 <em>6자 이상 · PIN·패스프레이즈</em></label><input id="setPass1" class="inp sm" type="password" autocomplete="new-password" maxlength="128" placeholder="예) 6자 이상">'
          +'<label class="pw-lab" for="setPass2">새 비밀번호 확인</label><input id="setPass2" class="inp sm" type="password" autocomplete="new-password" maxlength="128" placeholder="한 번 더 입력">'
          +'</div>'
          +'<div class="vault-lockbar"><button type="button" class="btn-gold" data-sec-act="create">🔐 비밀번호 설정 · 암호화 시작</button></div>'
          +'<p class="hint">PBKDF2-SHA256 <b>210,000회</b> + 랜덤 16바이트 salt → <b>AES-256-GCM</b>(랜덤 12바이트 IV). 비밀번호는 <b>어디에도 저장·전송하지 않으며</b>, 잊으면 복구할 수 없습니다.</p>';
      }else if(vault.locked){
        vh+='<div class="vault-st locked"><span class="vs-ic">🔒</span><div><b>암호화 금고가 잠겨 있습니다</b><small>잠금을 해제해야 폴더·오답노트·채점 기록이 복호화됩니다.</small></div></div>'
          +'<div class="vault-lockbar"><button type="button" class="btn-gold" data-sec-act="unlock-open">🔓 잠금 해제 화면 열기</button></div>';
      }else{
        vh+='<div class="vault-st"><span class="vs-ic">✅</span><div><b>AES-256-GCM 암호화 사용 중 · 잠금 해제됨</b><small>PBKDF2-SHA256 '+((vault.kdfMeta && +vault.kdfMeta.iterations)? (+vault.kdfMeta.iterations).toLocaleString('ko-KR') : '210,000')+'회 · salt 16B · IV 12B · 저장: 이 기기 IndexedDB</small></div></div>';
        vh+='<div class="vault-lockbar"><button type="button" class="mini" data-sec-act="lock-now">🔒 지금 잠금</button><button type="button" class="mini ghost" data-sec-act="change-open">🔑 비밀번호 변경</button></div>';
        if(vaultUi.mode==='change'){
          vh+='<div class="pw-grid">'
            +'<label class="pw-lab" for="chgOld">현재 비밀번호</label><input id="chgOld" class="inp sm" type="password" autocomplete="off" maxlength="128">'
            +'<label class="pw-lab" for="chgNew1">새 비밀번호 <em>6자 이상</em></label><input id="chgNew1" class="inp sm" type="password" autocomplete="new-password" maxlength="128">'
            +'<label class="pw-lab" for="chgNew2">새 비밀번호 확인</label><input id="chgNew2" class="inp sm" type="password" autocomplete="new-password" maxlength="128">'
            +'</div><div class="vault-lockbar"><button type="button" class="mini gold" data-sec-act="change-save">🔑 비밀번호 변경 저장</button><button type="button" class="mini ghost" data-sec-act="change-cancel">취소</button></div>'
            +'<p class="hint">비밀번호를 바꾸면 <b>금고에 보관한 PDF·사진 파일까지 새 키로 다시 암호화</b>합니다.</p>';
        }
      }
      vb.innerHTML=vh;
    }

    var sel=$('#secAutoMin'); if(sel) sel.value=String(sec.autoLockMin);
    [['#secLockOnHide','lockOnHide'],['#secWatermark','watermark'],['#secSuppressCopy','suppressCopy'],['#secSuppressPrint','suppressPrint']].forEach(function(p){ var el=$(p[0]); if(el) el.checked=!!sec[p[1]]; });
    var ql=$('#quickLockBtn'); if(ql) ql.hidden = !(vault.exists && !vault.locked);
    refreshStorageEstimate();
  }

  async function doCreateVault(){
    if(!cryptoOk){ toast('이 환경에서는 암호화를 쓸 수 없어요 (HTTPS 필요)'); return; }
    var p1=$('#setPass1')? $('#setPass1').value : '', p2=$('#setPass2')? $('#setPass2').value : '';
    if(p1.length<6){ toast('비밀번호는 6자 이상이어야 해요'); try{ $('#setPass1').focus(); }catch(e){} return; }
    if(p1!==p2){ toast('두 비밀번호가 서로 달라요'); try{ $('#setPass2').focus(); }catch(e){} return; }
    var btn=$('[data-sec-act="create"]'); if(btn){ btn.disabled=true; btn.textContent='🔐 키 만드는 중… (PBKDF2 210,000회)'; }
    var ok=false;
    try{ ok = await createVault(p1); }catch(e){ ok=false; }
    if(ok){
      renderSecPanel(); applyPrivacyClasses();
      toast('🔐 AES-256-GCM 암호화 금고를 만들었어요 — 새로고침하면 잠금 화면이 나타납니다');
    }else{
      renderSecPanel();
      toast('⚠️ 암호화 금고를 만들지 못했어요 — 이 브라우저의 저장 공간을 확인하세요');
    }
  }
  async function doChangePass(){
    var o=$('#chgOld')? $('#chgOld').value : '', n1=$('#chgNew1')? $('#chgNew1').value : '', n2=$('#chgNew2')? $('#chgNew2').value : '';
    if(!o){ toast('현재 비밀번호를 입력하세요'); return; }
    if(n1.length<6){ toast('새 비밀번호는 6자 이상이어야 해요'); return; }
    if(n1!==n2){ toast('새 비밀번호 두 개가 서로 달라요'); return; }
    var btn=$('[data-sec-act="change-save"]'); if(btn){ btn.disabled=true; btn.textContent='🔑 다시 암호화 중…'; }
    var res={ ok:false, msg:'' };
    try{ res=await changePassphrase(o, n1); }catch(e){ res={ ok:false, msg:'비밀번호 변경에 실패했어요' }; }
    vaultUi.mode='idle';
    renderSecPanel();
    toast(res.ok? '🔑 비밀번호를 바꿨어요 — 금고·보관 파일을 새 키로 다시 암호화했습니다' : ('⚠️ '+(res.msg||'비밀번호 변경에 실패했어요')));
  }

  async function exportEncBackup(){
    if(!vault.exists || !vault.rec){ toast('먼저 암호화 금고를 설정하세요'); return; }
    try{ await flushVault(); }catch(e){}
    var rec=vault.rec;
    var out={ app:'hk365-exam-vault', version:2, exportedAt:new Date().toISOString(), kdf:rec.kdf, cipher:{ name:'AES-GCM', iv:rec.iv, tagLength:128 }, data:rec.ct, note:'AES-256-GCM 암호문 · 비밀번호 없이는 복호화 불가 · 폴더·오답노트·채점 기록 포함(금고 보관 PDF·사진 제외)' };
    downloadFile('hakwon365_exam_vault_backup_'+dateStamp()+'.enc.json', 'application/json;charset=utf-8', JSON.stringify(out));
    toast('🔐 암호화 백업(.enc.json)을 내보냈어요');
  }
  (function wireEncImport(){
    var inp=$('#impEnc'); if(!inp) return;
    inp.addEventListener('change', function(e){
      pickerGuardUntil=0;
      var f=e.target.files && e.target.files[0]; e.target.value='';
      if(!f) return;
      if(vault.exists && vault.locked){ toast('🔒 먼저 잠금을 해제해 주세요'); return; }
      var ext=((f.name||'').match(/\.([a-z0-9]+)$/i)||[])[1]||'';
      if(ext.toLowerCase()!=='json'){ toast('🛡️ 암호화 백업은 .enc.json 파일만 가져올 수 있어요'); return; }
      if((f.size||0) > VAULT.MAX_IMPORT){ toast('⚠️ 암호화 백업 파일이 너무 큽니다 (3MB 이하)'); return; }
      var pass=$('#backupPass')? $('#backupPass').value : '';
      if(!pass){ toast('가져올 백업의 비밀번호를 먼저 입력하세요'); return; }
      var fr=new FileReader();
      fr.onload=async function(){
        try{
          var o=JSON.parse(String(fr.result||''));
          if(!o || o.app!=='hk365-exam-vault' || !o.kdf || !o.data) throw new Error('bad');
          var iter=Math.max(100000, Math.min(2000000, +o.kdf.iterations||VAULT.KDF_ITER));
          var key=await deriveVaultKey(pass, bytesFromB64(o.kdf.salt), iter);
          var pt=await aesGcmDecrypt(key, bytesFromB64(o.cipher&&o.cipher.iv), bytesFromB64(o.data), VAULT.AAD_STATE);
          var obj=null; try{ obj=JSON.parse(td(pt)); }catch(x){ obj=null; }
          try{ pt.fill(0); }catch(x){}
          if(!obj) throw new Error('dec');
          var inc=normalizeState(obj);
          var nS=mergeSchools(inc.schools||[]);
          var nN=mergeById(state.notes, inc.notes||[]);
          var nE=mergeById(state.exams, inc.exams||[]);
          state=normalizeState(state); saveState(); refreshAll(); renderOmr(); renderKey(); renderVaultFiles();
          toast('🔓 암호화 백업을 복호화해 합쳤어요 — 학교 +'+nS.added+' · 오답 +'+nN.added+'건 · 채점 +'+nE.added+'건');
        }catch(err){ toast('⚠️ 백업 비밀번호가 맞지 않거나 파일이 손상됐어요'); }
      };
      fr.onerror=function(){ toast('⚠️ 파일을 읽을 수 없어요'); };
      fr.readAsText(f,'utf-8');
    });
  })();

  var wiping=false;
  async function wipeAll(){
    if(wiping) return;
    var ok=await confirmBox('🔐 이 기기의 모든 시험 기록 · 오답노트 · 암호화 금고 · 보관 파일을 완전히 삭제합니다. 계속할까요?','다음 단계'); if(!ok) return;
    ok=await confirmBox('⚠️ 마지막 확인 — 되돌릴 수 없습니다. IndexedDB · localStorage · sessionStorage의 이 앱 데이터를 모두 지웁니다.','완전 삭제'); if(!ok) return;
    wiping=true;
    try{ await wipeAllNow(); }finally{ wiping=false; }
    toast('🧹 모든 데이터와 암호화 금고를 완전히 삭제했어요');
  }
  async function wipeAllNow(){
    if(vaultSaveChain){ try{ await vaultSaveChain; }catch(e){} }
    lockEpoch++;
    vault.key=null; vault.exists=false; vault.locked=false; vault.rec=null; vault.kdfMeta=null; vault.updatedAt='';
    try{ await idbDeleteDb(); }catch(e){}
    try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf('hk365')===0){ try{ localStorage.removeItem(k); }catch(e){} } }); }catch(e){}
    try{ sessionStorage.clear(); }catch(e){}
    wipeSensitiveMemory();
    lockMeta={ fails:0, until:0 }; sec=defaultSec();
    hideLockOverlay(); hidePrivacy(); applyPrivacyClasses();
    clearSensitiveDom();
    refreshAll(); renderOmr(); renderKey(); renderViewer(); renderVaultFiles(); renderSecPanel();
    setTab('schools');
  }

  (function wireSecurity(){
    var panel=$('#panel-sec');
    if(panel){
      panel.addEventListener('click', function(e){
        var b=e.target.closest('[data-sec-act]'); if(!b) return;
        var act=b.getAttribute('data-sec-act');
        if(act==='lock-now'){ lockApp('manual'); return; }
        if(act==='unlock-open'){ showLockOverlay('manual'); return; }
        if(act==='create'){ doCreateVault(); return; }
        if(act==='change-open'){ vaultUi.mode='change'; renderSecPanel(); return; }
        if(act==='change-cancel'){ vaultUi.mode='idle'; renderSecPanel(); return; }
        if(act==='change-save'){ doChangePass(); return; }
        if(act==='backup-export'){ exportEncBackup(); return; }
        if(act==='backup-import'){ pickerGuardUntil=Date.now()+180000; var ie=$('#impEnc'); if(ie) ie.click(); return; }
        if(act==='wipe'){ wipeAll(); return; }
      });
      panel.addEventListener('change', function(e){
        var t=e.target;
        if(t && t.getAttribute && t.getAttribute('data-sec-set')){
          var key=t.getAttribute('data-sec-set');
          if(key==='autoLockMin'){ sec.autoLockMin=clampInt(t.value, 1, 60); }
          else { sec[key]=!!t.checked; }
          saveSec(); applyPrivacyClasses(); renderSecPanel(); lastActivity=Date.now();
          toast('보안 설정을 저장했어요');
        }
      });
    }
    var sr=$('#secRefresh'); if(sr) sr.addEventListener('click', function(){ renderSecPanel(); refreshStorageEstimate(); toast('보안 현황을 새로고침했어요'); });

    var lf=$('#unlockForm'); if(lf) lf.addEventListener('submit', function(e){ e.preventDefault(); doUnlock(); });
    var lw=$('#lockWipeBtn'); if(lw) lw.addEventListener('click', function(){ wipeAll(); });
    var ql=$('#quickLockBtn'); if(ql) ql.addEventListener('click', function(){ lockApp('manual'); });

    /* 활동 감지 → 자동 잠금 타이머 리셋 */
    ['pointerdown','keydown','touchstart','scroll','input','focusin'].forEach(function(ev){ document.addEventListener(ev, function(){ lastActivity=Date.now(); }, { passive:true, capture:true }); });
    window.addEventListener('focus', function(){ lastActivity=Date.now(); pickerGuardUntil=0; if(!document.hidden) hidePrivacy(); });
    setInterval(function(){
      if(!vault.exists || vault.locked) return;
      var min=+sec.autoLockMin||5;
      if(Date.now()-lastActivity > min*60000) lockApp('idle');
    }, 5000);
    document.addEventListener('visibilitychange', function(){
      if(document.hidden){
        showPrivacy();
        if(vault.exists && !vault.locked && sec.lockOnHide){
          if(Date.now() < pickerGuardUntil){ /* 파일 선택 중: 잠그지 않고 화면만 가림 */ }
          else lockApp('hidden');
        }
      }else{
        hidePrivacy();
        lastActivity=Date.now();
      }
    });
  })();

  /* ══════════════ 13. 초기화 ══════════════ */
  function init(){
    $('#nSubject').innerHTML=opts(SUBJECTS,'수학');
    renderSchoolPicker();
    $('#qCountInput').value=omr.qCount;
    renderTimer();
    renderOmr(); renderKey();
    applyPrivacyClasses();
    initVault().then(function(){
      var h=(location.hash||'').replace('#','');
      if(vault.exists){
        showLockOverlay('load');
        renderSecPanel();
        if(TABS.indexOf(h)>=0) setTab(h);
      }else{
        refreshAll();   // renderHeroStats·renderSchools(syncSelects 포함)·renderNotes·renderHistory
        setQCount(omr.qCount);
        onFolderChange();
        renderViewer();
        renderVaultFiles();
        renderSecPanel();
        if(TABS.indexOf(h)>=0) setTab(h);
      }
    }).catch(function(){
      vault.exists=false; vault.locked=false; state=loadLegacyState();
      refreshAll(); setQCount(omr.qCount); onFolderChange(); renderViewer(); renderVaultFiles(); renderSecPanel();
    });
  }
  init();
})();
