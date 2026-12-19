// Explicit live smoke test. Uploads one invented PDF, compares signed bytes,
// checks that an unsigned authenticated URL is denied, then removes the asset.
// No real student data, Firebase writes, keys or signed URLs are printed.
import { randomBytes } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
const required=["CLOUDINARY_CLOUD_NAME","CLOUDINARY_API_KEY","CLOUDINARY_API_SECRET"];
if(required.some(key=>!process.env[key]?.trim())){
 console.error("MISSING Cloudinary configuration. Set all three Cloudinary variables in .env.local.");
 process.exit(1);
}
cloudinary.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET,secure:true,timeout:30000});
function dummyPDF(){
 const text="BT /F1 16 Tf 50 740 Td (Glorious Twins dummy document - no real customer data) Tj ET";
 const objects=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>","<< /Length "+Buffer.byteLength(text)+" >>\nstream\n"+text+"\nendstream"];
 let pdf="%PDF-1.4\n"; const offsets=[0];
 objects.forEach((object,i)=>{offsets.push(Buffer.byteLength(pdf));pdf+=(i+1)+" 0 obj\n"+object+"\nendobj\n";});
 const xref=Buffer.byteLength(pdf);
 pdf+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
 return Buffer.from(pdf,"utf8");
}
const publicId="glorious-twins/setup-test/"+randomBytes(16).toString("hex")+".pdf";
let phase="authenticate",attempted=false,ok=false;
const bytes=dummyPDF();
try {
 const ping=await cloudinary.api.ping();
 if(ping?.status!=="ok")throw Error();
 console.log("OK      Cloudinary API authentication");
 phase="private PDF upload";
 attempted=true;
 const result=await new Promise((resolve,reject)=>{
  const stream=cloudinary.uploader.upload_stream({public_id:publicId,resource_type:"raw",type:"authenticated",overwrite:false,timeout:30000},(error,result)=>error||!result?reject(Error()):resolve(result));
  stream.on("error",reject);stream.end(bytes);
 });
 if(result.public_id!==publicId||result.resource_type!=="raw"||result.type!=="authenticated")throw Error();
 console.log("OK      Dummy PDF uploaded as raw/authenticated");
 phase="signed private download";
 const url=cloudinary.utils.private_download_url(publicId,"",{resource_type:"raw",type:"authenticated",expires_at:Math.floor(Date.now()/1000)+90,attachment:true});
 const downloaded=await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(20000)});
 if(!downloaded.ok||!Buffer.from(await downloaded.arrayBuffer()).equals(bytes))throw Error();
 console.log("OK      Signed download returned the original PDF");
 phase="unsigned access denial";
 const unsigned=cloudinary.url(publicId,{resource_type:"raw",type:"authenticated",secure:true,version:result.version,sign_url:false});
 const denied=await fetch(unsigned,{cache:"no-store",signal:AbortSignal.timeout(20000)});
 if(![401,403,404].includes(denied.status))throw Error();
 console.log("OK      Unsigned access denied ("+denied.status+")");
 ok=true;
}catch{
 console.error("FAILED  "+phase+". Keep GT_UPLOADS_ENABLED=false. Check the rotated keys, account settings and connection.");
}finally{
 if(attempted){
  try{
   const removed=await cloudinary.uploader.destroy(publicId,{resource_type:"raw",type:"authenticated",invalidate:true});
   if(!["ok","not found"].includes(removed.result))throw Error();
   console.log("OK      Dummy test asset removed");
  }catch{
   ok=false;
   console.error("FAILED  Cleanup. Remove the dummy asset from Cloudinary Media Library: "+publicId);
  }
 }
}
if(ok)console.log("Private PDF smoke test passed. Next test the site's staff-only file access using dummy documents. Do not enable public uploads until privacy, safe handling and retention checks are complete.");
else process.exitCode=1;
