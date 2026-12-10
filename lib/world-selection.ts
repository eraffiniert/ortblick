export type GeographicSelection={country:string|null;region:string|null};
// Exactly one transition per map click. Even a preloaded region cannot skip
// the country step or select a region belonging to the previous country.
export function geographicClick(current:GeographicSelection,country:string|undefined,region?:{country:string;id:string}):GeographicSelection|null{
 if(!country)return null;
 if(current.country!==country)return {country,region:null};
 if(region?.country===country)return {country,region:region.id};
 return {country,region:null};
}
