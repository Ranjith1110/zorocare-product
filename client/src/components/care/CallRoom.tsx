import { useEffect, useRef, useState } from 'react';
import Button from '../common/Button';
import { care } from './careApi';
import { Dialog, Notice } from './CareUi';

type Participant = 'doctor' | 'user';
type Signal = { type:'offer'|'answer'; sdp:string } | { type:'candidate'; candidate:RTCIceCandidateInit } |
    {type:'hello'|'ready'|'leave'};
type Room={ token:string; iceServers:RTCIceServer[]; cursor:number };
type Packet={id:number;message:Signal};

export function CallRoom({role,id,mode,close,complete}:{
    role:Participant;id:number;mode:'voice'|'video';close:()=>void;complete?:()=>Promise<boolean>;
}) {
    const [attempt,setAttempt]=useState(0);
    const [connection,setConnection]=useState('Requesting media permissions…');
    const [error,setError]=useState<string>();
    const [relay,setRelay]=useState<boolean>();
    const [mic,setMic]=useState(true);
    const [camera,setCamera]=useState(mode==='video');
    const [busy,setBusy]=useState(false);
    const local=useRef<MediaStream|null>(null);
    const localOutput=useRef<HTMLVideoElement>(null);
    const remoteOutput=useRef<HTMLVideoElement>(null);
    const leave=useRef<()=>void>(()=>{});
    useEffect(()=>{
        const controller=new AbortController();
        const path='/consultations/'+id;
        let stream:MediaStream|undefined;
        let peer:RTCPeerConnection|undefined;
        let room:Room|undefined;
        let cursor=0;
        let candidates:RTCIceCandidateInit[]=[];
        let tokenAt=0;
        let timer:number|undefined;
        const signal=controller.signal;
        function showError(cause:unknown){
            if(!signal.aborted) setError(cause instanceof Error?cause.message:'Unable to connect.');
        }
        async function access(){
            if(!room||Date.now()-tokenAt>70000){
                room=await care<Room>(role,path+'/room',{method:'POST',signal});
                tokenAt=Date.now();
            }
            return room;
        }
        async function send(message: Signal, closing=false){
            const current=await access();
            if(!signal.aborted||closing) await care(role,path+'/signals',{method:'POST',room:current.token,body:message,signal:closing?undefined:signal});
        }
        function resetPeer(){
            if(!stream||!room)throw new Error('The local media session is not available.');
            peer?.close();
            const active=new RTCPeerConnection({iceServers:room.iceServers});
            peer=active;
            for(const track of stream.getTracks())active.addTrack(track,stream);
            active.onicecandidate=e=>{if(e.candidate&&active===peer)void send({type:'candidate',candidate:e.candidate.toJSON()}).catch(showError);};
            active.ontrack=e=>{
                if(remoteOutput.current&&e.streams[0])remoteOutput.current.srcObject=e.streams[0];
            };
            active.onconnectionstatechange=()=>{
                if(signal.aborted||active!==peer)return;
                if(active.connectionState==='connected')setConnection('Connected');
                if(active.connectionState==='disconnected')setConnection('Connection interrupted. Reconnect if it does not recover.');
                if(active.connectionState==='failed')setConnection('Connection failed. Reconnect to try again.');
            };
            return active;
        }
        async function acceptRemote(active:RTCPeerConnection,description:RTCSessionDescriptionInit){
            await active.setRemoteDescription(description);
            const buffered=candidates;
            candidates=[];
            for(const candidate of buffered) await active.addIceCandidate(candidate).catch(()=>{});
        }
        async function receive(message:Signal){
            if(message.type==='leave'){setConnection('The other participant left the call.');return;}
            if(message.type==='hello'&&role==='doctor'){await send({type:'ready'});return;}
            if(message.type==='ready'&&role==='user'){
                candidates=[];
                const active=resetPeer();
                const offer=await active.createOffer();
                await active.setLocalDescription(offer);
                if(offer.sdp)await send({type:'offer',sdp:offer.sdp});
                return;
            }
            if(message.type==='offer'&&role==='doctor'){
                const active=resetPeer();
                await acceptRemote(active,{type:'offer',sdp:message.sdp});
                const answer=await active.createAnswer();
                await active.setLocalDescription(answer);
                if(answer.sdp)await send({type:'answer',sdp:answer.sdp});
                return;
            }
            if(message.type==='answer'&&role==='user'&&peer){
                await acceptRemote(peer,{type:'answer',sdp:message.sdp});
                return;
            }
            if(message.type==='candidate'){
                if(peer?.remoteDescription)await peer.addIceCandidate(message.candidate).catch(()=>{});
                else if(candidates.length<150)candidates.push(message.candidate);
            }
        }
        async function poll(){
            if(signal.aborted)return;
            try {
                const accessToken=await access();
                const batch=await care<Packet[]>(role,path+'/signals?after='+cursor,{room:accessToken.token,signal});
                for(const packet of batch){cursor=packet.id;await receive(packet.message);}
            } catch(cause){
                showError(cause);
                stream?.getTracks().forEach(track=>track.stop());
                peer?.close();
                return;
            }
            if(!signal.aborted)timer=window.setTimeout(()=>void poll(),1300);
        }
        async function start(){
            setError(undefined);
            setConnection('Requesting media permissions…');
            try {
                if(!navigator.mediaDevices?.getUserMedia)throw new Error('Microphone and camera access require a secure browser context.');
                const provided=await navigator.mediaDevices.getUserMedia({audio:true,video:mode==='video'});
                if(signal.aborted){provided.getTracks().forEach(track=>track.stop());return;}
                stream=provided;
                local.current=provided;
                setMic(true);
                setCamera(mode==='video');
                if(localOutput.current)localOutput.current.srcObject=provided;
                const session=await access();
                if(signal.aborted)return;
                setRelay(session.iceServers.some(s=>!!s.credential));
                cursor=session.cursor;
                setConnection('Waiting for the other participant…');
                await send({type:role==='doctor'?'ready':'hello'});
                void poll();
            } catch(cause){
                showError(cause);
                stream?.getTracks().forEach(track=>track.stop());
                peer?.close();
            }
        }
        leave.current=()=>{if(room&&!signal.aborted)void send({type:'leave'},true).catch(()=>{});};
        void Promise.resolve().then(()=>{if(!signal.aborted)void start();});
        return ()=>{
            leave.current();
            controller.abort();
            window.clearTimeout(timer);
            peer?.close();
            stream?.getTracks().forEach(track=>track.stop());
            local.current=null;
            leave.current=()=>{};
        };
    },[role,id,mode,attempt]);

    return <Dialog title={mode==='video'?'Video consultation':'Voice consultation'} onClose={close}>
        <div className="space-y-3">
            <Notice error={error} text={connection}/>
            {relay===false&&<p className="text-xs text-fg-muted">No TURN relay is configured. Connections across some networks may fail.</p>}
            <div className={mode==='video'?'grid items-start gap-2 sm:grid-cols-[2fr_1fr]':'sr-only'}>
                <video className="aspect-video w-full rounded-lg bg-ink object-contain" aria-label="Other participant" ref={remoteOutput} autoPlay playsInline />
                <video className="aspect-video w-full rounded-lg bg-ink object-contain" aria-label="Local camera" ref={localOutput} muted autoPlay playsInline />
            </div>
            <div className="flex flex-wrap gap-2">
                <Button variant="neutral" aria-pressed={!mic} onClick={()=>{
                    for(const track of local.current?.getAudioTracks()??[])track.enabled=!mic;
                    setMic(!mic);
                }}>{mic?'Mute microphone':'Unmute microphone'}</Button>
                {mode==='video'&&<Button variant="neutral" aria-pressed={camera} onClick={()=>{
                    for(const track of local.current?.getVideoTracks()??[])track.enabled=!camera;
                    setCamera(!camera);
                }}>{camera?'Turn camera off':'Turn camera on'}</Button>}
                <Button variant="neutral" onClick={()=>setAttempt(n=>n+1)}>Reconnect</Button>
                <Button variant="danger" onClick={close}>Leave call</Button>
                {complete&&<Button disabled={busy} onClick={async()=>{
                    if(!window.confirm('End the call and mark the consultation as completed?'))return;
                    setBusy(true);
                    const success=await complete();
                    if(success)close();
                    else {setBusy(false);setError('Could not complete the consultation. Try again.');}
                }}>Complete consultation</Button>}
            </div>
        </div>
    </Dialog>;
}
