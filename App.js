import React, { useState } from 'react';
import { SafeAreaView, View, Text, ScrollView, TouchableOpacity, StatusBar, StyleSheet } from 'react-native';

const states = ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara'];

const tabs = ['Overview', 'States', 'Results', 'Incidents'];

export default function App() {
  const [tab, setTab] = useState('Overview');
  const [selectedState, setSelectedState] = useState('Lagos');
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#07130F" />
      <View style={s.header}>
        <View style={s.brandRow}><View style={s.mark}><Text style={s.markText}>N</Text></View><View><Text style={s.brand}>NIGERIA <Text style={s.green}>ELECTION</Text></Text><Text style={s.subBrand}>LIVE • 2027 ELECTION MONITOR</Text></View></View>
        <View style={s.livePill}><View style={s.dot}/><Text style={s.liveText}>MONITOR</Text></View>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.eyebrow}>NATIONWIDE ELECTION WATCH</Text>
        <Text style={s.heading}>{tab === 'Overview' ? 'Stay informed.' : tab === 'States' ? 'Explore states.' : tab === 'Results' ? 'Follow results.' : 'Track incidents.'}</Text>
        <Text style={s.description}>Independent election information for every Nigerian. Verified updates, clearly sourced.</Text>
        <View style={s.notice}><Text style={s.noticeIcon}>ⓘ</Text><Text style={s.noticeText}>PRE-ELECTION MODE  ·  No live results are being reported. Updates will be published with source and verification labels.</Text></View>
        <View style={s.sectionHead}><Text style={s.sectionTitle}>{tab === 'States' ? 'SELECT A STATE' : 'ELECTION SNAPSHOT'}</Text><Text style={s.sectionMeta}>36 STATES + FCT</Text></View>
        {tab === 'States' ? <View style={s.stateGrid}>{states.map(name => <TouchableOpacity key={name} onPress={() => setSelectedState(name)} style={[s.stateChip, selectedState === name && s.stateSelected]}><Text style={[s.stateText, selectedState === name && s.stateTextSelected]}>{name}</Text></TouchableOpacity>)}</View> :
          <><View style={s.cards}><View style={s.metric}><Text style={s.metricLabel}>COVERAGE</Text><Text style={s.metricValue}>37</Text><Text style={s.metricFoot}>States & FCT</Text></View><View style={s.metric}><Text style={s.metricLabel}>LIVE RESULTS</Text><Text style={s.metricValue}>—</Text><Text style={s.metricFoot}>Not yet available</Text></View></View>
          <View style={s.panel}><Text style={s.panelTitle}>{tab === 'Results' ? 'Results centre' : tab === 'Incidents' ? 'Incident centre' : 'Your national dashboard'}</Text><Text style={s.panelText}>{tab === 'Results' ? 'Official results, IReV uploads and media projections will be displayed separately. No figures will be invented.' : tab === 'Incidents' ? 'Election-related reports will be labelled by verification status and linked to their source.' : 'Choose a section below to explore state coverage, results and election-related incident reporting.'}</Text><View style={s.panelRule}/><Text style={s.panelTag}>TRANSPARENCY FIRST  •  SOURCED UPDATES</Text></View>
          <View style={s.sectionHead}><Text style={s.sectionTitle}>STATE SPOTLIGHT</Text><Text style={s.sectionMeta}>SELECTED</Text></View><TouchableOpacity style={s.stateFeature} onPress={() => setTab('States')}><View><Text style={s.featureLabel}>CURRENTLY VIEWING</Text><Text style={s.featureName}>{selectedState}</Text><Text style={s.featureHint}>Tap to explore all states</Text></View><Text style={s.arrow}>↗</Text></TouchableOpacity></>}
        <Text style={s.footer}>INDEPENDENT • NON-PARTISAN • PUBLIC INFORMATION</Text>
      </ScrollView>
      <View style={s.nav}>{tabs.map(t => <TouchableOpacity key={t} onPress={() => setTab(t)} style={s.navItem}><View style={[s.navLine, tab === t && s.navLineActive]}/><Text style={[s.navText, tab === t && s.navTextActive]}>{t}</Text></TouchableOpacity>)}</View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
 safe:{flex:1,backgroundColor:'#07130F'},header:{paddingHorizontal:20,paddingTop:12,paddingBottom:15,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#193329'},
 brandRow:{flexDirection:'row',alignItems:'center',gap:10},mark:{width:38,height:38,borderRadius:12,backgroundColor:'#0D6B42',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#2BB77A'},markText:{color:'#FFFFFF',fontSize:23,fontWeight:'900'},brand:{color:'#F4F8F5',fontSize:14,fontWeight:'900',letterSpacing:1},green:{color:'#48C98C'},subBrand:{color:'#91A79A',fontSize:8,letterSpacing:1.5,marginTop:3},livePill:{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:9,paddingVertical:6,borderRadius:20,backgroundColor:'#10291E'},dot:{width:6,height:6,borderRadius:3,backgroundColor:'#D7B85A'},liveText:{fontSize:9,color:'#D7B85A',fontWeight:'800',letterSpacing:1},
 content:{padding:20,paddingBottom:28},eyebrow:{color:'#D7B85A',fontSize:10,fontWeight:'800',letterSpacing:2,marginTop:10},heading:{fontSize:34,color:'#F4F8F5',fontWeight:'900',marginTop:10},description:{fontSize:14,lineHeight:21,color:'#A6B7AC',marginTop:7,maxWidth:310},notice:{marginTop:22,padding:13,borderRadius:12,backgroundColor:'#11251C',borderWidth:1,borderColor:'#254B36',flexDirection:'row',gap:10},noticeIcon:{color:'#D7B85A',fontSize:17},noticeText:{color:'#C5D4CA',fontSize:10,lineHeight:16,flex:1,fontWeight:'600'},
 sectionHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:28,marginBottom:12},sectionTitle:{color:'#EAF1EC',fontSize:11,fontWeight:'900',letterSpacing:1.4},sectionMeta:{color:'#6F8C7A',fontSize:9,fontWeight:'800',letterSpacing:1},
 cards:{flexDirection:'row',gap:12},metric:{flex:1,backgroundColor:'#102219',borderWidth:1,borderColor:'#234332',borderRadius:15,padding:16},metricLabel:{color:'#87A391',fontSize:9,fontWeight:'800',letterSpacing:1},metricValue:{color:'#F4F8F5',fontSize:32,fontWeight:'900',marginTop:9},metricFoot:{color:'#8DA698',fontSize:10,marginTop:2},
 panel:{marginTop:14,backgroundColor:'#0D1D15',borderRadius:15,borderWidth:1,borderColor:'#1E3B2B',padding:17},panelTitle:{fontSize:16,color:'#F2F7F3',fontWeight:'800'},panelText:{fontSize:12,color:'#9FB1A5',lineHeight:19,marginTop:8},panelRule:{height:1,backgroundColor:'#1D392A',marginVertical:15},panelTag:{color:'#D7B85A',fontSize:9,fontWeight:'800',letterSpacing:1},
 stateFeature:{backgroundColor:'#102219',borderWidth:1,borderColor:'#254B36',borderRadius:15,padding:17,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},featureLabel:{fontSize:9,color:'#89A593',fontWeight:'800',letterSpacing:1},featureName:{fontSize:22,color:'#F4F8F5',fontWeight:'900',marginTop:4},featureHint:{fontSize:10,color:'#8DA698',marginTop:3},arrow:{fontSize:23,color:'#D7B85A'},
 stateGrid:{flexDirection:'row',flexWrap:'wrap',gap:8},stateChip:{paddingHorizontal:12,paddingVertical:10,borderRadius:10,backgroundColor:'#102219',borderWidth:1,borderColor:'#234332'},stateSelected:{backgroundColor:'#145A39',borderColor:'#48C98C'},stateText:{fontSize:11,color:'#B6C8BC',fontWeight:'600'},stateTextSelected:{color:'#FFFFFF',fontWeight:'900'},
 footer:{textAlign:'center',color:'#587364',fontSize:8,letterSpacing:1.1,marginTop:30},nav:{height:67,backgroundColor:'#0A1911',borderTopWidth:1,borderTopColor:'#193329',flexDirection:'row',paddingHorizontal:7,paddingTop:8,paddingBottom:7},navItem:{flex:1,alignItems:'center',gap:8},navLine:{width:24,height:3,borderRadius:2,backgroundColor:'transparent'},navLineActive:{backgroundColor:'#48C98C'},navText:{fontSize:9,color:'#718879',fontWeight:'700'},navTextActive:{color:'#F1F6F2'}
});
