(function () {
  'use strict';
  if (typeof GIB_CONFIG === 'undefined') { alert('Error: config.js tidak ditemukan!'); return; }

  var $ = function (id) { return document.getElementById(id); };

  var lockScreen         = $('lock-screen');
  var formLock           = $('form-lock');
  var passInput          = $('pass-input');
  var appContainer       = $('app');
  var sidebar            = $('sidebar');
  var sidebarOverlay     = $('sidebar-overlay');
  var btnHamburger       = $('btn-hamburger');
  var sidebarNewBtn      = $('sidebar-new-btn');
  var sidebarHistory     = $('sidebar-history');
  var sidebarSettingsBtn = $('sidebar-settings-btn');
  var settingsModal      = $('settings-modal');
  var btnCloseSettings   = $('btn-close-settings');
  var btnHeaderBack      = $('btn-header-back');
  var keyListContainer   = $('key-list');
  var btnShowAddKey      = $('btn-add-key');
  var addKeyArea         = $('area-key');
  var newKeyInput        = $('new-key');
  var btnSaveNewKey      = $('btn-save-key');
  var btnInfoKey         = $('btn-info-key');
  var btnOpenGroq        = $('btn-open-groq');
  var profilListContainer= $('profil-list');
  var btnShowAddProfil   = $('btn-add-profil');
  var addProfilArea      = $('area-profil');
  var newProfilInput     = $('new-profil-name');
  var btnSaveNewProfil   = $('btn-save-profil');
  var promptListContainer= $('prompt-list');
  var btnShowAddPrompt   = $('btn-add-prompt');
  var addPromptArea      = $('area-prompt');
  var newPromptText      = $('new-prompt-text');
  var btnSaveNewPrompt   = $('btn-save-prompt');
  var tabBtnKey          = $('stab-key');
  var tabBtnModel        = $('stab-model');
  var tabBtnProfil       = $('stab-profil');
  var tabBtnPrompt       = $('stab-prompt');
  var tabContentKey      = $('sc-key');
  var tabContentModel    = $('sc-model');
  var tabContentProfil   = $('sc-profil');
  var tabContentPrompt   = $('sc-prompt');
  var customModelInput   = $('custom-model');
  var btnSaveCustomModel = $('btn-custom-model');
  var chatBox            = $('chat-box');
  var chatInput          = $('chat-input');
  var btnSend            = $('btn-send');
  var homeSearch         = $('home-search');
  var btnGo              = $('btn-go');
  var browserView        = $('browser-view');
  var browserIframe      = $('browser-iframe');
  var browserUrlBar      = $('browser-url-bar');
  var btnNavBack         = $('btn-nav-back');
  var btnNavForward      = $('btn-nav-forward');
  var btnNavRefresh      = $('btn-nav-refresh');
  var btnModeSearch      = $('btn-mode-search');
  var btnModeAI          = $('btn-mode-ai');
  var homeScreen         = $('home-screen');
  var chatView           = $('chat-view');
  var chatBottom         = $('chat-bottom');
  var confirmModal       = $('confirm-modal');
  var confirmMsg         = $('confirm-msg');
  var btnConfirmYes      = $('btn-yes');
  var btnConfirmNo       = $('btn-no');
  var imgInput           = $('img-input');
  var btnAttachImg       = $('btn-attach-img');
  var imgPreviewWrap     = $('img-preview-wrap');
  var imgPreview         = $('img-preview');
  var imgPreviewName     = $('img-preview-name');
  var btnClearImg        = $('btn-clear-img');

  var API_URL       = GIB_CONFIG.API_URL;
  var VISION_MODELS = ['qwen/qwen3.8-27b'];

  var pendingImageBase64 = null;
  var pendingImageMime   = null;
  var riwayat            = [];
  var lastUserMessage    = '';
  var currentChatId      = null;

  /* ══════════════════════════════════════
     UTILS
  ══════════════════════════════════════ */
  function escapeHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }
  function fallbackCopy(text, cb) {
    var ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();
    try{document.execCommand('copy');cb();}catch(e){alert('Gagal menyalin.');}
    document.body.removeChild(ta);
  }
  window.copyCode = function(codeId, btn) {
    var text=window[codeId];if(!text)return;
    function ok(){var t=btn.innerText;btn.innerText='✅ Tersalin!';setTimeout(function(){btn.innerText=t;},2000);}
    if(navigator.clipboard){navigator.clipboard.writeText(text).then(ok).catch(function(){fallbackCopy(text,ok);});}
    else fallbackCopy(text,ok);
  };
  function generateId(){ return Date.now().toString(36)+Math.random().toString(36).substr(2,5); }

  /* ══════════════════════════════════════
     CONFIRM
  ══════════════════════════════════════ */
  function showConfirm(message, onYes, onNo, btnText) {
    confirmMsg.innerText=message;
    btnConfirmYes.innerText=btnText||'OKE';
    confirmModal.style.display='flex';
    btnConfirmYes.onclick=function(){confirmModal.style.display='none';if(onYes)onYes();};
    btnConfirmNo.onclick =function(){confirmModal.style.display='none';if(onNo)onNo();};
  }

  /* ══════════════════════════════════════
     RIWAYAT — STORAGE
  ══════════════════════════════════════ */
  function getAllChats(){
    try{return JSON.parse(localStorage.getItem('DEVIL_CHATS')||'[]');}catch(e){return[];}
  }
  function saveAllChats(arr){ localStorage.setItem('DEVIL_CHATS',JSON.stringify(arr)); }

  function autoSaveChat(){
    if(!currentChatId||riwayat.length===0)return;
    var firstUser=riwayat.find(function(m){return m.role==='user';});
    var title=firstUser?firstUser.content.substring(0,42):'Obrolan';
    if(firstUser&&firstUser.content.length>42)title+='...';

    var msgs=[];
    var nodes=chatBox?chatBox.querySelectorAll('.msg'):[];
    nodes.forEach(function(n){msgs.push({cls:n.className,html:n.innerHTML});});

    var all=getAllChats();
    var idx=all.findIndex(function(c){return c.id===currentChatId;});
    var obj={
      id:currentChatId,title:title,
      pinned:idx!==-1?(all[idx].pinned||false):false,
      riwayat:riwayat.slice(),msgs:msgs,
      updatedAt:Date.now()
    };
    if(idx===-1)all.unshift(obj);else all[idx]=obj;
    if(all.length>50)all=all.slice(0,50);
    saveAllChats(all);
    renderHistoryList();
  }

  function loadChat(chatObj){
    currentChatId=chatObj.id;
    riwayat=chatObj.riwayat?chatObj.riwayat.slice():[];
    lastUserMessage='';
    clearPendingImage();
    if(chatBox){
      chatBox.innerHTML='';
      (chatObj.msgs||[]).forEach(function(m){
        var div=document.createElement('div');
        div.className=m.cls;div.innerHTML=m.html;
        chatBox.appendChild(div);
      });
      chatBox.scrollTop=chatBox.scrollHeight;
    }
    renderHistoryList();
    closeSidebar();
    setMode('ai');
  }

  /* ══════════════════════════════════════
     CONTEXT MENU — LONG PRESS
  ══════════════════════════════════════ */
  function ctxBtnStyle(color,bg){
    return [
      'display:block','width:100%','text-align:left',
      'padding:11px 14px','border-radius:7px','border:none',
      'background:'+(bg||'transparent'),
      'color:'+(color||'#ddaaaa'),
      'font-size:13px','cursor:pointer',
      'font-family:\'Share Tech Mono\',monospace',
      'margin-bottom:2px','transition:background 0.15s'
    ].join(';');
  }

  function closeCtxMenu(){
    var m=document.getElementById('hist-ctx-menu');
    var o=document.getElementById('hist-ctx-overlay');
    if(m)m.remove();if(o)o.remove();
  }

  function showHistContextMenu(chat){
    closeCtxMenu();

    if(!document.getElementById('ctx-anim-style')){
      var st=document.createElement('style');
      st.id='ctx-anim-style';
      st.textContent='@keyframes ctxIn{from{opacity:0;transform:translate(-50%,-50%) scale(0.88)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}';
      document.head.appendChild(st);
    }

    var overlay=document.createElement('div');
    overlay.id='hist-ctx-overlay';
    overlay.style.cssText='position:fixed;top:0;left:0;width:100%;height:100%;z-index:8999;background:rgba(0,0,0,0.4);';
    overlay.addEventListener('click',closeCtxMenu);

    var menu=document.createElement('div');
    menu.id='hist-ctx-menu';
    menu.style.cssText=[
      'position:fixed','left:50%','top:50%',
      'transform:translate(-50%,-50%)',
      'z-index:9000','background:#1a0305',
      'border:1px solid rgba(200,40,20,0.55)',
      'border-radius:12px','padding:8px',
      'min-width:190px',
      'box-shadow:0 10px 30px rgba(0,0,0,0.8)',
      'animation:ctxIn 0.18s ease'
    ].join(';');

    var label=document.createElement('div');
    label.style.cssText='font-family:\'Share Tech Mono\',monospace;font-size:10px;color:#664433;padding:5px 10px 9px;border-bottom:1px solid rgba(200,40,20,0.2);margin-bottom:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:174px;';
    label.textContent=chat.title;
    menu.appendChild(label);

    var btnPin=document.createElement('button');
    btnPin.style.cssText=ctxBtnStyle();
    btnPin.innerHTML=chat.pinned?'📌 &nbsp;Lepas Sematan':'📌 &nbsp;Sematkan';
    btnPin.onmouseenter=function(){btnPin.style.background='rgba(200,40,20,0.15)';};
    btnPin.onmouseleave=function(){btnPin.style.background='transparent';};
    btnPin.onclick=function(){
      var all=getAllChats();
      var i=all.findIndex(function(c){return c.id===chat.id;});
      if(i!==-1){all[i].pinned=!all[i].pinned;saveAllChats(all);}
      closeCtxMenu();renderHistoryList();
    };

    var btnDel=document.createElement('button');
    btnDel.style.cssText=ctxBtnStyle('#ff7766','rgba(180,20,10,0.1)');
    btnDel.innerHTML='🗑 &nbsp;Hapus';
    btnDel.onmouseenter=function(){btnDel.style.background='rgba(200,20,10,0.3)';};
    btnDel.onmouseleave=function(){btnDel.style.background='rgba(180,20,10,0.1)';};
    btnDel.onclick=function(){
      closeCtxMenu();
      showConfirm('Hapus riwayat ini?',function(){
        var arr=getAllChats().filter(function(c){return c.id!==chat.id;});
        saveAllChats(arr);
        if(currentChatId===chat.id)startNewChat();
        else renderHistoryList();
      },null,'Hapus');
    };

    menu.appendChild(btnPin);
    menu.appendChild(btnDel);
    document.body.appendChild(overlay);
    document.body.appendChild(menu);
  }

  /* ══════════════════════════════════════
     RENDER HISTORY LIST — FIXED
  ══════════════════════════════════════ */
  function renderHistoryList(){
    if(!sidebarHistory)return;

    // Bersihkan total dulu
    sidebarHistory.innerHTML='';

    var all=getAllChats();

    // Kalau kosong, tampilkan pesan kosong
    if(all.length===0){
      var empty=document.createElement('div');
      empty.style.cssText='text-align:center;color:#553322;font-size:11px;font-family:\'Share Tech Mono\',monospace;padding:20px 10px;';
      empty.textContent='Belum ada riwayat.';
      sidebarHistory.appendChild(empty);
      return;
    }

    var pinned  =all.filter(function(c){return c.pinned;});
    var unpinned=all.filter(function(c){return !c.pinned;});

    // Label DISEMATKAN — hanya kalau ada
    if(pinned.length>0){
      var lPin=document.createElement('div');
      lPin.style.cssText='font-family:\'Share Tech Mono\',monospace;font-size:9px;color:#664433;padding:6px 14px 3px;letter-spacing:1px;';
      lPin.textContent='DISEMATKAN';
      sidebarHistory.appendChild(lPin);
      pinned.forEach(function(chat){sidebarHistory.appendChild(makeHistItem(chat));});
    }

    // Label TERBARU — hanya kalau ada
    if(unpinned.length>0){
      var lRec=document.createElement('div');
      lRec.style.cssText='font-family:\'Share Tech Mono\',monospace;font-size:9px;color:#664433;padding:6px 14px 3px;letter-spacing:1px;';
      lRec.textContent='TERBARU';
      sidebarHistory.appendChild(lRec);
      unpinned.forEach(function(chat){sidebarHistory.appendChild(makeHistItem(chat));});
    }
  }

  function makeHistItem(chat){
    var div=document.createElement('div');
    div.className='hist-item'+(chat.id===currentChatId?' active':'');
    div.innerHTML=
      '<span class="hist-icon">'+(chat.pinned?'📌':'💬')+'</span>'+
      '<span class="hist-title">'+escapeHtml(chat.title)+'</span>';

    var pressTimer=null;
    var longPressed=false;

    function onPressStart(){
      longPressed=false;
      pressTimer=setTimeout(function(){
        longPressed=true;
        if(navigator.vibrate)navigator.vibrate(40);
        showHistContextMenu(chat);
      },550);
    }
    function onPressCancel(){
      if(pressTimer){clearTimeout(pressTimer);pressTimer=null;}
    }
    function onPressEnd(){
      if(pressTimer){clearTimeout(pressTimer);pressTimer=null;}
      if(!longPressed)loadChat(chat);
    }

    div.addEventListener('touchstart', onPressStart,{passive:true});
    div.addEventListener('touchend',   onPressEnd);
    div.addEventListener('touchcancel',onPressCancel);
    div.addEventListener('mousedown',  onPressStart);
    div.addEventListener('mouseup',    onPressEnd);
    div.addEventListener('mouseleave', onPressCancel);
    div.addEventListener('contextmenu',function(e){e.preventDefault();});

    return div;
  }

  /* ══════════════════════════════════════
     SIDEBAR
  ══════════════════════════════════════ */
  function openSidebar() {renderHistoryList();sidebar.classList.add('open');sidebarOverlay.classList.add('show');}
  function closeSidebar(){sidebar.classList.remove('open');sidebarOverlay.classList.remove('show');}

  if(btnHamburger)       btnHamburger.addEventListener('click',openSidebar);
  if(sidebarOverlay)     sidebarOverlay.addEventListener('click',closeSidebar);
  if(sidebarSettingsBtn) sidebarSettingsBtn.addEventListener('click',function(){closeSidebar();openSettings();});
  if(sidebarNewBtn){
    sidebarNewBtn.addEventListener('click',function(){
      closeSidebar();
      showConfirm('Mulai obrolan baru?\nRiwayat saat ini akan disimpan.',startNewChat,null,'Mulai Baru');
    });
  }

  /* ══════════════════════════════════════
     NEW CHAT
  ══════════════════════════════════════ */
  function startNewChat(){
    currentChatId=generateId();
    riwayat=[];lastUserMessage='';
    clearPendingImage();
    if(chatBox){
      chatBox.innerHTML='';
      var w=document.createElement('div');
      w.className='msg ai';
      w.textContent='Obrolan baru dimulai. Tidak ada yang terlarang di sini. 🔥';
      chatBox.appendChild(w);
    }
    renderHistoryList();
    setMode('ai');
  }

  /* ══════════════════════════════════════
     FOTO
  ══════════════════════════════════════ */
  function clearPendingImage(){
    pendingImageBase64=null;pendingImageMime=null;
    if(imgPreviewWrap)imgPreviewWrap.classList.remove('show');
    if(imgPreview)    imgPreview.src='';
    if(imgPreviewName)imgPreviewName.textContent='';
    if(btnAttachImg)  btnAttachImg.classList.remove('has-img');
    if(imgInput)      imgInput.value='';
  }
  if(btnAttachImg)btnAttachImg.addEventListener('click',function(){imgInput.click();});
  if(imgInput){
    imgInput.addEventListener('change',function(){
      var file=imgInput.files[0];if(!file)return;
      if(file.size>10*1024*1024){showConfirm('⚠️ Foto terlalu besar! Maks 10MB.');imgInput.value='';return;}
      var reader=new FileReader();
      reader.onload=function(e){
        var d=e.target.result,parts=d.split(',');
        pendingImageMime=parts[0].replace('data:','').replace(';base64','');
        pendingImageBase64=parts[1];
        imgPreview.src=d;imgPreviewName.textContent=file.name;
        imgPreviewWrap.classList.add('show');btnAttachImg.classList.add('has-img');
      };
      reader.readAsDataURL(file);
    });
  }
  if(btnClearImg)btnClearImg.addEventListener('click',clearPendingImage);

  /* ══════════════════════════════════════
     GOBACK HOME
  ══════════════════════════════════════ */
  function goHome(){
    chatView.classList.remove('show');chatBottom.classList.remove('show');
    browserView.classList.remove('show');homeScreen.classList.remove('hidden');
    if(btnHeaderBack)btnHeaderBack.classList.remove('show');
    if(btnModeSearch)btnModeSearch.classList.add('active');
    if(btnModeAI)    btnModeAI.classList.remove('active');
  }

  /* ══════════════════════════════════════
     MODE SWITCH
  ══════════════════════════════════════ */
  function setMode(mode){
    if(mode==='search'){
      btnModeSearch.classList.add('active');btnModeAI.classList.remove('active');
      homeScreen.classList.remove('hidden');
      chatView.classList.remove('show');chatBottom.classList.remove('show');
      browserView.classList.remove('show');
      if(btnHeaderBack)btnHeaderBack.classList.remove('show');
    }else{
      btnModeAI.classList.add('active');btnModeSearch.classList.remove('active');
      homeScreen.classList.add('hidden');
      chatView.classList.add('show');chatBottom.classList.add('show');
      browserView.classList.remove('show');
      if(btnHeaderBack)btnHeaderBack.classList.add('show');
      if(!currentChatId)currentChatId=generateId();
      setTimeout(function(){chatInput.focus();},100);
    }
  }
  if(btnModeSearch)btnModeSearch.addEventListener('click',function(){setMode('search');});
  if(btnModeAI)    btnModeAI.addEventListener('click',    function(){setMode('ai');});
  if(btnHeaderBack)btnHeaderBack.addEventListener('click',goHome);

  /* ══════════════════════════════════════
     BROWSER
  ══════════════════════════════════════ */
  var historyStack=[];var historyIndex=-1;
  function updateNavButtons(){
    if(historyIndex>0){btnNavBack.removeAttribute('disabled');btnNavBack.style.opacity='1';}
    else{btnNavBack.setAttribute('disabled','true');btnNavBack.style.opacity='0.3';}
    if(historyIndex<historyStack.length-1){btnNavForward.removeAttribute('disabled');btnNavForward.style.opacity='1';}
    else{btnNavForward.setAttribute('disabled','true');btnNavForward.style.opacity='0.3';}
  }
  function loadUrl(url,isNew){
    browserIframe.src=url;browserUrlBar.innerText=url;
    if(isNew){if(historyIndex<historyStack.length-1)historyStack=historyStack.slice(0,historyIndex+1);historyStack.push(url);historyIndex++;}
    updateNavButtons();
  }
  function openUrl(url){
    homeScreen.classList.add('hidden');
    chatView.classList.remove('show');chatBottom.classList.remove('show');
    browserView.classList.add('show');
    if(btnHeaderBack)btnHeaderBack.classList.add('show');
    loadUrl(url,true);
  }
  function doSearch(query){
    if(!query)return;
    var blocked=['google.com','youtube.com','duckduckgo.com','facebook.com','instagram.com','twitter.com','x.com'];
    if(/^(https?:\/\/)/i.test(query)||/^[\w-]+\.[a-z]{2,}/i.test(query)){
      var url=/^https?:\/\//i.test(query)?query:'https://'+query;
      if(blocked.some(function(s){return url.indexOf(s)!==-1;})){window.open(url,'_blank');goHome();return;}
      openUrl(url);return;
    }
    openUrl('https://www.bing.com/search?q='+encodeURIComponent(query));
  }
  if(btnGo)      btnGo.addEventListener('click',function(){doSearch(homeSearch.value.trim());});
  if(homeSearch) homeSearch.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();doSearch(homeSearch.value.trim());}});
  btnNavBack.addEventListener('click',    function(){if(historyIndex>0){historyIndex--;loadUrl(historyStack[historyIndex],false);}});
  btnNavForward.addEventListener('click', function(){if(historyIndex<historyStack.length-1){historyIndex++;loadUrl(historyStack[historyIndex],false);}});
  btnNavRefresh.addEventListener('click', function(){if(historyStack.length>0&&historyIndex>=0)browserIframe.src=historyStack[historyIndex];});

  /* ══════════════════════════════════════
     SETTINGS
  ══════════════════════════════════════ */
  function openSettings(){
    renderKeyList();renderProfilList();renderPromptList();switchTab('key');
    settingsModal.classList.add('show');
  }
  function switchTab(name){
    [tabBtnKey,tabBtnModel,tabBtnProfil,tabBtnPrompt].forEach(function(b){if(b)b.classList.remove('active');});
    [tabContentKey,tabContentModel,tabContentProfil,tabContentPrompt].forEach(function(c){if(c)c.classList.remove('active');});
    if     (name==='key')    {tabBtnKey.classList.add('active');   tabContentKey.classList.add('active');}
    else if(name==='model')  {tabBtnModel.classList.add('active'); tabContentModel.classList.add('active');renderModelList();}
    else if(name==='profil') {tabBtnProfil.classList.add('active');tabContentProfil.classList.add('active');renderProfilList();}
    else                     {tabBtnPrompt.classList.add('active');tabContentPrompt.classList.add('active');renderPromptList();}
  }
  if(tabBtnKey)    tabBtnKey.addEventListener('click',    function(){switchTab('key');});
  if(tabBtnModel)  tabBtnModel.addEventListener('click',  function(){switchTab('model');});
  if(tabBtnProfil) tabBtnProfil.addEventListener('click', function(){switchTab('profil');});
  if(tabBtnPrompt) tabBtnPrompt.addEventListener('click', function(){switchTab('prompt');});
  if(btnCloseSettings){
    btnCloseSettings.addEventListener('click',function(){
      settingsModal.classList.remove('show');
      if(addKeyArea)    addKeyArea.classList.remove('show');
      if(addProfilArea) addProfilArea.classList.remove('show');
      if(addPromptArea) addPromptArea.classList.remove('show');
    });
  }

  /* ══════════════════════════════════════
     STORAGE
  ══════════════════════════════════════ */
  function getKeys()          {try{return JSON.parse(localStorage.getItem('DEVIL_KEYS')||'[]');}catch(e){return[];}}
  function saveKeys(a)        {localStorage.setItem('DEVIL_KEYS',JSON.stringify(a));}
  function getActiveKeyIdx()  {return parseInt(localStorage.getItem('DEVIL_ACTIVE_KEY')||'0',10)||0;}
  function setActiveKeyIdx(i) {localStorage.setItem('DEVIL_ACTIVE_KEY',i);}
  function getProfiles()      {try{var d=JSON.parse(localStorage.getItem('DEVIL_PROFILES'));return(d&&d.length)?d:[{name:'Default'}];}catch(e){return[{name:'Default'}];}}
  function saveProfiles(a)    {localStorage.setItem('DEVIL_PROFILES',JSON.stringify(a));}
  function getActiveProfileIdx()  {return parseInt(localStorage.getItem('DEVIL_ACTIVE_PROFILE')||'0',10)||0;}
  function setActiveProfileIdx(i) {localStorage.setItem('DEVIL_ACTIVE_PROFILE',i);}
  function getPrompts()       {try{var d=JSON.parse(localStorage.getItem('DEVIL_PROMPTS'));return(d&&d.length)?d:[{text:''}];}catch(e){return[{text:''}];}}
  function savePrompts(a)     {localStorage.setItem('DEVIL_PROMPTS',JSON.stringify(a));}
  function getActivePromptIdx()  {return parseInt(localStorage.getItem('DEVIL_ACTIVE_PROMPT')||'0',10)||0;}
  function setActivePromptIdx(i) {localStorage.setItem('DEVIL_ACTIVE_PROMPT',i);}

  function getCurrentPromptText(){
    var profiles=getProfiles();var prompts=getPrompts();
    var pIdx=getActiveProfileIdx();var prIdx=getActivePromptIdx();
    if(pIdx>=profiles.length)pIdx=0;if(prIdx>=prompts.length)prIdx=0;
    var uName=(profiles[pIdx]&&profiles[pIdx].name)?profiles[pIdx].name:'Default';
    var pText=(prompts[prIdx]&&prompts[prIdx].text)?prompts[prIdx].text:'';
    var f='';
    if(uName!=='Default')f+='Nama pengguna yang sedang mengobrol denganmu adalah '+uName+'. ';
    if(pText)f+=pText;
    return f.trim();
  }

  /* ══════════════════════════════════════
     MODEL
  ══════════════════════════════════════ */
  var GROQ_MODELS=[
    {id:'openai/gpt-oss-120b',         label:'GPT OSS 120B',      desc:'OpenAI · Flagship (Paling Pintar)'},
    {id:'openai/gpt-oss-20b',          label:'GPT OSS 20B',       desc:'OpenAI · Sangat Cepat'},
    {id:'qwen/qwen3.8-27b',            label:'Qwen 3.8 27B',      desc:'Qwen · Multimodal + Vision ✓'},
    {id:'openai/gpt-oss-safeguard-20b',label:'GPT OSS Safety 20B',desc:'OpenAI · Mode Aman'}
  ];
  function getActiveModel(){var s=localStorage.getItem('DEVIL_MODEL');return(s&&GROQ_MODELS.some(function(m){return m.id===s;}))?s:'openai/gpt-oss-120b';}
  function setActiveModel(id){localStorage.setItem('DEVIL_MODEL',id);}
  function renderModelList(){
    var container=$('model-list');if(!container)return;
    var active=getActiveModel();container.innerHTML='';
    GROQ_MODELS.forEach(function(m){
      var isA=(m.id===active);
      var div=document.createElement('div');
      div.style.cssText='display:flex;justify-content:space-between;align-items:center;background:'+(isA?'rgba(0,180,80,0.08)':'rgba(180,40,20,0.08)')+';border:1px solid '+(isA?'rgba(0,180,80,0.35)':'rgba(180,40,30,0.2)')+';border-radius:8px;padding:10px 12px;gap:10px;';
      var info=document.createElement('div');
      info.innerHTML='<div style="font-family:monospace;font-size:12px;font-weight:bold;color:'+(isA?'#00cc66':'#ddbba0')+';margin-bottom:3px;">'+(isA?'✓ ':'')+m.label+'</div><div style="font-family:monospace;font-size:10px;color:#886655;">'+m.desc+'</div>';
      div.appendChild(info);
      if(!isA){var btn=document.createElement('button');btn.className='sbtn';btn.innerText='Pakai';btn.onclick=function(){setActiveModel(m.id);renderModelList();};div.appendChild(btn);}
      container.appendChild(div);
    });
  }
  if(btnSaveCustomModel){
    btnSaveCustomModel.addEventListener('click',function(){
      var val=customModelInput.value.trim();if(!val){showConfirm('⚠️ Model ID kosong!');return;}
      setActiveModel(val);customModelInput.value='';renderModelList();
    });
  }

  /* ══════════════════════════════════════
     LOCK
  ══════════════════════════════════════ */
  if(formLock){
    formLock.addEventListener('submit',function(e){
      e.preventDefault();
      if(passInput.value===GIB_CONFIG.PASSWORD){
        lockScreen.classList.add('hidden');
        appContainer.style.display='flex';
        setTimeout(function(){if(lockScreen.parentNode)lockScreen.remove();},300);
        currentChatId=generateId();
        renderKeyList();renderProfilList();renderPromptList();switchTab('key');
        renderHistoryList();
        if(getKeys().length===0)openSettings();
        setMode('search');
      }else{
        showConfirm('❌ PASSWORD SALAH!',function(){passInput.value='';passInput.focus();});
      }
    });
  }

  /* ══════════════════════════════════════
     KEY / PROFIL / PROMPT LIST
  ══════════════════════════════════════ */
  function renderKeyList(){
    if(!keyListContainer)return;
    var keys=getKeys();var ai=getActiveKeyIdx();
    if(ai>=keys.length){ai=0;setActiveKeyIdx(0);}
    keyListContainer.innerHTML='';
    if(keys.length===0){keyListContainer.innerHTML='<li style="text-align:center;color:#aa7755;font-size:12px;padding:12px;">Belum ada API Key.</li>';return;}
    keys.forEach(function(key,i){
      var isA=(i===ai);
      var li=document.createElement('li');li.className='sitem'+(isA?' on':'');
      li.innerHTML='<div class="sinfo"><span class="skey">'+key.substring(0,10)+'...'+key.substring(key.length-4)+'</span>'+(isA?'<span class="sbadge">✓ Aktif</span>':'')+'</div>';
      var acts=document.createElement('div');acts.className='sactions';
      if(!isA){var bu=document.createElement('button');bu.className='sbtn';bu.innerText='Pakai';bu.onclick=function(){setActiveKeyIdx(i);renderKeyList();};acts.appendChild(bu);}
      var bd=document.createElement('button');bd.className='sdel';bd.innerText='Hapus';
      bd.onclick=function(){showConfirm('Hapus API Key ini?',function(){var c=getKeys();c.splice(i,1);saveKeys(c);if(ai===i)setActiveKeyIdx(0);else if(ai>i)setActiveKeyIdx(ai-1);renderKeyList();},null,'Hapus');};
      acts.appendChild(bd);li.appendChild(acts);keyListContainer.appendChild(li);
    });
  }
  function renderProfilList(){
    if(!profilListContainer)return;
    var profiles=getProfiles();var ai=getActiveProfileIdx();
    if(ai>=profiles.length){ai=0;setActiveProfileIdx(0);}
    profilListContainer.innerHTML='';
    profiles.forEach(function(p,i){
      var isA=(i===ai);
      var li=document.createElement('li');li.className='sitem'+(isA?' on':'');
      li.innerHTML='<div class="sinfo"><span class="skey" style="font-weight:bold;color:'+(isA?'#00cc66':'#ddbba0')+';">'+p.name+'</span>'+(isA?'<span class="sbadge">✓ Aktif</span>':'')+'</div>';
      var acts=document.createElement('div');acts.className='sactions';
      if(!isA){var bu=document.createElement('button');bu.className='sbtn';bu.innerText='Pakai';bu.onclick=function(e){e.stopPropagation();setActiveProfileIdx(i);renderProfilList();};acts.appendChild(bu);}
      var bd=document.createElement('button');bd.className='sdel';bd.innerText='Hapus';
      bd.onclick=function(e){e.stopPropagation();showConfirm('Hapus Profil "'+p.name+'"?',function(){var c=getProfiles();c.splice(i,1);saveProfiles(c);if(ai===i)setActiveProfileIdx(0);else if(ai>i)setActiveProfileIdx(ai-1);renderProfilList();},null,'Hapus');};
      acts.appendChild(bd);li.appendChild(acts);profilListContainer.appendChild(li);
    });
  }
  function renderPromptList(){
    if(!promptListContainer)return;
    var prompts=getPrompts();var ai=getActivePromptIdx();
    if(ai>=prompts.length){ai=0;setActivePromptIdx(0);}
    promptListContainer.innerHTML='';
    prompts.forEach(function(p,i){
      var isA=(i===ai);
      var li=document.createElement('li');li.className='sitem'+(isA?' on':'');
      var prev=p.text?(p.text.length>50?p.text.substring(0,50)+'...':p.text):'Tidak ada teks';
      li.innerHTML='<div class="sinfo"><div style="font-size:11px;color:'+(isA?'#00cc66':'#ddaaaa')+';overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px;">'+escapeHtml(prev)+'</div>'+(isA?'<span class="sbadge">✓ Aktif</span>':'')+'</div>';
      var acts=document.createElement('div');acts.className='sactions';
      if(!isA){var bu=document.createElement('button');bu.className='sbtn';bu.innerText='Pakai';bu.onclick=function(e){e.stopPropagation();setActivePromptIdx(i);renderPromptList();};acts.appendChild(bu);}
      var bd=document.createElement('button');bd.className='sdel';bd.innerText='Hapus';
      bd.onclick=function(e){e.stopPropagation();showConfirm('Hapus Prompt ini?',function(){var c=getPrompts();c.splice(i,1);savePrompts(c);if(ai===i)setActivePromptIdx(0);else if(ai>i)setActivePromptIdx(ai-1);renderPromptList();},null,'Hapus');};
      acts.appendChild(bd);li.appendChild(acts);promptListContainer.appendChild(li);
    });
  }

  if(btnInfoKey){btnInfoKey.addEventListener('click',function(){showConfirm('📌 CARA DAPET API KEY GRATIS:\n\n1. Klik tombol "Buka Groq" di samping.\n2. Daftar pakai Email / Google.\n3. Masuk ke menu "API Keys" di kiri layar.\n4. Klik "Create API Key".\n5. Copy kodenya (yang diawali gsk_).\n6. Balik ke sini, tempel di Tambah API Key.',null,null,'MENGERTI');});}
  if(btnOpenGroq) btnOpenGroq.addEventListener('click',function(){window.open('https://console.groq.com/keys','_blank');});
  if(btnShowAddKey)    btnShowAddKey.addEventListener('click',    function(){addKeyArea.classList.toggle('show');if(addKeyArea.classList.contains('show'))newKeyInput.focus();});
  if(btnShowAddProfil) btnShowAddProfil.addEventListener('click', function(){addProfilArea.classList.toggle('show');if(addProfilArea.classList.contains('show'))newProfilInput.focus();});
  if(btnShowAddPrompt) btnShowAddPrompt.addEventListener('click', function(){addPromptArea.classList.toggle('show');if(addPromptArea.classList.contains('show'))newPromptText.focus();});
  if(btnSaveNewKey){btnSaveNewKey.addEventListener('click',function(){var k=newKeyInput.value.trim();if(k.indexOf('gsk_')!==0){showConfirm('⚠️ Harus mulai dengan gsk_');return;}var c=getKeys();if(c.indexOf(k)!==-1){showConfirm('⚠️ Key sudah ada!');return;}c.push(k);saveKeys(c);newKeyInput.value='';addKeyArea.classList.remove('show');renderKeyList();});}
  if(btnSaveNewProfil){btnSaveNewProfil.addEventListener('click',function(){var n=newProfilInput.value.trim();if(!n){showConfirm('⚠️ Nama tidak boleh kosong!');return;}var c=getProfiles();c.push({name:n});saveProfiles(c);newProfilInput.value='';addProfilArea.classList.remove('show');renderProfilList();});}
  if(btnSaveNewPrompt){btnSaveNewPrompt.addEventListener('click',function(){var t=newPromptText.value.trim();if(!t){showConfirm('⚠️ Prompt tidak boleh kosong!');return;}var c=getPrompts();c.push({text:t});savePrompts(c);newPromptText.value='';addPromptArea.classList.remove('show');renderPromptList();});}

  /* ══════════════════════════════════════
     FORMAT MARKDOWN
  ══════════════════════════════════════ */
  function formatMarkdown(text){
    return text
      .replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')
      .replace(/\*([^*]+)\*/g,'<i>$1</i>')
      .replace(/```([\w]*)\n([\s\S]*?)```/g,function(m,lang,code){
        var clean=code.trim();var cid='code-'+Math.random().toString(36).substr(2,9);window[cid]=clean;
        return '<div style="position:relative;margin-top:8px;">'+
          '<button onclick="copyCode(\''+cid+'\',this)" style="position:absolute;top:8px;right:8px;background:rgba(200,50,30,0.3);border:1px solid rgba(200,50,30,0.5);color:#ff9988;padding:4px 8px;border-radius:4px;font-size:11px;cursor:pointer;z-index:10;font-family:monospace;">📋 Salin Kode</button>'+
          '<pre style="background:#0d0203;padding:35px 12px 12px 12px;border-radius:8px;overflow-x:auto;border:1px solid rgba(200,50,30,0.3);color:#ffaa88;font-family:monospace;font-size:12px;margin:0;"><code>'+escapeHtml(clean)+'</code></pre></div>';
      })
      .replace(/`([^`]+)`/g,'<code style="background:rgba(200,50,30,0.2);padding:2px 5px;border-radius:4px;color:#ff9988;font-family:monospace;">$1</code>')
      .replace(/\n/g,'<br>');
  }

  /* ══════════════════════════════════════
     TAMBAH PESAN
  ══════════════════════════════════════ */
  function tambahPesan(teks,pengirim,rawText){
    var div=document.createElement('div');div.className='msg '+pengirim;div.innerHTML=teks;
    if(pengirim==='ai'&&rawText){
      var acts=document.createElement('div');
      acts.style.cssText='display:flex;gap:6px;margin-top:10px;justify-content:flex-end;border-top:1px solid rgba(255,255,255,0.1);padding-top:8px;';
      var bc=document.createElement('button');
      bc.style.cssText='background:rgba(200,40,20,0.2);border:1px solid rgba(200,50,30,0.4);color:#ff9988;padding:5px 10px;border-radius:6px;font-size:11px;cursor:pointer;font-family:monospace;';
      bc.innerText='📋 Salin';
      bc.onclick=function(){function ok(){bc.innerText='✅ Tersalin!';setTimeout(function(){bc.innerText='📋 Salin';},2000);}if(navigator.clipboard){navigator.clipboard.writeText(rawText).then(ok).catch(function(){fallbackCopy(rawText,ok);});}else fallbackCopy(rawText,ok);};
      var br=document.createElement('button');
      br.style.cssText='background:rgba(200,40,20,0.2);border:1px solid rgba(200,50,30,0.4);color:#ff9988;padding:5px 10px;border-radius:6px;font-size:11px;cursor:pointer;font-family:monospace;';
      br.innerText='🔄 Ulangi';
      br.onclick=function(){if(!lastUserMessage)return;div.remove();if(riwayat.length>=2){riwayat.pop();riwayat.pop();}processChat(lastUserMessage,null,null);};
      acts.appendChild(bc);acts.appendChild(br);div.appendChild(acts);
    }
    if(chatBox){chatBox.appendChild(div);chatBox.scrollTop=chatBox.scrollHeight;}
    return div;
  }

  /* ══════════════════════════════════════
     API CALL
  ══════════════════════════════════════ */
  async function panggilGroqAPI(pesanUser,imageBase64,imageMime){
    var keys=getKeys();
    if(keys.length===0)return{html:'❌ Belum ada API Key. Buka ☰ → Pengaturan',raw:''};
    var currentPrompt=getCurrentPromptText();
    var msgs=[];
    if(currentPrompt&&currentPrompt.length>0)msgs.push({role:'system',content:currentPrompt});
    msgs=msgs.concat(riwayat);
    var userContent;
    if(imageBase64&&imageMime){
      userContent=[
        {type:'text',text:(pesanUser&&pesanUser.length>0)?pesanUser:'Tolong jelaskan gambar ini.'},
        {type:'image_url',image_url:{url:'data:'+imageMime+';base64,'+imageBase64}}
      ];
    }else{
      userContent=(pesanUser&&pesanUser.length>0)?pesanUser:'...';
    }
    msgs.push({role:'user',content:userContent});
    var modelToUse=getActiveModel();
    if(imageBase64&&imageMime&&VISION_MODELS.indexOf(modelToUse)===-1)modelToUse='qwen/qwen3.8-27b';
    var startIdx=getActiveKeyIdx();if(startIdx>=keys.length)startIdx=0;
    for(var attempt=0;attempt<keys.length;attempt++){
      var idx=(startIdx+attempt)%keys.length;var key=keys[idx];
      try{
        var res=await fetch(API_URL,{
          method:'POST',
          headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},
          body:JSON.stringify({model:modelToUse,messages:msgs,temperature:0.9,max_tokens:4096})
        });
        if(res.status===429||res.status===401)continue;
        if(!res.ok){var err=await res.json().catch(function(){return{};});return{html:'⚠️ Error: '+escapeHtml(err.error?err.error.message:'HTTP '+res.status),raw:''};}
        var data=await res.json();var jawab=data.choices[0].message.content;
        riwayat.push({role:'user',content:pesanUser||'[Gambar dikirim]'});
        riwayat.push({role:'assistant',content:jawab});
        if(idx!==startIdx)setActiveKeyIdx(idx);
        return{html:formatMarkdown(jawab),raw:jawab};
      }catch(e){return{html:'❌ Gagal: '+escapeHtml(e.message),raw:''};}
    }
    return{html:'⏳ Semua API Key limit. Cek ☰ → Pengaturan',raw:''};
  }

  /* ══════════════════════════════════════
     PROCESS CHAT
  ══════════════════════════════════════ */
  async function processChat(pesan,imageBase64,imageMime){
    if(btnSend)btnSend.disabled=true;if(chatInput)chatInput.disabled=true;
    var thinking=tambahPesan('🔥 Memproses...','ai thinking');
    var result=await panggilGroqAPI(pesan,imageBase64,imageMime);
    if(thinking)thinking.remove();
    tambahPesan(result.html,'ai',result.raw);
    if(btnSend)btnSend.disabled=false;if(chatInput){chatInput.disabled=false;chatInput.focus();}
    autoSaveChat();
  }

  /* ══════════════════════════════════════
     SEND
  ══════════════════════════════════════ */
  if(chatInput){
    chatInput.addEventListener('input',function(){this.style.height='auto';this.style.height=Math.min(this.scrollHeight,120)+'px';});
    chatInput.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();btnSend.click();}});
  }
  if(btnSend){
    btnSend.addEventListener('click',function(){
      var val=chatInput.value.trim();
      if(!val&&!pendingImageBase64)return;
      lastUserMessage=val;
      if(pendingImageBase64){
        var ub=document.createElement('div');ub.className='msg user';
        ub.innerHTML='<img src="data:'+pendingImageMime+';base64,'+pendingImageBase64+'" style="max-width:200px;max-height:200px;border-radius:8px;display:block;margin-bottom:'+(val?'8px':'0')+';">'+(val?escapeHtml(val):'');
        if(chatBox){chatBox.appendChild(ub);chatBox.scrollTop=chatBox.scrollHeight;}
      }else{
        tambahPesan(escapeHtml(val),'user');
      }
      var b64=pendingImageBase64;var mime=pendingImageMime;
      chatInput.value='';chatInput.style.height='auto';clearPendingImage();
      processChat(val,b64,mime);
    });
  }

})();