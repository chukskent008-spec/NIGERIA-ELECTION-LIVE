import React, { useMemo, useState } from 'react';
import { SafeAreaView, View, Text, ScrollView, TouchableOpacity, TextInput, StatusBar, StyleSheet, Linking, Image } from 'react-native';
import { stateDirectory, zones } from './src/data/states';
import { electionSchedule } from './src/data/election';
import { supabase, isSupabaseConfigured } from './src/lib/supabase';

const tabs = ['Overview', 'States', 'Results', 'Incidents', 'Report', 'Control Room', 'Sources'];

function SectionTitle({children, right}) {
  return <View style={s.sectionHead}><Text style={s.sectionTitle}>{children}</Text>{right ? <Text style={s.sectionMeta}>{right}</Text> : null}</View>;
}
function Panel({title,children}) {
  return <View style={s.panel}><Text style={s.panelTitle}>{title}</Text>{children}</View>;
}

const reportCategories = [
  ['voting_access','Voting access'],
  ['materials_or_logistics','Materials or logistics'],
  ['intimidation_or_coercion','Intimidation or coercion'],
  ['violence_or_safety','Violence or safety'],
  ['process_irregularity','Process irregularity'],
  ['accessibility','Accessibility'],
  ['other','Other']
];

function ReportCenter({user}) {
  const [mode,setMode] = useState('signin');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [authBusy,setAuthBusy] = useState(false);
  const [authMessage,setAuthMessage] = useState('');
  const [category,setCategory] = useState('voting_access');
  const [stateName,setStateName] = useState('Lagos');
  const [lga,setLga] = useState('');
  const [description,setDescription] = useState('');
  const [consent,setConsent] = useState(false);
  const [sending,setSending] = useState(false);
  const [message,setMessage] = useState('');
  const [myReports,setMyReports] = useState([]);

  const loadMine = async () => {
    if (!user || !supabase) return;
    const {data,error} = await supabase.from('citizen_report_submissions')
      .select('id,category,state_name,lga_name,description,status,created_at')
      .eq('reporter_id',user.id).order('created_at',{ascending:false}).limit(20);
    if (!error) setMyReports(data || []);
  };
  React.useEffect(() => { loadMine(); }, [user?.id]);

  const authenticate = async () => {
    if (!supabase) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || password.length < 8) {
      setAuthMessage('Enter a valid email and a password of at least 8 characters.');
      return;
    }
    setAuthBusy(true); setAuthMessage('');
    const result = mode === 'signup'
      ? await supabase.auth.signUp({email:cleanEmail,password})
      : await supabase.auth.signInWithPassword({email:cleanEmail,password});
    setAuthBusy(false);
    if (result.error) setAuthMessage(result.error.message);
    else if (mode === 'signup' && !result.data.session) setAuthMessage('Account created. Check your email to confirm your address, then sign in here.');
    else setAuthMessage('Authentication successful.');
  };

  const submitReport = async () => {
    if (!user || !supabase || sending) return;
    if (description.trim().length < 30) { setMessage('Please provide at least 30 characters so the report can be reviewed.'); return; }
    if (!consent) { setMessage('Please confirm that the report may be reviewed by the moderation team.'); return; }
    setSending(true); setMessage('');
    const {error} = await supabase.from('citizen_report_submissions').insert({
      reporter_id:user.id, category, state_name:stateName,
      lga_name:lga.trim() || null, description:description.trim(),
      consent_to_review:true, status:'pending_review'
    });
    setSending(false);
    if (error) setMessage('Could not submit the report: '+error.message);
    else {
      setMessage('Report received privately and marked pending review. It is not publicly visible.');
      setDescription(''); setLga(''); setConsent(false); loadMine();
    }
  };

  if (!isSupabaseConfigured || !supabase) return <Panel title="Reporting is not available yet"><Text style={s.panelText}>The secure database connection is not configured in this app build. Reports remain disabled until the app is rebuilt with the GitHub repository secrets.</Text></Panel>;
  if (!user) return <View>
    <SectionTitle right="PRIVATE ACCOUNT">SIGN IN TO REPORT</SectionTitle>
    <Panel title={mode === 'signup' ? 'Create your reporter account' : 'Sign in to your account'}>
      <Text style={s.panelText}>A verified account is required. Reports are private and reviewed before anything can be published.</Text>
      <TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor="#6F8979" autoCapitalize="none" keyboardType="email-address" style={s.formInput}/>
      <TextInput value={password} onChangeText={setPassword} placeholder="Password (at least 8 characters)" placeholderTextColor="#6F8979" secureTextEntry style={s.formInput}/>
      <TouchableOpacity disabled={authBusy} onPress={authenticate} style={s.primaryButton}><Text style={s.primaryButtonText}>{authBusy ? 'PLEASE WAIT…' : mode === 'signup' ? 'CREATE ACCOUNT' : 'SIGN IN'}</Text></TouchableOpacity>
      {!!authMessage && <Text style={s.formMessage}>{authMessage}</Text>}
      <TouchableOpacity onPress={() => {setMode(mode === 'signup' ? 'signin' : 'signup');setAuthMessage('');}}><Text style={s.switchAuth}>{mode === 'signup' ? 'Already registered? Sign in' : 'New here? Create an account'}</Text></TouchableOpacity>
    </Panel>
    <Panel title="Protect your information"><Text style={s.panelText}>Do not include voter names, phone numbers, voter-card numbers, biometrics, exact home addresses or other personal information. Do not use this form to request emergency assistance.</Text></Panel>
  </View>;

  return <View>
    <SectionTitle right="SIGNED IN">SUBMIT A CITIZEN REPORT</SectionTitle>
    <Panel title="Report an election-related concern">
      <Text style={s.panelText}>Your submission goes to a private review queue. It will not appear in public feeds unless separately verified and approved.</Text>
      <Text style={s.formLabel}>REPORT CATEGORY</Text>
      <View style={s.choiceWrap}>{reportCategories.map(([value,label]) => <TouchableOpacity key={value} onPress={() => setCategory(value)} style={[s.choiceChip,category===value && s.choiceActive]}><Text style={[s.choiceText,category===value && s.choiceTextActive]}>{label}</Text></TouchableOpacity>)}</View>
      <Text style={s.formLabel}>STATE OR FCT</Text>
      <View style={s.choiceWrap}>{stateDirectory.map(item => <TouchableOpacity key={item.name} onPress={() => setStateName(item.name)} style={[s.choiceChip,stateName===item.name && s.choiceActive]}><Text style={[s.choiceText,stateName===item.name && s.choiceTextActive]}>{item.name}</Text></TouchableOpacity>)}</View>
      <Text style={s.formLabel}>LGA (OPTIONAL)</Text>
      <TextInput value={lga} onChangeText={setLga} placeholder="Enter LGA" placeholderTextColor="#6F8979" maxLength={80} style={s.formInput}/>
      <Text style={s.formLabel}>WHAT HAPPENED?</Text>
      <TextInput value={description} onChangeText={setDescription} placeholder="Describe what you observed. Avoid personal voter details." placeholderTextColor="#6F8979" multiline maxLength={2000} style={[s.formInput,s.formTextArea]}/>
      <Text style={s.characterCount}>{description.trim().length}/2000 characters · minimum 30</Text>
      <TouchableOpacity onPress={() => setConsent(!consent)} style={s.consentRow}><View style={[s.consentBox,consent && s.consentChecked]}><Text style={s.consentTick}>{consent ? '✓' : ''}</Text></View><Text style={s.consentText}>I confirm this report is submitted in good faith and consent to private review by the moderation team.</Text></TouchableOpacity>
      <TouchableOpacity disabled={sending} onPress={submitReport} style={[s.primaryButton,sending && s.disabledButton]}><Text style={s.primaryButtonText}>{sending ? 'SUBMITTING…' : 'SUBMIT PRIVATE REPORT'}</Text></TouchableOpacity>
      {!!message && <Text style={s.formMessage}>{message}</Text>}
    </Panel>
    <SectionTitle right="PRIVATE TO YOUR ACCOUNT">MY SUBMISSIONS</SectionTitle>
    {myReports.length === 0 ? <Panel title="No submissions yet"><Text style={s.panelText}>Reports you submit will appear here with their review status.</Text></Panel> : myReports.map(item => <View key={item.id} style={s.updateCard}><Text style={s.updateKind}>{item.status.replace(/_/g,' ').toUpperCase()}</Text><Text style={s.updateHeadline}>{reportCategories.find(x=>x[0]===item.category)?.[1] || item.category}</Text><Text style={s.updateMeta}>{[item.state_name,item.lga_name,new Date(item.created_at).toLocaleString()].filter(Boolean).join(' · ')}</Text><Text style={s.updateSummary}>{item.description}</Text></View>)}
    <TouchableOpacity onPress={async()=>{await supabase.auth.signOut();}} style={s.secondaryButton}><Text style={s.secondaryButtonText}>SIGN OUT</Text></TouchableOpacity>
  </View>;
}



