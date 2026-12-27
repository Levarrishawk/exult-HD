// Origin at the top left. The movie writer consumes the framebuffer in row order.
in vec2 uv;
out vec4 pixel;
uniform sampler2D grove, study, circle, citadel, oak, hand, randoms, letters, wordmark;
uniform int scene;
uniform float now;
uniform vec4 levels,wing;
const float PI=3.14159265;
const float TAU=6.28318531;
const vec2 ar=vec2(1.77777778,1.);
const vec2 texel=vec2(1./1920.,1./1080.);
const vec3 amber=vec3(1.,.615,.277);
const vec3 ice=vec3(.25,.69,1.);
const vec3 ruby=vec3(1.,.135,.032);
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float s(float a,float b,float x){float k=sat((x-a)/(b-a));return k*k*(3.-2.*k);}
float ease(float a,float b){return s(a,b,now);}
mat2 rot(float a){float c=cos(a),r=sin(a);return mat2(c,r,-r,c);}
float g(float d,float w){return exp2(-sq(d/w));}
float hash(vec2 p){
    vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
}
float noise(vec2 p){
    vec2 f=fract(p);
    return textureLod(randoms,(floor(p)+.5+f*f*(3.-2.*f))/512.,0.).r;
}
float fb(vec2 p){
    float a=.5,h=0.;
    for(int i=0;i<6;++i){
        h+=noise(p)*a;
        p=mat2(1.69,1.21,-1.21,1.69)*p+vec2(6.,43.);
        a*=.51;
    }
    return h;
}
vec3 stars(vec2 p,float scale,float depth,float seed,float speed){
    vec2 q=(p+vec2(seed*2.52,seed)+vec2(.004*now,speed*now))*scale;
    vec2 id=floor(q);
    vec4 h=textureLod(randoms,(id+.5)/512.,0.);
    vec2 d=fract(q)-(.18+.64*h.xy)-.09*sin(now*vec2(.55,.73)+h.zw*17.);
    float radius=(.007+.037*pow(h.w,6.))*depth;
    float f=length(d);
    float amp=s(.55,.99,h.z)*(.58+.42*sin(2.*now*h.z+h.w*17.));
    return mix(vec3(.52,.70,1.),vec3(1.,.77,.39),h.y)*amp*(g(f,radius)+.14*g(f,radius*3.5));
}
float line(vec2 p,vec2 a,vec2 b){
    vec2 d=b-a;
    return length(p-a-d*sat(dot(p-a,d)/dot(d,d)));
}
// Fine metal inlay with a central four-point star and hairline tapered rules.
float inlay(vec2 q,float width,float size){
    q=abs(q);
    float star=1.-s(.88,1.04,sqrt(q.x/size)+sqrt(q.y/size));
    float d=abs(q.x+q.y-size*.58);
    float filigree=g(d,.00081)+.55*g(q.x-size*.92,.0013)*g(q.y,.0016);
    float rule=g(q.y,.00083)*s(size*1.18,size*1.54,q.x)*s(width,.68*width,q.x);
    return star+filigree+rule;
}
vec3 gild(vec3 col,vec2 p,float y,float light,bool first){
    float alpha=texture(letters,p).r;
    float sh=texture(letters,p-texel*vec2(1.5,3.6)).r;
    float border=0.;
    for(int k=0;k<8;k++){
        vec2 off=vec2(cos(PI*.25*k),sin(PI*.25*k));
        border+=texture(letters,p+off*texel*2.).r*.125;
        sh+=.22*texture(letters,p+texel*(7.*off-vec2(1.,6.))).r;
    }
    float bevel=texture(letters,p+texel*vec2(1.3,1.8)).r-texture(letters,p-texel*vec2(1.3,1.8)).r;
    float spec=g(p.x+.23*p.y-light,.073);
    float height=p.y-y;
    vec3 gold=mix(vec3(.99,.847,.532),vec3(.74,.418,.141),s(-.084,.012,height));
    gold+=vec3(.30,.295,.265)*g(height+.061,.012);
    gold+=vec3(.32,.34,.28)*g(height+.002,.018);
    gold+=.32*spec+.29*bevel+.056*(noise(p*vec2(670.,1230.))-.45);
    if(height>.047) gold=vec3(1.,.854,.565)+.27*spec+.16*bevel;
    col*=1.-.8*sat(sh);
    col=mix(col,vec3(.36,.163,.042),s(.015,.32,border));
    col=mix(col,gold,alpha);
    vec2 r=(p-vec2(.5,first?.548:y+.049))*ar;
    float m=inlay(r,first?.166:.372,first?.010:.016);
    col+=m*(amber+.22*spec)*.87;
    return col;
}
vec3 caption(vec3 col){
    if(levels.y<=0.) return col;
    vec2 q=uv;
    float fog=s(.707,.89,q.y)*.62;
#ifdef BRITANNIA
    // Keep the lower half clear as the Orb comes into view during the tilt.
    if(scene==3 && now>=T_tilt){
        q.y+=.727;
        fog=s(.28,.133,uv.y)*.71;
    }
#endif
    float a=texture(letters,q).r;
    float f=texture(letters,q-texel*vec2(1.2,2.)).r;
    col*=1.-levels.y*sat(fog+f*.75);
    return mix(col,vec3(1.,.916,.746),levels.y*a);
}
vec3 snow(vec2 p,float t){
    float r=hash(floor(p*vec2(780.,440.))+floor(t*60.)*21.61);
    float scan=hash(vec2(floor(p.y*316.),floor(t*48.)));
    float band=g(fract(p.y*.8-t*3.4)-.48,.038);
    return vec3(.86,.936,1.)*(.015+.59*r*r+.13*scan+.22*band)*(.93+.07*cos(p.y*2900.));
}
vec3 pinpoint(vec2 p){
    float d=length(p);
    return vec3(.74,.83,1.)*(1.6*g(d,.004)+.32*g(d,.016)+.072*g(d,.061)+.215*g(p.y,.001)*g(p.x,.076));
}
