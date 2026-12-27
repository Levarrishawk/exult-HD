#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D picture,mask,skin,grain,plate;
uniform float clock,opacity,size,spell;
uniform vec2 source,summit;
uniform int shot,kind;
const vec2 ratio=vec2(1.77777778,1.);
const vec2 res=vec2(1920.,1080.);
const vec3 ice=vec3(.174,.588,1.);
const vec3 gold=vec3(1.,.73,.32);
const vec3 ember=vec3(1.,.047,.006);
float g(float a){return exp(-a*a);}
float sat(float a){return clamp(a,0.,1.);}
float no(vec2 p){return texture(grain,p/256.).r;}
float fbm(vec2 p){return .52*no(p)+.244*no(p*2.25)+.134*no(p*4.78)+.069*no(p*10.4)+.033*no(p*20.14);}
float beat(float a,float d){return g((clock-a)/d);}
float h(vec2 v){vec3 p=fract(v.xyx*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float specks(vec2 p,float z,float speed,float scale){
    vec2 a=p*scale+vec2((speed<0.?.59:.23)*clock*z,clock*speed*z);
    vec2 id=floor(a);
    float k=h(id+z*42.);
    vec2 point=fract(a)-.5+.36*vec2(sin(.97*clock+18.*k),cos(.49*clock+38.*k));
    float w=(.007+.013*k)*z;
    float phase=.6+.4*cos(57.*k+2.9*clock);
    return (g(length(point)/w)+.189*g(length(point)/(w*2.5)))*k*phase;
}
float m(vec2 shift){return texture(mask,uv-shift/res).r;}
vec3 lettering(){
    vec2 q=uv*res;
    float polished=m(vec2(0));
    float bevel=m(vec2(.73,2.2))-m(vec2(-1.1,-2.3));
    vec3 c=vec3(0);
    if(shot==0){
        vec2 a=vec2(q.x+.33*q.y,q.y)/129.;
        float pat=fbm(a*1.94);
        float mineral=fbm(a*2.42+pat*4.62+.39*fbm(a*13.9));
        float vein=g((mineral-.49)*17.);
        float gloss=g(length((uv-vec2(.46,.43))*ratio)*1.42);
        float quartz=no(q*.393);
        c=mix(vec3(.081,.049,.037),vec3(.54,.359,.231),sat(mineral*.72+pat*.63-.135));
        c+=vec3(.224,.193,.174)*vein*(.16+.84*pat)+quartz*.036;
        c*=.41+.78*gloss;
        c+=vec3(.124,.091,.053)*g(length((uv-vec2(.42,.37))*ratio)*2.97);
        float block=smoothstep(623.,639.,q.y)*smoothstep(591.,647.,q.x);
        float shade=0.;
        for(int j=1;j<=19;j++){
            float f=float(j)/19.;
            shade=max(shade,m(mix(vec2(7.,9.),vec2(45.,45.),block)*f)*(.62+.38*f));
        }
        c*=1.-shade*.96;
        float sweep=g((uv.x+.175*uv.y-.26*clock+.078)/.055);
        vec3 foil=gold*(.79+.32*quartz+.25*cos(q.y*.049))+.33*sweep;
        vec3 stone=vec3(.988,.928,.821)*(.92+.212*vein+.175*quartz);
        vec3 ink=mix(foil,stone,block);
        c=mix(c,ink-.331*bevel,polished);
    }
    else{
        float x=abs(q.x-960.);
        float y=q.y-702.;
        float panel=(1.-smoothstep(689.,692.,x))*(1.-smoothstep(80.,82.,abs(y)));
        c=panel*mix(vec3(.032,.13,.193),vec3(.037,.476,.731),sat(.52-y/152.));
        c+=panel*vec3(.23,.44,.59)*g((y+74.)/2.);
        float k=sat((q.y-257.)/255.);
        float lower=smoothstep(586.,623.,q.y);
        float sweep=g((uv.x+uv.y*.25-(clock-79.6)*.315)/.094);
        vec3 metal=mix(vec3(.013,.038,.066),ice,.79*pow(k,4.)+.34*g((k-.39)/.08));
        float bevel2=m(vec2(3.,5.))-m(vec2(-3.,-5.));
        float shaft=max(abs(bevel2),abs(m(vec2(3.,-3.))-m(vec2(-3.,3.))));
        metal+=vec3(.039,.149,.233)+vec3(.24,.6,.87)*shaft+vec3(.25,.35,.44)*g((k-.64)/.03);
        metal+=.37*sweep*vec3(.47,.81,1.);
        c=mix(c,mix(metal,vec3(.934,.974,1.),lower)-.296*bevel,polished);
        c+=ice*.097*(1.-lower)*(m(vec2(-4.,-2.))+m(vec2(4.,2.)));
    }
    return c*opacity;
}
vec3 castle(){
    float t=clock-5.;
    float travel=smoothstep(.0,12.6,t);
    vec2 q=(uv-.5)*(.991-.159*travel)+vec2(.5+.068*travel,.5-.058*travel);
    vec3 raw=texture(plate,q).rgb;
    float sky=smoothstep(.005,.083,raw.r-raw.g)*(1.-smoothstep(.58,.626,q.y));
    float weather=fbm(q*13.+vec2(.187*t,.068*t));
    vec3 clouds=texture(plate,q+vec2(.016*t,.002*t)).rgb;
    vec3 c=mix(raw,clouds,.41*sky*(1.-smoothstep(.12,.69,q.x))*(1.-smoothstep(.21,.38,q.y)));
    float first=beat(5.12,.097)+beat(5.38,.05)+.53*beat(5.68,.18);
    float second=beat(10.439,.106)+beat(10.673,.074)+.6*beat(10.941,.164);
    float dim=.21*beat(13.84,.12)+.15*beat(14.088,.092)+.19*beat(8.18,.23);
    vec3 moon=vec3(.582,.74,1.);
    float l=(first+second+dim);
    float glass=smoothstep(.09,.257,raw.r-raw.b);
    c*=.693+.171*weather;
    c+=moon*l*(.124+smoothstep(.05,.39,raw.b)*.86+weather*sky*.23);
    c+=glass*vec3(.66,.245,.088)*(.74+.13*sin(10.*clock));
    for(int j=0;j<2;j++){
        float x=j==0?.118:.296;
        float spire=x+.024*sin(q.y*17.)+.061*(fbm(vec2(q.y*14.,float(j)*34.))-.5)
               +.019*(no(vec2(q.y*83.,22.))-.5)+.008*(no(vec2(q.y*314.,53.))-.5);
        float dist=abs(q.x-spire);
        float bolt=g(dist/.00084)+.58*g(dist/.0042)+.29*g(dist/.027);
        c+=(.72+.37*moon)*bolt*(j==0?first:second)*(1.-smoothstep(.175,.38,q.y));
    }
    // Fine rain streaks in three depth planes.
    for(float k=1.;k<4.;++k){
        vec2 p=vec2(uv.x+.217*uv.y,uv.y);
        p*=vec2(374.,12.)/k;
        p.y-=t*21.;
        float a=h(floor(p)+9.*k);
        vec2 drop=fract(p)-.5;
        float line=g((drop.x-.289)/.089)*g(drop.y/.18);
        c+=moon*line*step(.92,a)*(.082+.173*l);
    }
    return c;
}
vec3 magic(vec3 c){
    float age=clock-35.01;
    if(age<0.)return c;
    float force=smoothstep(.0,1.86,age)*(1.-smoothstep(57.48,58.77,clock));
    vec2 pos=(uv-source)*ratio/size;
    vec2 at=mix(source,summit,smoothstep(.25,3.28,age))+vec2(.006*sin(clock*2.27),.007*cos(clock*2.04));
    
    float z=1.64+.16*smoothstep(38.,54.,clock);
    vec2 p=(uv-at)*ratio/(size*z);
    float d=length(p*vec2(1.36,1.));
    float smoke=fbm(p*5.4+vec2(.08*clock,clock*1.35));
    float fire=fbm(p*8.3+2.*smoke+vec2(.126*clock,clock*.714));
    vec2 off=(p/ratio)+.5;
    vec4 head=texture(skin,off);
    float dissolve=smoothstep(36.84,38.63,clock)*(1.-smoothstep(56.49,58.55,clock));
    float core=step(.003,head.a)*smoothstep(0.,.23,dissolve+.35*fire-.37);
    float v=-pos.y;
    float height=clamp((source.y-at.y)/size,.32,1.7);
    float stream=smoothstep(-.32,.2,v)*(1.-smoothstep(height-.23,height+.24,v));
    float taper=.063+.52*max(0.,v);
    float beam=stream*g((pos.x+.04*sin(6.*v+clock*3.))/taper);
    vec3 red=vec3(1.,.032,.009);
    float filaments=0.,dust=0.;
    for(int i=0;i<4;i++){
        float k=float(i);
        float angle=v*(5.75+k*.73)-clock*(3.66-.29*k)+1.8*k;
        float coil=sin(angle)*taper*(.54+.139*k)+.056*(fire-.51);
        float r=(pos.x-coil)/(.025+.022*(1.+sin(angle)));
        filaments+=(g(r*.71)+.25*g(r*.148))*stream*(.5+.5*cos(angle))*(.5+.62*fire);
        dust+=specks(pos+vec2(k*.1,0.),.76+.22*k,.62,4.+k)*g(pos.x/.74);
    }
    float halo=g((d-.34)/.258);
    float flame=g((d-.38-(fire-.5)*.46)/.101)*smoothstep(.21,.82,smoke);
    c+=force*red*(.24*halo+flame*.772+beam*.99*fire+.119*dust);
    c+=force*vec3(1.,.21,.032)*(filaments*.72+g(length(pos-vec2(0,.122))/.216)*.43);
    c+=force*vec3(.82,.024,.018)*g(length(pos)/.62)*.31;
    vec3 skull=head.rgb;
    skull*=vec3(1.12,.88,.83)*(.89+.26*fire);
    skull+=red*.08*fire;
    skull+=red*.42*g((d-.411)/.077)*smoke;
    c=mix(c,skull,core*dissolve*.977);
    c+=force*vec3(1.,.217,.046)*(flame*.12+dust*.25)*halo;
    c+=red*force*(.076*g(d/.686)+.06*g(d/.324));
    float rising=smoothstep(.12,2.13,age);
    float up=clamp((v-.18)/1.87,.0,1.);
    float ring=0.,glints=.0;
    for(int i=0;i<4;i++){
        float a=float(i)*1.57;
        float twist=a+.95*clock+up*6.84;
        float r=.121+.83*pow(up,.64);
        float wave=.048*sin(17.*v+.59*clock)+.055*(smoke-.5);
        float band=pos.x-r*sin(twist)-wave;
        float strand=abs(band)/(.016+.032*abs(cos(twist)));
        float facing=.38+.62*max(0.,cos(twist));
        float tail=g((up-fract(.68*clock+.232*float(i)))/.22);
        ring+=(g(strand)+.247*g(strand*.35))*tail*facing;
        glints+=g(strand*2.64)*tail*tail;
    }
    float flameHeight=smoothstep(.17,.48,v)*(1.-smoothstep(1.52,2.06,v));
    c+=vec3(1.,.084,.011)*ring*flameHeight*force*(1.43-.77*dissolve);
    c+=vec3(1.,.54,.22)*glints*flameHeight*force*.56;
    return c;
}
void main(){
    vec2 p=(uv-.5)*ratio;
    vec3 c=vec3(.0);
    if(shot==0||shot==4){
        c=lettering();
    }else{
        float alpha=1.;
        if(shot==1){
            c=castle();
            alpha=smoothstep(5.,5.247,clock)*(1.-smoothstep(16.625,17.625,clock));
        }else if(shot==2){
            c=magic(texture(picture,uv).rgb);
            c+=gold*(specks(p,1.,-.18,13.)+.36*specks(p,1.89,.04,5.))*g(p.x/.54)*.6;
            alpha=smoothstep(17.625,19.425,clock)*(1.-smoothstep(57.605,58.805,clock));
        }else{
            c=texture(picture,uv).rgb;
            c+=vec3(.56,.74,.93)*(.5*specks(p,.84,-1.,27.)+.28*specks(p,1.47,-.79,14.));
            // The ship vanishes in an expanding flash between the pillars.
            float phase=smoothstep(78.08,79.467,clock);
            vec2 q=(uv-source)*ratio;
            float r=length(q);
            if(clock>78.08){
                float ring=g((r-.474*phase)/(.006+phase*.024));
                float core=1.-smoothstep(.063*phase,.28*phase+.004,r);
                c+=vec3(.78,.87,1.)*(.72*ring+core+g(r/(.34*phase+.002))*.88)*smoothstep(.0,.29,phase);
                c+=vec3(.76,.94,1.)*g(q.y/.008)*g(q.x/.61)*phase;
                c=mix(c,vec3(1.),smoothstep(.45,.94,phase));
            }
            alpha=smoothstep(58.805,60.605,clock);
        }
        c*=1.-(shot==3?.12:.42)*smoothstep(.24,1.17,length(p));
        if(kind>=0&&opacity>0.){
            c*=1.-opacity*(shot==3?.74:.71)*smoothstep(.618,.924,uv.y);
            vec3 ink=kind<2?vec3(1.,.879,.618):vec3(1.,.947,.801);
            float drop=m(vec2(2.,2.));
            c*=1.-.939*drop*opacity;
            c=mix(c,ink,opacity*m(vec2(0.)));
        }
        c*=alpha;
        c+=.011*alpha*(no(gl_FragCoord.xy+floor(clock*60.)*vec2(13.,53.))-.5);
    }
    frag=vec4(c,1.);
}
