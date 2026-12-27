#version 330
uniform float t;
uniform vec3 cam;
uniform vec2 aim;
uniform sampler2D hall,randmap;
in vec2 uv;
out vec4 color;
float sat(float n){return clamp(n,0.,1.);}
float sq(float x){return x*x;}
float g(float x){return exp(-x*x);}
float noise(vec2 x){return texture(randmap,x/256.).r;}
float fog(vec2 x){return .54*noise(x)+.26*noise(x*2.09)+.13*noise(x*4.1)+.07*noise(x*8.31);}
float flick(float x){return .62*sin(x*13.3)+.28*sin(21.3*x)+.2*sin(46.*x)+.21*sin(4.1*x);}
float pulse(float a,float b){return g((t-a)/b);}
void main(){
    vec2 ray=(uv-.5)*vec2(1672.8889,941.)/1100.+aim;
    // Project the slate floor and masonry separately. Intersect front pillars
    // on nearer planes to give the aisle parallax along the camera path.
    float base=min(cam.z+365.,ray.y>.0001?(193.-cam.y)/ray.y:20000.);
    vec2 p=cam.xy+ray*base;
    float z=base-cam.z;
    vec2 xy=vec2(836,414)+1100.*p/(1100.+z);
    vec2 off=xy-vec2(836,414);
    float front=smoothstep(423.,830.,abs(off.x))*(1.-smoothstep(117.,375.,off.y));
    float nearZ=mix(z,min(z,-240.),front);
    xy=mix(xy,vec2(836,414)+1100.*(cam.xy+ray*(cam.z+nearZ))/(1100.+nearZ),.34);
    vec2 pp=clamp(xy,vec2(.4,.4),vec2(1671.6,940.6));
    if(xy.y<28.) pp.y=max(.41,28.*exp((xy.y-28.)/28.));
    if(xy.x<29.) pp.x=29.*exp((xy.x-29.)/29.);
    if(xy.x>1643.) pp.x=1672.-29.*exp((1643.-xy.x)/29.);
    float s=sign(xy.x-836.);
    float heat=0.,light=0.;
    for(int i=0;i<4;i++){
        vec3 def=i==0?vec3(688,254,1.):(i==1?vec3(454,337,.61):(i==2?vec3(622,382,.39):vec3(408,411,.32)));
        vec2 a=(xy-vec2(836.+s*def.x,def.y))/def.z;
        float fire=flick(t+.7*float(i)+s*.27);
        float l=exp(-dot(a,a)/51000.);
        light+=l*fire;
        heat+=exp(-dot(a,a)/3890.)*(.78+.24*fire);
        float flame=g(a.x/24.)*g(a.y/41.);
        pp.x+=flame*(7.*sin(a.y*.09+12.*t+s)+6.*fire);
        pp.y+=flame*(14.*fire+4.*sin(24.*t+a.x*.25));
    }
    vec3 c=texture(hall,clamp(pp/vec2(1672.,941.),.0001,.9999)).rgb;
    c*=1.+light*.29;
    c+=heat*vec3(.24,.093,.018);
    c*=1.-smoothstep(0.,117.,max(max(-xy.x,xy.x-1672.),max(-xy.y,xy.y-941.)));
    float w=fog(xy*.015+vec2(t*.21,t*.134));
    float shaft=g((off.x+off.y*.31)/176.);
    float open=smoothstep(31.26,31.56,t);
    float dark=smoothstep(46.,74.,t);
    float energy=1.14*pulse(18.,.27)+pulse(19.39,.33)+1.3*pulse(23.1,.39)+.72*pulse(24.4,.28)+pulse(26.65,.32)
                +.82*pulse(29.95,.74)+1.62*pulse(30.74,.33);
    float hit=2.32*pulse(31.36,.16)+.82*pulse(31.61,.57)+.57*pulse(31.86,1.5);
    float glow=(1.-open)*(.68+.14*sin(t*1.8)+.1*flick(t*.42)+.46*energy)
                  +open*(.51-.41*dark)+hit;
    vec3 blue=vec3(.24,.45,.94);
    c*=1.-.29*dark;
    c+=shaft*vec3(.095,.163,.231)*(w-.21)*(1.-dark);
    // Spill around the solid stone and on the gold-inlaid dais.
    vec2 q=cam.xy+cam.z*ray;
    float sd=length(max(abs(q-vec2(0,-22))-vec2(138,215),0.));
    float aura=exp(-sd*.018);
    float floorLight=g((xy.y-606.)/75.)*g(off.x/275.);
    float band=g((xy.y-585.)/41.)*g(off.x/187.);
    c+=blue*(aura*.31+.13*floorLight+.23*band)*glow*mix(.52,1.42,w);
    c+=hit*vec3(.49,.69,.96)*(aura*.61+.17+floorLight*.41+shaft*.24);
    if(z<362.){
        vec2 mirror=cam.xy+ray*cam.z;
        mirror.x+=7.*noise(xy*vec2(.16,1.8));
        float shade=(1.-smoothstep(119.,161.,abs(mirror.x)))*g((mirror.y-193.)/132.);
        c*=1.-shade*.83*(1.-open);
        c+=vec3(.5,.155,.05)*energy*shade*.18;
        float ripple=length(vec2(off.x,4.65*(xy.y-608.)));
        float travelling=g((ripple-40.-260.*fract((t+.09)/4.48))/27.);
        float inlay=smoothstep(.06,.27,c.r-c.b*.7)*floorLight;
        c+=vec3(.73,.38,.07)*inlay*glow*(.78+.32*sin(.05*length(off)+3.*t)+travelling*(1.-open)*1.85);
    }
    if(t>31.3){
        float a=t-31.3;
        float m=fog(vec2(q.x*.021-a*.28,q.y*.031+a*.53));
        float wave=g((q.y-195.+a*16.)/(29.+a*9.))*g(q.x/(180.+a*78.));
        c+=vec3(.48,.55,.69)*wave*m*exp(-a*.22)*smoothstep(0.,.37,a);
        c+=vec3(.14,.21,.31)*shaft*(w-.24)*(1.-dark);
    }
    c+=vec3(.18,.018,.004)*g((t-66.4)/5.7)*w*shaft;
    color=vec4(c,1.);
}
