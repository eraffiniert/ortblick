import {z} from 'zod';
const web=z.string().max(3000).url().refine(v=>new URL(v).protocol==='https:'||new URL(v).protocol==='http:');
const id=z.string().min(1).max(300);
export const cameraFavoriteId=z.object({id});
export const cameraFavoriteSchema=z.object({id,title:z.string().min(1).max(300),source:z.string().max(300).optional(),coordinates:z.tuple([z.number().min(-180).max(180),z.number().min(-90).max(90)]),payload:z.object({id:z.string().max(300),kind:z.literal('cameras'),title:z.string().max(300),source:z.string().max(300).optional(),url:web.optional(),image:web.optional(),imageLarge:web.optional(),player:web.optional(),video:web.optional(),live:z.boolean().optional(),traffic:z.boolean().optional(),description:z.string().max(2000).optional(),observedAt:z.string().max(100).nullable().optional()})});
