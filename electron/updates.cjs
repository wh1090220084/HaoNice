const path = require("node:path");
const fs = process.versions.electron ? require("original-fs").promises : require("node:fs/promises");
const {createHash} = require("node:crypto");
const {Transform, Readable} = require("node:stream");
const {pipeline} = require("node:stream/promises");
const {createWriteStream} = require("node:fs");
const {execFile} = require("node:child_process");
const run = require("node:util").promisify(execFile);
const repo = "wh1090220084/HaoNice";
const api = "https://api.github.com/repos/"+repo+"/releases/latest";
const versionPattern = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;
function newer(a,b) {
  if (!versionPattern.test(a) || !versionPattern.test(b)) return false;
  const x=a.split(".").map(Number), y=b.split(".").map(Number);
  return (x[0]-y[0] || x[1]-y[1] || x[2]-y[2]) > 0;
}
function candidate(release,current) {
  if (release.draft || release.prerelease || typeof release.tag_name!=="string" ||
      !release.tag_name.startsWith("v")) throw Error("release");
  const version=release.tag_name.slice(1);
  if (!versionPattern.test(version)) throw Error("version");
  if (!newer(version,current)) return null;
  const name="HaoNice-"+version+"-win32-x64.zip";
  const url="https://github.com/"+repo+"/releases/download/v"+version+"/"+name;
  const asset=release.assets?.find(a=>a.name===name && a.state==="uploaded");
  if (!asset || asset.browser_download_url!==url || !Number.isSafeInteger(asset.size) ||
      asset.size<=0 || asset.size>512*1024*1024 || !/^sha256:[0-9a-f]{64}$/.test(asset.digest)) throw Error("asset");
  return {version,url,size:asset.size,hash:asset.digest.slice(7)};
}
async function getRelease(current,request=fetch) {
  const response=await request(api,{redirect:"error",signal:AbortSignal.timeout(15000),
    headers:{"User-Agent":"HaoNice/"+current,Accept:"application/vnd.github+json"}});
  if(!response.ok) throw Error("network");
  return candidate(await response.json(),current);
}
async function download(asset,file,progress,request=fetch) {
  const signal=AbortSignal.timeout(15*60*1000);
  const res=await request(asset.url,{signal,redirect:"manual"});
  let response=res;
  if([301,302,303,307,308].includes(res.status)){
    const next=new URL(res.headers.get("location"));
    if(next.protocol!=="https:" || !["release-assets.githubusercontent.com","objects.githubusercontent.com"].includes(next.hostname)) throw Error("redirect");
    response=await request(next,{signal,redirect:"error"});
  }
  if(!response.ok||!response.body) throw Error("network");
  let count=0, last=-1;
  const hash=createHash("sha256");
  await pipeline(Readable.fromWeb(response.body),new Transform({
    transform(chunk,encoding,done){
      count+=chunk.length;
      if(count>asset.size) return done(Error("size"));
      hash.update(chunk);
      const percent=Math.floor(100*count/asset.size);
      if(percent!==last) progress(last=percent);
      done(null,chunk);
    }
  }),createWriteStream(file,{flags:"wx"}),{signal});
  if(count!==asset.size || hash.digest("hex")!==asset.hash) throw Error("integrity");
}
async function read(root,key) {
  try {
    const p=JSON.parse(await fs.readFile(path.join(root,key+".json"),"utf8"));
    if(typeof p.version==="string" && versionPattern.test(p.version) && typeof p.slot==="string" &&
       /^build-[a-zA-Z0-9]{6}$/.test(p.slot)) return {version:p.version,slot:p.slot};
  } catch {}
  return null;
}
async function write(root,key,data) {
  const file=path.join(root,key+".json");
  await fs.writeFile(file+".tmp",JSON.stringify(data));
  await fs.rename(file+".tmp",file);
}
const folder = (root,p)=>path.join(root,p.slot,"HaoNice-"+p.version+"-win32-x64");
async function stage(root,asset,progress,request=fetch) {
  await fs.mkdir(root,{recursive:true});
  const work=await fs.mkdtemp(path.join(root,"build-"));
  const zip=path.join(work,"update.zip");
  const entry={slot:path.basename(work),version:asset.version};
  try {
    await download(asset,zip,progress,request);
    const tar=path.join(process.env.SystemRoot,"System32","tar.exe");
    const prefix="HaoNice-"+asset.version+"-win32-x64/";
    const {stdout}=await run(tar,["-tf",zip],{windowsHide:true,timeout:30000});
    if(stdout.trim().split(/\r?\n/).some(item=>!item.startsWith(prefix) ||
      item.includes("..") || /[:\\]/.test(item))) throw Error("layout");
    await run(tar,["-xf",zip,"-C",work],{windowsHide:true,timeout:120000});
    const dir=folder(root,entry);
    for(const file of ["HaoNice.exe","resources/app.asar"]){
      if(!(await fs.lstat(path.join(dir,file))).isFile()) throw Error("layout");
    }
    await fs.unlink(zip);
    await write(root,"pending",entry);
    return entry;
  } catch(err) {
    await fs.rm(work,{recursive:true,force:true}).catch(()=>{});
    throw err;
  }
}
// A pending build gets one trial. Only the successfully loaded renderer promotes it.
async function nextBuild(root,current) {
  for(const key of ["pending","active"]){
    const p=await read(root,key);
    if(!p || !newer(p.version,current)) continue;
    const exe=path.join(folder(root,p),"HaoNice.exe");
    if(key==="pending") await fs.rename(path.join(root,"pending.json"),path.join(root,"trial.json"));
    try {await fs.access(exe);return exe;} catch {}
  }
  return null;
}
async function promote(root,current,exe) {
  const p=await read(root,"trial");
  if(p && current===p.version && path.resolve(exe)===path.join(folder(root,p),"HaoNice.exe")){
    await write(root,"active",p);
    await fs.unlink(path.join(root,"trial.json"));
  }
}
module.exports={candidate,newer,getRelease,download,stage,nextBuild,promote,read};
