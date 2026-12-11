/* SAHAYA Voice Companion — additive, authenticated UI module. */
(() => {
  "use strict";
  const LANG = {
    English:{title:"SAHAYA Voice Companion",welcome:"Hello! I can help you use SAHAYA, request assistance, find recorded facilities, and understand accessible routes. What do you need?",placeholder:"Type your message…",send:"Send",mic:"Start voice input",stop:"Stop listening",stopSpeak:"Stop speaking",replay:"Replay response",clear:"Clear chat",close:"Close assistant",listening:"Listening… Speak now.",processing:"Thinking…",recordDenied:"Microphone permission was denied. You can continue by typing.",noSpeech:"Speech recognition is unavailable in this browser. Text chat is still available.",noVoice:"No speech voice is installed for this language. Text responses are available.",error:"I could not reach the assistant. Please try again.",you:"You",assistant:"SAHAYA",hint:"General guidance · Check live status in the app",pause:"Pause speech",resume:"Resume speech"},
    Telugu:{title:"SAHAYA వాయిస్ సహచరి",welcome:"నమస్కారం! SAHAYA ఉపయోగించడం, సహాయం కోరడం, నమోదు చేసిన సౌకర్యాలు కనుగొనడం, అందుబాటులో ఉన్న మార్గాలు తెలుసుకోవడంలో నేను సహాయపడగలను. మీకు ఏమి కావాలి?",placeholder:"మీ సందేశాన్ని టైప్ చేయండి…",send:"పంపండి",mic:"వాయిస్ ఇన్‌పుట్ ప్రారంభించండి",stop:"వినడం ఆపండి",stopSpeak:"మాట్లాడటం ఆపండి",replay:"సమాధానాన్ని మళ్లీ వినండి",clear:"చాట్ తొలగించండి",close:"సహాయకుడిని మూసివేయండి",listening:"వింటున్నాను… మాట్లాడండి.",processing:"ఆలోచిస్తున్నాను…",recordDenied:"మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. టైప్ చేసి కొనసాగించవచ్చు.",noSpeech:"ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు అందుబాటులో లేదు. టెక్స్ట్ చాట్ ఉపయోగించవచ్చు.",noVoice:"ఈ భాషకు వాయిస్ ఇన్‌స్టాల్ కాలేదు. టెక్స్ట్ సమాధానాలు అందుబాటులో ఉంటాయి.",error:"సహాయకుడిని చేరుకోలేకపోయాను. మళ్లీ ప్రయత్నించండి.",you:"మీరు",assistant:"SAHAYA",hint:"సాధారణ మార్గదర్శకం · ప్రత్యక్ష స్థితిని యాప్‌లో చూడండి",pause:"మాటను పాజ్ చేయండి",resume:"మళ్లీ ప్రారంభించండి"},
    Hindi:{title:"SAHAYA वॉइस साथी",welcome:"नमस्ते! मैं SAHAYA का उपयोग करने, सहायता माँगने, दर्ज सुविधाएँ खोजने और सुलभ रास्तों को समझने में मदद कर सकता हूँ। आपको क्या चाहिए?",placeholder:"अपना संदेश लिखें…",send:"भेजें",mic:"बोलकर लिखना शुरू करें",stop:"सुनना बंद करें",stopSpeak:"बोलना बंद करें",replay:"उत्तर फिर सुनें",clear:"चैट साफ़ करें",close:"सहायक बंद करें",listening:"सुन रहा हूँ… बोलिए।",processing:"सोच रहा हूँ…",recordDenied:"माइक्रोफ़ोन अनुमति नहीं मिली। आप टाइप करके जारी रख सकते हैं।",noSpeech:"इस ब्राउज़र में वाक् पहचान उपलब्ध नहीं है। टेक्स्ट चैट जारी है।",noVoice:"इस भाषा के लिए आवाज़ उपलब्ध नहीं है। टेक्स्ट उत्तर उपलब्ध हैं।",error:"सहायक से संपर्क नहीं हो पाया। फिर कोशिश करें।",you:"आप",assistant:"SAHAYA",hint:"सामान्य मार्गदर्शन · लाइव स्थिति ऐप में देखें",pause:"बोलना रोकें",resume:"फिर शुरू करें"},
    Tamil:{title:"SAHAYA குரல் துணை",welcome:"வணக்கம்! SAHAYA பயன்பாடு, உதவி கோருதல், பதிவு செய்யப்பட்ட வசதிகளைக் கண்டறிதல் மற்றும் அணுகக்கூடிய பாதைகளைப் புரிந்துகொள்ள உதவுவேன். உங்களுக்கு என்ன தேவை?",placeholder:"உங்கள் செய்தியைத் தட்டச்சு செய்யவும்…",send:"அனுப்பு",mic:"குரல் உள்ளீட்டைத் தொடங்கு",stop:"கேட்பதை நிறுத்து",stopSpeak:"பேச்சை நிறுத்து",replay:"பதிலை மீண்டும் இயக்கு",clear:"உரையாடலை அழி",close:"உதவியாளரை மூடு",listening:"கேட்கிறேன்… பேசவும்.",processing:"சிந்திக்கிறேன்…",recordDenied:"மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. தட்டச்சு செய்து தொடரலாம்.",noSpeech:"இந்த உலாவியில் பேச்சு அடையாளம் காணல் இல்லை. உரையாடல் கிடைக்கும்.",noVoice:"இந்த மொழிக்கான குரல் நிறுவப்படவில்லை. உரை பதில்கள் கிடைக்கும்.",error:"உதவியாளரை அணுக முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",you:"நீங்கள்",assistant:"SAHAYA",hint:"பொதுவான வழிகாட்டல் · நேரடி நிலையை பயன்பாட்டில் பார்க்கவும்",pause:"பேச்சை இடைநிறுத்து",resume:"மீண்டும் தொடங்கு"},
    Kannada:{title:"SAHAYA ಧ್ವನಿ ಸಹಾಯಕ",welcome:"ನಮಸ್ಕಾರ! SAHAYA ಬಳಸುವುದು, ಸಹಾಯ ಕೇಳುವುದು, ದಾಖಲಾದ ಸೌಲಭ್ಯಗಳನ್ನು ಹುಡುಕುವುದು ಮತ್ತು ಪ್ರವೇಶಯೋಗ್ಯ ಮಾರ್ಗಗಳನ್ನು ತಿಳಿಯಲು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. ನಿಮಗೆ ಏನು ಬೇಕು?",placeholder:"ನಿಮ್ಮ ಸಂದೇಶವನ್ನು ಟೈಪ್ ಮಾಡಿ…",send:"ಕಳುಹಿಸಿ",mic:"ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಪ್ರಾರಂಭಿಸಿ",stop:"ಆಲಿಸುವುದನ್ನು ನಿಲ್ಲಿಸಿ",stopSpeak:"ಮಾತು ನಿಲ್ಲಿಸಿ",replay:"ಉತ್ತರವನ್ನು ಮತ್ತೆ ಕೇಳಿ",clear:"ಚಾಟ್ ತೆರವುಗೊಳಿಸಿ",close:"ಸಹಾಯಕನನ್ನು ಮುಚ್ಚಿ",listening:"ಆಲಿಸುತ್ತಿದ್ದೇನೆ… ಮಾತನಾಡಿ.",processing:"ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ…",recordDenied:"ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಟೈಪ್ ಮಾಡಿ ಮುಂದುವರಿಯಬಹುದು.",noSpeech:"ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ಪಠ್ಯ ಚಾಟ್ ಲಭ್ಯವಿದೆ.",noVoice:"ಈ ಭಾಷೆಗೆ ಧ್ವನಿ ಸ್ಥಾಪನೆಯಾಗಿಲ್ಲ. ಪಠ್ಯ ಉತ್ತರಗಳು ಲಭ್ಯವಿವೆ.",error:"ಸಹಾಯಕನನ್ನು ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",you:"ನೀವು",assistant:"SAHAYA",hint:"ಸಾಮಾನ್ಯ ಮಾರ್ಗದರ್ಶನ · ನೇರ ಸ್ಥಿತಿಯನ್ನು ಆ್ಯಪ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ",pause:"ಮಾತನ್ನು ವಿರಾಮಗೊಳಿಸಿ",resume:"ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಿ"},
    Malayalam:{title:"SAHAYA വോയ്സ് സഹായി",welcome:"നമസ്കാരം! SAHAYA ഉപയോഗിക്കൽ, സഹായം അഭ്യർത്ഥിക്കൽ, രേഖപ്പെടുത്തിയ സൗകര്യങ്ങൾ കണ്ടെത്തൽ, പ്രവേശനയോഗ്യമായ വഴികൾ മനസ്സിലാക്കൽ എന്നിവയിൽ സഹായിക്കാം. എന്താണ് ആവശ്യം?",placeholder:"നിങ്ങളുടെ സന്ദേശം ടൈപ്പ് ചെയ്യുക…",send:"അയയ്ക്കുക",mic:"വോയ്സ് ഇൻപുട്ട് ആരംഭിക്കുക",stop:"കേൾക്കുന്നത് നിർത്തുക",stopSpeak:"സംസാരം നിർത്തുക",replay:"മറുപടി വീണ്ടും കേൾക്കുക",clear:"ചാറ്റ് മായ്ക്കുക",close:"സഹായി അടയ്ക്കുക",listening:"കേൾക്കുന്നു… സംസാരിക്കുക.",processing:"ചിന്തിക്കുന്നു…",recordDenied:"മൈക്രോഫോൺ അനുമതി നിഷേധിച്ചു. ടൈപ്പ് ചെയ്ത് തുടരാം.",noSpeech:"ഈ ബ്രൗസറിൽ സ്പീച്ച് തിരിച്ചറിയൽ ലഭ്യമല്ല. ടെക്സ്റ്റ് ചാറ്റ് ലഭ്യമാണ്.",noVoice:"ഈ ഭാഷയ്ക്ക് ശബ്ദം ഇൻസ്റ്റാൾ ചെയ്തിട്ടില്ല. ടെക്സ്റ്റ് മറുപടികൾ ലഭ്യമാണ്.",error:"സഹായിയെ ബന്ധപ്പെടാനായില്ല. വീണ്ടും ശ്രമിക്കുക.",you:"നിങ്ങൾ",assistant:"SAHAYA",hint:"പൊതുവായ മാർഗ്ഗനിർദ്ദേശം · തത്സമയ നില ആപ്പിൽ പരിശോധിക്കുക",pause:"സംസാരം താൽക്കാലികമായി നിർത്തുക",resume:"വീണ്ടും ആരംഭിക്കുക"}
  };
  const codes={English:"en-IN",Telugu:"te-IN",Hindi:"hi-IN",Tamil:"ta-IN",Kannada:"kn-IN",Malayalam:"ml-IN"};
  let mounted=false,open=false,messages=[],recognition=null,lastReply="",lastLang="",busy=false,speechRun=0,activeAudio=null,activeObjectUrl=null;
  const $=id=>document.getElementById(id);
  const lang=()=>{try{return window.I18N?.language || localStorage.getItem("sahaya_lang") || "English"}catch{return "English"}};
  const tr=()=>LANG[lang()]||LANG.English;
  const token=()=>{try{return localStorage.getItem("sahaya_token")||""}catch{return ""}};
  function stopAudio(){
    speechRun++;
    try{window.speechSynthesis?.cancel()}catch{}
    if(activeAudio){try{activeAudio.pause();activeAudio.removeAttribute("src");activeAudio.load()}catch{}activeAudio=null}
    if(activeObjectUrl){URL.revokeObjectURL(activeObjectUrl);activeObjectUrl=null}
    if($("svPlay"))$("svPlay").disabled=false;if($("svReplay"))$("svReplay").disabled=false;
    const pause=$("svPause");if(pause)pause.textContent=tr().pause;
  }
  function waitForVoices(){
    const synth=window.speechSynthesis;if(!synth)return Promise.resolve([]);
    let voices=synth.getVoices();if(voices.length)return Promise.resolve(voices);
    return new Promise(resolve=>{
      let settled=false;const finish=()=>{if(settled)return;settled=true;synth.removeEventListener?.("voiceschanged",check);resolve(synth.getVoices())};
      const check=()=>{if(synth.getVoices().length)finish()};
      synth.addEventListener?.("voiceschanged",check);synth.onvoiceschanged=check;
      setTimeout(finish,1800);
    });
  }
  function exactLocalVoice(voices,code){
    const target=code.toLowerCase(),base=target.split("-")[0];
    return voices.find(v=>(v.lang||"").toLowerCase()===target)
      || voices.find(v=>(v.lang||"").toLowerCase().replaceAll("_","-").startsWith(target+"-"))
      || voices.find(v=>(v.lang||"").toLowerCase().replaceAll("_","-").split("-")[0]===base);
  }
  function stopMic(){if(recognition){try{recognition.stop()}catch{} recognition=null} $("svMic")?.classList.remove("recording")}
  function mount(){
    if(mounted||!$("appView")||$("appView").classList.contains("hidden"))return;
    mounted=true;
    const root=document.createElement("div");root.id="sahayaVoiceRoot";
    root.innerHTML=`<button id="svFab" class="sv-fab" type="button" aria-label="Open SAHAYA Voice Companion" aria-expanded="false"><span aria-hidden="true">🎙</span><span class="sv-fab-label">SAHAYA</span></button>
    <section id="svPanel" class="sv-panel" role="dialog" aria-modal="false" aria-labelledby="svTitle" hidden>
      <header class="sv-head"><div><strong id="svTitle"></strong><small id="svSub"></small></div><div class="sv-head-actions"><button id="svClear" type="button"></button><button id="svClose" type="button" aria-label="Close assistant">×</button></div></header>
      <div id="svMessages" class="sv-messages" role="log" aria-live="polite" aria-relevant="additions"></div>
      <div id="svStatus" class="sv-status" role="status" aria-live="polite"></div>
      <form id="svForm" class="sv-form"><button id="svMic" class="sv-mic" type="button" aria-label="Start voice input">🎤</button><textarea id="svInput" rows="1" maxlength="2000"></textarea><button id="svSend" class="sv-send" type="submit"></button></form>
      <footer class="sv-foot"><span id="svHint"></span><button id="svPlay" type="button">▶ Play response</button><button id="svPause" type="button"></button><button id="svStop" type="button"></button><button id="svReplay" type="button"></button></footer>
    </section>`;
    document.body.appendChild(root);
    $("svFab").onclick=()=>toggle(true);$("svClose").onclick=()=>toggle(false);
    $("svClear").onclick=()=>{stopAudio();stopMic();messages=[];lastReply="";render();status("")};
    $("svStop").onclick=()=>{stopAudio();status("")};$("svPause").onclick=togglePause;$("svReplay").onclick=()=>speak(lastReply);$("svPlay").onclick=()=>speak(lastReply);
    $("svMic").onclick=startMic;
    $("svForm").onsubmit=e=>{e.preventDefault();send()};
    document.addEventListener("sahaya:languagechange",()=>{stopAudio();stopMic();status("");renderLabels();render();});
    renderLabels();render();
  }
  function toggle(value){open=value;$("svPanel").hidden=!open;$("svFab").setAttribute("aria-expanded",String(open));if(open){renderLabels();$("svInput").focus()}else{stopAudio();stopMic();status("")}}
  function renderLabels(){const t=tr();$("svTitle").textContent=t.title;$("svSub").textContent=lang()+" · "+(codes[lang()]||"en-IN");$("svPlay").textContent="▶ "+t.replay;$("svClear").textContent=t.clear;$("svInput").placeholder=t.placeholder;$("svInput").setAttribute("aria-label",t.placeholder);$("svSend").textContent=t.send;$("svMic").setAttribute("aria-label",t.mic);$("svStop").textContent=t.stopSpeak;$("svPause").textContent=t.pause;$("svReplay").textContent=t.replay;$("svHint").textContent=t.hint;$("svClose").setAttribute("aria-label",t.close);}
  function status(s,error=false){$("svStatus").textContent=s;$("svStatus").classList.toggle("error",error)}
  function render(){
    const box=$("svMessages");if(!box)return;const t=tr();
    const all=messages.length?messages:[{role:"assistant",content:t.welcome}];
    box.innerHTML=all.map(m=>`<article class="sv-msg ${m.role}"><b>${m.role==="user"?t.you:t.assistant}</b><p></p>${m.role==="assistant"&&m.content!==t.welcome?'<button class="sv-play" type="button" aria-label="'+t.replay+'">▶ '+t.replay+'</button>':""}</article>`).join("");
    [...box.querySelectorAll(".sv-msg")].forEach((el,i)=>{el.querySelector("p").textContent=all[i].content;const b=el.querySelector(".sv-play");if(b)b.onclick=()=>speak(all[i].content)});
    box.scrollTop=box.scrollHeight;
  }
  async function send(){
    const input=$("svInput"),message=input.value.trim();if(!message||busy)return;
    stopAudio();stopMic();input.value="";messages.push({role:"user",content:message});render();busy=true;$("svSend").disabled=true;status(tr().processing);
    try{
      const res=await fetch("/api/voice/chat",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token()},body:JSON.stringify({message,language:lang(),history:messages.slice(-11,-1)})});
      const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.detail||"Request failed");
      lastReply=data.reply||"";messages.push({role:"assistant",content:lastReply});render();status("");speak(lastReply);
    }catch(e){messages.push({role:"assistant",content:tr().error});render();status(tr().error,true)}
    finally{busy=false;$("svSend").disabled=false;$("svInput").focus()}
  }
  function togglePause(){
    if(activeAudio){if(activeAudio.paused){activeAudio.play().catch(()=>status("Audio playback could not resume.",true));$("svPause").textContent=tr().pause}else{activeAudio.pause();$("svPause").textContent=tr().resume}return}
    if(!window.speechSynthesis)return;if(window.speechSynthesis.paused){window.speechSynthesis.resume();$("svPause").textContent=tr().pause}else{window.speechSynthesis.pause();$("svPause").textContent=tr().resume}
  }
  function startMic(){
    if(recognition){stopMic();status("");return}
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){status(tr().noSpeech,true);return}
    stopAudio();stopMic();let rec;
    try{rec=new SR();rec.lang=codes[lang()]||"en-IN";rec.interimResults=true;rec.continuous=false;recognition=rec;
      rec.onstart=()=>{ $("svMic").classList.add("recording");status(tr().listening)};
      rec.onresult=e=>{let text="";for(let i=e.resultIndex;i<e.results.length;i++)text+=e.results[i][0].transcript;$("svInput").value=text};
      rec.onerror=e=>{status(e.error==="not-allowed"?tr().recordDenied:tr().noSpeech,true)};
      rec.onend=()=>{$("svMic").classList.remove("recording");recognition=null;if(!$("svStatus").classList.contains("error"))status("")};
      rec.start();
    }catch(e){recognition=null;status(tr().noSpeech,true)}
  }
  async function speak(text){
    if(!text)return;
    stopAudio();const run=speechRun,selected=lang(),code=codes[selected]||"en-IN";
    status("Preparing "+selected+" speech…");$("svPlay").disabled=true;$("svReplay").disabled=true;
    try{
      // Cloud TTS first: it provides a known, explicitly language-pinned neural voice.
      try{
        const response=await fetch("/api/voice/tts",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token()},body:JSON.stringify({text,language:code})});
        if(response.ok){
          const blob=await response.blob();if(run!==speechRun||selected!==lang())return;
          activeObjectUrl=URL.createObjectURL(blob);activeAudio=new Audio(activeObjectUrl);activeAudio.onended=()=>{if(run===speechRun){status("");if(activeObjectUrl){URL.revokeObjectURL(activeObjectUrl);activeObjectUrl=null}activeAudio=null}};
          activeAudio.onerror=()=>{if(run===speechRun)status("Audio playback failed. Please try replay.",true)};
          await activeAudio.play();status("Speaking in "+selected+" ("+code+")");$("svPlay").disabled=false;$("svReplay").disabled=false;return;
        }
        if(response.status!==503&&response.status!==502)throw new Error("Speech service rejected the request");
      }catch(err){if(err.name==="AbortError")return;/* exact-locale browser fallback below */}
      if(run!==speechRun||selected!==lang())return;
      if(!window.speechSynthesis||typeof SpeechSynthesisUtterance==="undefined"){status("No configured cloud voice or browser speech engine is available for "+selected+". Text response is still available.",true);return}
      const voices=await waitForVoices();if(run!==speechRun||selected!==lang())return;
      const voice=exactLocalVoice(voices,code);
      if(!voice){status("No "+selected+" voice ("+code+") is available. Configure Azure Speech or install a matching browser voice. Text response is still available.",true);return}
      const utter=new SpeechSynthesisUtterance(text);utter.voice=voice;utter.lang=voice.lang||code;utter.rate=0.9;
      utter.onstart=()=>{if(run===speechRun)status("Speaking in "+selected+" ("+code+")")};
      utter.onend=()=>{if(run===speechRun)status("")};
      utter.onerror=()=>{if(run===speechRun)status("Browser speech playback failed for "+selected+". Text response is still available.",true)};
      window.speechSynthesis.speak(utter);
    }catch(e){if(run===speechRun)status("Could not generate or play speech for "+selected+". Text response is still available.",true)}
    finally{if(run===speechRun){$("svPlay").disabled=false;$("svReplay").disabled=false}}
  }
  window.SAHAYAVoice={mount,close:()=>toggle(false)};
})();
