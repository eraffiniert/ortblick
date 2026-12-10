import {germanPressRegion} from './world-news-model.ts';
import type {NewsScope} from './world-news-model';
export type PressFeed={id:string;name:string;publisher:string;language:'en'|'de'|'fr'|'nl';geoPolicy?:'domestic'|'vrt';url:string;country?:string;region?:string};
const guardianCountries:Record<string,string>={USA:'us-news',GBR:'uk-news',AUS:'australia-news',FRA:'world/france',DEU:'world/germany',GRC:'world/greece',ITA:'world/italy',ESP:'world/spain',PRT:'world/portugal',IRL:'world/ireland',NLD:'world/netherlands',BEL:'world/belgium',CHE:'world/switzerland',AUT:'world/austria',POL:'world/poland',UKR:'world/ukraine',RUS:'world/russia',TUR:'world/turkey',ISR:'world/israel',PSE:'world/palestinian-territories',IRN:'world/iran',IRQ:'world/iraq',SYR:'world/syria',LBN:'world/lebanon',JOR:'world/jordan',SAU:'world/saudiarabia',ARE:'world/united-arab-emirates',YEM:'world/yemen',EGY:'world/egypt',SDN:'world/sudan',SSD:'world/south-sudan',ETH:'world/ethiopia',KEN:'world/kenya',NGA:'world/nigeria',ZAF:'world/southafrica',COD:'world/democratic-republic-of-the-congo',ZWE:'world/zimbabwe',CHN:'world/china',TWN:'world/taiwan',HKG:'world/hong-kong',JPN:'world/japan',KOR:'world/south-korea',PRK:'world/north-korea',IND:'world/india',PAK:'world/pakistan',BGD:'world/bangladesh',AFG:'world/afghanistan',MMR:'world/myanmar',THA:'world/thailand',VNM:'world/vietnam',PHL:'world/philippines',IDN:'world/indonesia',MYS:'world/malaysia',SGP:'world/singapore',CAN:'world/canada',MEX:'world/mexico',BRA:'world/brazil',ARG:'world/argentina',CHL:'world/chile',COL:'world/colombia',VEN:'world/venezuela',NZL:'world/newzealand'};
const regionalTopics:Record<string,Record<string,string>>={
 AUS:{victoria:'australia-news/victoria','new south wales':'australia-news/new-south-wales',queensland:'australia-news/queensland','western australia':'australia-news/western-australia','south australia':'australia-news/south-australia',tasmania:'australia-news/tasmania','northern territory':'australia-news/northern-territory','australian capital territory':'australia-news/australian-capital-territory'},
 USA:{california:'us-news/california','new york':'us-news/new-york',texas:'us-news/texas',florida:'us-news/florida',washington:'us-news/washington-state',oregon:'us-news/oregon',alaska:'us-news/alaska',hawaii:'us-news/hawaii'},
 GBR:{england:'uk-news/england',scotland:'uk-news/scotland',wales:'uk-news/wales','northern ireland':'uk-news/northernireland'}
};
export function pressFeeds(scope:NewsScope):PressFeed[]{
 const c=scope.country,r=scope.region,feeds:PressFeed[]=[
  {id:'africanews-en',name:'Africanews',publisher:'Africanews',language:'en',url:'https://www.africanews.com/feed/rss'},
  {id:'rfi-africa',name:'RFI Africa',publisher:'RFI',language:'en',url:'https://www.rfi.fr/en/africa/rss'},
  {id:'bbc-world',name:'BBC News',publisher:'BBC',language:'en',url:'https://feeds.bbci.co.uk/news/world/rss.xml'},
  {id:'bbc-business',name:'BBC Business',publisher:'BBC',language:'en',url:'https://feeds.bbci.co.uk/news/business/rss.xml'},
  {id:'guardian-world',name:'The Guardian',publisher:'The Guardian',language:'en',url:'https://www.theguardian.com/world/rss'},
  {id:'sky-world',name:'Sky News',publisher:'Sky News',language:'en',url:'https://feeds.skynews.com/feeds/rss/world.xml'},
  {id:'aljazeera-en',name:'Al Jazeera English',publisher:'Al Jazeera',language:'en',url:'https://www.aljazeera.com/xml/rss/all.xml'},
  {id:'france24-en',name:'France 24 English',publisher:'France 24',language:'en',url:'https://www.france24.com/en/rss'},
  {id:'npr-world',name:'NPR World',publisher:'NPR',language:'en',url:'https://feeds.npr.org/1004/rss.xml'},
  {id:'dw-en',name:'DW English',publisher:'DW',language:'en',url:'https://rss.dw.com/rdf/rss-en-all'},
  {id:'tagesschau-all',name:'tagesschau',publisher:'ARD',language:'de',url:'https://www.tagesschau.de/infoservices/alle-meldungen-100~rss2.xml'}
 ];
 if(c?.iso==='BEL')feeds.unshift({id:'vrt-belgium-en',name:'VRT NWS English',publisher:'VRT',language:'en',url:'https://www.vrt.be/vrtnws/en.rss.articles.xml',country:'BEL',geoPolicy:'vrt'},{id:'vrt-belgium-nl',name:'VRT NWS',publisher:'VRT',language:'nl',url:'https://www.vrt.be/vrtnws/nl.rss.articles.xml',country:'BEL',geoPolicy:'vrt'});
 if(c?.iso&&['KOR','PRK'].includes(c.iso))feeds.unshift({id:'kbs-politics',name:'KBS World · Politics',publisher:'KBS World',language:'en',url:'https://world.kbs.co.kr/rss/rss_news.htm?lang=e&id=Po'});
 if(c?.iso==='KOR')feeds.unshift({id:'kbs-domestic',name:'KBS World · Domestic',publisher:'KBS World',language:'en',url:'https://world.kbs.co.kr/rss/rss_news.htm?lang=e&id=Dm',country:'KOR',geoPolicy:'domestic'});
 if(c?.iso&&['KOR','PRK','JPN','CHN','TWN','HKG','IND','PAK','BGD','LKA','NPL','MMR','THA','VNM','KHM','LAO','IDN','MYS','SGP','PHL','MNG','TLS','BTN','AFG','MDV','KAZ','KGZ','TJK','UZB','TKM'].includes(c.iso))feeds.unshift({id:'bbc-asia',name:'BBC Asia',publisher:'BBC',language:'en',url:'https://feeds.bbci.co.uk/news/world/asia/rss.xml'});
 if(c?.iso&&['DZA','AGO','BEN','BWA','BFA','BDI','CPV','CMR','CAF','TCD','COM','COD','COG','CIV','DJI','EGY','GNQ','ERI','SWZ','ETH','GAB','GMB','GHA','GIN','GNB','KEN','LSO','LBR','LBY','MDG','MWI','MLI','MRT','MUS','MAR','MOZ','NAM','NER','NGA','RWA','STP','SEN','SYC','SLE','SOM','ZAF','SSD','SDN','TZA','TGO','TUN','UGA','ZMB','ZWE'].includes(c.iso))feeds.unshift({id:'africanews-fr',name:'Africanews Français',publisher:'Africanews',language:'fr',url:'https://fr.africanews.com/feed/rss'});
 if(c?.iso&&guardianCountries[c.iso])feeds.unshift({id:'guardian-country-'+c.iso,name:'The Guardian · '+c.en,publisher:'The Guardian',language:'en',url:'https://www.theguardian.com/'+guardianCountries[c.iso]+'/rss',country:c.iso});
 const regionTopic=c?.iso&&r?regionalTopics[c.iso]?.[r.name.toLowerCase()]:undefined;
 if(regionTopic)feeds.unshift({id:'guardian-region-'+c!.iso+'-'+r!.id,name:'The Guardian · '+r!.name,publisher:'The Guardian',language:'en',url:'https://www.theguardian.com/'+regionTopic+'/rss',country:c!.iso,region:r!.id});
 if(c?.iso==='DEU')feeds.unshift({id:'tagesschau-inland',name:'tagesschau',publisher:'ARD',language:'de',url:'https://www.tagesschau.de/inland/index~rss2.xml',country:'DEU'});
 const local=c?.iso==='DEU'&&r?germanPressRegion(r.name):undefined;
 if(local)feeds.unshift({id:'tagesschau-'+local.slug,name:'tagesschau · '+local.name,publisher:'ARD',language:'de',url:'https://www.tagesschau.de/inland/regional/'+local.slug+'/index~rss2.xml',country:'DEU',region:r!.id});
 return feeds;
}
