#version 330
in vec3 point,n,local;
in vec2 st;
flat in int mat;
out vec4 color;
uniform sampler2D grain;
uniform float clock,spell;
uniform vec3 eye;
float noise(vec2 v){return texture(grain,v/256.).r;}
float g(float a){return exp(-a*a);}
float sat(float a){return clamp(a,0.,1.);}
float grid(vec2 v,float w){
    vec2 f=abs(fract(v)-.5);
    vec2 l=smoothstep(vec2(.5-w)-fwidth(v),vec2(.5-w),f);
    return max(l.x,l.y);
}
void main(){
    vec3 v=normalize(eye-point),N=normalize(n);
    if(dot(N,v)<0.)N=-N;
    vec2 q=local.xy+local.zy*vec2(.731,.369);
    float a=noise(q*18.),b=noise(q*71.),d=noise(q*173.);
    vec3 c=vec3(.072,.038,.027);
    float edge=pow(1.-clamp(dot(N,v),.0,1.),2.3);
    if(mat<13){
        float metal=0.,shine=.13;
        vec3 sun=vec3(1.,.78,.49);
        vec3 gold=vec3(.78,.442,.107);
        if(mat==0){
            float wood=noise(q*vec2(2.,83.)+a*.9);
            c=vec3(.311,.142,.074)*(.46+wood*.62+a*.28);
            c*=1.-.45*grid(local.xz*vec2(1.57,4.),.006);
        }else if(mat==1||mat==10){
            c=gold;metal=1.;shine=.83;
            if(mat==10)c*=.62+.38*sin(st.x*270.);
        }else if(mat==2||mat==3||mat==11){
            c=mat==2?vec3(.617,.051,.055):(mat==3?vec3(.415,.037,.03):vec3(.335,.016,.034));
            c*=.85+.18*d+.08*b;
            if(mat==11) c+=gold*.32*g(sin(36.*st.x+3.*cos(st.y*5.))*4.)*g((st.y-.43)*3.);
        }else if(mat==4){
            c=vec3(.364,.336,.313);metal=1.;shine=.76;
        }else if(mat==5)c=vec3(.13,.07,.042);
        else if(mat==6)c=vec3(.41,.254,.112)*(.54+.38*d+.22*sin(local.x*670.+.13*a));
        else if(mat==7){
            c=vec3(.968,.775,.53)*(.83+.16*b);
            float script=grid(local.xz*vec2(11.,21.),.085);
            c*=1.-.56*script*smoothstep(.3,.55,b);
            c+=vec3(.15,.04,.01)*spell;
        }else if(mat==8) c=vec3(.287,.144,.079);
        else if(mat==9)c=vec3(.83,.063,.011);
        vec3 L=normalize(vec3(-.44,1.,-.28));
        float shadow=1.-.9*smoothstep(2.75,6.5,abs(point.x));
        float lam=sat(dot(N,L));
        float spec=pow(sat(dot(N,normalize(v+L))),mix(24.,64.,metal));
        float rim=sat(dot(N,normalize(vec3(.4,.79,-1.))));
        vec3 albedo=c;
        c*=vec3(.186,.179,.24)+sun*(.12+.83*lam)+vec3(.145,.06,.018)*max(0.,-N.y);
        c+=sun*shine*spec+vec3(.31,.42,.62)*edge*(.32+.85*metal);
        c+=gold*(rim*edge*.91+pow(rim,9.)*.23);
        c+=metal*albedo*vec3(1.,.86,.56)*(.31+.62*g((reflect(-v,N).y-.21)*7.));
        c*=shadow*sat(.45+point.y*.66)*(.92+.082*b+.045*d);
        vec3 toLight=vec3(.0,2.125,.067)-point;
        float light=(.14+sat(dot(N,normalize(toLight))))*3./(.58+dot(toLight,toLight));
        c+=vec3(1.,.072,.008)*spell*light*(.31+edge*.53+albedo.r*.39);
        c+=vec3(.38,.22,.039)*spell*g(length(point-vec3(0.,1.31,.05))*2.);
        c*=1.-.45*g(length(point-vec3(.0,.424,.0))*.47);
    }else{
        if(point.y<.02)discard;
        vec3 L=normalize(vec3(-.21,.88,-.49));
        float key=sat(dot(N,L));
        vec3 fog=vec3(.719,.828,.982);
        if(mat==15){
            // Staggered diamond scales along the helical sweep.
            vec2 p=vec2(st.x*12.,st.y*116.);
            vec2 u=vec2(p.y-p.x,p.y+p.x);
            float cut=grid(u,.032);
            vec2 r=fract(u)-.5;
            float bevel=max(abs(r.x),abs(r.y));
            float glint=smoothstep(.31,.486,bevel)*sat(r.x+r.y+.42);
            c=mix(vec3(.061,.121,.246),vec3(.186,.383,.546),key);
            c*=.93+.18*(r.x+r.y)+.14*b;
            c+=vec3(.41,.52,.65)*glint*.57;
            c*=1.-.51*cut;
            c+=pow(sat(dot(normalize(v+L),N)),20.)*vec3(.33,.54,.66);
            c+=edge*vec3(.086,.157,.246);
        }else if(mat==16){
            c=vec3(.115,.144,.196)*(.44+a*.41+b*.24+key*.38);
            c*=1.-.33*grid(vec2(st.x*22.+.5*mod(floor(local.y),2.),local.y),.008);
        }else if(mat==20)c=vec3(.812,.902,1.)*(.867+.091*a+.056*b+.065*key);
        else{
            c=vec3(.136,.082,.057);
            if(mat==13)c*=.65+.19*a+.32*b+.27*sin(local.y*44.);
            if(mat==14)c=vec3(.63,.374,.092);
            if(mat==17){
                c=vec3(.12,.191,.274)*(.81+.232*cos(st.x*5.41)+.186*sin(3.14*st.y));
                c+=vec3(.27,.33,.43)*(.76*grid(st*vec2(11.,1.),.016)+.78*edge);
                float band=length((st-.5)*vec2(1.,.91));
                c+=vec3(.65,.5,.24)*(.63*g((band-.225)*133.)+.47*g((band-.196)*211.));
                c+=vec3(.64,.48,.24)*g((st.x-.5+.15*(st.y-.5)+.052*sin(st.y*17.))*49.)*g((st.y-.5)*6.5);
            }
            if(mat==18)c=vec3(.024,.018,.023);
            if(mat==19)c=vec3(.59,.053,.041);
            c*=.59+.84*key;
            c+=edge*.076;
        }
        if(mat==15||mat==16){
            float snow=smoothstep(.74,.94,N.y+.21*(b-.5)+.34*(a-.5));
            c=mix(c,vec3(.78,.884,1.),snow*.82);
            c*=.71+.28*smoothstep(0.,6.,point.y);
        }
        c=mix(c,fog,.03+.66*smoothstep(18.,167.,length(eye-point)));
    }
    color=vec4(c,1.);
}
