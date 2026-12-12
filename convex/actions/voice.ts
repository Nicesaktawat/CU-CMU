"use node";
import {env} from "../_generated/server";
import {anyApi} from "convex/server";
import {v} from "convex/values";
import {action} from "../functions";
import {access} from "../schema";

export const getOrGenerateAudio=action({
  args:{...access,phraseKey:v.string(),thaiScript:v.string()},
  handler:async(ctx,args)=>{
    const cached=await ctx.runQuery(anyApi.trips.getPhraseAudio,args);
    if(cached)return {audioUrl:cached};
    const key=env.ELEVENLABS_API_KEY,voice=env.ELEVENLABS_THAI_VOICE_ID;
    if(!key||!voice)throw new Error("Thai voice is not configured");
    const response=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`,{
      method:"POST",headers:{"xi-api-key":key,"Content-Type":"application/json"},body:JSON.stringify({text:args.thaiScript,model_id:env.ELEVENLABS_TTS_MODEL??"eleven_v4_turbo",language_code:"th"}),signal:AbortSignal.timeout(25000)
    });
    if(!response.ok)throw new Error("Voice provider could not produce audio");
    const id=await ctx.storage.store(await response.blob());
    try{
      const selected=await ctx.runMutation(anyApi.trips.savePhraseAudioId,{tripId:args.tripId,phraseKey:args.phraseKey,thaiScript:args.thaiScript,audioStorageId:id});
      if(selected!==id)await ctx.storage.delete(id);
      return {audioUrl:await ctx.storage.getUrl(selected)};
    }catch(error){await ctx.storage.delete(id);throw error;}
  }
});

export const checkPronunciation=action({
  args:{...access,audioBase64:v.string(),expectedThaiScript:v.string(),mimeType:v.string()},
  handler:async(ctx,{audioBase64,expectedThaiScript,mimeType,...tripAccess})=>{
    await ctx.runQuery(anyApi.trips.getPrivateDashboard,tripAccess);
    const key=env.ELEVENLABS_API_KEY;
    if(!key||audioBase64.length>1500000||expectedThaiScript.length>300||!/^audio\/(webm|mp4|ogg|wav)/.test(mimeType))throw new Error("Pronunciation check unavailable");
    const form=new FormData();
    form.set("model_id","scribe_v3");form.set("language_code","tha");
    form.set("file",new Blob([Buffer.from(audioBase64,"base64")],{type:mimeType}),`practice.${mimeType.split("/")[1].split(";")[0]}`);
    const response=await fetch("https://api.elevenlabs.io/v1/speech-to-text",{method:"POST",headers:{"xi-api-key":key},body:form,signal:AbortSignal.timeout(25000)});
    if(!response.ok)throw new Error("Voice provider could not transcribe the recording");
    const {text}=await response.json();
    const normalize=(value:string)=>value.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]/gu,"").toLowerCase();
    const transcribedThai=String(text??"").trim();
    const isMatch=normalize(transcribedThai)===normalize(expectedThaiScript);
    return {transcribedThai,isMatch,feedback:isMatch?"The transcript matches the target phrase.":"Try repeating the phrase slowly and compare the transcript with the Thai text."};
  }
});
