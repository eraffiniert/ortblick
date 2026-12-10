import test from 'node:test';import assert from 'node:assert/strict';
import {electionScope,filterMajorElections} from '../lib/election-scope.ts';
import {electionAreaFeatures,matchElectionRegion,attachRegionalElectionIds} from '../lib/election-geometry.ts';
import {currentElectionYear,nationalParliamentElection,electionMapItems} from '../lib/election-map-policy.ts';
import {partyColor} from '../lib/party-colors.ts';
import {parseElectionResults} from '../lib/election-results-model.ts';
const base={id:'wd:Q1:2026-01-01',title:'Example',country:'DEU',date:'2026-01-01',source:'Wikidata',url:'https://example.org',results:[]};
test('only whole-country and major regional contests remain, including when municipalities are grouped by province',()=>{for(const title of ['Bürgermeisterwahlen in Sachsen 2026','2026 Ontario municipal elections','2026 Ottawa mayoral election','2026 congressional primary election','2026 Liberal Party leadership election','Wahl von Richtern des Bundesverfassungsgerichts 2025','2026 federal by-election','2026 City council election','Wahlen der Berliner Bezirksverordnetenversammlungen 2026','2025 Canadian federal election in Alberta','2025 Ontario provincial election in York—Simcoe'])assert.equal(electionScope({...base,title}),null,title);for(const title of ['Bundestagswahl 2025','Kanadische Unterhauswahl 2025','Präsidentschaftswahl in Südkorea 2025','2025 South Korean presidential election','2025 Canadian federal election'])assert.equal(electionScope({...base,title}),'national',title);for(const title of ['Landtagswahl in Sachsen-Anhalt 2026','2025 Ontario general election','2026 gubernatorial election'])assert.equal(electionScope({...base,title,region:title.includes('Ontario')?'Ontario':undefined}),'regional',title);assert.equal(filterMajorElections([{...base,title:'Bundestagswahl 2025'},{...base,title:'Kommunalwahlen in Bayern 2026'}]).length,1);});
const polygon={type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,1],[0,0]]]};
const country={type:'Feature',id:'DEU',properties:{iso:'DEU',name:'Deutschland'},geometry:polygon},region={type:'Feature',id:'DE-BE',properties:{iso:'DEU',name:'Berlin',entity:'Q64',code:'DE-BE'},geometry:polygon};
test('regional elections never paint an entire country when no matching region is available',()=>{const e={...base,title:'Berlin state election',region:'Berlin',regionEntity:'Q64'};assert.equal(electionAreaFeatures([e],[country],[],2026).length,0);const mapped=attachRegionalElectionIds([e],[region]);const features=electionAreaFeatures([e],[country],mapped,2026);assert.equal(features.length,1);assert.equal(features[0].id,'region:DE-BE');assert.deepEqual(features[0].properties.electionIds,[base.id]);assert.equal(matchElectionRegion({...e,region:'Wrong translation'},[region]),region);});
test('multiple sources for a national election share one polygon and keep all drill-down records',()=>{const e={...base,title:'Bundestagswahl 2025'},all=electionAreaFeatures([e,{...e,id:'ipu:DE-LC01-E20250223'}],[country],[],2026);assert.equal(all.length,1);assert.equal(all[0].geometry.type,'Polygon');assert.equal(all[0].properties.electionIds.length,2);});
test('reviewed party colours override old arbitrary colours; unverified parties are neutral',()=>{assert.equal(partyColor('Alternative for Germany (AfD)','DEU','#A796CB'),'#009EE0');assert.equal(partyColor('de-social_democratic_party_spd','DEU'),'#E3000F');assert.equal(partyColor('CDU','DEU'),'#151518');assert.equal(partyColor('The Left (Linke)','DEU'),'#BE3075');assert.equal(partyColor('Unknown party','CAN'),'#8B949E');assert.equal(partyColor('Liberal','CAN','#ff1234'),'#FF1234');});
const opts={country:'DEU',url:'https://example.org/results',source:'Test'};
test('multi-row election tables keep first votes, list votes and seats distinct',()=>{const html='<h2>Results</h2><table><tr><th rowspan="2" colspan="2">Party</th><th colspan="3">Constituency</th><th colspan="3">Party list</th><th rowspan="2">Total seats</th></tr><tr><th>Votes</th><th>%</th><th>Seats</th><th>Votes</th><th>%</th><th>Seats</th></tr><tr><td style="background:#aa00aa"></td><td>AfD</td><td>200</td><td>20</td><td>5</td><td>300</td><td>30</td><td>8</td><td>13</td></tr><tr><td></td><td>SPD</td><td>800</td><td>80</td><td>25</td><td>700</td><td>70</td><td>22</td><td>47</td></tr><tr><th colspan="2">Total</th><td>1000</td><td>100</td><td>30</td><td>1000</td><td>100</td><td>30</td><td>60</td></tr></table>';const g=parseElectionResults(html,opts);assert.equal(g.length,2);assert.equal(g[0].label,'Constituency');assert.equal(g[1].label,'Party list');assert.equal(g[1].results.find(r=>r.name==='AfD').percent,30);assert.equal(g[1].results.find(r=>r.name==='AfD').color,'#009EE0');assert.equal(g[1].results.find(r=>r.name==='AfD').seats,undefined);});
test('candidate identity is retained separately from party, while polls and school mock elections are rejected',()=>{const table='<table><tr><th colspan="2">Candidate</th><th>Party</th><th>Votes</th><th>%</th></tr><tr><td style="background:#152484"></td><td>Lee</td><td>Democratic Party</td><td>600</td><td>60</td></tr><tr><td></td><td>Kim</td><td>People Power Party</td><td>400</td><td>40</td></tr><tr><th colspan="3">Total</th><td>1000</td><td>100</td></tr></table>';const g=parseElectionResults('<h2>Results</h2>'+table,{...opts,country:'KOR'});assert.equal(g[0].results[0].name,'Lee');assert.equal(g[0].results[0].party,'Democratic Party');assert.equal(parseElectionResults('<h2>Opinion polling</h2>'+table,opts).length,0);assert.equal(parseElectionResults('<h2>Results</h2><h3>Student vote</h3>'+table,opts).length,0);});
test('a vote-change column is not mistaken for the adjacent vote-share column',()=>{const html='<h2>Results</h2><table><tr><th rowspan="2">Party</th><th colspan="3">Popular vote</th></tr><tr><th>Votes</th><th>Vote change</th><th>%</th></tr><tr><td>A</td><td>600</td><td>200</td><td>60%</td></tr><tr><td>B</td><td>400</td><td>50</td><td>40%</td></tr><tr><th>Total valid votes</th><td>1000</td><td>250</td><td>100%</td></tr><tr><th>Total rejected ballots</th><td>20</td><td>2</td><td>2%</td></tr></table>';const g=parseElectionResults(html,opts);assert.equal(g[0].results[0].percent,60);assert.equal(g[0].results[0].votes,600);});
test('incomplete vote totals are rejected rather than represented as a complete result',()=>{const html='<h2>Results</h2><table><tr><th>Party</th><th>Votes</th><th>%</th></tr><tr><td>A</td><td>500</td><td>60</td></tr><tr><td>B</td><td>300</td><td>40</td></tr><tr><th>Total</th><td>1000</td><td>100</td></tr></table>';assert.equal(parseElectionResults(html,opts).length,0);});

