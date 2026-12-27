#version 330
in vec2 uv;
out vec4 frag;
uniform float clock,spell,lens;
uniform sampler2D grain,plate;
uniform vec3 eye;
uniform mat3 axes;
uniform vec4 loc;
uniform int shot;
float g(float x){return exp(-x*x);}
float sat(float a){return clamp(a,0.,1.);}
float no(vec2 p){return texture(grain,p/256.).r;}
float mist(vec2 p){return .5*no(p)+.24*no(2.15*p)+.17*no(4.25*p)+.09*no(9.74*p);}
vec2 raster(vec3 a){
    vec3 p=axes*(a-eye);
    return .5+vec2(.5625,-1.)*lens*p.xy/p.z;
}
float lane(float z){return 14.*(sin(z*.04-.69)+sin(.69))-.192*z;}
vec3 arctic(vec3 ray){
    vec2 sky=vec2(.5+(uv.x-.5)*.95,clamp(.61-ray.y*1.03,.001,1.));
    vec3 base=texture(plate,sky).rgb;
    if(ray.y>-.011)return base;
    float d=-eye.y/ray.y;
    vec3 pos=eye+d*ray;
    vec2 p=pos.xz;
    float z=p.y;
    float x=p.x-lane(z);
    float v=mist(p*.39);
    float b=mist(p*2.83);
    float a=abs(x)+1.72*(v-.5)+.54*(b-.5)-5.42;
    vec3 frost=vec3(.847,.91,.987)+.143*(v-.5)+.096*(b-.41);
    vec2 s=vec2(p.x+.16*p.y,p.y);
    float l=mist(p*.06);
    vec2 tex=abs(fract(s/vec2(123.,64.))-.5)*2.;
    frost=mix(frost,texture(plate,vec2(tex.x,.676+tex.y*.322)).rgb,.37);
    frost+=vec3(.044,.032,.024)*l;
    float drift=sin(clock*.85+z*2.)*.046;
    vec2 q=vec2(p.x,z*2.87)+vec2(-clock*.52,clock*1.15);
    float sea=mist(q*1.48+mist(q*.8));
    float crest=no(q*6.+drift);
    vec3 water=mix(vec3(.06,.175,.265),vec3(.271,.493,.64),sea);
    water+=vec3(.261,.264,.29)*smoothstep(.51,.807,sea+.165*crest);
    water+=vec3(.122,.183,.211)*g((sea+crest*.127-.675)/.03);
    vec2 ds=p-loc.xy;
    ds=mat2(cos(loc.z),-sin(loc.z),sin(loc.z),cos(loc.z))*ds;
    float wake=abs(ds.x)-.18-.149*(ds.y+5.);
    float foam=g(wake/(.48+abs(ds.y)*.043))*(1.-smoothstep(2.,22.,ds.y))*smoothstep(-6.8,-3.9,ds.y);
    water*=1.-.72*g(ds.x/1.74)*g(ds.y/6.13);
    water=mix(water,vec3(.796,.918,.963),sat(foam*(2.*b+.3)+.4*g((a+.67)/.6)*b));
    vec3 c=mix(water,frost,smoothstep(-.14,.13,a));
    c*=1.-.28*g((a-.29)/.3);
    c+=vec3(.09,.127,.143)*g((a-.734)/.45)*v;
    for(float k=-1.;k<1.1;k+=2.){
        vec2 r=p-vec2(k*12.8,0.);
        c*=1.-.48*g(length(r)/6.4)-.17*g((r.x-.426*r.y)/4.9)*g((r.y-8.)/12.);
    }
    float fog=smoothstep(66.,249.,d);
    return mix(c,base,fog);
}
void main(){
    vec3 ray=transpose(axes)*vec3((uv-.5)*vec2(1.777778,-1.)/lens,1.);
    vec3 c=vec3(0.);
    if(shot==2){
        vec2 mid=raster(vec3(0));
        float zoom=clamp(pow(13.72/eye.z,.68),1.,2.42);
        vec2 q=vec2(.5,.806)+(uv-mid)/zoom;
        q.x+=eye.x*.008;
        float br=1.;
        vec2 ground=vec2(100.);
        if(ray.y<-.001){
            ground=(eye-ray*(eye.y/ray.y)).xz;
            if(ground.y> -6.2){
                float f=g(ground.x/1.69)*g(ground.y/.985);
                br-=.85*smoothstep(.28,.61,f);
                br-=.53*g(length((ground-loc.xy)*vec2(1.4,1.14))/.72);
                br-=.59*g(length((ground-loc.zw)*vec2(1.2,1.01))/.47);
                br-=.27*g(length((ground-loc.zw)*vec2(1.1,.48)-vec2(.1,.27))/.41);
                br=max(.068,br);
            }
        }
        if(q.y>.941)q.y=.941+.058*(1.-exp(-17.*(q.y-.941)));
        q.y=abs(q.y);
        c=texture(plate,q).rgb*vec3(.87,.885,1.08);
        c+=vec3(.009,.036,.082)*g((q.x-.5)*3.4)*(1.-c.r);
        c+=vec3(.19,.084,.029)*mist(q*6.+vec2(.15*clock,-clock*.05))*g((q.x-.484)*6.);
        c*=.986+.018*sin(clock*3.)+.009*sin(15.38*clock);
        vec2 glow=uv-raster(vec3(.0,2.31,0));
        c+=vec3(.375,.012,.017)*spell*g(length(glow*vec2(1.5,.77))*2.44);
        c*=br;
    }else if(shot==3){
        c=arctic(ray);
    }
    frag=vec4(c,1.);
}
