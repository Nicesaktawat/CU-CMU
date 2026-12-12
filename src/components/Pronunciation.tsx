"use client";
import {Mic,Square} from "lucide-react";
import {useEffect,useRef,useState} from "react";

type Result={transcribedThai:string;isMatch:boolean;feedback:string};

export default function Pronunciation({check}: {check:(audio:string,mimeType:string)=>Promise<Result>}) {
  const [status,setStatus]=useState<"idle"|"requesting"|"recording"|"checking">("idle");
  const [result,setResult]=useState<Result>();
  const [error,setError]=useState("");
  const capture=useRef<{recorder:MediaRecorder;stream:MediaStream;timeout:ReturnType<typeof setTimeout>} | undefined>(undefined);
  const mounted=useRef(false);
  useEffect(()=>{mounted.current=true;return ()=>{
    mounted.current=false;
    const current=capture.current;
    if(current){clearTimeout(current.timeout);current.stream.getTracks().forEach(track=>track.stop());}
  };},[]);
  async function record() {
    if(status==="recording"){capture.current?.recorder.stop();return;}
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined"){setError("Microphone recording is unavailable in this browser.");return;}
    setError("");setResult(undefined);setStatus("requesting");
    let stream:MediaStream|undefined;
    try {
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!mounted.current){stream.getTracks().forEach(track=>track.stop());return;}
      const chunks:Blob[]=[];
      const recorder=new MediaRecorder(stream!);
      const tracks=stream.getTracks();
      const timeout=setTimeout(()=>{if(recorder.state==="recording")recorder.stop();},8000);
      capture.current={recorder,stream,timeout};
      recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
      recorder.onstop=async()=>{
        clearTimeout(timeout);tracks.forEach(track=>track.stop());capture.current=undefined;
        if(!mounted.current)return;
        setStatus("checking");
        try {
          const blob=new Blob(chunks,{type:recorder.mimeType});
          if(!blob.size)throw new Error("Empty recording");
          const bytes=new Uint8Array(await blob.arrayBuffer());
          let binary="";
          for(const byte of bytes)binary+=String.fromCharCode(byte);
          const reply=await check(btoa(binary),blob.type);
          if(mounted.current)setResult(reply);
        }catch{if(mounted.current)setError("Couldn’t check the recording. Try again or use typed practice.");}
        finally{if(mounted.current)setStatus("idle");}
      };
      recorder.start();setStatus("recording");
    }catch{
      stream?.getTracks().forEach(track=>track.stop());
      if(mounted.current){setStatus("idle");setError("Microphone access is unavailable.");}
    }
  }
  return <div className="pronunciation">
    <button className="outline-button" type="button" onClick={record} disabled={status==="requesting"||status==="checking"}>{status==="recording"?<Square size={15}/>:<Mic size={15}/>} {status==="recording"?"Stop recording":status==="checking"?"Checking…":status==="requesting"?"Opening microphone…":"Check pronunciation"}</button>
    <p className="field-help">Records up to 8 seconds and sends the clip to ElevenLabs for transcription.</p>
    {error&&<p className="error-text" role="alert">{error}</p>}
    {result&&<div className="role-response" role="status"><strong lang="th">{result.transcribedThai||"…"}</strong><p>{result.feedback}</p></div>}
  </div>;
}
