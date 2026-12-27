#version 330
uniform sampler2D portrait;
uniform vec4 mouth,lids;
uniform float clock;
in vec2 st;
in vec3 world;
in vec3 original;
flat in int part;
out vec4 frag;
float sq(float x){return x*x;}
float g(float x,float a){return exp(-sq(x/a));}
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){return fract(sin(dot(p,vec2(44.17,93.49)))*759.0724);}
void main(){
    vec2 tc=st/vec2(1131.,1391.);
    vec4 surface=texture(portrait,tc);
    vec3 skin=surface.rgb;
    float red=skin.r;
    float x=abs(st.x-561.);
    float y=st.y;
    float R=x/372.;
    float vent=lids.w;
    vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
    if(normal.z<0.) normal=-normal;
    vec3 rim=vec3(.19,.36,.84);
    vec3 heat=vec3(1.,.163,.026);
    float fres=pow(sat(1.-normal.z),1.53);
    float side=sign(st.x-561.);
    float key=sat(dot(normal,normalize(vec3(-.33,-.68,1.))));
    if(part<3){
        if(surface.a<.56) discard;
        skin*=.81+.255*key;
        // Light glances across the surface as the head turns.
        vec3 halfVec=normalize(vec3(.35*sin(.47*clock),-.41,.95));
        skin+=vec3(.26,.115,.087)*pow(sat(dot(normal,halfVec)),36.)*red*(.6+red);
        skin+=rim*fres*.34*smoothstep(.08,.35,red);
        if(part==0){
            float edge=410.+14.*exp(-sq((st.x-561.)/156.))-st.y;
            float wrap=sat(1.-lids.x);
            skin+=vec3(.23,.021,.011)*wrap*g(edge-19.,18.)*g(x-207.,145.);
            skin*=1.-.65*g(edge,5.)*g(x-210.,200.);
        }
        if(part==1){
            // Black socket is recessed behind a moving upper lid. Two
            // emissive spheres hold the viewer's gaze, including on head turns.
            vec2 c=vec2(208.+side*2.*sin(clock*.8),427.+17.*lids.z+1.1*cos(clock*.71));
            vec2 q=(vec2(x,original.y)-c)/vec2(78.,68.);
            float dist=length(q);
            float socket=(1.-smoothstep(80.,145.,abs(x-208.)))*(1.-smoothstep(489.,527.,original.y));
            socket=max(socket,(1.-smoothstep(98.,177.,abs(x-208.)))*(1.-smoothstep(459.,508.,original.y)));
            vec3 sphere=vec3(.014,.0006,.005);
            float pulse=.88+.11*vent+.025*cos(3.*clock);
            sphere+=heat*vec3(.70,.33,.22)*(1.-smoothstep(.86,1.094,dist));
            sphere+=vec3(1.14,.865,.054)*(1.-smoothstep(.54,.77,dist))*pulse;
            sphere+=vec3(.51,.31,.155)*g(dist,.47);
            sphere+=heat*(g(dist,1.03)*.68+g(dist,1.72)*.29);
            sphere+=vec3(.44,.43,.26)*g(length(q-vec2(-.38,-.28)),.074);
            sphere+=.021*hash(floor(2.*st))*g(dist,.88);
            skin=mix(skin,sphere,socket);
            skin+=heat*(.07+.09*vent)*g(dist,1.69)*lids.x;
        }
        if(part==1 || part==2){
            float inner=part==1 ? 807.+71.*min(1.,pow(R,1.86))-st.y : st.y-1000.+122.*min(1.,pow(R,2.25));
            skin*=1.-.69*g(inner,5.);
            skin+=heat*.12*g(inner-19.,10.)*red*vent;
        }
    }else if(part<5){
        if(red<.048||surface.a<.5||R>.817) discard;
        // Gum behind each row, contact shadows, and an internal ember glow.
        float shine=pow(max(0.,red),1.35);
        skin=skin*vec3(1.21,.99,.77)+heat*(.25+.64*vent)*shine;
        skin+=vec3(.365,.08,.023)*red*g(y-898.,63.);
        skin*=(.72+.28*g(x,210.))*(1.-smoothstep(.66,.82,R));
    }else{
        if(R>1.) discard;
        float tongue=g(x,163.)*g(y-978.,50.);
        float energy=g(x,202.)*g(y-904.,57.);
        skin=vec3(.033,.002,.007)+tongue*vec3(.21,.002,.012)+energy*heat*(.09+.17*vent);
        skin+=heat*.041*g(y-957.-sq(x*.019),5.)*g(x,154.);
    }
    float depth=clamp((world.z+318.)/668.,.028,.994);
    frag=vec4(skin,depth);
}
