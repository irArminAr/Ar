(() => {
  'use strict';
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = n => { n = Math.max(0, Math.floor(Number(n)||0)); return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`; };
  const config = window.NOVA_CONFIG || {};
  const configured = Boolean(config.SUPABASE_URL && config.SUPABASE_ANON_KEY && window.supabase?.createClient);
  const db = configured ? window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY) : null;
  const state = { user:null, profile:null, view:'home', tracks:[], mine:[], playlists:[], activePlaylist:null, queue:[], queueIndex:-1, shuffle:false, repeat:'all', loading:false, search:'', currentUrl:null };
  const audio = $('#audio');
  $('#year').textContent = new Date().getFullYear();
  $('#volume').value = '0.8'; audio.volume = .8;

  function toast(message, type='') {
    const el = document.createElement('div'); el.className = `toast ${type}`; el.textContent = message;
    $('#toast-region').append(el); setTimeout(() => el.remove(), 3900);
  }
  function showModal(html) { $('#modal-content').innerHTML = html; $('#modal-backdrop').hidden = false; }
  function closeModal() { $('#modal-backdrop').hidden = true; $('#modal-content').innerHTML = ''; }
  $('#modal-close').addEventListener('click', closeModal);
  $('#modal-backdrop').addEventListener('click', e => { if(e.target === $('#modal-backdrop')) closeModal(); });
  function requireConfig() { if (!configured) { showSetupNotice(); return false; } return true; }
  function showSetupNotice() {
    showModal(`<span class="eyebrow">ONE-TIME CONNECTION</span><h2>Connect your music space.</h2><p>NOVA TUNE is hosted by GitHub Pages. Shared accounts, MP3 uploads and playlists need a free Supabase project. The site code is ready, but the shared music database has not been connected yet.</p><div class="form-stack"><a class="btn btn-accent btn-wide" href="https://supabase.com/dashboard" target="_blank" rel="noopener">Create free backend ↗</a><div class="form-hint">After creating the project, run <b>supabase.sql</b> from this repository in SQL Editor, then send the Project URL and public anon/publishable key to the site owner so they can be added to config.js. Never share a service_role or secret key.</div><button class="btn btn-muted btn-wide" id="config-close">Got it</button></div>`);
    $('#config-close').addEventListener('click', closeModal);
  }
  function openSettings() {
    showModal(`<span class="eyebrow">NOVA TUNE</span><h2>Site connection</h2><p>${configured ? 'The shared music database is configured.' : 'This GitHub Pages build is waiting for its shared database connection.'}</p><div class="form-stack"><div class="field"><label>Hosting</label><input value="GitHub Pages · static site" readonly></div><div class="field"><label>Shared backend</label><input value="${configured ? 'Connected to Supabase' : 'Not connected yet'}" readonly></div><div class="form-hint">Do not paste secret keys into the browser. The public key belongs in config.js and is protected by database security policies.</div><button class="btn btn-accent btn-wide" id="settings-done">Done</button></div>`);
    $('#settings-done').addEventListener('click', closeModal);
  }
  $('#settings-button').addEventListener('click', openSettings); $('#footer-settings').addEventListener('click', openSettings);
  $('#connection-label').textContent = configured ? 'Music library connected' : 'Backend setup needed';
  $('.status-dot').classList.toggle('online', configured);

  function setView(view) {
    state.view = view; state.activePlaylist = null;
    $$('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    const names = {home:'Discover',all:'All Music',mine:'My Music',playlists:'Playlists',admin:'Admin panel'};
    $('#page-title').textContent = names[view] || 'Playlist';
    if(view==='admin') renderAdmin(); else renderView();
    $('#sidebar').classList.remove('open');
  }
  $$('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  $('#mobile-menu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#hero-explore').addEventListener('click', () => setView('all'));
  $('#hero-upload').addEventListener('click', openUpload);
  $('#side-create-playlist').addEventListener('click', openCreatePlaylist);
  $('#auth-button').addEventListener('click', () => state.user ? openAccountMenu() : openAuth());

  function trackMarkup(t, i, admin=false) {
    const title = esc(t.title), artist = esc(t.artist || 'Unknown artist');
    return `<article class="track-row" data-track-id="${esc(t.id)}"><div class="track-number">${String(i+1).padStart(2,'0')}</div><div class="track-main"><div class="track-cover">♫</div><div class="track-main-text"><strong>${title}</strong><span>${artist}</span></div></div><div class="track-artist">${artist}</div><div class="track-uploader">${esc(t.uploader_name || 'NOVA TUNE')}</div><div class="track-time">${fmt(t.duration_seconds)}</div><div class="row-actions"><button class="row-play" data-action="play" title="Play">▶</button><button class="row-action" data-action="more" title="More">⋯</button>${admin ? `<button class="row-action" data-action="admin" title="Moderate">⚙</button>`:''}</div></article>`;
  }
  function emptyTracks(title, body, button='') { return `<div class="empty-state"><div class="empty-icon">♫</div><h3>${title}</h3><p>${body}</p>${button}</div>`; }
  function filtered(items) {
    const q = state.search.trim().toLowerCase(); if(!q) return items;
    return items.filter(t => `${t.title} ${t.artist} ${t.uploader_name}`.toLowerCase().includes(q));
  }
  function renderTracks(items, heading) {
    $('#list-heading').textContent = heading;
    $('#track-list').innerHTML = items.length ? items.map((t,i)=>trackMarkup(t,i)).join('') : emptyTracks('No tracks here yet.', state.view==='mine' ? 'Upload an MP3 and it will appear in your personal library.' : 'No public MP3 tracks have been shared yet.', '<button class="btn btn-accent" id="empty-upload">＋ Upload a track</button>');
    $('#empty-upload')?.addEventListener('click', openUpload);
    $$('.track-row').forEach(row => {
      const id=row.dataset.trackId;
      $('[data-action="play"]',row).addEventListener('click',()=>playFromList(items,id));
      $('[data-action="more"]',row).addEventListener('click',()=>openTrackActions(items.find(t=>t.id===id), null, items));
    });
  }
  function renderView() {
    $('#hero').style.display = state.view==='home' ? '' : 'none';
    $('#quick-stats').style.display = state.view==='home' ? '' : 'none';
    $('#featured-section').style.display = '';
    if(state.view==='playlists') { renderPlaylists(); return; }
    let source = state.view==='mine' ? state.mine : state.tracks;
    let heading = state.view==='mine' ? 'Your uploads' : state.view==='all' ? 'All Music' : state.view==='home' ? 'Fresh from the community' : 'Music';
    renderTracks(filtered(source),heading);
  }
  async function loadTracks() {
    if(!db) { state.tracks=[]; state.mine=[]; renderView(); return; }
    const {data,error}=await db.from('tracks').select('*').eq('is_published',true).order('created_at',{ascending:false}).limit(300);
    if(error){console.error(error);toast('Could not load the public music library. Check the Supabase setup.','error');return;}
    state.tracks=data||[];
    if(state.user){const own=await db.from('tracks').select('*').eq('user_id',state.user.id).order('created_at',{ascending:false});state.mine=own.data||[];}
    renderView();
  }
  async function loadPlaylists() {
    if(!db) return;
    const query=db.from('playlists').select('*').order('created_at',{ascending:false}).limit(80);
    const {data,error}=state.user ? await query : await query.eq('is_public',true);
    if(error){console.error(error);return;}
    state.playlists=data||[]; renderSidebarPlaylists();
  }
  function renderSidebarPlaylists(){
    $('#side-playlists').innerHTML=state.playlists.slice(0,8).map(p=>`<button class="side-playlist" data-pl="${esc(p.id)}">♫ ${esc(p.name)}</button>`).join('') || '<p class="muted tiny">Your playlists will appear here.</p>';
    $$('.side-playlist').forEach(b=>b.addEventListener('click',()=>openPlaylist(b.dataset.pl)));
  }
  function renderPlaylists(){
    $('#hero').style.display='none';$('#quick-stats').style.display='none';$('#list-heading').textContent='Playlists';
    $('#track-list').innerHTML=`<div class="section-heading" style="padding:16px 16px 0"><div><span class="eyebrow">YOUR MIXES, YOUR MOOD</span><h2>Playlists from the community</h2></div><button class="btn btn-accent" id="create-pl-top">＋ Create playlist</button></div><div class="playlist-grid" id="playlist-grid" style="padding:16px"></div>`;
    $('#create-pl-top').addEventListener('click',openCreatePlaylist);
    $('#playlist-grid').innerHTML=state.playlists.length?state.playlists.map(p=>`<article class="playlist-card" data-pl="${esc(p.id)}"><div class="playlist-art">♫</div><strong>${esc(p.name)}</strong><small>${p.is_public?'PUBLIC':'PRIVATE'} · ${p.user_id===state.user?.id?'BY YOU':'COMMUNITY'}</small></article>`).join(''):emptyTracks('No playlists yet.','Create a playlist to collect tracks in one place.');
    $$('.playlist-card').forEach(c=>c.addEventListener('click',()=>openPlaylist(c.dataset.pl)));
  }
  async function openPlaylist(id) {
    if(!db){showSetupNotice();return;}
    const {data:pl,error}=await db.from('playlists').select('*').eq('id',id).single();
    if(error||!pl){toast('Playlist not found or it is private.','error');return;}
    const {data:entries,error:e2}=await db.from('playlist_tracks').select('track_id,position,tracks(*)').eq('playlist_id',id).order('position');
    if(e2){toast('Could not open this playlist.','error');return;}
    const tracks=(entries||[]).map(x=>x.tracks).filter(Boolean);
    state.activePlaylist=pl; state.view='playlists';
    $$('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.view==='playlists'));
    $('#page-title').textContent=pl.name;$('#hero').style.display='none';$('#quick-stats').style.display='none';$('#list-heading').textContent=pl.name;
    $('#track-list').innerHTML=`<div style="padding:18px 18px 8px"><span class="eyebrow">${pl.is_public?'PUBLIC PLAYLIST':'PRIVATE PLAYLIST'}</span><h2 style="font:600 25px 'Space Grotesk';margin:7px 0">${esc(pl.name)}</h2><p class="muted tiny">${esc(pl.description||'')} · ${tracks.length} tracks</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin:15px 0"><button class="btn btn-accent" id="play-playlist">▶ Play playlist</button>${pl.user_id===state.user?.id?'<button class="btn btn-muted" id="edit-playlist">Edit playlist</button>':''}${pl.is_public?'<button class="btn btn-muted" id="share-playlist">↗ Copy share link</button>':''}</div></div><div class="track-list-inner">${tracks.length?tracks.map((t,i)=>trackMarkup(t,i)).join(''):emptyTracks('This playlist is empty.','Add tracks from the All Music list.')}</div>`;
    $('#play-playlist')?.addEventListener('click',()=>{if(tracks.length)startQueue(tracks,0);else toast('Add some tracks first.');});
    $('#share-playlist')?.addEventListener('click',()=>copyText(`${location.origin}${location.pathname}?playlist=${pl.id}`));
    $('#edit-playlist')?.addEventListener('click',()=>openEditPlaylist(pl,tracks));
    $$('.track-row','#track-list').forEach(row=>{
      const id=row.dataset.trackId;
      $('[data-action="play"]',row).addEventListener('click',()=>playFromList(tracks,id));
      $('[data-action="more"]',row).addEventListener('click',()=>openTrackActions(tracks.find(t=>t.id===id),pl.id,tracks));
    });
  }
  function playFromList(list,id){const i=list.findIndex(t=>t.id===id);if(i>=0)startQueue(list,i);}
  async function startQueue(list,index){state.queue=list.slice();state.queueIndex=index;await playCurrent();}
  async function playCurrent(){
    const t=state.queue[state.queueIndex];if(!t)return;
    if(!db){showSetupNotice();return;}
    $('#player-title').textContent=t.title;$('#player-artist').textContent=t.artist||'Unknown artist';$('#play-pause').textContent='…';
    const {data,error}=await db.storage.from('tracks').createSignedUrl(t.storage_path,3600);
    if(error||!data?.signedUrl){toast('This track is not available for playback.','error');$('#play-pause').textContent='▶';return;}
    state.currentUrl=data.signedUrl; audio.src=data.signedUrl;
    try{await audio.play();$('#play-pause').textContent='Ⅱ';}catch(e){$('#play-pause').textContent='▶';toast('Tap Play to start audio in your browser.');}
    $('#player-cover').innerHTML='<span>♫</span>';
  }
  function nextTrack(){if(!state.queue.length)return; if(state.shuffle&&state.queue.length>1){let n;do{n=Math.floor(Math.random()*state.queue.length)}while(n===state.queueIndex);state.queueIndex=n;}else if(state.queueIndex<state.queue.length-1)state.queueIndex++;else if(state.repeat==='all')state.queueIndex=0;else return;playCurrent();}
  $('#play-pause').addEventListener('click',()=>{if(!audio.src){if(state.queue.length)playCurrent();else toast('Choose a track first.');return;}if(audio.paused)audio.play().then(()=>$('#play-pause').textContent='Ⅱ').catch(()=>{});else audio.pause();});
  $('#previous').addEventListener('click',()=>{if(audio.currentTime>4){audio.currentTime=0;return;}if(state.queueIndex>0){state.queueIndex--;playCurrent();}else if(state.repeat==='all'&&state.queue.length){state.queueIndex=state.queue.length-1;playCurrent();}});
  $('#next').addEventListener('click',nextTrack);audio.addEventListener('ended',nextTrack);audio.addEventListener('play',()=>$('#play-pause').textContent='Ⅱ');audio.addEventListener('pause',()=>$('#play-pause').textContent='▶');
  audio.addEventListener('timeupdate',()=>{if(audio.duration){$('#seek').value=String(Math.round(audio.currentTime/audio.duration*1000));$('#current-time').textContent=fmt(audio.currentTime);$('#duration').textContent=fmt(audio.duration);}});
  $('#seek').addEventListener('input',e=>{if(audio.duration)audio.currentTime=(Number(e.target.value)/1000)*audio.duration;});
  $('#volume').addEventListener('input',e=>audio.volume=Number(e.target.value));
  $('#shuffle').addEventListener('click',()=>{state.shuffle=!state.shuffle;$('#shuffle').classList.toggle('active',state.shuffle);toast(state.shuffle?'Shuffle on':'Shuffle off');});
  $('#repeat').addEventListener('click',()=>{state.repeat=state.repeat==='all'?'one':state.repeat==='one'?'off':'all';$('#repeat').classList.toggle('active',state.repeat!=='off');$('#repeat').textContent=state.repeat==='one'?'↻¹':'↻';toast(`Repeat ${state.repeat}`);});
  audio.addEventListener('ended',()=>{if(state.repeat==='one'){audio.currentTime=0;audio.play();}});
  $('#queue-button').addEventListener('click',()=>{const q=state.queue.map((t,i)=>`${i===state.queueIndex?'▶ ':''}${i+1}. ${t.title} — ${t.artist}`).join('\n')||'Queue is empty.';showModal(`<span class="eyebrow">UP NEXT</span><h2>Playback queue</h2><p>${esc(q).replace(/\n/g,'<br>')}</p><button class="btn btn-muted btn-wide" id="queue-close">Close</button>`);$('#queue-close').addEventListener('click',closeModal);});
  function copyText(s){if(navigator.clipboard?.writeText){navigator.clipboard.writeText(s).then(()=>toast('Share link copied.','success')).catch(()=>toast(s));}else toast(s);}

  function openAuth(mode='login'){
    if(!requireConfig())return;
    const signup=mode==='signup';
    showModal(`<span class="eyebrow">WELCOME TO YOUR SOUND SPACE</span><h2>${signup?'Create your account':'Welcome back.'}</h2><p>${signup?'Choose a username to start uploading MP3s and building playlists.':'Sign in with your NOVA TUNE username and password.'}</p><form class="form-stack" id="auth-form">${signup?'<div class="field"><label>Display name</label><input id="display-name" maxlength="32" placeholder="How people see you"></div>':''}<div class="field"><label>Username</label><input id="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]+" required autocomplete="username" placeholder="e.g. armin_music"></div><div class="field"><label>Password</label><input id="password" type="password" minlength="8" required autocomplete="${signup?'new-password':'current-password'}" placeholder="At least 8 characters"></div>${signup?'<div class="form-hint">Use 3–24 letters, numbers or underscores. Accounts use username + password; no email field is shown. Keep your password safe because email recovery is not available.</div>':''}<button class="btn btn-accent btn-wide" type="submit">${signup?'Create account':'Sign in'}</button></form><div class="modal-switch">${signup?'Already have an account?':'New to NOVA TUNE?'} <button id="auth-switch">${signup?'Sign in':'Create account'}</button></div>`);
    $('#auth-switch').addEventListener('click',()=>openAuth(signup?'login':'signup'));
    $('#auth-form').addEventListener('submit',async e=>{
      e.preventDefault();const username=$('#username').value.trim().toLowerCase(),password=$('#password').value;
      if(!/^[a-z0-9_]{3,24}$/.test(username)){toast('Username must be 3–24 letters, numbers or underscores.','error');return;}
      if(password.length<8){toast('Password must be at least 8 characters.','error');return;}
      const email=`${username}@members.novatune.invalid`;let result;
      if(signup){result=await db.auth.signUp({email,password,options:{data:{username,display_name:$('#display-name').value.trim()||username}}});}
      else result=await db.auth.signInWithPassword({email,password});
      if(result.error){toast(result.error.message,'error');return;}
      if(signup&&!result.data.session){toast('Account created. The project still requires email confirmation to be turned OFF in Supabase Auth settings.','error');return;}
      closeModal();await refreshSession();toast(signup?'Account created. Welcome to NOVA TUNE!':'You are signed in.','success');
    });
  }
  async function refreshSession(){
    if(!db)return;const {data}=await db.auth.getSession();state.user=data.session?.user||null;state.profile=null;
    if(state.user){const {data:p}=await db.from('profiles').select('*').eq('user_id',state.user.id).maybeSingle();state.profile=p||null;if(state.profile?.is_blocked){await db.auth.signOut();state.user=null;state.profile=null;toast('This account has been blocked.','error');}}
    $('#auth-label').textContent=state.user?(state.profile?.display_name||state.profile?.username||'Account'):'Sign in';$('#avatar').textContent=state.user?(state.profile?.username||'U').slice(0,1).toUpperCase():'N';
    $('#hero-upload').textContent=state.user?'＋ Upload a track':'＋ Sign in to upload';
    if(state.view==='admin'&&!state.profile?.is_admin)setView('home');
    await loadTracks();await loadPlaylists();
  }
  function openAccountMenu(){
    showModal(`<span class="eyebrow">SIGNED IN</span><h2>${esc(state.profile?.display_name||state.profile?.username||'Your account')}</h2><p>@${esc(state.profile?.username||'')}</p><div class="form-stack"><button class="btn btn-muted btn-wide" id="account-mine">My Music</button><button class="btn btn-muted btn-wide" id="account-playlists">My playlists</button>${state.profile?.is_admin?'<button class="btn btn-accent btn-wide" id="account-admin">Open admin panel</button>':''}<button class="btn btn-muted btn-wide" id="account-signout">Sign out</button></div>`);
    $('#account-mine').addEventListener('click',()=>{closeModal();setView('mine')});$('#account-playlists').addEventListener('click',()=>{closeModal();setView('playlists')});$('#account-admin')?.addEventListener('click',()=>{closeModal();setView('admin')});$('#account-signout').addEventListener('click',async()=>{await db.auth.signOut();closeModal();await refreshSession();toast('Signed out.');});
  }
  function openUpload(){
    if(!requireConfig())return;if(!state.user){openAuth();return;}
    showModal(`<span class="eyebrow">ADD TO THE COMMUNITY</span><h2>Upload a track.</h2><p>MP3 only · Up to 50 MB. Upload music that you own or have permission to publish.</p><form id="upload-form" class="form-stack"><div class="field"><label>MP3 file</label><input id="mp3-file" type="file" accept=".mp3,audio/mpeg" required></div><div class="field"><label>Track title</label><input id="track-title" maxlength="100" required placeholder="Track name"></div><div class="field"><label>Artist</label><input id="track-artist" maxlength="100" placeholder="Artist name"></div><div class="field"><label>Description (optional)</label><textarea id="track-description" maxlength="500" placeholder="A little about this track…"></textarea></div><div class="form-hint">Published tracks appear in All Music and can be played by every visitor.</div><button class="btn btn-accent btn-wide" type="submit">Upload MP3</button></form>`);
    $('#mp3-file').addEventListener('change',()=>{const f=$('#mp3-file').files[0];if(f&&!$('#track-title').value)$('#track-title').value=f.name.replace(/\.mp3$/i,'').replace(/[_-]+/g,' ');});
    $('#upload-form').addEventListener('submit',async e=>{
      e.preventDefault();const file=$('#mp3-file').files[0];if(!file)return;
      if(!/\.mp3$/i.test(file.name)||!['audio/mpeg','audio/mp3','audio/mpeg3','audio/x-mpeg-3',''].includes(file.type)){toast('Please choose an MP3 file only.','error');return;}
      if(file.size>50*1024*1024){toast('The MP3 file must be 50 MB or smaller.','error');return;}
      const title=$('#track-title').value.trim(),artist=$('#track-artist').value.trim()||'Unknown artist';
      const btn=$('#upload-form button[type=submit]');btn.disabled=true;btn.textContent='Uploading…';
      let duration=0;try{duration=await getAudioDuration(file);}catch(_){}
      const safeName=file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-90);const path=`${state.user.id}/${crypto.randomUUID()}-${safeName}`;
      const up=await db.storage.from('tracks').upload(path,file,{contentType:'audio/mpeg',upsert:false});
      if(up.error){btn.disabled=false;btn.textContent='Upload MP3';toast(up.error.message,'error');return;}
      const ins=await db.from('tracks').insert({user_id:state.user.id,uploader_name:state.profile?.display_name||state.profile?.username||'Member',title,artist,description:$('#track-description').value.trim(),storage_path:path,duration_seconds:Math.round(duration),is_published:true}).select().single();
      if(ins.error){await db.storage.from('tracks').remove([path]);btn.disabled=false;btn.textContent='Upload MP3';toast(ins.error.message,'error');return;}
      closeModal();toast('Your MP3 is uploaded and published!','success');await loadTracks();setView('mine');
    });
  }
  function getAudioDuration(file){return new Promise((resolve,reject)=>{const a=new Audio();a.preload='metadata';const url=URL.createObjectURL(file);a.onloadedmetadata=()=>{URL.revokeObjectURL(url);resolve(a.duration||0)};a.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('metadata'))};a.src=url;});}
  function openTrackActions(track, playlistId=null, sourceList=null){
    if(!track)return;
    showModal(`<span class="eyebrow">TRACK OPTIONS</span><h2>${esc(track.title)}</h2><p>${esc(track.artist||'Unknown artist')}</p><div class="form-stack"><button class="btn btn-accent btn-wide" id="action-play">▶ Play now</button>${state.user?'<button class="btn btn-muted btn-wide" id="action-add">＋ Add to playlist</button><button class="btn btn-muted btn-wide" id="action-report">⚑ Report track</button>':''}${state.user&&(track.user_id===state.user.id||state.profile?.is_admin)?'<button class="btn btn-muted btn-wide" id="action-delete">Delete track</button>':''}<button class="btn btn-muted btn-wide" id="action-close">Close</button></div>`);
    $('#action-play').addEventListener('click',()=>{const source=sourceList || (state.view==='mine'?state.mine:state.tracks);playFromList(source,track.id);closeModal();});
    $('#action-add')?.addEventListener('click',()=>openAddToPlaylist(track));
    $('#action-report')?.addEventListener('click',()=>openReport(track));
    $('#action-delete')?.addEventListener('click',()=>deleteTrack(track));$('#action-close').addEventListener('click',closeModal);
  }
  async function deleteTrack(track){
    if(!confirm(`Delete “${track.title}”? This cannot be undone.`))return;
    const rm=await db.storage.from('tracks').remove([track.storage_path]);if(rm.error){toast(rm.error.message,'error');return;}
    const del=await db.from('tracks').delete().eq('id',track.id);if(del.error){toast(del.error.message,'error');return;}
    closeModal();toast('Track deleted.','success');await loadTracks();
  }
  async function openCreatePlaylist(){
    if(!requireConfig())return;if(!state.user){openAuth();return;}
    showModal(`<span class="eyebrow">MAKE A MIX</span><h2>Create a playlist.</h2><form id="playlist-form" class="form-stack"><div class="field"><label>Playlist name</label><input id="playlist-name" maxlength="80" required placeholder="Late night drive"></div><div class="field"><label>Description</label><textarea id="playlist-description" maxlength="300" placeholder="What is this playlist for?"></textarea></div><div class="field"><label>Visibility</label><select id="playlist-public"><option value="true">Public — anyone can listen</option><option value="false">Private — only you can see it</option></select></div><button class="btn btn-accent btn-wide" type="submit">Create playlist</button></form>`);
    $('#playlist-form').addEventListener('submit',async e=>{e.preventDefault();const r=await db.from('playlists').insert({user_id:state.user.id,name:$('#playlist-name').value.trim(),description:$('#playlist-description').value.trim(),is_public:$('#playlist-public').value==='true'});if(r.error){toast(r.error.message,'error');return;}closeModal();await loadPlaylists();toast('Playlist created.','success');setView('playlists');});
  }
  async function openAddToPlaylist(track){
    const mine=state.playlists.filter(p=>p.user_id===state.user?.id);
    if(!mine.length){toast('Create a playlist first.');closeModal();openCreatePlaylist();return;}
    showModal(`<span class="eyebrow">SAVE THIS TRACK</span><h2>Add to playlist.</h2><div class="form-stack">${mine.map(p=>`<button class="btn btn-muted btn-wide" data-add-pl="${esc(p.id)}">＋ ${esc(p.name)}</button>`).join('')}</div>`);
    $$('[data-add-pl]').forEach(b=>b.addEventListener('click',async()=>{const {count}=await db.from('playlist_tracks').select('*',{count:'exact',head:true}).eq('playlist_id',b.dataset.addPl).eq('track_id',track.id);if(count){toast('This track is already in that playlist.');return;}const r=await db.from('playlist_tracks').insert({playlist_id:b.dataset.addPl,track_id:track.id,position:Date.now()});if(r.error)toast(r.error.message,'error');else{toast('Added to playlist.','success');closeModal();}}));
  }
  function openEditPlaylist(pl,tracks){
    showModal(`<span class="eyebrow">PLAYLIST SETTINGS</span><h2>Edit playlist.</h2><form id="edit-pl-form" class="form-stack"><div class="field"><label>Name</label><input id="edit-pl-name" maxlength="80" value="${esc(pl.name)}" required></div><div class="field"><label>Description</label><textarea id="edit-pl-description" maxlength="300">${esc(pl.description||'')}</textarea></div><div class="field"><label>Visibility</label><select id="edit-pl-public"><option value="true" ${pl.is_public?'selected':''}>Public</option><option value="false" ${!pl.is_public?'selected':''}>Private</option></select></div><button class="btn btn-accent btn-wide">Save changes</button><button class="btn btn-muted btn-wide" type="button" id="delete-pl">Delete playlist</button><div class="form-hint">Tracks in this playlist: ${tracks.length}</div></form>`);
    $('#edit-pl-form').addEventListener('submit',async e=>{e.preventDefault();const r=await db.from('playlists').update({name:$('#edit-pl-name').value.trim(),description:$('#edit-pl-description').value.trim(),is_public:$('#edit-pl-public').value==='true'}).eq('id',pl.id);if(r.error){toast(r.error.message,'error');return;}closeModal();await loadPlaylists();await openPlaylist(pl.id);toast('Playlist updated.','success');});
    $('#delete-pl').addEventListener('click',async()=>{if(!confirm('Delete this playlist?'))return;const r=await db.from('playlists').delete().eq('id',pl.id);if(r.error)toast(r.error.message,'error');else{closeModal();await loadPlaylists();setView('playlists');toast('Playlist deleted.');}});
  }
  function openReport(track){showModal(`<span class="eyebrow">COMMUNITY SAFETY</span><h2>Report this track.</h2><p>${esc(track.title)}</p><form id="report-form" class="form-stack"><div class="field"><label>Reason</label><textarea id="report-reason" maxlength="500" required placeholder="Tell the moderators what is wrong…"></textarea></div><button class="btn btn-accent btn-wide">Send report</button></form>`);$('#report-form').addEventListener('submit',async e=>{e.preventDefault();const r=await db.from('track_reports').insert({reporter_id:state.user.id,track_id:track.id,reason:$('#report-reason').value.trim()});if(r.error)toast(r.error.message,'error');else{closeModal();toast('Report sent to moderators.','success');}});}

  async function renderAdmin(){
    if(!state.user){openAuth();setView('home');return;}if(!state.profile?.is_admin){toast('Admin access only.','error');setView('home');return;}
    $('#hero').style.display='none';$('#quick-stats').style.display='none';$('#list-heading').textContent='Admin panel';
    $('#track-list').innerHTML='<div class="empty-state"><div class="empty-icon">⚙</div><h3>Loading moderation tools…</h3></div>';
    const [tr,pr,rep]=await Promise.all([db.from('tracks').select('*').order('created_at',{ascending:false}).limit(200),db.from('profiles').select('*').order('created_at',{ascending:false}).limit(200),db.from('track_reports').select('*,tracks(title)').order('created_at',{ascending:false}).limit(200)]);
    if(tr.error||pr.error||rep.error){toast('Admin data could not be loaded.','error');return;}
    $('#track-list').innerHTML=`<div style="padding:18px"><span class="eyebrow">SITE MANAGEMENT</span><h2 style="font:600 24px 'Space Grotesk'">Admin panel</h2><div class="stat-grid" style="margin:16px 0"><article class="stat-card"><span class="stat-icon">♫</span><div><strong>${tr.data.length} Tracks</strong><small>In the library</small></div></article><article class="stat-card"><span class="stat-icon purple">♙</span><div><strong>${pr.data.length} Users</strong><small>Registered accounts</small></div></article><article class="stat-card"><span class="stat-icon orange">⚑</span><div><strong>${rep.data.filter(x=>x.status==='open').length} Open reports</strong><small>Need review</small></div></article></div><div class="admin-scroll"><h3>Track moderation</h3><table class="admin-table"><thead><tr><th>Track</th><th>Uploader</th><th>Status</th><th>Actions</th></tr></thead><tbody>${tr.data.map(t=>`<tr><td>${esc(t.title)}<br><span class="muted">${esc(t.artist)}</span></td><td>${esc(t.uploader_name)}</td><td><span class="pill ${t.is_published?'':'off'}">${t.is_published?'Published':'Hidden'}</span></td><td><div class="admin-row-actions"><button data-toggle-track="${t.id}" data-pub="${t.is_published}">${t.is_published?'Hide':'Publish'}</button><button data-delete-track="${t.id}">Delete</button></div></td></tr>`).join('')||'<tr><td colspan="4">No tracks yet.</td></tr>'}</tbody></table><h3 style="margin-top:27px">User management</h3><table class="admin-table"><thead><tr><th>Username</th><th>Display name</th><th>Role</th><th>Actions</th></tr></thead><tbody>${pr.data.map(p=>`<tr><td>@${esc(p.username)}</td><td>${esc(p.display_name)}</td><td>${p.is_admin?'<span class="pill">Admin</span>':'Member'} ${p.is_blocked?'<span class="pill off">Blocked</span>':''}</td><td><button data-block-user="${p.user_id}" data-blocked="${p.is_blocked}">${p.is_blocked?'Unblock':'Block'}</button></td></tr>`).join('')}</tbody></table><h3 style="margin-top:27px">User reports</h3><table class="admin-table"><thead><tr><th>Track</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rep.data.map(r=>`<tr><td>${esc(r.tracks?.title||'Deleted track')}</td><td>${esc(r.reason)}</td><td><span class="pill ${r.status==='open'?'off':''}">${esc(r.status)}</span></td><td><button data-report-status="${r.id}" data-status="reviewed">Mark reviewed</button><button data-report-status="${r.id}" data-status="dismissed">Dismiss</button></td></tr>`).join('')||'<tr><td colspan="4">No reports.</td></tr>'}</tbody></table></div></div>`;
    $$('[data-toggle-track]').forEach(b=>b.addEventListener('click',async()=>{const r=await db.from('tracks').update({is_published:b.dataset.pub!=='true'}).eq('id',b.dataset.toggleTrack);if(r.error)toast(r.error.message,'error');else renderAdmin();}));
    $$('[data-delete-track]').forEach(b=>b.addEventListener('click',async()=>{const t=tr.data.find(x=>x.id===b.dataset.deleteTrack);if(t)await deleteTrack(t);}));
    $$('[data-block-user]').forEach(b=>b.addEventListener('click',async()=>{const r=await db.from('profiles').update({is_blocked:b.dataset.blocked!=='true'}).eq('user_id',b.dataset.blockUser);if(r.error)toast(r.error.message,'error');else{toast('User status updated.','success');renderAdmin();}}));
    $$('[data-report-status]').forEach(b=>b.addEventListener('click',async()=>{const r=await db.from('track_reports').update({status:b.dataset.status}).eq('id',b.dataset.reportStatus);if(r.error)toast(r.error.message,'error');else renderAdmin();}));
  }
  $('#search').addEventListener('input',e=>{state.search=e.target.value;if(state.view==='admin')return;if(state.view==='playlists')return;renderView();});
  document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#search').focus();}if(e.key==='Escape')closeModal();});
  if(configured){db.auth.onAuthStateChange(()=>{refreshSession().catch(console.error)});refreshSession().catch(e=>{console.error(e);toast('Could not initialize account session.','error');});}
  else {renderView();const share=new URLSearchParams(location.search).get('playlist');if(share)showSetupNotice();}
  const shareId=new URLSearchParams(location.search).get('playlist');
  if(shareId&&configured){setTimeout(()=>openPlaylist(shareId),800);}
})();
