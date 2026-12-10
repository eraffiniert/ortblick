import type {ElectionResult} from './election-model.ts';
export function distributionModel(results:ElectionResult[],metric:'seats'|'percent',total?:number){
 const rows=results.filter(r=>typeof r[metric]==='number'&&Number.isFinite(r[metric])&&(metric==='percent'?r.percent!>=0&&r.percent!<=100:r.seats!>0));
 const sum=rows.reduce((n,r)=>n+r[metric]!,0);if(!rows.length||metric==='percent'&&sum>101)return null;
 const capacity=metric==='percent'?100:total&&Number.isFinite(total)&&total>0?total:sum,denominator=Math.max(sum,capacity);
 return {rows,segments:rows.map(row=>({row,width:row[metric]!/denominator*100})),remainder:Math.max(0,capacity-sum),remainderWidth:Math.max(0,capacity-sum)/denominator*100,total:denominator};
}
