import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';
import {planFeature,scaffoldFeature} from './core.js';
const root=process.env.FLUTTER_PROJECT_ROOT;
if(!root) throw new Error('Set FLUTTER_PROJECT_ROOT to an explicitly trusted project');
const server=new McpServer({name:'flutter-feature-scaffolder',version:'0.1.0'});
const schema={featureName:z.string().describe('snake_case feature name')};
server.registerTool('plan_feature',{description:'Preview deterministic feature files without writing.',inputSchema:schema,annotations:{readOnlyHint:true}},async({featureName})=>{
 try{return {content:[{type:'text',text:JSON.stringify(planFeature(featureName),null,2)}]};}catch(e){return {isError:true,content:[{type:'text',text:String(e)}]};}
});
server.registerTool('scaffold_feature',{description:'Create a new feature in the configured Flutter project. Refuses existing features. Requires bloc dependency.',inputSchema:schema,annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:false}},async({featureName})=>{
 try{return {content:[{type:'text',text:JSON.stringify(await scaffoldFeature(root,featureName))}]};}catch(e){return {isError:true,content:[{type:'text',text:String(e)}]};}
});
await server.connect(new StdioServerTransport());