test('Germany is only hatched in its current-year state election regions, not because of the 2025 Bundestag election',()=>{
 const old={...base,id:'ipu:DE-LC01-E20250223',title:'Bundestagswahl 2025',date:'2025-02-23'};
 const berlin={...base,title:'Wahl zum Abgeordnetenhaus von Berlin 2026',date:'2026-09-20',region:'Berlin',regionEntity:'Q64'};
 const mapped=attachRegionalElectionIds([berlin],[region]);
 const features=electionAreaFeatures([old,berlin],[country],mapped,2026);
 assert.deepEqual(features.map(f=>f.id),['region:DE-BE']);
 assert.deepEqual(features[0].properties.electionIds,[berlin.id]);
});
test('map year boundaries include future elections this year but exclude both archive and next-year elections, even with cached geometry',()=>{
 const elections=['2025-12-31','2026-01-01','2026-12-31','2027-01-01'].map((date,i)=>({...base,id:'ipu:'+i,title:'Parliamentary election',date}));
 const shapes=electionAreaFeatures(elections,[country],[],2026);
 assert.deepEqual(shapes[0].properties.electionIds,['ipu:1','ipu:2']);
 assert.deepEqual(electionAreaFeatures(elections,[country],[],2027)[0].properties.electionIds,['ipu:3']);
 const nextRegional={...base,title:'Berlin state election',date:'2027-01-01',region:'Berlin',regionEntity:'Q64'};
 assert.deepEqual(electionAreaFeatures([nextRegional],[country],attachRegionalElectionIds([nextRegional],[region]),2026),[]);
});
test('presidential elections alone never hatch an entire country, parliamentary elections do',()=>{
 for(const title of ['Präsidentschaftswahl 2026','2026 presidential election','2026 national referendum'])assert.equal(nationalParliamentElection({...base,title}),false,title);
 assert.equal(nationalParliamentElection({...base,id:'tse:2026:2',title:'Präsidentschaftswahl 2026'}),false);
 assert.equal(nationalParliamentElection({...base,title:'2026 parliamentary election'}),true);
 assert.deepEqual(electionMapItems([{...base,title:'Präsidentschaftswahl 2026'}],2026),[]);
});
test('the calendar year switches automatically at New Year in the app timezone',()=>{
 assert.equal(currentElectionYear(new Date('2026-12-31T22:59:59Z')),2026);
 assert.equal(currentElectionYear(new Date('2026-12-31T23:00:00Z')),2027);
});
