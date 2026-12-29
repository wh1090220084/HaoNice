const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const {createHash}=require("node:crypto");
const path=require("node:path");
const os=require("node:os");
const u=require("../electron/updates.cjs");
const run=require("node:util").promisify(require("node:child_process").execFile);

async function test(){
  const root=await fs.mkdtemp(path.join(os.tmpdir(),"haonice-update-test-"));
  try {
    const v="2.1.0", name="HaoNice-"+v+"-win32-x64";
    const dir=path.join(root,name);
    await fs.mkdir(path.join(dir,"resources"),{recursive:true});
    await fs.writeFile(path.join(dir,"HaoNice.exe"),"fixture only");
    await fs.writeFile(path.join(dir,"resources","app.asar"),"fixture");
    await run("tar.exe",["-a","-cf","test.zip",name],{cwd:root,windowsHide:true});
    const zip=await fs.readFile(path.join(root,"test.zip"));
    const item={name:name+".zip",state:"uploaded",size:zip.length,
      browser_download_url:"https://github.com/wh1090220084/HaoNice/releases/download/v"+v+"/"+name+".zip",
      digest:"sha256:"+createHash("sha256").update(zip).digest("hex")};
    const release={tag_name:"v"+v,assets:[item]};
    const candidate=await u.getRelease("2.0.0",async()=>Response.json(release));
    assert.equal(candidate.version,v);
    assert.equal(u.candidate(release,v),null);
    assert.equal(u.newer("2.10.0","2.9.0"),true);
    assert.equal(u.newer("2.1.0-beta","2.0.0"),false);
    assert.throws(()=>u.candidate({...release,draft:true},"2.0.0"));
    for(const patch of [{browser_download_url:"https://example.org/wrong"},{digest:null},{size:1e12}]){
      assert.throws(()=>u.candidate({...release,assets:[{...item,...patch}]},"2.0.0"));
    }
    await assert.rejects(u.stage(root,candidate,()=>{},async()=>Response.redirect("https://example.org/test")),/redirect/);
    await assert.rejects(u.stage(root,candidate,()=>{},async()=>new Response(Buffer.alloc(zip.length))),/integrity/);
    await assert.rejects(u.stage(root,candidate,()=>{},async()=>new Response(zip.subarray(0,30))),/integrity/);
    assert.equal(await u.nextBuild(root,"2.0.0"),null);
    const progress=[];
    await u.stage(root,candidate,p=>progress.push(p),async()=>new Response(zip));
    assert.equal(progress.at(-1),100);
    const trial=await u.nextBuild(root,"2.0.0");
    assert.equal(await fs.readFile(trial,"utf8"),"fixture only");
    assert.equal(await u.nextBuild(root,"2.0.0"),null);
    await u.promote(root,v,trial+"-wrong");
    assert.equal(await u.read(root,"active"),null);
    await u.promote(root,v,trial);
    assert.equal(await u.nextBuild(root,"2.0.0"),trial);
    assert.equal(await u.nextBuild(root,v),null);
    await fs.writeFile(path.join(root,"pending.json"),JSON.stringify({slot:"../tmp",version:"3.0.0"}));
    assert.equal(await u.read(root,"pending"),null);
    console.log("PASS: version, asset, redirect, checksum, ZIP, one-shot trial, rollback, promotion and path validation");
  } finally {
    if(path.dirname(root)===path.resolve(os.tmpdir()) && path.basename(root).startsWith("haonice-update-test-"))
      await fs.rm(root,{recursive:true,force:true});
  }
}
test().catch(e=>{console.error(e);process.exitCode=1;});
