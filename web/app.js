import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const CONFIG=window.NEL_CONFIG||{};
const supabase=CONFIG.url&&CONFIG.key?createClient(CONFIG.url,CONFIG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
const states=[["Abia","Umuahia","South East"],["Adamawa","Yola","North East"],["Akwa Ibom","Uyo","South South"],["Anambra","Awka","South East"],["Bauchi","Bauchi","North East"],["Bayelsa","Yenagoa","South South"],["Benue","Makurdi","North Central"],["Borno","Maiduguri","North East"],["Cross River","Calabar","South South"],["Delta","Asaba","South South"],["Ebonyi","Abakaliki","South East"],["Edo","Benin City","South South"],["Ekiti","Ado-Ekiti","South West"],["Enugu","Enugu","South East"],["FCT","Abuja","Federal Capital Territory"],["Gombe","Gombe","North East"],["Imo","Owerri","South East"],["Jigawa","Dutse","North West"],["Kaduna","Kaduna","North West"],["Kano","Kano","North West"],["Katsina","Katsina","North West"],["Kebbi","Birnin Kebbi","North West"],["Kogi","Lokoja","North Central"],["Kwara","Ilorin","North Central"],["Lagos","Ikeja","South West"],["Nasarawa","Lafia","North Central"],["Niger","Minna","North Central"],["Ogun","Abeokuta","South West"],["Ondo","Akure","South West"],["Osun","Osogbo","South West"],["Oyo","Ibadan","South West"],["Plateau","Jos","North Central"],["Rivers","Port Harcourt","South South"],["Sokoto","Sokoto","North West"],["Taraba","Jalingo","North East"],["Yobe","Damaturu","North East"],["Zamfara","Gusau","North West"]];
const categories=[['voting_access','Voting access'],['materials_or_logistics','Materials or logistics'],['intimidation_or_coercion','Intimidation or coercion'],['violence_or_safety','Violence or safety'],['process_irregularity','Process irregularity'],['accessibility','Accessibility'],['other','Other']];
const $=id=>document.getElementById(id);let allUpdates=[],selectedState='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>v?new Date(v).toLocaleString():'Time unavailable';
function renderStates(){const q=$('state-search').value.toLowerCase();$('state-grid').innerHTML=states.filter(s=>s.join(' ').toLowerCase().includes(q)).map(s=>{const count=allUpdates.filter(x=>x.state_name===s[0]).length;return '<button class="state '+(selectedState===s[0]?'selected':'')+'" data-state="'+esc(s[0])+'"><b>'+esc(s[0])+'</b><span>'+esc(s[1])+' · '+esc(s[2])+'</span><small>'+count+' published update(s)</small></button>';}).join('');$('state-grid').querySelectorAll('[data-state]').forEach(b=>b.addEventListener('click',()=>{selectedState=selectedState===b.dataset.state?'':b.dataset.state;$('state-filter').value=selectedState;renderStates();renderUpdates();document.querySelector('#updates').scrollIntoView({behavior:'smooth'});}));}
function card(x){const kind=String(x.kind||'update').replace(/_/g,' ').toUpperCase();return '<article class="update"><div class="tag">'+esc(kind)+' · '+esc(x.state_name||'NATIONWIDE')+'</div><h3>'+esc(x.headline)+'</h3><p>'+esc(x.summary)+'</p><p class="meta">Published '+esc(date(x.published_at))+' · Observed '+esc(date(x.observed_at))+'</p><p class="verification">'+esc(x.verification_note||'Editorial verification note unavailable')+'</p>'+(x.source_url?'<a href="'+esc(x.source_url)+'" target="_blank" rel="noopener">View source ↗</a>':'<span class="meta">No source link supplied</span>')+'</article>';}
function renderUpdates(){const q=$('search').value.toLowerCase(),kind=$('kind').value,state=$('state-filter').value;const rows=allUpdates.filter(x=>(!kind||String(x.kind).toLowerCase()===kind)&&(!state||x.state_name===state||x.state_name==='Nationwide')&&[x.headline,x.summary,x.state_name,x.lga_name,x.kind].join(' ').toLowerCase().includes(q));$('update-count').textContent=allUpdates.length;$('updates-list').innerHTML=rows.length?rows.map(card).join(''):'<div class="empty">No published updates match these filters. Check back later.</div>';const results=allUpdates.filter(x=>x.kind==='result');$('results-list').innerHTML=results.length?results.map(card).join(''):'<div class="empty">No published result updates are available yet. No result figures are inferred.</div>';const incidents=allUpdates.filter(x=>x.kind==='incident');$('incidents-list').innerHTML=incidents.length?incidents.map(card).join(''):'<div class="empty">No published incident updates are available yet. Private reports are not displayed here.</div>';renderStates();}
async function load(){const status=(v,d)=>{$('connection').textContent=v;$('feed-connection').textContent=v;$('connection-detail').textContent=d;};if(!supabase){status('Offline','Website database settings are missing from this deployment.');$('updates-list').innerHTML='<div class="empty">Public election feed is not configured.</div>';return;}try{status('Connecting','Contacting the shared election database…');const [updates,sources]=await Promise.all([supabase.from('updates').select('id,kind,headline,summary,state_name,lga_name,source_url,observed_at,published_at,verification_note').eq('status','published').order('published_at',{ascending:false}).limit(100),supabase.from('sources').select('id,name,url,source_type,description').eq('is_active',true).order('name')]);if(updates.error)throw updates.error;allUpdates=updates.data||[];status('Connected','Shared database connected. '+allUpdates.length+' published update(s) loaded.');renderUpdates();if(!sources.error&&sources.data?.length)$('source-grid').innerHTML=sources.data.map(s=>'<article><b>'+esc(s.name)+'</b><p>'+esc(s.description||s.source_type||'Registered information source')+'</p><a href="'+esc(s.url)+'" target="_blank" rel="noopener">Open source ↗</a></article>').join('');}catch(e){status('Unavailable','Connection check failed: '+(e.message||'Network request failed'));$('updates-list').innerHTML='<div class="empty"><b>Database connection error</b><p>'+esc(e.message)+'</p></div>';}}
function publicReportForm(){
 const root=$('report-auth');
 root.innerHTML='<form id="report-form"><label>Report category<select id="report-category">'+categories.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select></label><label>State or FCT<select id="report-state">'+states.map(s=>'<option>'+esc(s[0])+'</option>').join('')+'</select></label><label>LGA (optional)<input id="report-lga" maxlength="80" placeholder="Enter LGA"></label><label>What happened?<textarea id="report-description" minlength="30" maxlength="2000" rows="5" placeholder="Describe what you observed. Avoid personal voter details." required></textarea></label><label>When did it happen? (optional)<input id="report-observed" type="datetime-local"></label><label class="consent"><input id="report-consent" type="checkbox" required> I confirm this report is submitted in good faith and consent to private review by the moderation team.</label><button class="primary" type="submit" id="report-submit">Submit private report</button><p id="report-message" class="form-message" role="status"></p></form><p class="meta">No account is needed. Your report is private and will not appear publicly unless separately verified and approved.</p>';
 $('report-form').onsubmit=async e=>{
  e.preventDefault();const description=$('report-description').value.trim(),msg=$('report-message');
  if(description.length<30){msg.textContent='Please provide at least 30 characters.';return;}
  if(!$('report-consent').checked){msg.textContent='Please confirm consent to private review.';return;}
  const btn=$('report-submit');btn.disabled=true;btn.textContent='Submitting…';
  const payload={category:$('report-category').value,state_name:$('report-state').value,lga_name:$('report-lga').value.trim()||null,description,observed_at:$('report-observed').value?new Date($('report-observed').value).toISOString():null,consent_to_review:true,status:'pending_review'};
  if(!supabase){btn.disabled=false;btn.textContent='Submit private report';msg.textContent='The report service is not connected. Please try again later.';return;}
  const {error}=await supabase.from('citizen_report_submissions').insert(payload);
  btn.disabled=false;btn.textContent='Submit private report';
  msg.textContent=error?'Could not submit: '+error.message:'Thank you. Your report has been received privately and is awaiting admin review.';
  if(!error){$('report-form').reset();}
 };
}
function adminPanel(user){
 const root=$('admin-area');if(!root)return;
 root.innerHTML='<div class="admin-panel"><p>Signed in as <b>'+esc(user.email)+'</b></p><button id="admin-signout" class="secondary">Admin sign out</button><h3>Private report review queue</h3><p class="meta">Only authorised administrators can see these submissions.</p><button id="admin-refresh" class="secondary">Refresh queue</button><div id="admin-queue">Checking administrator access…</div></div>';
 $('admin-signout').onclick=async()=>{await supabase.auth.signOut();root.innerHTML='';adminLoginForm();};
 $('admin-refresh').onclick=loadAdminQueue;
 loadAdminQueue();
}
async function loadAdminQueue(){
 const el=$('admin-queue');if(!el)return;el.textContent='Checking administrator access…';
 const {data:role,error:roleError}=await supabase.from('election_admins').select('role,is_active').eq('user_id',(await supabase.auth.getUser()).data.user.id).maybeSingle();
 if(roleError||!role||!role.is_active){el.textContent='This account is not authorised to access the Control Room.';return;}
 const {data,error}=await supabase.from('citizen_report_submissions').select('id,category,state_name,lga_name,description,observed_at,status,created_at,reviewer_note').order('created_at',{ascending:false}).limit(100);
 if(error){el.textContent='Could not load reports: '+error.message;return;}
 if(!data?.length){el.textContent='No reports have been submitted yet.';return;}
 el.innerHTML=data.map(x=>'<article class="report-item" data-report="'+esc(x.id)+'"><b>'+esc(categories.find(c=>c[0]===x.category)?.[1]||x.category)+' · '+esc(x.state_name)+(x.lga_name?' · '+esc(x.lga_name):'')+'</b><p>'+esc(x.description)+'</p><p class="meta">Received '+esc(date(x.created_at))+' · Status: '+esc(x.status.replace(/_/g,' '))+'</p><label>Review status<select class="review-status"><option value="pending_review">Pending review</option><option value="under_review">Under review</option><option value="verified">Verified</option><option value="rejected">Rejected</option><option value="disputed">Disputed</option></select></label><label>Internal note<textarea class="review-note" rows="2" maxlength="1000" placeholder="Admin-only review note">'+esc(x.reviewer_note||'')+'</textarea></label><button class="primary save-review">Save review</button><p class="form-message review-message" role="status"></p></article>').join('');
 data.forEach(x=>{const cardEl=el.querySelector('[data-report="'+x.id+'"]');cardEl.querySelector('.review-status').value=x.status;cardEl.querySelector('.save-review').onclick=async()=>{const btn=cardEl.querySelector('.save-review'),msg=cardEl.querySelector('.review-message');btn.disabled=true;const {error}=await supabase.from('citizen_report_submissions').update({status:cardEl.querySelector('.review-status').value,reviewer_note:cardEl.querySelector('.review-note').value.trim()||null}).eq('id',x.id);btn.disabled=false;msg.textContent=error?'Could not save: '+error.message:'Review saved.';};});
}
function adminLoginForm(){
 const root=$('admin-area');if(!root)return;
 root.innerHTML='<details class="admin-login"><summary>Administrator sign in</summary><form id="admin-login-form"><label>Admin email<input id="admin-email" type="email" autocomplete="username" required></label><label>Password<input id="admin-password" type="password" autocomplete="current-password" required></label><button class="primary" type="submit">Sign in to Control Room</button><p id="admin-login-message" class="form-message" role="status"></p></form></details>';
 $('admin-login-form').onsubmit=async e=>{e.preventDefault();const msg=$('admin-login-message');const {data,error}=await supabase.auth.signInWithPassword({email:$('admin-email').value.trim(),password:$('admin-password').value});if(error){msg.textContent=error.message;return;}const {data:role}=await supabase.from('election_admins').select('is_active').eq('user_id',data.user.id).maybeSingle();if(!role?.is_active){await supabase.auth.signOut();msg.textContent='This account is not authorised as an administrator.';return;}adminPanel(data.user);};
}
async function handleSession(session){
 const root=$('admin-area');if(!session?.user){if(root)adminLoginForm();return;}
 const {data:role}=await supabase.from('election_admins').select('is_active').eq('user_id',session.user.id).maybeSingle();
 if(role?.is_active)adminPanel(session.user);else{await supabase.auth.signOut();if(root)adminLoginForm();}
}
function setupPageNavigation(){
 const menu=document.querySelector('.site-menu');
 const links=[...document.querySelectorAll('[data-page-target]')];
 const pages=[...document.querySelectorAll('[data-page]')];
 function showPage(name,updateHash=true){
  pages.forEach(p=>p.classList.toggle('page-hidden',p.dataset.page!==name));
  links.forEach(a=>a.classList.toggle('active',a.dataset.pageTarget===name));
  if(menu)menu.open=false;
  if(updateHash){const target=links.find(a=>a.dataset.pageTarget===name);if(target)history.replaceState(null,'',target.getAttribute('href'));}
  window.scrollTo({top:0,behavior:'smooth'});
 }
 links.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();showPage(a.dataset.pageTarget);}));
 const closeButton=document.querySelector('.menu-close');if(closeButton)closeButton.addEventListener('click',()=>{if(menu)menu.open=false;});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu)menu.open=false;});
 const initial=location.hash?links.find(a=>a.getAttribute('href')===location.hash)?.dataset.pageTarget:'overview';
 showPage(initial||'overview',false);
}
function init(){
 setupPageNavigation();
 states.forEach(s=>{const o=document.createElement('option');o.value=s[0];o.textContent=s[0];$('state-filter').append(o);});
 $('state-search').addEventListener('input',renderStates);$('search').addEventListener('input',renderUpdates);$('kind').addEventListener('change',renderUpdates);$('state-filter').addEventListener('change',()=>{selectedState=$('state-filter').value;renderStates();renderUpdates();});$('clear-state').onclick=()=>{selectedState='';$('state-filter').value='';renderStates();renderUpdates();};$('refresh').onclick=load;load();
 publicReportForm();
 if(supabase){supabase.auth.getSession().then(({data})=>handleSession(data.session));supabase.auth.onAuthStateChange((_event,session)=>{if(_event!=='INITIAL_SESSION')handleSession(session);});}
 else{$('report-auth').textContent='Public report submission is unavailable because the database is not configured.';if($('admin-area'))$('admin-area').textContent='Administrator sign-in is unavailable.';}
}
init();