function OfficialUpdatePublisher({user}) {
  const [sources,setSources] = useState([]);
  const [sourceId,setSourceId] = useState('');
  const [kind,setKind] = useState('official_notice');
  const [headline,setHeadline] = useState('');
  const [summary,setSummary] = useState('');
  const [stateName,setStateName] = useState('Nationwide');
  const [verificationNote,setVerificationNote] = useState('');
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');

  const loadSources = async () => {
    if (!supabase) return;
    const {data,error} = await supabase.from('sources').select('id,name,url,source_type').eq('is_active',true).order('name');
    if (error) setMessage('Could not load trusted sources: '+error.message);
    else {
      setSources(data || []);
      if (!sourceId && data?.length) setSourceId(data[0].id);
    }
  };
  React.useEffect(() => { loadSources(); }, [user?.id]);

  const publish = async () => {
    if (!supabase || busy) return;
    const source = sources.find(item => item.id === sourceId);
    if (!source) { setMessage('Choose a registered source first.'); return; }
    if (headline.trim().length < 8 || summary.trim().length < 20 || verificationNote.trim().length < 8) {
      setMessage('Headline must be at least 8 characters, summary 20, and verification note 8.');
      return;
    }
    setBusy(true); setMessage('');
    const now = new Date().toISOString();
    const {error} = await supabase.from('updates').insert({
      kind, headline:headline.trim(), summary:summary.trim(),
      state_name:stateName, source_id:source.id, source_url:source.url,
      observed_at:now, published_at:now, status:'published',
      verification_note:verificationNote.trim()
    });
    setBusy(false);
    if (error) setMessage('Publication failed: '+error.message);
    else {
      setMessage('Published successfully. The update is now eligible for the public website and app feed.');
      setHeadline(''); setSummary(''); setVerificationNote('');
    }
  };

  return <Panel title="Publish a verified official update">
    <Text style={s.panelText}>Use this only after checking the original source. Every public item records its source, publication time and verification note. Do not enter rumours, projections as official results, or unverified incident claims.</Text>
    <Text style={s.formLabel}>UPDATE TYPE</Text>
    <View style={s.choiceWrap}>{[['official_notice','Official notice'],['irev_upload','IReV upload'],['media_report','Media report'],['observer_report','Observer report'],['incident','Incident'],['turnout','Turnout'],['result','Result']].map(([value,label])=><TouchableOpacity key={value} onPress={()=>setKind(value)} style={[s.choiceChip,kind===value&&s.choiceActive]}><Text style={[s.choiceText,kind===value&&s.choiceTextActive]}>{label}</Text></TouchableOpacity>)}</View>
    <Text style={s.formLabel}>REGISTERED SOURCE</Text>
    <View style={s.choiceWrap}>{sources.map(source=><TouchableOpacity key={source.id} onPress={()=>setSourceId(source.id)} style={[s.choiceChip,sourceId===source.id&&s.choiceActive]}><Text style={[s.choiceText,sourceId===source.id&&s.choiceTextActive]}>{source.name}</Text></TouchableOpacity>)}</View>
    <Text style={s.formLabel}>COVERAGE AREA</Text>
    <View style={s.choiceWrap}><TouchableOpacity onPress={()=>setStateName('Nationwide')} style={[s.choiceChip,stateName==='Nationwide'&&s.choiceActive]}><Text style={[s.choiceText,stateName==='Nationwide'&&s.choiceTextActive]}>Nationwide</Text></TouchableOpacity>{stateDirectory.map(item=><TouchableOpacity key={item.name} onPress={()=>setStateName(item.name)} style={[s.choiceChip,stateName===item.name&&s.choiceActive]}><Text style={[s.choiceText,stateName===item.name&&s.choiceTextActive]}>{item.name}</Text></TouchableOpacity>)}</View>
    <Text style={s.formLabel}>HEADLINE</Text>
    <TextInput value={headline} onChangeText={setHeadline} placeholder="Clear factual headline" placeholderTextColor="#6F8979" maxLength={180} style={s.formInput}/>
    <Text style={s.formLabel}>SUMMARY</Text>
    <TextInput value={summary} onChangeText={setSummary} placeholder="Summarise what the source confirms…" placeholderTextColor="#6F8979" multiline maxLength={3000} style={[s.formInput,s.formTextArea]}/>
    <Text style={s.formLabel}>VERIFICATION NOTE</Text>
    <TextInput value={verificationNote} onChangeText={setVerificationNote} placeholder="Explain what was checked and how this item was verified." placeholderTextColor="#6F8979" multiline maxLength={1000} style={[s.formInput,s.formTextArea]}/>
    <TouchableOpacity disabled={busy || !sources.length} onPress={publish} style={[s.primaryButton,(busy || !sources.length)&&s.disabledButton]}><Text style={s.primaryButtonText}>{busy?'PUBLISHING…':'PUBLISH VERIFIED UPDATE'}</Text></TouchableOpacity>
    {!!message && <Text style={s.formMessage}>{message}</Text>}
    <TouchableOpacity onPress={loadSources} style={s.secondaryButton}><Text style={s.secondaryButtonText}>REFRESH SOURCE LIST</Text></TouchableOpacity>
  </Panel>;
}


