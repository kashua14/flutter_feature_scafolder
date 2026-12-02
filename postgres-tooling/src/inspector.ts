import type {Pool} from 'pg';

const IDENTIFIER=/^[a-z][a-z0-9_]{0,62}$/;
export function validateSchema(schema:string,allowed:ReadonlySet<string>){
 if(!IDENTIFIER.test(schema)||!allowed.has(schema))throw Error('Schema not allowed');
}
export function validateTable(table:string){
 if(!IDENTIFIER.test(table))throw Error('Invalid table name');
}
export const TABLES_SQL=`
 SELECT t.table_name, c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS rls_forced
 FROM information_schema.tables t
 JOIN pg_catalog.pg_namespace n ON n.nspname=t.table_schema
 JOIN pg_catalog.pg_class c ON c.relnamespace=n.oid AND c.relname=t.table_name
 WHERE t.table_schema=$1 AND t.table_type='BASE TABLE'
 ORDER BY t.table_name LIMIT 101`;
export const COLUMNS_SQL=`
 SELECT column_name,data_type,is_nullable,ordinal_position
 FROM information_schema.columns
 WHERE table_schema=$1 AND table_name=$2
 ORDER BY ordinal_position LIMIT 101`;
export function bounded<T>(rows:T[]){return {rows:rows.slice(0,100),truncated:rows.length>100};}
export class Inspector{
 constructor(private pool:Pool,private allowed:ReadonlySet<string>){}
 private async read(sql:string,values:string[]){
  const client=await this.pool.connect();
  try{
   await client.query('BEGIN READ ONLY');
   await client.query("SET LOCAL statement_timeout = '3000ms'");
   await client.query("SET LOCAL lock_timeout = '1000ms'");
   const result=await client.query(sql,values);
   await client.query('COMMIT');
   return bounded(result.rows);
  }catch(e){
   try{await client.query('ROLLBACK');}catch{}
   throw e;
  }finally{client.release(true);}
 }
 async listTables(schema:string){validateSchema(schema,this.allowed);return this.read(TABLES_SQL,[schema]);}
 async describeTable(schema:string,table:string){validateSchema(schema,this.allowed);validateTable(table);return this.read(COLUMNS_SQL,[schema,table]);}
}
