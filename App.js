import React, { useMemo, useState } from 'react';
import { SafeAreaView, View, Text, ScrollView, TouchableOpacity, TextInput, StatusBar, StyleSheet, Linking } from 'react-native';
import { stateDirectory, zones } from './src/data/states';
import { electionSchedule } from './src/data/election';

const tabs = ['Overview', 'States', 'Results', 'Incidents', 'Sources'];

function SectionTitle({children, right}) {
  return <View style={s.sectionHead}><Text style={s.sectionTitle}>{children}</Text>{right ? <Text style={s.sectionMeta}>{right}</Text> : null}</View>;
}
function Panel({title,children}) {
  return <View style={s.panel}><Text style={s.panelTitle}>{title}</Text>{children}</View>;
}

export default function App() {
  const [tab, setTab] = useState('Overview');
  const [selectedState, setSelectedState] = useState('Lagos');
  const [query, setQuery] = useState('');
  const selected = stateDirectory.find(item => item.name === selectedState) || stateDirectory[24];
  const filtered = useMemo(() => stateDirectory.filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase())), [query]);

  const heading = {Overview:'Stay informed.',States:'Explore states.',Results:'Follow results.',Incidents:'Track incidents.',Sources:'Know the sources.'}[tab];
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#07130F" />
      <View style={s.header}>
        <View style={s.brandRow}><View style={s.mark}><Text style={s.markText}>N</Text></View><View><Text style={s.brand}>NIGERIA <Text style={s.green}>ELECTION</Text></Text><Text style={s.subBrand}>LIVE • 2027 ELECTION MONITOR</Text></View></View>
        <View style={s.livePill}><View style={s.dot}/><Text style={s.liveText}>PRE-ELECTION</Text></View>
      </View>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Text style={s.eyebrow}>NATIONWIDE ELECTION WATCH</Text>
        <Text style={s.heading}>{heading}</Text>
        <Text style={s.description}>Independent election information for every Nigerian. Verified updates, clearly sourced.</Text>
        <View style={s.notice}><Text style={s.noticeIcon}>ⓘ</Text><Text style={s.noticeText}>PRE-ELECTION MODE · No live results, turnout figures or incident alerts are currently being reported. Published updates must show their source and verification status.</Text></View>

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
          <SectionTitle right="6 ZONES">GEOGRAPHICAL REACH</SectionTitle>
          <View style={s.zoneWrap}>{zones.filter(z => z !== 'Federal Capital Territory').map(z => <View key={z} style={s.zoneChip}><Text style={s.zoneText}>{z}</Text></View>)}</View>
          <Panel title="Your national dashboard"><Text style={s.panelText}>Explore state profiles, follow verified election information and review how reports are checked. This prototype currently uses a local state directory; live election feeds have not yet been connected.</Text><View style={s.panelRule}/><Text style={s.panelTag}>INDEPENDENT • NON-PARTISAN • TRANSPARENT</Text></Panel>
          <SectionTitle right="SELECTED">STATE SPOTLIGHT</SectionTitle>
          <TouchableOpacity style={s.stateFeature} onPress={() => setTab('States')}><View><Text style={s.featureLabel}>CURRENTLY VIEWING</Text><Text style={s.featureName}>{selected.name}</Text><Text style={s.featureHint}>{selected.capital} · {selected.zone}</Text></View><Text style={s.arrow}>↗</Text></TouchableOpacity>
        </>}

        {tab === 'States' && <>
          <SectionTitle right="37 LOCATIONS">STATE DIRECTORY</SectionTitle>
          <TextInput value={query} onChangeText={setQuery} placeholder="Search a state or FCT..." placeholderTextColor="#6F8979" style={s.search} />
          <View style={s.stateGrid}>{filtered.map(item => <TouchableOpacity key={item.name} onPress={() => setSelectedState(item.name)} style={[s.stateChip, selectedState === item.name && s.stateSelected]}><Text style={[s.stateText, selectedState === item.name && s.stateTextSelected]}>{item.name}</Text></TouchableOpacity>)}</View>
          {filtered.length === 0 && <Text style={s.empty}>No matching state found.</Text>}
          <Panel title={selected.name}><Text style={s.detailLabel}>ADMINISTRATIVE CAPITAL</Text><Text style={s.detailValue}>{selected.capital}</Text><Text style={s.detailLabel}>GEOPOLITICAL ZONE</Text><Text style={s.detailValue}>{selected.zone}</Text><View style={s.panelRule}/><Text style={s.panelText}>Election updates for this location will appear here when verified sources and data integrations are available.</Text></Panel>
        </>}

        {tab === 'Results' && <>
          <SectionTitle right="NO FIGURES PUBLISHED">RESULTS CENTRE</SectionTitle>
          <Panel title="Results are not available"><Text style={s.panelText}>This app is in pre-election mode. It will not display invented or estimated figures as official results.</Text></Panel>
          <Text style={s.subheading}>HOW RESULTS WILL BE LABELLED</Text>
          <View style={s.statusRow}><View style={[s.statusDot,{backgroundColor:'#48C98C'}]}/><View style={s.statusCopy}><Text style={s.statusTitle}>Officially declared</Text><Text style={s.statusText}>Results attributed to the authorised electoral body.</Text></View></View>
          <View style={s.statusRow}><View style={[s.statusDot,{backgroundColor:'#D7B85A'}]}/><View style={s.statusCopy}><Text style={s.statusTitle}>Uploaded document</Text><Text style={s.statusText}>Polling-unit or collation document upload, not automatically a final declaration.</Text></View></View>
          <View style={s.statusRow}><View style={[s.statusDot,{backgroundColor:'#7799D6'}]}/><View style={s.statusCopy}><Text style={s.statusTitle}>Media projection</Text><Text style={s.statusText}>Clearly attributed reporting, kept separate from official results.</Text></View></View>
        </>}

        {tab === 'Incidents' && <>
          <SectionTitle right="NO ACTIVE REPORTS">INCIDENT CENTRE</SectionTitle>
          <Panel title="No verified incident reports"><Text style={s.panelText}>There are no incident reports available in this prototype. Reports will only be shown with a location, timestamp, source and verification label.</Text></Panel>
          <Text style={s.subheading}>REPORT REVIEW STAGES</Text>
          {['Received — awaiting checks','Corroborating — evidence being reviewed','Verified — supported by reliable evidence','Disputed or false — clearly marked'].map((v,i) => <View key={v} style={s.reviewRow}><Text style={s.reviewNumber}>0{i+1}</Text><Text style={s.reviewText}>{v}</Text></View>)}
          <Text style={s.smallNote}>No public user-submitted incident form is enabled yet. This avoids publishing unmoderated claims.</Text>
        </>}

        {tab === 'Sources' && <>
          <SectionTitle right="TRANSPARENCY POLICY">SOURCE & VERIFICATION</SectionTitle>
          <Panel title="Where information should come from"><Text style={s.panelText}>Election information will be collected from primary official publications and clearly attributed credible reporting. Each item must retain its source link and publication or observation time.</Text></Panel>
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
 safe:{flex:1,backgroundColor:'#07130F'},header:{paddingHorizontal:16,paddingTop:10,paddingBottom:13,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#193329'},
 brandRow:{flexDirection:'row',alignItems:'center',gap:9},mark:{width:36,height:36,borderRadius:11,backgroundColor:'#0D6B42',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#2BB77A'},markText:{color:'#FFFFFF',fontSize:22,fontWeight:'900'},brand:{color:'#F4F8F5',fontSize:13,fontWeight:'900',letterSpacing:.7},green:{color:'#48C98C'},subBrand:{color:'#91A79A',fontSize:7,letterSpacing:1.2,marginTop:3},livePill:{flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:8,paddingVertical:6,borderRadius:20,backgroundColor:'#10291E'},dot:{width:6,height:6,borderRadius:3,backgroundColor:'#D7B85A'},liveText:{fontSize:8,color:'#D7B85A',fontWeight:'800',letterSpacing:.5},
 content:{padding:18,paddingBottom:30},eyebrow:{color:'#D7B85A',fontSize:9,fontWeight:'800',letterSpacing:1.8,marginTop:9},heading:{fontSize:32,color:'#F4F8F5',fontWeight:'900',marginTop:9},description:{fontSize:13,lineHeight:20,color:'#A6B7AC',marginTop:6},notice:{marginTop:18,padding:12,borderRadius:12,backgroundColor:'#11251C',borderWidth:1,borderColor:'#254B36',flexDirection:'row',gap:9},noticeIcon:{color:'#D7B85A',fontSize:16},noticeText:{color:'#C5D4CA',fontSize:9,lineHeight:15,flex:1,fontWeight:'600'},
 sectionHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:25,marginBottom:11},sectionTitle:{color:'#EAF1EC',fontSize:10,fontWeight:'900',letterSpacing:1.2},sectionMeta:{color:'#6F8C7A',fontSize:8,fontWeight:'800',letterSpacing:.8},
 cards:{flexDirection:'row',gap:10},metric:{flex:1,backgroundColor:'#102219',borderWidth:1,borderColor:'#234332',borderRadius:14,padding:14},metricLabel:{color:'#87A391',fontSize:8,fontWeight:'800',letterSpacing:.8},metricValue:{color:'#F4F8F5',fontSize:30,fontWeight:'900',marginTop:8},metricFoot:{color:'#8DA698',fontSize:9,marginTop:2},
 panel:{marginTop:13,backgroundColor:'#0D1D15',borderRadius:14,borderWidth:1,borderColor:'#1E3B2B',padding:15},panelTitle:{fontSize:15,color:'#F2F7F3',fontWeight:'800'},panelText:{fontSize:11,color:'#9FB1A5',lineHeight:18,marginTop:7},panelRule:{height:1,backgroundColor:'#1D392A',marginVertical:13},panelTag:{color:'#D7B85A',fontSize:8,fontWeight:'800',letterSpacing:.8},
 stateFeature:{backgroundColor:'#102219',borderWidth:1,borderColor:'#254B36',borderRadius:14,padding:15,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},featureLabel:{fontSize:8,color:'#89A593',fontWeight:'800',letterSpacing:1},featureName:{fontSize:21,color:'#F4F8F5',fontWeight:'900',marginTop:4},featureHint:{fontSize:9,color:'#8DA698',marginTop:3},arrow:{fontSize:22,color:'#D7B85A'},
 zoneWrap:{flexDirection:'row',flexWrap:'wrap',gap:7},zoneChip:{paddingHorizontal:10,paddingVertical:8,borderRadius:9,backgroundColor:'#102219',borderWidth:1,borderColor:'#234332'},zoneText:{fontSize:9,color:'#B6C8BC',fontWeight:'700'},
 scheduleCard:{backgroundColor:'#102219',borderWidth:1,borderColor:'#2A5139',borderRadius:14,padding:14},scheduleItem:{paddingVertical:3},scheduleType:{fontSize:8,color:'#89A593',fontWeight:'900',letterSpacing:.9},scheduleDate:{fontSize:21,color:'#F4F8F5',fontWeight:'900',marginTop:6},scheduleMeta:{fontSize:9,color:'#9FB1A5',marginTop:3},scheduleDivider:{height:1,backgroundColor:'#284735',marginVertical:13},scheduleLink:{fontSize:9,color:'#56D99A',fontWeight:'900',letterSpacing:.5,marginTop:14},scheduleFoot:{fontSize:8,color:'#82998B',lineHeight:13,marginTop:8},
 search:{backgroundColor:'#102219',borderColor:'#284936',borderWidth:1,borderRadius:11,paddingHorizontal:13,paddingVertical:11,color:'#F4F8F5',fontSize:12,marginBottom:12},stateGrid:{flexDirection:'row',flexWrap:'wrap',gap:7},stateChip:{paddingHorizontal:10,paddingVertical:9,borderRadius:9,backgroundColor:'#102219',borderWidth:1,borderColor:'#234332'},stateSelected:{backgroundColor:'#145A39',borderColor:'#48C98C'},stateText:{fontSize:10,color:'#B6C8BC',fontWeight:'600'},stateTextSelected:{color:'#FFFFFF',fontWeight:'900'},empty:{color:'#A6B7AC',fontSize:11,marginTop:8},detailLabel:{fontSize:8,color:'#7F9A89',fontWeight:'800',letterSpacing:1,marginTop:13},detailValue:{fontSize:15,color:'#F4F8F5',fontWeight:'800',marginTop:4},
 subheading:{fontSize:10,color:'#D7B85A',fontWeight:'900',letterSpacing:1,marginTop:24,marginBottom:12},statusRow:{flexDirection:'row',gap:11,alignItems:'flex-start',paddingVertical:11,borderBottomWidth:1,borderBottomColor:'#183326'},statusDot:{width:9,height:9,borderRadius:5,marginTop:4},statusCopy:{flex:1},statusTitle:{fontSize:12,color:'#EAF1EC',fontWeight:'800'},statusText:{fontSize:10,color:'#92A99A',lineHeight:16,marginTop:3},
 reviewRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12,borderBottomWidth:1,borderBottomColor:'#183326'},reviewNumber:{color:'#D7B85A',fontSize:10,fontWeight:'900'},reviewText:{color:'#C5D4CA',fontSize:11,fontWeight:'600'},smallNote:{color:'#779081',fontSize:9,lineHeight:15,marginTop:15},
 sourceCard:{backgroundColor:'#102219',borderWidth:1,borderColor:'#234332',borderRadius:12,padding:13,marginTop:9},sourceName:{fontSize:12,color:'#F2F7F3',fontWeight:'900'},sourceDesc:{fontSize:10,color:'#9FB1A5',lineHeight:16,marginTop:4},
 footer:{textAlign:'center',color:'#587364',fontSize:7,letterSpacing:.8,marginTop:28},nav:{height:64,backgroundColor:'#0A1911',borderTopWidth:1,borderTopColor:'#193329',flexDirection:'row',paddingHorizontal:3,paddingTop:7,paddingBottom:6},navItem:{flex:1,alignItems:'center',gap:7},navLine:{width:19,height:3,borderRadius:2,backgroundColor:'transparent'},navLineActive:{backgroundColor:'#48C98C'},navText:{fontSize:8,color:'#718879',fontWeight:'700'},navTextActive:{color:'#F1F6F2'}
});
