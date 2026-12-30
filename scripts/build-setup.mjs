import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";

const root=fileURLToPath(new URL("../",import.meta.url));
const {version}=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
if(!/^\d+\.\d+\.\d+$/.test(version))throw Error("Invalid version");
const source=path.join(root,"release","HaoNice-"+version+"-win32-x64");
const out=path.join(root,"test-output");
fs.mkdirSync(out,{recursive:true});
const files=[],dirs=[];
function scan(dir){
  for(const item of fs.readdirSync(dir,{withFileTypes:true})){
    const src=path.join(dir,item.name);
    const relative=path.relative(source,src);
    if(!/^[\w.\\-]+$/.test(relative)||item.isSymbolicLink())throw Error(relative);
    if(item.isDirectory()){scan(src);dirs.push(relative);}
    else if(item.isFile())files.push(relative);
  }
}
scan(source);
if(!files.includes("HaoNice.exe")||!files.includes("resources\\app.asar"))throw Error("Build desktop first");
const calls=(list,op)=>list.map(f=>'StrCpy $1 "$INSTDIR\\'+f+'"\r\nCall un.'+op);
const manifest=[
  ...calls([...files,"Uninstall.exe"],"CheckFile"),
  ...calls(files,"RemoveFile"),
  ...dirs.map(f=>'RMDir "$INSTDIR\\'+f+'"')
];
fs.writeFileSync(path.join(out,"setup-uninstall.nsh"),manifest.join("\r\n")+"\r\n");
const compiler=process.env.MAKENSIS||path.join(out,"nsis","Bin","makensis.exe");
const flags=["/V2","/INPUTCHARSET","UTF8","/DVERSION="+version];
if(process.argv.includes("--test"))flags.push("/DTEST_BUILD");
execFileSync(compiler,[...flags,"scripts\\setup.nsi"],{cwd:root,stdio:"inherit"});
console.log("HaoNice Setup "+version+" · "+files.length+" files");
