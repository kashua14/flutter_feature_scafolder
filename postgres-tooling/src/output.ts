import {z} from 'zod';

// Treat catalog values as untrusted data. Only a deliberately restricted
// identifier alphabet is supported; never rewrite a name into another name.
const identifier=z.string().regex(/^[a-z][a-z0-9_]{0,62}$/);
const typeName=z.enum(['ARRAY','USER-DEFINED','bigint','bigserial','bit','bit varying','boolean','box','bytea','character','character varying','cidr','circle','date','double precision','inet','integer','interval','json','jsonb','line','lseg','macaddr','macaddr8','money','numeric','oid','path','pg_lsn','point','polygon','real','smallint','text','time with time zone','time without time zone','timestamp with time zone','timestamp without time zone','tsquery','tsvector','uuid','xml']);
export const tablesOutput=z.object({rows:z.array(z.object({table_name:identifier,rls_enabled:z.boolean(),rls_forced:z.boolean()}).strict()).max(100),truncated:z.boolean()}).strict();
export const columnsOutput=z.object({rows:z.array(z.object({column_name:identifier,data_type:typeName,is_nullable:z.enum(['YES','NO']),ordinal_position:z.number().int().positive()}).strict()).max(100),truncated:z.boolean()}).strict();

export async function respond<T extends Record<string,unknown>>(schema:z.ZodType<T>,fn:()=>Promise<unknown>){
 try{
  const value=schema.parse(await fn());
  return {structuredContent:value,content:[{type:'text' as const,text:JSON.stringify(value)}]};
 }catch{
  // Do not echo unsafe values, validation errors, database errors or secrets.
  return {isError:true,content:[{type:'text' as const,text:'Metadata inspection failed, contained unsupported metadata, or request was not permitted.'}]};
 }
}
