const path=require("node:path");
const fs=require("node:fs/promises");
const {app,ipcMain,dialog}=require("electron");
const updates=require("./updates.cjs");

function createDesktopServices(getWindow) {
  const root=path.join(app.getPath("userData"),"updates");
  const preferences=path.join(root,"preferences.json");
  const version=app.getVersion();
  const supported=app.isPackaged && process.platform==="win32" && process.arch==="x64";
  let asset=null, busy=false;
  let state={version,supported,auto:false,last:0,status:"idle",latest:"",progress:0};
  function publish(patch) {
    state={...state,...patch};
    const wc=getWindow()?.webContents;
    if(wc && !wc.isDestroyed()) wc.send("haonice:updates",state);
  }
  async function save() {
    await fs.mkdir(root,{recursive:true});
    await fs.writeFile(preferences,JSON.stringify({auto:state.auto,last:state.last}));
  }
  async function boot(){
    if(!supported) return false;
    try {
      const prefs=JSON.parse(await fs.readFile(preferences,"utf8"));
      state.auto=prefs.auto===true;
      state.last=Number.isFinite(prefs.last)?prefs.last:0;
    } catch {}
    if(process.argv.includes("--skip-update")) return false;
    const exe=await updates.nextBuild(root,version).catch(()=>null);
    if(!exe) return false;
    app.relaunch({execPath:exe,args:[]});
    app.quit();
    return true;
  }
  async function check(){
    if(busy||!supported||state.status==="ready") return;
    busy=true;
    asset=null;
    publish({status:"checking",latest:"",last:Date.now(),progress:0});
    try {
      await save();
      asset=await updates.getRelease(version);
      publish({status:asset?"available":"current",latest:asset?.version||""});
    } catch(e) {publish({status:e.message==="asset"?"invalid":"failed"});}
    finally {busy=false;}
  }
  async function install(){
    if(!asset||busy||state.status!=="available") return;
    busy=true;
    try {
      const result=await dialog.showMessageBox(getWindow(),{
        type:"question",title:"HaoNice",message:"HaoNice "+version+" → "+asset.version,
        detail:"从 GitHub 下载并校验更新，下次启动时使用。原版本将保留。\nDownload and verify the update for the next launch. The previous version will be kept.",
        buttons:["取消 / Cancel","下载 / Download"],defaultId:0,cancelId:0
      });
      if(result.response!==1) return;
      publish({status:"downloading",progress:0});
      await updates.stage(root,asset,progress=>publish({progress}));
      publish({status:"ready"});
    } catch(e) {publish({status:["integrity","size","layout","redirect"].includes(e.message)?"invalid":"failed"});}
    finally {busy=false;}
  }
  function trusted(event) {
    const main=getWindow()?.webContents;
    return !!main && main===event.sender && event.senderFrame===main.mainFrame &&
      (main.getURL().split("#")[0]==="app://local/index.html" ||
        (!app.isPackaged && process.env.MN_DEV_URL && new URL(main.getURL()).origin===new URL(process.env.MN_DEV_URL).origin));
  }
  function handle(channel,fn) {
    ipcMain.handle(channel,async(event,...args)=>{
      if(!trusted(event)) throw Error("Unexpected desktop caller");
      return fn(event,...args);
    });
  }
  handle("haonice:service",async(_event,action)=>{
    if(action==="loaded" && supported){
      await updates.promote(root,version,process.execPath).catch(()=>{});
      if(state.auto && Date.now()-state.last>=86400000) void check();
    } else if(action==="check") void check();
    else if(action==="install") void install();
    else if(supported && (action==="enable"||action==="disable")){
      publish({auto:action==="enable"});
      await save().catch(()=>publish({status:"failed"}));
    }
    return state;
  });
  return {boot,handle};
}
module.exports={createDesktopServices};
