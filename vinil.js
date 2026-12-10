import {Scene, OrthographicCamera, PlaneGeometry, Mesh, WebGLRenderer, ShaderMaterial, Vector2} from "./vendor/three.module.min.js";

export function makeVinyl(canvas) {
  if (!window.WebGLRenderingContext) return null;
  let renderer;
  try { renderer = new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"}); }
  catch { return null; }
  renderer.setClearColor(0,0);
  const scene = new Scene();
  const camera = new OrthographicCamera(-1,1,1,-1,.1,4);
  camera.position.z = 1;
  const uniforms = { spin:{value:0}, light:{value:new Vector2(.3,.2)}, size:{value:400} };
  const material = new ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,uniforms,
    vertexShader:`varying vec2 point;
      void main(){point=uv*2.-1.;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`precision highp float;
      varying vec2 point; uniform float spin; uniform vec2 light; uniform float size;
      void main(){
        float radius=length(point);
        if(radius>1.) discard;
        float angle=atan(point.y,point.x);
        float groove=radius+.00095*sin(angle*3.+spin*2.)+.00045*sin(angle*7.-spin);
        float shine=pow(abs(cos(angle-.96-light.x*.42+light.y*.16)),7.);
        float fine=.5+.5*sin(groove*min(size*1.35,665.));
        float tracks=smoothstep(.02,.08,fract(radius*6.2))*smoothstep(.01,.12,1.-fract(radius*6.2));
        float polish=.5+.5*sin(angle*2.+spin);
        float secondary=pow(abs(cos(angle+.65-light.x*.27)),18.);
        float wear=.5+.5*sin(74.*angle+groove*65.+spin*1.8);
        float reflectance=.024+shine*(.16+.39*fine)*(.68+.32*polish)+secondary*(.04+.10*fine)+fine*.052*tracks+wear*.012;
        vec3 col=vec3(.98,.91,.77)*reflectance;
        float edge=smoothstep(.977,.992,radius)*(1.-smoothstep(.994,1.,radius));
        col+=vec3(.86,.6,.26)*edge*(.36+.55*shine);
        float rimLight=pow(max(0.,cos(angle-.5-light.x*.3)),8.);
        col+=vec3(.25,.19,.095)*rimLight*smoothstep(.54,.98,radius)*(.45+.55*fine);
        col+=vec3(.35,.29,.21)*exp(-abs(radius-.941)*480.)*(.28+shine);
        float alpha=(.70+.16*shine)*(1.-smoothstep(.994,1.,radius));
        gl_FragColor=vec4(col,alpha);
      }`
  });
  const mesh = new Mesh(new PlaneGeometry(2,2),material);
  scene.add(mesh);
  const resize = () => {
    const n = Math.max(1,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.6)));
    renderer.setSize(n,n,false);uniforms.size.value=n;renderer.render(scene,camera);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  canvas.parentElement.classList.add("gpu");
  canvas.addEventListener("webglcontextlost",()=>canvas.parentElement.classList.remove("gpu"));
  canvas.addEventListener("webglcontextrestored",()=>{resize();canvas.parentElement.classList.add("gpu");});
  return (time,x,y) => {
    uniforms.spin.value=time*.41;uniforms.light.value.set(x,y);renderer.render(scene,camera);
  };
}
