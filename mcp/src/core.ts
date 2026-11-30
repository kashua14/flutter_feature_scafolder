import { mkdir, lstat, realpath, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
export function planFeature(name: string): Record<string,string> {
  if (!/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/.test(name) || name.length > 64) throw new Error('Use a snake_case feature name of at most 64 characters');
  const p = name.split('_').map(s=>s[0].toUpperCase()+s.slice(1)).join('');
  return {
    'data/data_sources/remote_data_source.dart': 'abstract class '+p+'RemoteDataSource {}\n',
    'data/data_sources/local_data_source.dart': 'abstract class '+p+'LocalDataSource {}\n',
    'data/models/index.dart': '// Models\n',
    ['data/repositories/'+name+'_repository_impl.dart']: "import '../../domain/repositories/"+name+"_repository.dart';\nclass "+p+"RepositoryImpl implements "+p+"Repository {}\n",
    'domain/entities/index.dart': '// Entities\n',
    ['domain/repositories/'+name+'_repository.dart']: 'abstract class '+p+'Repository {}\n',
    'domain/use_cases/index.dart': '// Use cases\n',
    ['presentation/bloc/'+name+'_bloc.dart']: "import 'package:bloc/bloc.dart';\nclass "+p+"Bloc extends Cubit<int> { "+p+"Bloc() : super(0); }\n",
    ['presentation/screens/'+name+'_screen.dart']: "import 'package:flutter/widgets.dart';\nclass "+p+"Screen extends StatelessWidget {\n const "+p+"Screen({super.key});\n @override\n Widget build(BuildContext context) => const SizedBox.shrink();\n}\n",
    'presentation/widgets/index.dart': '// Widgets\n'
  };
}
async function directory(path:string) {
  try { const s=await lstat(path); if(!s.isDirectory() || s.isSymbolicLink()) throw new Error('Unsafe directory: '+path); }
  catch(e) { if((e as NodeJS.ErrnoException).code!=='ENOENT') throw e; await mkdir(path); }
}
export async function scaffoldFeature(root:string,name:string) {
  const files=planFeature(name);
  const base=await realpath(root);
  const pub=await lstat(join(base,'pubspec.yaml'));
  if(!pub.isFile()||pub.isSymbolicLink()) throw new Error('Expected a regular pubspec.yaml');
  const yaml=await readFile(join(base,'pubspec.yaml'),'utf8');
  if(!/^\s*bloc\s*:/m.test(yaml)) throw new Error('Add bloc to pubspec.yaml before scaffolding');
  const lib=join(base,'lib'); await directory(lib);
  const features=join(lib,'features'); await directory(features);
  const target=join(features,name);
  await mkdir(target); // exclusive; refuse existing feature
  for(const [path,content] of Object.entries(files)){
    const parts=path.split('/'); let parent=target;
    for(const part of parts.slice(0,-1)){parent=join(parent,part); await directory(parent);}
    await writeFile(join(parent,parts[parts.length-1]),content,{flag:'wx'});
  }
  return Object.keys(files);
}
