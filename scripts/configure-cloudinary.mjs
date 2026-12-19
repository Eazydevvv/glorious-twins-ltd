// Local setup helper, accepting temporary environment values from the masked
// PowerShell prompt. Only saves credentials if the real API ping succeeds.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
const envPath=".env.local",tempPath=".env.local.gt-cloudinary-"+randomBytes(10).toString("hex")+".tmp";
try{
 if(!fs.existsSync(envPath))throw new Error("Run from the project with your existing .env.local.");
 const values={
  CLOUDINARY_CLOUD_NAME:(process.env.GT_CLOUD_SETUP_NAME||"").trim(),
  CLOUDINARY_API_KEY:(process.env.GT_CLOUD_SETUP_KEY||"").trim(),
  CLOUDINARY_API_SECRET:(process.env.GT_CLOUD_SETUP_SECRET||"").trim(),
 };
 if(!/^[a-zA-Z0-9_-]{2,100}$/.test(values.CLOUDINARY_CLOUD_NAME)||!/^[a-zA-Z0-9_-]{6,120}$/.test(values.CLOUDINARY_API_KEY)||!/^[a-zA-Z0-9_-]{12,200}$/.test(values.CLOUDINARY_API_SECRET))throw new Error("Enter the cloud name, new API key and new API secret exactly as shown in Cloudinary.");
 let tracked=false;
 try{execFileSync("git",["ls-files","--error-unmatch",envPath],{stdio:"ignore"});tracked=true;}catch{}
 if(tracked)throw new Error(".env.local is tracked by Git. Remove it from tracking and rotate committed secrets before continuing.");
 cloudinary.config({cloud_name:values.CLOUDINARY_CLOUD_NAME,api_key:values.CLOUDINARY_API_KEY,api_secret:values.CLOUDINARY_API_SECRET,secure:true,timeout:15000});
 try{if((await cloudinary.api.ping())?.status!=="ok")throw Error();}catch{throw new Error("Cloudinary authentication failed. Check the new credentials and correct product environment. Nothing was changed.");}
 const original=fs.readFileSync(envPath,"utf8");
 const update={...values,GT_UPLOADS_ENABLED:"false"};
 const names=new Set(Object.keys(update));
 const kept=original.split(/\r?\n/).filter(line=>{
  const key=line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/)?.[1];return !key||!names.has(key);
 });
 const ignore=fs.existsSync(".gitignore")?fs.readFileSync(".gitignore","utf8"):"";
 if(!ignore.split(/\r?\n/).includes(".env*"))fs.appendFileSync(".gitignore","\n# Private local credentials\n.env*\n!.env.example\n");
 try{
  fs.writeFileSync(tempPath,kept.join("\n").trimEnd()+"\n\n# Glorious Twins private document storage\n"+Object.entries(update).map(([key,value])=>key+"="+value).join("\n")+"\n",{mode:0o600,flag:"wx"});
  fs.renameSync(tempPath,envPath);
 }finally{if(fs.existsSync(tempPath))fs.unlinkSync(tempPath);}
 console.log("OK      Cloudinary authenticated");
 console.log("OK      Cloudinary variables saved locally; other Firebase settings preserved.");
 console.log("Uploads remain disabled until private PDF smoke test and safe handling are confirmed.");
}catch(error){
 const known=["Run from the project with your existing .env.local.","Enter the cloud name, new API key and new API secret exactly as shown in Cloudinary.",".env.local is tracked by Git. Remove it from tracking and rotate committed secrets before continuing.","Cloudinary authentication failed. Check the new credentials and correct product environment. Nothing was changed."];
 console.error("FAILED  "+(known.includes(error?.message)?error.message:"Unable to save local configuration. Check file permissions."));
 process.exitCode=1;
}
