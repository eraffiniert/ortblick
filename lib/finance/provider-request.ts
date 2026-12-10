// Yahoo and Alpha Vantage use different Xetra suffixes. Keep the user's
// selected listing for prices; convert only the request sent to Alpha Vantage.
export const alphaSymbol=(symbol:string)=>symbol.endsWith('.DE')?symbol.slice(0,-3)+'.DEX':symbol;
export function providerProblem(data:any,status=200){
 const message=String(data?.Information||data?.Note||data?.['Error Message']||data?.error||'');
 if(status===401||/invalid.*(api.?key|token)|(?:api.?key|token).*invalid|not.*valid.*api.?key|apikey.*missing/i.test(message))return 'Zugang abgelehnt. API-Key prüfen.';
 if(status===429||/rate limit|call frequency|requests per day|request.*limit|limit.*request|call.*per day|daily.*limit/i.test(message))return 'Anbieter-Kontingent erreicht. Der Schlüssel muss dafür nicht neu eingerichtet werden.';
 if(status===403||/premium|subscription|entitlement|access.*resource|not.*access/i.test(message))return 'Datensatz im aktuellen Anbietertarif nicht freigegeben.';
 if(status>=400)return 'Anbieterfehler HTTP '+status+'.';
 if(message)return 'Anbieter liefert diesen Datensatz nicht. Symbol, Tarif oder Abrufkontingent prüfen.';
 return undefined;
}
export function hasProviderData(endpoint:string,data:any):boolean{
 if(!data||typeof data!=='object')return false;
 switch(endpoint){
  case 'OVERVIEW':return !!data.Symbol;
  case 'EARNINGS':return !!data.quarterlyEarnings?.length||!!data.annualEarnings?.length;
  case 'INCOME_STATEMENT':case 'BALANCE_SHEET':case 'CASH_FLOW':return !!data.quarterlyReports?.length||!!data.annualReports?.length;
  case 'SYMBOL_SEARCH':return !!data.bestMatches?.length;
  case 'ETF_PROFILE':return data.net_assets!==undefined||!!data.holdings?.length;
  case 'stock/profile2':return !!data.name&&!!data.ticker;
  case 'stock/recommendation':case 'stock/upgrade-downgrade':return Array.isArray(data)&&data.length>0;
  case 'stock/price-target':return Number(data.targetMean)>0;
  case 'etf/profile':return !!data.profile?.name;
  case 'etf/holdings':return !!data.holdings?.length;
  case 'etf/country':return !!data.countryExposure?.length;
  case 'etf/sector':return !!data.sectorExposure?.length;
  default:return Object.keys(data).length>0;
 }
}
