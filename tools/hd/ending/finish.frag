#version 330
uniform float t,opacity;
uniform int style;
uniform vec2 aim;
uniform vec3 cam;
uniform sampler2D scene,letters,randmap;
in vec2 uv;
out vec4 color;
float sat(float a){return clamp(a,0.,1.);}
float g(float v){return exp(-v*v);}
float grain(vec2 a){return texture(randmap,a/256.).r;}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 gold=vec3(1.,.73,.34);
vec3 blue=vec3(.34,.62,1.);
const vec2 res=vec2(1920,1080);
float stroke(vec2 p,vec2 a,vec2 b,float r){
    vec2 n=b-a;
    return g(length(p-a-sat(dot(p-a,n)/dot(n,n))*n)/r);
}
float knot(vec2 p){
    vec2 q=abs(p);
    float k=stroke(q,vec2(.0,15.),vec2(25.,.0),1.2)+stroke(q,vec2(.0,8.),vec2(12.,.0),.93);
    k+=stroke(q,vec2(19.,.0),vec2(175.,.0),.95)*g(q.x/129.);
    k+=stroke(q,vec2(33.,.0),vec2(41.,4.),1.1)+stroke(q,vec2(52.,.0),vec2(41.,4.),1.1);
    k+=g(length(q-vec2(66.,0.))/3.);
    return k;
}
float dust(float layer,vec2 ray){
    float z=cam.z-226.-layer*126.;
    if(z<69.)return 0.;
    vec2 a=cam.xy+ray*z;
    float size=59.+layer*13.;
    vec2 p=(a+vec2(t*(1.5+layer*.72),t*(4.+layer*1.7)))/size;
    vec2 id=floor(p)+layer*109.;
    float s=hash(id);
    vec2 pt=fract(p)-.5+.31*vec2(sin(s*720.+.6*t),cos(s*225.+t*.42));
    float rad=(.002+.003*s+layer*.0009)*max(1.,295./z);
    return (.51+.48*sin(t*1.67+s*107.))*(g(length(pt)/rad)+.16*g(length(pt)/(rad*3.)))*s*s;
}
void main(){
    vec2 p=(uv-.5)*res;
    vec3 c=vec3(0.);
    float gate=(1.-smoothstep(35.36,36.4,t))*smoothstep(.08,1.66,t);
    float hall=smoothstep(45.4,46.46,t)*(1.-smoothstep(75.15,76.4,t));
    if(gate+hall>0.){
        c=texture(scene,uv).rgb;
        vec3 bloom=vec3(0.);
        for(int i=0;i<12;i++){
            float h=float(i)*2.4;
            vec2 q=vec2(cos(h),sin(h))*(2.+float(i)*2.3);
            bloom+=max(vec3(0.),texture(scene,uv+q/res).rgb-.55);
        }
        c+=bloom*.048;
        c=(c-.016)*vec3(1.07,1.048,1.044);
        vec2 ray=p*(941./1080./1100.)+aim;
        float d=dust(0.,ray)+dust(1.,ray)+dust(2.,ray)+dust(3.,ray);
        c+=mix(gold,vec3(.69,.84,1.),g(p.x/530.))*d*(.47+.45*hall);
        c*=1.-.46*pow(length(p/vec2(1130.,837.)),2.2);
        c*=gate+hall;
    }
    if(style==0&&opacity>0.){
        c*=1.-opacity*(.67*smoothstep(268.,485.,p.y));
    }
    if(opacity>0.){
        vec3 ink=vec3(1.,.921,.771);
        if(style!=0){
            float last=style==3?smoothstep(3.,68.,p.y):0.;
            float h=style==2?347.:(style==3?282.:114.);
            vec2 mark=vec2(p.x,abs(p.y)-h);
            vec3 tone=mix(gold,blue,style==3?1.:.0);
            float line=knot(mark);
            float shine=g((p.x-194.*sin(t*.87))/49.);
            c+=tone*(line*(.68+.4*shine)+g(length(mark/vec2(182.,27.)))*.08)*opacity;
            float ripple=grain(uv*vec2(4.,9.)+t*.19);
            c+=tone*opacity*.044*(.52+.53*ripple)*g(length(p/vec2(824,472)));
            float patina=grain(p*.4)*.046;
            ink=mix(vec3(.98,.877,.696),vec3(.50,.773,1.),last)+patina;
            if(style==1||last>.1) {
                float a=fract((p.y+32.)/137.);
                ink*=.86+.17*g((a-.49)/.22)+.10*shine;
            }
        }
        float mask=texture(letters,uv).r;
        float drop=texture(letters,uv-vec2(1.,2.)/res).r;
        float light=texture(letters,uv+vec2(0.,1.2)/res).r;
        c*=1.-.89*drop*opacity;
        c=mix(c,ink+vec3(.125*(light-drop)),mask*opacity);
    }
    c+=.009*(grain(gl_FragCoord.xy+floor(t*60.)*vec2(71.,113.))-.5)*sat((gate+hall)*2.);
    color=vec4(c,1.);
}