function CandidateResultAdmin() {
 const [events,setEvents]=useState([]),[candidates,setCandidates]=useState([]),[results,setResults]=useState([]);
 const [eventId,setEventId]=useState(''),[title,setTitle]=useState(''),[slug,setSlug]=useState(''),[level,setLevel]=useState('national'),[scheduled,setScheduled]=useState(''),[eventNote,setEventNote]=useState('');
 const [stateName,setStateName]=useState('Lagos'),[candidateName,setCandidateName]=useState(''),[party,setParty]=useState(''),[abbr,setAbbr]=useState('');
 const [lga,setLga]=useState(''),[ward,setWard]=useState(''),[puCode,setPuCode]=useState(''),[puName,setPuName]=useState(''),[votes,setVotes]=useState(''),[sourceName,setSourceName]=useState('INEC'),[sourceUrl,setSourceUrl]=useState(''),[docUrl,setDocUrl]=useState(''),[verifyNote,setVerifyNote]=useState('');
 const [candidateId,setCandidateId]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const load=async()=>{if(!supabase)return;const [e,c,r]=await Promise.all([supabase.from('election_events').select('id,title,scheduled_for').order('scheduled_for',{ascending:false}),supabase.from('election_candidates').select('id,election_event_id,state_name,candidate_name,party_name,party_abbreviation').order('candidate_name'),supabase.from('polling_unit_candidate_results').select('id,state_name,lga_name,polling_unit_code,votes,source_name,source_url,verification_status,verification_note,election_candidates(candidate_name,party_name)').order('created_at',{ascending:false}).limit(60)]);if(e.error||c.error||r.error){setMessage('Could not load result controls: '+(e.error||c.error||r.error).message);return;}setEvents(e.data||[]);setCandidates(c.data||[]);setResults(r.data||[]);if(!eventId&&e.data?.length)setEventId(e.data[0].id);};
 React.useEffect(()=>{load();},[]);
 const eligible=candidates.filter(c=>c.election_event_id===eventId&&c.state_name===stateName);
 const createEvent=async()=>{if(!title.trim()||!slug.trim()||!scheduled){setMessage('Enter event title, slug and the INEC-confirmed scheduled date.');return;}setBusy(true);const {error}=await supabase.from('election_events').insert({title:title.trim(),slug:slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g,'-'),election_level:level,scheduled_for:scheduled,schedule_note:eventNote.trim()||null});setBusy(false);setMessage(error?'Could not create event: '+error.message:'Election event created.');if(!error){setTitle('');setSlug('');await load();}};
 const addCandidate=async()=>{if(!eventId||candidateName.trim().length<2||party.trim().length<2){setMessage('Choose an event and enter the candidate and party names from official nomination records.');return;}setBusy(true);const {error}=await supabase.from('election_candidates').insert({election_event_id:eventId,state_name:stateName,candidate_name:candidateName.trim(),party_name:party.trim(),party_abbreviation:abbr.trim()||null});setBusy(false);setMessage(error?'Could not add candidate: '+error.message:'Candidate added.');if(!error){setCandidateName('');setParty('');setAbbr('');await load();}};
 const addResult=async()=>{if(!candidateId||!lga.trim()||!puCode.trim()||votes===''||!sourceName.trim()||!/^https?:\/\//i.test(sourceUrl.trim())){setMessage('Complete candidate, LGA, polling-unit code, vote count, source name and valid source URL.');return;}if(docUrl.trim()&&!/^https?:\/\//i.test(docUrl.trim())){setMessage('Result document link must be HTTP or HTTPS.');return;}setBusy(true);const {error}=await supabase.from('polling_unit_candidate_results').upsert({election_event_id:eventId,candidate_id:candidateId,state_name:stateName,lga_name:lga.trim(),ward_name:ward.trim()||null,polling_unit_code:puCode.trim(),polling_unit_name:puName.trim()||null,votes:Number(votes),source_name:sourceName.trim(),source_url:sourceUrl.trim(),result_document_url:docUrl.trim()||null,verification_status:'pending_review',verification_note:verifyNote.trim()||null},{onConflict:'election_event_id,candidate_id,polling_unit_code'});setBusy(false);setMessage(error?'Could not save result: '+error.message:'Result saved privately as pending review. It is not yet included in public totals.');if(!error){setLga('');setWard('');setPuCode('');setPuName('');setVotes('');setSourceUrl('');setDocUrl('');setVerifyNote('');await load();}};
 const updateResult=async(item,status)=>{if(status==='published'&&(item.verification_note||'').trim().length<10){setMessage('Add a verification note of at least 10 characters before publishing.');return;}const now=new Date().toISOString();const {error}=await supabase.from('polling_unit_candidate_results').update({verification_status:status,verified_at:['verified','published'].includes(status)?now:null,published_at:status==='published'?now:null}).eq('id',item.id);setMessage(error?'Could not update result: '+error.message:'Result status saved. Published totals are shared by the app and website.');if(!error)await load();};
 return <Panel title="Candidate & polling-unit result management">
  <Text style={s.panelText}>These controls work against the shared database used by the website. Use only INEC-confirmed election dates, official candidate records and source-backed polling-unit result documents. New entries remain private until explicitly published.</Text>
  <Text style={s.formLabel}>CREATE ELECTION EVENT</Text>
  <TextInput value={title} onChangeText={setTitle} placeholder="Election event title" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={slug} onChangeText={setSlug} placeholder="Unique slug, e.g. 2027-presidential" placeholderTextColor="#6F8979" style={s.formInput}/>
  <View style={s.choiceWrap}>{[['national','National'],['state','State'],['fct','FCT']].map(([v,l])=><TouchableOpacity key={v} onPress={()=>setLevel(v)} style={[s.choiceChip,level===v&&s.choiceActive]}><Text style={[s.choiceText,level===v&&s.choiceTextActive]}>{l}</Text></TouchableOpacity>)}</View>
  <TextInput value={scheduled} onChangeText={setScheduled} placeholder="INEC-confirmed date: YYYY-MM-DD" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={eventNote} onChangeText={setEventNote} placeholder="INEC schedule source / notice reference" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TouchableOpacity disabled={busy} onPress={createEvent} style={s.primaryButton}><Text style={s.primaryButtonText}>CREATE EVENT</Text></TouchableOpacity>
  <Text style={s.formLabel}>SELECT EVENT</Text>
  <View style={s.choiceWrap}>{events.map(e=><TouchableOpacity key={e.id} onPress={()=>setEventId(e.id)} style={[s.choiceChip,eventId===e.id&&s.choiceActive]}><Text style={[s.choiceText,eventId===e.id&&s.choiceTextActive]}>{e.title}</Text></TouchableOpacity>)}</View>
  {!events.length?<Text style={s.formMessage}>No election events exist yet. Create one above using an official confirmed date.</Text>:null}
  <Text style={s.formLabel}>ADD OFFICIAL CANDIDATE DIRECTORY ENTRY</Text>
  <View style={s.choiceWrap}>{stateDirectory.map(x=><TouchableOpacity key={x.name} onPress={()=>setStateName(x.name)} style={[s.choiceChip,stateName===x.name&&s.choiceActive]}><Text style={[s.choiceText,stateName===x.name&&s.choiceTextActive]}>{x.name}</Text></TouchableOpacity>)}</View>
  <TextInput value={candidateName} onChangeText={setCandidateName} placeholder="Candidate full name" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={party} onChangeText={setParty} placeholder="Party name" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={abbr} onChangeText={setAbbr} placeholder="Party abbreviation (optional)" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TouchableOpacity disabled={busy||!eventId} onPress={addCandidate} style={s.primaryButton}><Text style={s.primaryButtonText}>ADD CANDIDATE</Text></TouchableOpacity>
  <Text style={s.formLabel}>ENTER POLLING-UNIT RESULT</Text>
  <View style={s.choiceWrap}>{eligible.map(c=><TouchableOpacity key={c.id} onPress={()=>setCandidateId(c.id)} style={[s.choiceChip,candidateId===c.id&&s.choiceActive]}><Text style={[s.choiceText,candidateId===c.id&&s.choiceTextActive]}>{c.candidate_name} · {c.party_abbreviation||c.party_name}</Text></TouchableOpacity>)}</View>
  {!eligible.length?<Text style={s.formMessage}>Add candidates for the selected event and state before entering votes.</Text>:null}
  <TextInput value={lga} onChangeText={setLga} placeholder="LGA" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={ward} onChangeText={setWard} placeholder="Ward (optional)" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={puCode} onChangeText={setPuCode} placeholder="Polling-unit code" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={puName} onChangeText={setPuName} placeholder="Polling-unit name (optional)" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={votes} onChangeText={setVotes} placeholder="Candidate votes" keyboardType="number-pad" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={sourceName} onChangeText={setSourceName} placeholder="Source name" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={sourceUrl} onChangeText={setSourceUrl} placeholder="Source URL (https://…)" autoCapitalize="none" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={docUrl} onChangeText={setDocUrl} placeholder="Result document URL (optional)" autoCapitalize="none" placeholderTextColor="#6F8979" style={s.formInput}/>
  <TextInput value={verifyNote} onChangeText={setVerifyNote} placeholder="Verification note" multiline placeholderTextColor="#6F8979" style={[s.formInput,s.formTextArea]}/>
  <TouchableOpacity disabled={busy||!eligible.length} onPress={addResult} style={s.primaryButton}><Text style={s.primaryButtonText}>SAVE AS PENDING REVIEW</Text></TouchableOpacity>
  <Text style={s.formLabel}>RESULT REVIEW & PUBLICATION</Text>
  {results.map(item=><View key={item.id} style={s.updateCard}><Text style={s.updateHeadline}>{item.state_name} · {item.lga_name} · {item.polling_unit_code}</Text><Text style={s.updateSummary}>{item.election_candidates?.candidate_name||'Candidate'} · {Number(item.votes).toLocaleString()} votes</Text><Text style={s.updateMeta}>{item.source_name} · {item.verification_status}</Text><View style={s.choiceWrap}>{[['pending_review','Pending'],['verified','Verified'],['published','Publish'],['disputed','Disputed'],['rejected','Reject']].map(([v,l])=><TouchableOpacity key={v} disabled={busy} onPress={()=>updateResult(item,v)} style={s.choiceChip}><Text style={s.choiceText}>{l}</Text></TouchableOpacity>)}</View></View>)}
  {!!message&&<Text style={s.formMessage}>{message}</Text>}
  <TouchableOpacity onPress={load} style={s.secondaryButton}><Text style={s.secondaryButtonText}>REFRESH RESULT CONTROLS</Text></TouchableOpacity>
 </Panel>;
}

function AdminControlRoom({user}) {
  const [isAdmin,setIsAdmin] = useState(false);
  const [checking,setChecking] = useState(true);
  const [reports,setReports] = useState([]);
  const [selected,setSelected] = useState(null);
  const [note,setNote] = useState('');
  const [filter,setFilter] = useState('pending_review');
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [publications,setPublications] = useState([]);
  const [publicHeadline,setPublicHeadline] = useState('');
  const [publicSummary,setPublicSummary] = useState('');
  const [publicVerification,setPublicVerification] = useState('');

  const load = async () => {
    if (!supabase || !user) { setChecking(false); return; }
    setChecking(true);
    const role = await supabase.from('election_admins').select('role,is_active').eq('user_id',user.id).maybeSingle();
    if (role.error || !role.data || !role.data.is_active) {
      setIsAdmin(false); setChecking(false); return;
    }
    setIsAdmin(true);
    const [result,pubResult] = await Promise.all([
      supabase.from('citizen_report_submissions').select('id,category,state_name,lga_name,description,observed_at,status,created_at,reviewer_note,reviewed_at').order('created_at',{ascending:false}).limit(100),
      supabase.from('citizen_report_publications').select('id,report_id,published_at')
    ]);
    if (result.error) setMessage('Could not load review queue: '+result.error.message);
    else setReports(result.data || []);
    if (pubResult.error) setMessage('Could not load publication status: '+pubResult.error.message);
    else setPublications(pubResult.data || []);
    setChecking(false);
  };
  React.useEffect(() => { load(); }, [user?.id]);

  const changeStatus = async (report,nextStatus) => {
    if (!supabase || !isAdmin || busy) return;
    setBusy(true); setMessage('');
    const {error} = await supabase.from('citizen_report_submissions')
      .update({status:nextStatus,reviewer_note:note.trim() || null})
      .eq('id',report.id);
    setBusy(false);
    if (error) setMessage('Review update failed: '+error.message);
    else {
      setMessage('Review saved. Publication controls have been refreshed below. This report remains private until you publish its redacted version.');
      await load();
    }
  };

  if (!user) return <Panel title="Administrator sign-in required"><Text style={s.panelText}>Sign in with an account that has been explicitly authorised by the project owner in Supabase.</Text></Panel>;
  if (checking) return <Panel title="Checking administrator access"><Text style={s.panelText}>Verifying your assigned role securely.</Text></Panel>;
  if (!isAdmin) return <Panel title="Restricted control room"><Text style={s.panelText}>This account has not been authorised as an election reviewer. Administrator access cannot be requested or granted from this screen.</Text></Panel>;

  const visible = reports.filter(item => filter === 'all' || item.status === filter);
  const statusOptions = [['pending_review','Pending'],['under_review','Under review'],['verified','Verified'],['disputed','Disputed'],['rejected','Rejected']];
  return <View>
    <SectionTitle right="AUTHORISED REVIEWERS">REPORT CONTROL ROOM</SectionTitle>
    <OfficialUpdatePublisher user={user}/><CandidateResultAdmin/>
    <Panel title="Private moderation queue">
      <Text style={s.panelText}>Only authorised reviewers can access these submissions. Marking a report verified does not publish it to the public feed.</Text>
      <View style={s.choiceWrap}>{[['pending_review','Pending'],['under_review','Reviewing'],['verified','Verified'],['disputed','Disputed'],['rejected','Rejected'],['all','All']].map(([value,label])=><TouchableOpacity key={value} onPress={()=>setFilter(value)} style={[s.choiceChip,filter===value&&s.choiceActive]}><Text style={[s.choiceText,filter===value&&s.choiceTextActive]}>{label}</Text></TouchableOpacity>)}</View>
      <Text style={s.formMessage}>{reports.length} reports loaded · {visible.length} shown</Text>
      <TouchableOpacity onPress={load} style={s.secondaryButton}><Text style={s.secondaryButtonText}>REFRESH QUEUE</Text></TouchableOpacity>
    </Panel>
    {!!message && <Text style={s.formMessage}>{message}</Text>}
    {visible.length===0 ? <Panel title="No reports in this view"><Text style={s.panelText}>New private submissions will appear here after users send them.</Text></Panel> : visible.map(report=><View key={report.id} style={s.updateCard}>
      <Text style={s.updateKind}>{report.status.replace(/_/g,' ').toUpperCase()}</Text>
      <Text style={s.updateHeadline}>{reportCategories.find(x=>x[0]===report.category)?.[1] || report.category}</Text>
      <Text style={s.updateMeta}>{[report.state_name,report.lga_name,new Date(report.created_at).toLocaleString()].filter(Boolean).join(' · ')}</Text>
      <Text style={s.updateSummary}>{report.description}</Text>
      {report.reviewer_note ? <Text style={s.updateMeta}>Previous note: {report.reviewer_note}</Text> : null}
      <TouchableOpacity onPress={()=>{setSelected(selected?.id===report.id?null:report);setNote(report.reviewer_note||'');setPublicHeadline('Verified election report · '+report.state_name);setPublicSummary('');setPublicVerification('');}} style={s.secondaryButton}><Text style={s.secondaryButtonText}>{selected?.id===report.id?'CLOSE REVIEW':'REVIEW REPORT'}</Text></TouchableOpacity>
      {selected?.id===report.id ? <>
        <Text style={s.formLabel}>INTERNAL REVIEW NOTE</Text>
        <TextInput value={note} onChangeText={setNote} placeholder="Record verification steps or reason for decision" placeholderTextColor="#6F8979" multiline maxLength={1000} style={[s.formInput,s.formTextArea]}/>
        <Text style={s.formLabel}>SET REVIEW STATUS</Text>
        <View style={s.choiceWrap}>{statusOptions.map(([value,label])=><TouchableOpacity disabled={busy} key={value} onPress={()=>changeStatus(report,value)} style={[s.choiceChip,report.status===value&&s.choiceActive]}><Text style={[s.choiceText,report.status===value&&s.choiceTextActive]}>{label}</Text></TouchableOpacity>)}</View>
        <Text style={s.formMessage}>Review decisions are audit-logged. A report only becomes public after you separately prepare and publish a redacted summary.</Text>
        {report.status==='verified' ? <>
          <Text style={s.formLabel}>PUBLIC HEADLINE</Text>
          <TextInput value={publicHeadline} onChangeText={setPublicHeadline} maxLength={160} placeholder="Write a clear public headline" placeholderTextColor="#6F8979" style={s.formInput}/>
          <Text style={s.formLabel}>PUBLIC SUMMARY (DO NOT INCLUDE REPORTER DETAILS)</Text>
          <TextInput value={publicSummary} onChangeText={setPublicSummary} multiline maxLength={1200} placeholder="Write a concise, redacted summary for the public" placeholderTextColor="#6F8979" style={[s.formInput,s.formTextArea]}/>
          <Text style={s.formLabel}>VERIFICATION NOTE</Text>
          <TextInput value={publicVerification} onChangeText={setPublicVerification} multiline maxLength={1000} placeholder="Explain what was checked and what is confirmed" placeholderTextColor="#6F8979" style={[s.formInput,s.formTextArea]}/>
          {publications.some(p=>p.report_id===report.id) ? <>
            <Text style={s.formMessage}>This report is currently published to the public feed.</Text>
            <TouchableOpacity disabled={busy} onPress={async()=>{setBusy(true);const {error}=await supabase.from('citizen_report_publications').delete().eq('report_id',report.id);setBusy(false);setMessage(error?'Could not unpublish: '+error.message:'Report unpublished from public feeds.');await load();}} style={s.secondaryButton}><Text style={s.secondaryButtonText}>UNPUBLISH REPORT</Text></TouchableOpacity>
          </> : <TouchableOpacity disabled={busy} onPress={async()=>{if(publicHeadline.trim().length<8||publicSummary.trim().length<30||publicVerification.trim().length<10){setMessage('Add a headline, a public summary of at least 30 characters, and a verification note of at least 10 characters.');return;}setBusy(true);const {data:auth}=await supabase.auth.getUser();const {error}=await supabase.from('citizen_report_publications').insert({report_id:report.id,category:report.category,state_name:report.state_name,lga_name:report.lga_name,headline:publicHeadline.trim(),summary:publicSummary.trim(),observed_at:report.observed_at,verification_note:publicVerification.trim(),published_by:auth.user.id});setBusy(false);setMessage(error?'Could not publish: '+error.message:'Verified report published to the website and app.');await load();}} style={s.primaryButton}><Text style={s.primaryButtonText}>PUBLISH REPORT TO EVERYONE</Text></TouchableOpacity>}
        </> : null}
      </>:null}
    </View>)}
  </View>;
}

function stateCountKey(value) { const n=String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ').replace(/[.,]/g,''); if (['federal capital territory','abuja','fct','fct abuja'].includes(n)) return 'fct'; return n.replace(/\s+state$/,''); }

function NationalMap({selectedState, onSelect, updates = [], citizenReports = []}) {
  const groups = [
    ['North West', ['Jigawa','Kaduna','Kano','Katsina','Kebbi','Sokoto','Zamfara']],
    ['North East', ['Adamawa','Bauchi','Borno','Gombe','Taraba','Yobe']],
    ['North Central', ['Benue','FCT','Kogi','Kwara','Nasarawa','Niger','Plateau']],
    ['South West', ['Ekiti','Lagos','Ogun','Ondo','Osun','Oyo']],
    ['South East', ['Abia','Anambra','Ebonyi','Enugu','Imo']],
    ['South South', ['Akwa Ibom','Bayelsa','Cross River','Delta','Edo','Rivers']]
  ];
  return <View style={s.mapWrap}>
    <View style={s.mapLegend}><View style={s.legendDot}/><Text style={s.mapLegendText}>Selected location</Text><Text style={s.mapLegendText}>·</Text><Text style={s.mapLegendText}>Updates appear when verified</Text></View>
    {groups.map(([zone,names]) => <View key={zone} style={s.mapZone}>
      <Text style={s.mapZoneTitle}>{zone.toUpperCase()}</Text>
      <View style={s.mapTiles}>{names.map(name => {
        const count = [...updates,...citizenReports].filter(item => stateCountKey(item.state_name) === stateCountKey(name)).length;
        const active = selectedState === name;
        return <TouchableOpacity accessibilityRole="button" accessibilityLabel={name + (count ? ', '+count+' published updates' : ', no published updates')} key={name} onPress={() => onSelect(name)} style={[s.mapTile,active && s.mapTileActive]}>
          <Text style={[s.mapTileName,active && s.mapTileNameActive]}>{name}</Text>
          <Text style={[s.mapTileCount,active && s.mapTileNameActive]}>{count ? count+' updates' : 'No updates'}</Text>
        </TouchableOpacity>;
      })}</View>
    </View>)}
    <Text style={s.mapDisclaimer}>Schematic state explorer grouped by geopolitical zone; not a geographic boundary map. No voting, turnout or result figures are inferred.</Text>
  </View>;
}

export default function App() {
  const [tab, setTab] = useState('Overview');
  const [selectedState, setSelectedState] = useState('Lagos');
  const [query, setQuery] = useState('');
  const [publishedUpdates, setPublishedUpdates] = useState([]);
  const [publishedCitizenReports, setPublishedCitizenReports] = useState([]);
  const [candidateTotals, setCandidateTotals] = useState([]);
  const [candidateResultMessage, setCandidateResultMessage] = useState('');
  const [connectionState, setConnectionState] = useState(isSupabaseConfigured ? 'loading' : 'not_configured');
  const [lastRefresh, setLastRefresh] = useState(null);
  const [sessionUser, setSessionUser] = useState(null);
  const selected = stateDirectory.find(item => item.name === selectedState) || stateDirectory[24];
  const filtered = useMemo(() => stateDirectory.filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase())), [query]);

  React.useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({data}) => setSessionUser(data.session?.user || null));
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,session) => setSessionUser(session?.user || null));
    return () => subscription.unsubscribe();
  }, []);

  React.useEffect(() => {
    let active = true;
    async function loadPublishedUpdates() {
      if (!isSupabaseConfigured || !supabase) { setConnectionState('not_configured'); return; }
      setConnectionState('loading');
      const [updatesResult,citizenResult] = await Promise.all([
        supabase.from('updates').select('id,kind,headline,summary,state_name,lga_name,source_url,observed_at,published_at,verification_note').eq('status','published').order('published_at',{ascending:false}).limit(1000),
        supabase.from('citizen_report_publications').select('id,category,state_name,lga_name,headline,summary,observed_at,verification_note,published_at').order('published_at',{ascending:false}).limit(40)
      ]);
      if (!active) return;
      if (updatesResult.error || citizenResult.error) { setConnectionState('error'); return; }
      setPublishedUpdates(updatesResult.data || []);
      setPublishedCitizenReports(citizenResult.data || []);
      const candidateResult = await supabase.from('candidate_vote_totals').select('election_event_id,state_name,candidate_id,candidate_name,party_name,party_abbreviation,total_votes,polling_units_reported,latest_result_at').order('total_votes',{ascending:false});
      if (!active) return;
      if (candidateResult.error) setCandidateResultMessage('Candidate totals will appear after the candidate-results database migration is applied.');
      else { setCandidateTotals(candidateResult.data || []); setCandidateResultMessage(''); }
      setLastRefresh(new Date());
      setConnectionState('connected');
    }
    loadPublishedUpdates();
    return () => { active = false; };
  }, []);

  const visibleUpdates = publishedUpdates.filter(item => {
    if (tab === 'Results') return item.kind === 'result';
    if (tab === 'Incidents') return item.kind === 'incident';
    return true;
  });
  const heading = {Overview:'Stay informed.',States:'Explore states.',Results:'Follow results.',Incidents:'Track incidents.',Sources:'Know the sources.',Report:'Submit a report.','Control Room':'Review reports securely.'}[tab];
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#07130F" />
      <View style={s.header}>
        <View style={s.brandRow}><Image source={require('./assets/icon.png')} style={s.brandLogo} /><View><Text style={s.brand}>NIGERIA <Text style={s.green}>ELECTION LIVE</Text></Text><Text style={s.subBrand}>MONITOR • REPORT • STAY INFORMED</Text></View></View>
        <View style={s.livePill}><View style={s.dot}/><Text style={s.liveText}>PRE-ELECTION</Text></View>
      </View>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Text style={s.eyebrow}>NATIONWIDE ELECTION WATCH</Text>
        <Text style={s.heading}>{heading}</Text>
        <Text style={s.description}>Independent election information for every Nigerian. Verified updates, clearly sourced.</Text>
        <View style={s.notice}><Text style={s.noticeIcon}>ⓘ</Text><Text style={s.noticeText}>INFORMATION INTEGRITY · Only updates approved for publication are requested from the database. No unverified reports or invented figures are displayed.</Text></View>
        <View style={s.connectionCard}><View style={[s.connectionDot,{backgroundColor:connectionState === 'connected' ? '#48C98C' : connectionState === 'error' ? '#E5A45D' : '#D7B85A'}]}/><View style={{flex:1}}><Text style={s.connectionTitle}>{connectionState === 'connected' ? 'DATABASE CONNECTED' : connectionState === 'loading' ? 'CHECKING DATABASE…' : connectionState === 'error' ? 'DATABASE CONNECTION ISSUE' : 'DATABASE NOT CONFIGURED'}</Text><Text style={s.connectionText}>{connectionState === 'connected' ? `${publishedUpdates.length} published updates available${lastRefresh ? ` · refreshed ${lastRefresh.toLocaleTimeString()}` : ''}` : connectionState === 'error' ? 'Could not load published updates. Please check the app connection settings.' : connectionState === 'loading' ? 'Checking for approved election information.' : 'Add the project URL and publishable key to the Expo build environment.'}</Text></View></View>

        {tab === 'Overview' && <>
          <SectionTitle right="INEC PUBLISHED DATES">2027 ELECTION SCHEDULE</SectionTitle>
          <View style={s.scheduleCard}>
            <View style={s.scheduleItem}><Text style={s.scheduleType}>PRESIDENTIAL + NATIONAL ASSEMBLY</Text><Text style={s.scheduleDate}>{electionSchedule.national.dateLabel}</Text><Text style={s.scheduleMeta}>Saturday · Nationwide</Text></View>
            <View style={s.scheduleDivider}/>
            <View style={s.scheduleItem}><Text style={s.scheduleType}>GOVERNORSHIP + STATE ASSEMBLY</Text><Text style={s.scheduleDate}>{electionSchedule.state.dateLabel}</Text><Text style={s.scheduleMeta}>Saturday · Participating states</Text></View>
            <TouchableOpacity onPress={() => Linking.openURL(electionSchedule.officialUrl)}><Text style={s.scheduleLink}>VIEW OFFICIAL INEC ELECTION CALENDAR ↗</Text></TouchableOpacity>
            <Text style={s.scheduleFoot}>Dates are shown as scheduled by INEC and may change only if INEC publishes a revision.</Text>
          </View>
          <SectionTitle right="36 STATES + FCT">NATIONAL COVERAGE</SectionTitle>
          <View style={s.cards}>
            <View style={s.metric}><Text style={s.metricLabel}>COVERAGE</Text><Text style={s.metricValue}>37</Text><Text style={s.metricFoot}>States & FCT</Text></View>
            <View style={s.metric}><Text style={s.metricLabel}>LIVE RESULTS</Text><Text style={s.metricValue}>—</Text><Text style={s.metricFoot}>Not available yet</Text></View>
          </View>
          <SectionTitle right={`${publishedUpdates.length} PUBLISHED`}>LATEST VERIFIED UPDATES</SectionTitle>
          {connectionState === 'connected' && publishedUpdates.length === 0 ? <Panel title="No published updates yet"><Text style={s.panelText}>When approved information is published by the moderation team, it will appear here with its source and timestamp.</Text></Panel> : null}
          {connectionState === 'connected' && publishedUpdates.slice(0,5).map(item => <View key={item.id} style={s.updateCard}><Text style={s.updateKind}>{String(item.kind).replace(/_/g,' ').toUpperCase()} · PUBLISHED</Text><Text style={s.updateHeadline}>{item.headline}</Text><Text style={s.updateSummary}>{item.summary}</Text><Text style={s.updateMeta}>{[item.state_name,item.lga_name,item.published_at ? new Date(item.published_at).toLocaleString() : null].filter(Boolean).join(' · ')}</Text><Text style={s.updateSource}>{item.source_url}</Text></View>)}
          <SectionTitle right="36 STATES + FCT">EXPLORE NIGERIA</SectionTitle>
          <NationalMap selectedState={selectedState} onSelect={name => { setSelectedState(name); setTab("States"); }} updates={publishedUpdates} citizenReports={publishedCitizenReports} />
          <SectionTitle right="6 ZONES">GEOGRAPHICAL REACH</SectionTitle>
          <View style={s.zoneWrap}>{zones.filter(z => z !== 'Federal Capital Territory').map(z => <View key={z} style={s.zoneChip}><Text style={s.zoneText}>{z}</Text></View>)}</View>
          <Panel title="Your national dashboard"><Text style={s.panelText}>Explore state profiles, follow verified election information and review how reports are checked. This prototype currently uses a local state directory; live election feeds have not yet been connected.</Text><View style={s.panelRule}/><Text style={s.panelTag}>INDEPENDENT • NON-PARTISAN • TRANSPARENT</Text></Panel>
          <SectionTitle right="SELECTED">STATE SPOTLIGHT</SectionTitle>
          <TouchableOpacity style={s.stateFeature} onPress={() => setTab('States')}><View><Text style={s.featureLabel}>CURRENTLY VIEWING</Text><Text style={s.featureName}>{selected.name}</Text><Text style={s.featureHint}>{selected.capital} · {selected.zone}</Text></View><Text style={s.arrow}>↗</Text></TouchableOpacity>
        </>}

        {tab === 'States' && <>
          <SectionTitle right="37 LOCATIONS">NATIONAL STATE EXPLORER</SectionTitle>
          <NationalMap selectedState={selectedState} onSelect={setSelectedState} updates={publishedUpdates} />
          <SectionTitle right="SEARCH">STATE DIRECTORY</SectionTitle>
          <TextInput value={query} onChangeText={setQuery} placeholder="Search a state or FCT..." placeholderTextColor="#6F8979" style={s.search} />
          <View style={s.stateGrid}>{filtered.map(item => <TouchableOpacity key={item.name} onPress={() => setSelectedState(item.name)} style={[s.stateChip, selectedState === item.name && s.stateSelected]}><Text style={[s.stateText, selectedState === item.name && s.stateTextSelected]}>{item.name}</Text></TouchableOpacity>)}</View>
          {filtered.length === 0 && <Text style={s.empty}>No matching state found.</Text>}
          <Panel title={selected.name}><Text style={s.detailLabel}>ADMINISTRATIVE CAPITAL</Text><Text style={s.detailValue}>{selected.capital}</Text><Text style={s.detailLabel}>GEOPOLITICAL ZONE</Text><Text style={s.detailValue}>{selected.zone}</Text><View style={s.panelRule}/><Text style={s.panelText}>Election updates for this location will appear here when verified sources and data integrations are available.</Text></Panel>
        </>}

        {tab === 'Results' && <>
          <SectionTitle right="POLLING-UNIT TALLIES">LIVE CANDIDATE VOTE TRACKER</SectionTitle>
          <Text style={s.panelText}>Candidate totals are calculated from polling-unit results that have been verified and published. No individual voter identity or ballot choice is collected.</Text>
          <Text style={s.formLabel}>SELECT STATE OR FCT</Text>
          <View style={s.choiceWrap}>{stateDirectory.map(item=><TouchableOpacity key={item.name} onPress={()=>setSelectedState(item.name)} style={[s.choiceChip,selectedState===item.name&&s.choiceActive]}><Text style={[s.choiceText,selectedState===item.name&&s.choiceTextActive]}>{item.name}</Text></TouchableOpacity>)}</View>
          {candidateResultMessage ? <Panel title="Candidate results not connected"><Text style={s.panelText}>{candidateResultMessage}</Text></Panel> : null}
          {candidateTotals.filter(item=>item.state_name===selectedState).length===0 ? <Panel title={'No published candidate totals for '+selectedState}><Text style={s.panelText}>No verified polling-unit candidate results have been published for this state yet. This is not a zero-vote result.</Text></Panel> : candidateTotals.filter(item=>item.state_name===selectedState).map(item=><View key={item.candidate_id} style={s.updateCard}><Text style={s.updateKind}>{item.party_abbreviation || item.party_name}</Text><Text style={s.updateHeadline}>{item.candidate_name}</Text><Text style={s.metricValue}>{Number(item.polling_units_reported)>0?Number(item.total_votes).toLocaleString():'Awaiting first verified result'}</Text><Text style={s.updateMeta}>{Number(item.polling_units_reported).toLocaleString()} polling units reported{item.latest_result_at?' · Updated '+new Date(item.latest_result_at).toLocaleString():''}</Text></View>)}
          <Panel title={visibleUpdates.length ? 'Other published result updates' : 'No additional result updates'}><Text style={s.panelText}>{connectionState !== 'connected' ? 'Connect the app to the database to check for published result updates.' : visibleUpdates.length ? 'These are published result-related notices and documents. Check their source and declaration label.' : 'No additional result notices have been published.'}</Text></Panel>
          {connectionState === 'connected' && visibleUpdates.map(item => <View key={item.id} style={s.updateCard}><Text style={s.updateKind}>RESULT UPDATE · PUBLISHED</Text><Text style={s.updateHeadline}>{item.headline}</Text><Text style={s.updateSummary}>{item.summary}</Text><Text style={s.updateMeta}>{[item.state_name,item.lga_name,item.published_at ? new Date(item.published_at).toLocaleString() : null].filter(Boolean).join(' · ')}</Text><Text style={s.updateSource}>{item.source_url}</Text></View>)}
          <Text style={s.subheading}>HOW RESULTS WILL BE LABELLED</Text>
          <View style={s.statusRow}><View style={[s.statusDot,{backgroundColor:'#48C98C'}]}/><View style={s.statusCopy}><Text style={s.statusTitle}>Officially declared</Text><Text style={s.statusText}>Results attributed to the authorised electoral body.</Text></View></View>
          <View style={s.statusRow}><View style={[s.statusDot,{backgroundColor:'#D7B85A'}]}/><View style={s.statusCopy}><Text style={s.statusTitle}>Uploaded document</Text><Text style={s.statusText}>Polling-unit or collation document upload, not automatically a final declaration.</Text></View></View>
          <View style={s.statusRow}><View style={[s.statusDot,{backgroundColor:'#7799D6'}]}/><View style={s.statusCopy}><Text style={s.statusTitle}>Media projection</Text><Text style={s.statusText}>Clearly attributed reporting, kept separate from official results.</Text></View></View>
        </>}

        {tab === 'Incidents' && <>
          <SectionTitle right="NO ACTIVE REPORTS">INCIDENT CENTRE</SectionTitle>
          <Panel title={visibleUpdates.length ? 'Published incident updates' : 'No published incident reports'}><Text style={s.panelText}>{connectionState !== 'connected' ? 'Connect the app to the database to check for published incident reports.' : visibleUpdates.length ? 'Only reports approved for publication are shown below.' : 'No incident reports have been published. Reports must pass review before appearing here.'}</Text></Panel>
          {connectionState === 'connected' && visibleUpdates.map(item => <View key={item.id} style={s.updateCard}><Text style={s.updateKind}>INCIDENT · PUBLISHED</Text><Text style={s.updateHeadline}>{item.headline}</Text><Text style={s.updateSummary}>{item.summary}</Text><Text style={s.updateMeta}>{[item.state_name,item.lga_name,item.observed_at ? `Observed ${new Date(item.observed_at).toLocaleString()}` : null].filter(Boolean).join(' · ')}</Text><Text style={s.updateSource}>{item.source_url}</Text></View>)}
          {connectionState === 'connected' && publishedCitizenReports.map(item => <View key={'citizen-'+item.id} style={s.updateCard}><Text style={s.updateKind}>CITIZEN REPORT · VERIFIED & PUBLISHED</Text><Text style={s.updateHeadline}>{item.headline}</Text><Text style={s.updateSummary}>{item.summary}</Text><Text style={s.updateMeta}>{[item.state_name,item.lga_name,item.observed_at ? `Observed ${new Date(item.observed_at).toLocaleString()}` : null,`Published ${new Date(item.published_at).toLocaleString()}`].filter(Boolean).join(' · ')}</Text><Text style={s.updateSource}>{item.verification_note}</Text></View>)}
          <Text style={s.subheading}>REPORT REVIEW STAGES</Text>
          {['Received — awaiting checks','Corroborating — evidence being reviewed','Verified — supported by reliable evidence','Disputed or false — clearly marked'].map((v,i) => <View key={v} style={s.reviewRow}><Text style={s.reviewNumber}>0{i+1}</Text><Text style={s.reviewText}>{v}</Text></View>)}
          <Text style={s.smallNote}>No public user-submitted incident form is enabled yet. This avoids publishing unmoderated claims.</Text>
        </>}

        {tab === 'Report' && <ReportCenter user={sessionUser} />}

        {tab === 'Control Room' && <AdminControlRoom user={sessionUser} />}

        {tab === 'Sources' && <>
          <SectionTitle right="TRANSPARENCY POLICY">SOURCE & VERIFICATION</SectionTitle>
          <Panel title="Where information should come from"><Text style={s.panelText}>Election information will be collected from primary official publications and clearly attributed credible reporting. Each item must retain its source link and publication or observation time.</Text></Panel>
          <Panel title="Database connection"><Text style={s.panelText}>{connectionState === 'connected' ? 'The app can read published updates from Supabase.' : connectionState === 'error' ? 'The database could not be reached. Check the configured URL, publishable key and table policies.' : 'The app will show database status here after its Expo environment is configured.'}</Text></Panel>
          {[
            ['INEC','Official notices, guidelines, declared results and electoral updates.'],
            ['IReV','Uploaded result-sheet images. An upload is not the same as final official declaration.'],
            ['Accredited media','Attributed reporting and projections, kept separate from official results.'],
            ['Verified observers','Incident observations with identity, evidence and corroboration checks.']
          ].map(([name,desc]) => <View key={name} style={s.sourceCard}><Text style={s.sourceName}>{name}</Text><Text style={s.sourceDesc}>{desc}</Text></View>)}
          <View style={s.notice}><Text style={s.noticeIcon}>✓</Text><Text style={s.noticeText}>Every published update should include a source, timestamp, location where relevant, and a visible verification label.</Text></View>
        </>}
        <Text style={s.footer}>PUBLIC INFORMATION • NON-PARTISAN • NO UNVERIFIED CLAIMS</Text>
      </ScrollView>
      <View style={s.nav}>{tabs.map(t => <TouchableOpacity key={t} onPress={() => setTab(t)} style={s.navItem}><View style={[s.navLine, tab === t && s.navLineActive]}/><Text style={[s.navText, tab === t && s.navTextActive]}>{t}</Text></TouchableOpacity>)}</View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
 safe:{flex:1,backgroundColor:'#07130F'},header:{paddingHorizontal:16,paddingTop:8,paddingBottom:10,minHeight:70,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#193329'},
 brandRow:{flexDirection:'row',alignItems:'center',gap:9,flex:1,minWidth:0},brandLogo:{width:36,height:36,borderRadius:12,borderWidth:1,borderColor:'#D7B85A'},brand:{color:'#F4F8F5',fontSize:14,fontWeight:'900',letterSpacing:.7},green:{color:'#48C98C'},subBrand:{color:'#91A79A',fontSize:10,letterSpacing:1.2,marginTop:3},livePill:{flexDirection:'row',marginLeft:6,alignItems:'center',gap:5,paddingHorizontal:8,paddingVertical:6,borderRadius:20,backgroundColor:'#10291E'},dot:{width:6,height:6,borderRadius:3,backgroundColor:'#D7B85A'},liveText:{fontSize:10,color:'#D7B85A',fontWeight:'800',letterSpacing:.5},
 content:{padding:18,paddingBottom:30},eyebrow:{color:'#D7B85A',fontSize:11,fontWeight:'800',letterSpacing:1.8,marginTop:9},heading:{fontSize:32,color:'#F4F8F5',fontWeight:'900',marginTop:9},description:{fontSize:15,lineHeight:20,color:'#A6B7AC',marginTop:6},notice:{marginTop:18,padding:12,borderRadius:12,backgroundColor:'#11251C',borderWidth:1,borderColor:'#254B36',flexDirection:'row',gap:9},noticeIcon:{color:'#D7B85A',fontSize:16},noticeText:{color:'#C5D4CA',fontSize:11,lineHeight:15,flex:1,fontWeight:'600'},
 sectionHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:25,marginBottom:11},sectionTitle:{color:'#EAF1EC',fontSize:12,fontWeight:'900',letterSpacing:1.2},sectionMeta:{color:'#6F8C7A',fontSize:10,fontWeight:'800',letterSpacing:.8},
 cards:{flexDirection:'row',gap:10},metric:{flex:1,backgroundColor:'#102219',borderWidth:1,borderColor:'#234332',borderRadius:14,padding:14},metricLabel:{color:'#87A391',fontSize:10,fontWeight:'800',letterSpacing:.8},metricValue:{color:'#F4F8F5',fontSize:30,fontWeight:'900',marginTop:8},metricFoot:{color:'#8DA698',fontSize:11,marginTop:2},
 panel:{marginTop:13,backgroundColor:'#0D1D15',borderRadius:14,borderWidth:1,borderColor:'#1E3B2B',padding:15},panelTitle:{fontSize:16,color:'#F2F7F3',fontWeight:'800'},panelText:{fontSize:13,color:'#9FB1A5',lineHeight:18,marginTop:7},panelRule:{height:1,backgroundColor:'#1D392A',marginVertical:13},panelTag:{color:'#D7B85A',fontSize:10,fontWeight:'800',letterSpacing:.8},
 stateFeature:{backgroundColor:'#102219',borderWidth:1,borderColor:'#254B36',borderRadius:14,padding:15,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},featureLabel:{fontSize:10,color:'#89A593',fontWeight:'800',letterSpacing:1},featureName:{fontSize:21,color:'#F4F8F5',fontWeight:'900',marginTop:4},featureHint:{fontSize:11,color:'#8DA698',marginTop:3},arrow:{fontSize:22,color:'#D7B85A'},
 zoneWrap:{flexDirection:'row',flexWrap:'wrap',gap:7},zoneChip:{paddingHorizontal:10,paddingVertical:8,borderRadius:9,backgroundColor:'#102219',borderWidth:1,borderColor:'#234332'},zoneText:{fontSize:11,color:'#B6C8BC',fontWeight:'700'},
 scheduleCard:{backgroundColor:'#102219',borderWidth:1,borderColor:'#2A5139',borderRadius:14,padding:14},scheduleItem:{paddingVertical:3},scheduleType:{fontSize:10,color:'#89A593',fontWeight:'900',letterSpacing:.9},scheduleDate:{fontSize:21,color:'#F4F8F5',fontWeight:'900',marginTop:6},scheduleMeta:{fontSize:11,color:'#9FB1A5',marginTop:3},scheduleDivider:{height:1,backgroundColor:'#284735',marginVertical:13},scheduleLink:{fontSize:11,color:'#56D99A',fontWeight:'900',letterSpacing:.5,marginTop:14},scheduleFoot:{fontSize:10,color:'#82998B',lineHeight:13,marginTop:8},
 mapWrap:{backgroundColor:'#0B1B13',borderWidth:1,borderColor:'#234332',borderRadius:15,padding:11},mapLegend:{flexDirection:'row',alignItems:'center',gap:6,marginBottom:12,flexWrap:'wrap'},legendDot:{width:7,height:7,borderRadius:4,backgroundColor:'#48C98C'},mapLegendText:{fontSize:10,color:'#8FA596',fontWeight:'700'},mapZone:{marginBottom:12},mapZoneTitle:{fontSize:10,color:'#D7B85A',fontWeight:'900',letterSpacing:1,marginBottom:7},mapTiles:{flexDirection:'row',flexWrap:'wrap',gap:6},mapTile:{minWidth:'30%',flexGrow:1,backgroundColor:'#102219',borderWidth:1,borderColor:'#254332',borderRadius:9,paddingVertical:9,paddingHorizontal:7},mapTileActive:{backgroundColor:'#145A39',borderColor:'#48C98C'},mapTileName:{fontSize:11,color:'#DCE8E0',fontWeight:'800'},mapTileNameActive:{color:'#FFFFFF'},mapTileCount:{fontSize:10,color:'#82998B',marginTop:4},mapDisclaimer:{fontSize:10,color:'#789080',lineHeight:13,marginTop:2}, formInput:{backgroundColor:'#102219',borderColor:'#284936',borderWidth:1,borderRadius:10,paddingHorizontal:12,paddingVertical:11,color:'#F4F8F5',fontSize:14,marginTop:10},formTextArea:{minHeight:110,textAlignVertical:'top'},formLabel:{fontSize:10,color:'#D7B85A',fontWeight:'900',letterSpacing:1,marginTop:17,marginBottom:8},choiceWrap:{flexDirection:'row',flexWrap:'wrap',gap:6},choiceChip:{paddingHorizontal:9,paddingVertical:8,borderRadius:9,backgroundColor:'#102219',borderWidth:1,borderColor:'#284936'},choiceActive:{backgroundColor:'#145A39',borderColor:'#48C98C'},choiceText:{fontSize:11,color:'#B6C8BC',fontWeight:'700'},choiceTextActive:{color:'#FFFFFF'},primaryButton:{backgroundColor:'#147447',padding:14,borderRadius:10,alignItems:'center',marginTop:15,borderWidth:1,borderColor:'#48C98C'},primaryButtonText:{color:'#FFFFFF',fontSize:12,fontWeight:'900',letterSpacing:1},disabledButton:{opacity:.6},secondaryButton:{borderWidth:1,borderColor:'#41604D',padding:12,borderRadius:10,alignItems:'center',marginTop:14},secondaryButtonText:{color:'#B8C9BE',fontSize:11,fontWeight:'900'},formMessage:{color:'#D7B85A',fontSize:12,lineHeight:16,marginTop:12},switchAuth:{color:'#56D99A',fontSize:12,fontWeight:'800',marginTop:15,textAlign:'center'},characterCount:{color:'#82998B',fontSize:10,textAlign:'right',marginTop:5},consentRow:{flexDirection:'row',alignItems:'flex-start',gap:9,marginTop:15},consentBox:{width:19,height:19,borderRadius:5,borderWidth:1,borderColor:'#64816F',alignItems:'center',justifyContent:'center'},consentChecked:{backgroundColor:'#147447',borderColor:'#48C98C'},consentTick:{color:'#FFFFFF',fontSize:15,fontWeight:'900'},consentText:{flex:1,color:'#A6B7AC',fontSize:11,lineHeight:15}, search:{backgroundColor:'#102219',borderColor:'#284936',borderWidth:1,borderRadius:11,paddingHorizontal:13,paddingVertical:11,color:'#F4F8F5',fontSize:14,marginBottom:12},stateGrid:{flexDirection:'row',flexWrap:'wrap',gap:7},stateChip:{paddingHorizontal:10,paddingVertical:9,borderRadius:9,backgroundColor:'#102219',borderWidth:1,borderColor:'#234332'},stateSelected:{backgroundColor:'#145A39',borderColor:'#48C98C'},stateText:{fontSize:12,color:'#B6C8BC',fontWeight:'600'},stateTextSelected:{color:'#FFFFFF',fontWeight:'900'},empty:{color:'#A6B7AC',fontSize:13,marginTop:8},detailLabel:{fontSize:10,color:'#7F9A89',fontWeight:'800',letterSpacing:1,marginTop:13},detailValue:{fontSize:16,color:'#F4F8F5',fontWeight:'800',marginTop:4},
 subheading:{fontSize:12,color:'#D7B85A',fontWeight:'900',letterSpacing:1,marginTop:24,marginBottom:12},statusRow:{flexDirection:'row',gap:11,alignItems:'flex-start',paddingVertical:11,borderBottomWidth:1,borderBottomColor:'#183326'},statusDot:{width:9,height:9,borderRadius:5,marginTop:4},statusCopy:{flex:1},statusTitle:{fontSize:14,color:'#EAF1EC',fontWeight:'800'},statusText:{fontSize:12,color:'#92A99A',lineHeight:16,marginTop:3},
 reviewRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12,borderBottomWidth:1,borderBottomColor:'#183326'},reviewNumber:{color:'#D7B85A',fontSize:12,fontWeight:'900'},reviewText:{color:'#C5D4CA',fontSize:13,fontWeight:'600'},smallNote:{color:'#779081',fontSize:11,lineHeight:15,marginTop:15},
 sourceCard:{backgroundColor:'#102219',borderWidth:1,borderColor:'#234332',borderRadius:12,padding:13,marginTop:9},sourceName:{fontSize:14,color:'#F2F7F3',fontWeight:'900'},sourceDesc:{fontSize:12,color:'#9FB1A5',lineHeight:16,marginTop:4},
 connectionCard:{marginTop:12,backgroundColor:'#0D1D15',borderWidth:1,borderColor:'#234332',borderRadius:12,padding:12,flexDirection:'row',alignItems:'flex-start',gap:9},connectionDot:{width:8,height:8,borderRadius:4,marginTop:4},connectionTitle:{fontSize:11,color:'#EAF1EC',fontWeight:'900',letterSpacing:.8},connectionText:{fontSize:11,color:'#91A79A',lineHeight:14,marginTop:4},updateCard:{marginTop:9,backgroundColor:'#102219',borderWidth:1,borderColor:'#234332',borderRadius:12,padding:13},updateKind:{fontSize:10,color:'#D7B85A',fontWeight:'900',letterSpacing:.8},updateHeadline:{fontSize:15,color:'#F2F7F3',fontWeight:'800',marginTop:6},updateSummary:{fontSize:12,color:'#A6B7AC',lineHeight:16,marginTop:5},updateMeta:{fontSize:10,color:'#82998B',marginTop:8},updateSource:{fontSize:10,color:'#56D99A',marginTop:5},footer:{textAlign:'center',color:'#587364',fontSize:10,letterSpacing:.8,marginTop:28},nav:{height:72,backgroundColor:'#0A1911',borderTopWidth:1,borderTopColor:'#193329',flexDirection:'row',paddingHorizontal:3,paddingTop:8,paddingBottom:7},navItem:{flex:1,alignItems:'center',gap:7},navLine:{width:19,height:3,borderRadius:2,backgroundColor:'transparent'},navLineActive:{backgroundColor:'#48C98C'},navText:{fontSize:10,color:'#718879',fontWeight:'700'},navTextActive:{color:'#F1F6F2'}
});
