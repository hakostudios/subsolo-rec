// Seis vozes sintetizadas no navegador. O relógio de áudio agenda cada ataque.
function createMix(values) {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) throw Error("Áudio indisponível");
  const ctx = new AudioEngine();
  const main = ctx.createGain();
  main.gain.value=.54;
  const limiter=ctx.createDynamicsCompressor();
  const spectrum=ctx.createAnalyser();
  spectrum.fftSize=1024;spectrum.smoothingTimeConstant=.67;
  const bins=new Uint8Array(spectrum.frequencyBinCount);
  const masterSamples=new Float32Array(spectrum.fftSize);
  main.connect(spectrum).connect(limiter).connect(ctx.destination);
  const meters=[];
  const channels=values.map(value=>{
    const gain=ctx.createGain(),meter=ctx.createAnalyser();
    gain.gain.value=value/100;meter.fftSize=256;gain.connect(meter).connect(main);
    meters.push({meter,samples:new Float32Array(meter.fftSize)});return gain;
  });
  const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
  const steps=[
    [0,6,10],[4,12],[0,3,8,11],[2,6,10,14],[12],[0,8]
  ];
  function note(ch,t,hz,end,length,kind,volume) {
    const osc=ctx.createOscillator(),env=ctx.createGain();
    osc.type=kind;osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+length*.85);
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(volume,t+.008);
    env.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(env).connect(channels[ch]);osc.start(t);osc.stop(t+length+.01);
    osc.onended=()=>{osc.disconnect();env.disconnect();};
  }
  function hiss(ch,t,hz,length,volume) {
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
    src.buffer=noise;filter.type="highpass";filter.frequency.value=hz;
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(volume,t+.004);env.gain.exponentialRampToValueAtTime(.0001,t+length);
    src.connect(filter).connect(env).connect(channels[ch]);src.start(t,.12);src.stop(t+length+.01);
    src.onended=()=>{src.disconnect();filter.disconnect();env.disconnect();};
  }
  let timer,step=0,next=0;
  function schedule(){
    while(next<ctx.currentTime+.12){
      const t=next;
      if(steps[0].includes(step))note(0,t,116,43,.27,"sine",.72);
      if(steps[1].includes(step))note(1,t,360,170,.09,"triangle",.28);
      if(steps[2].includes(step)){const hz=step<8?55:65.41;note(2,t,hz,hz,.24,"triangle",.28);}
      if(steps[3].includes(step))hiss(3,t,6900,.055,.30);
      if(steps[4].includes(step))hiss(4,t,1550,.13,.32);
      if(steps[5].includes(step)){const base=step?196:164.81;[1,1.2,1.5].forEach(r=>note(5,t,base*r,base*r,.6,"sine",.09));}
      step=(step+1)%16;next+=60/86/4;
    }
  }
  return {
    async start(){await ctx.resume();if(timer)return;step=0;next=ctx.currentTime+.04;schedule();timer=setInterval(schedule,30);},
    stop(){clearInterval(timer);timer=null;return ctx.suspend();},
    masterDb(){
      spectrum.getFloatTimeDomainData(masterSamples);
      let sum=0;
      for(const sample of masterSamples)sum+=sample*sample;
      return 10*Math.log10(Math.max(1e-10,sum/masterSamples.length));
    },
    frequencies(){spectrum.getByteFrequencyData(bins);return bins;},
    readLevel(index){
      const {meter,samples}=meters[index];meter.getFloatTimeDomainData(samples);
      let peak=0;for(const v of samples) peak=Math.max(peak,Math.abs(v));
      return Math.min(1,Math.sqrt(peak)*1.6);
    },
    level(index,value){channels[index].gain.setTargetAtTime(value/100,ctx.currentTime,.02);}
  };
}
