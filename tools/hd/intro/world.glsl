#ifndef BRITANNIA
// The butterfly consists of four lobes on two hinged wing planes.
// Bank turns the thorax to follow the curve of the flight.
vec3 flutter(vec3 bg,vec2 p){
    if(wing.x<0.) return bg;
    vec2 pos=rot(-wing.w*.97-.45)*((p-wing.xy)*ar);
    vec2 q=pos/.042;
    if(length(q)>1.89) return bg;
    float side=sign(q.x);
    float fold=1.24*wing.z+.14*side*wing.w;
    float spread=cos(fold);
    vec2 v=vec2(abs(q.x)/spread,q.y);
    v.y+=v.x*.25*sin(fold);
    vec2 a=rot(.70)*(v-vec2(.52,-.25));
    vec2 b=rot(-.32)*(v-vec2(.39,.29));
    float d=min(length(a/vec2(.59,.326)),length(b/vec2(.377,.353)));
    float angle=atan(v.y,v.x);
    float margin=d+.024*sin(29.*angle);
    float cover=s(1.055,.945,margin);
    float veins=g(sin(angle*7.+.54*d),.129);
    vec3 paint=mix(vec3(.97,.375,.06),vec3(1.,.846,.382),s(.15,.77,v.x));
    paint*=.81+.20*sin(fold+side*.71);
    paint=mix(paint,vec3(.086,.029,.02),max(veins*.82,s(.71,.805,d)));
    paint+=g(margin-.88,.051)*s(.45,.82,cos(angle*26.))*vec3(.92,.856,.666);
    paint+=vec3(.94,.64,.25)*g(margin-.987,.031);
    float body=s(1.1,.73,length(q/vec2(.072,.4)));
    float antenna=s(.031,.005,line(vec2(abs(q.x),q.y),vec2(.016,-.25),vec2(.21,-.63)));
    vec3 c=mix(bg+.13*g(length(q),.82)*amber,paint,cover);
    return mix(c,vec3(.076,.044,.024),max(body,antenna));
}
vec3 forest(){
    float t=now-T_grove;
    float dolly=ease(T_grove,T_static+1.);
    vec2 p=(uv-.5)*ar;
    vec2 v=(uv-.5)*(.993-.091*dolly)+vec2(.5-.013*dolly,.5+.018*dolly);
    vec3 col=texture(grove,v).rgb;
    float stream=s(.68,.74,v.y)*g(v.x-.808-.08*(v.y-.78),.073);
    float water=noise(v*vec2(140.,480.)-vec2(2.,4.)*t);
    col+=stream*vec3(1.,.8,.5)*s(.23,.84,col.r)*(.58*water-.24);
    float mist=fb(v*vec2(4.,14.)+vec2(t*.065,0.));
    col+=vec3(.24,.43,.51)*g(v.y-.583,.069)*s(.23,.78,mist)*.47;
    float rays=noise(vec2(atan(v.y+.16,1.-v.x)*38.+sin(t*.14),t*.17));
    col+=vec3(.95,.74,.394)*pow(v.x,3.)*(.106*rays+.036*sin(.7*t));
    col*=1.-.35*g(p.y+.22,.24)*g(p.x,.62);
    col+=stars(p,13.,1.,3.,.015)*vec3(1.,.87,.43);
    col+=stars(p,6.,.87,17.,.011)*amber*.7;
    vec2 textUV=(uv-.5)*(1.-.035*dolly)+.5;
    col=gild(col,textUV,.343,.03+.059*t,false);
    return flutter(col,uv);
}
vec3 terminal(vec2 v,vec3 bg,float t){
    // Fit a slightly bowed mask to the CRT glass, including bleed onto its rim.
    vec2 a=(v-vec2(.294,.32))/vec2(.1252,.217);
    vec2 cr=a*(1.+.058*a.yx*a.yx);
    float edge=max(abs(cr.x),abs(cr.y));
    if(edge>1.6) return bg;
    vec3 screen=vec3(.004,.009,.012);
    float illumination=.045;
    if(t<.4){
        screen+=pinpoint(a*vec2(.74,.53))*.87;
    }else if(levels.w==1.){
        screen+=snow(.5*cr+.5,t);
        illumination=.61;
    }else if(levels.w==2.){
        vec2 coords=.5+.5*cr;
        vec3 sceneColor=texture(citadel,coords).rgb;
        float type=texture(wordmark,coords).r;
        screen+=mix(sceneColor*.91,vec3(.96,.82,.52),type)*vec3(.828,1.,1.17);
        illumination=.38;
    }
    float scan=.87+.13*cos(cr.y*PI*172.);
    float flicker=.988+.012*sin(145.*t);
    screen*=flicker*scan;
    screen+=.055*ice*g(cr.y-.85*sin(.83*t),.19)*illumination;
    float mask=s(1.,.971,edge);
    return mix(bg,screen,mask)+ice*illumination*(.16*g(edge-1.,.19)+.085*g(edge-1.,.8));
}
vec3 desk(){
    float t=now-T_desk;
    float zoom=ease(T_desk,T_hit);
    float pan=ease(T_pan,T_pan_end);
    float down=ease(T_tilt,T_orb);
    float push=ease(T_orb,T_stones);
    float height=mix(.272,.985,zoom)-pan*.223-down*.139-push*.115;
    vec2 center=mix(vec2(.294,.32),vec2(.395,.495),zoom);
    center=mix(center,vec2(.694,.397),pan);
    center=mix(center,vec2(.733,.605),down);
    center+=vec2(.004,.018)*push;
    vec2 v=(uv-.5)*vec2(1.77778*841./1870.,1.)*height+center;
    // The hand follows three accelerating taps. The release travels about
    // an elbow pivot, with short impact vibration in the viewfinder.
    float elapsed=now-T_hit;
    float phase=elapsed-.6*clamp(floor((elapsed+.25)/.6),0.,2.);
    float hit=exp(-abs(phase)*18.)*sin(phase*138.);
    v.x+=.005*hit;
    vec3 col=texture(study,v).rgb;
    col=terminal(v,col,t);
    vec2 p=(v-vec2(.739,.649))*vec2(1870./841.,1.);
    float d=length(p);
    float orb=ease(T_pan+.8,T_tilt);
    float pulse=.58+.28*sin(2.9*t)+.14*sin(5.86*t);
    if(d<.4){
        float spin=atan(p.y,p.x)+6.8*sqrt(d)-t*1.22;
        float fire=fb(vec2(cos(spin),sin(spin))*3.+d*35.+vec2(t*.55,0.));
        float glow=s(.133,.071,d)*(sq(fire)*.58+g(d,.03)*.66)*(.55+.79*pulse);
        col+=orb*ruby*(glow+.17*g(d,.18)*pulse);
        col+=orb*vec3(1.,.68,.39)*pulse*(.88*g(d,.009)+g(p.y,.00097)*g(p.x,.063)*.32);
    }
    col+=orb*ruby*g(v.x-.737,.051)*g(v.y-.91,.032)*.27*pulse;
    col+=stars(v*vec2(2.22,1.),13.,.733,6.,.014)*vec3(.73,.50,.236);
    if(elapsed>-.22 && elapsed<1.94){
        float strike=s(-.20,0.,phase)*s(.33,.064,phase);
        float enter=s(-.22,-.04,elapsed)*s(1.91,1.39,elapsed);
        vec2 wrist=vec2(.027+.036*strike,.738-.078*strike);
        vec2 coord=vec2(v.x-wrist.x,v.y-wrist.y)*vec2(1870./841.,1.);
        coord=rot(.26*(1.-strike)+.13*(1.-enter))*coord;
        coord+=vec2(.22,-.44)*(1.-enter);
        vec2 u=coord/vec2(.516,.774)+vec2(.5,.535);
        if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){
            vec4 h=texture(hand,u);
            col=mix(col,h.rgb*(.81+.18*strike),s(.25,.95,h.a));
        }
    }
    return col;
}
#endif
vec3 gateway(vec2 p,float t,out float mask){
#ifdef GUARDIAN
    // A rigid rectangular threshold. Use physical screen units so the rim
    // has the same thickness across the top, sides and foot of the gate.
    vec2 halfSize=vec2(.113,.218);
    vec2 q=p/halfSize;
    vec2 side=abs(p)-halfSize;
    float edge=max(side.x,side.y);
    float d=(min(edge,0.)+length(max(side,0.)))/halfSize.x;
    mask=1.-s(-.009,.006,d);
    // Shifting scarlet curtains stay inside the threshold. The halo carries
    // their changing intensity into the clearing without distorting the rim.
    float flow=fb(q*vec2(3.8,1.68)+vec2(.16*t,1.27*t));
    float folds=fb(q*vec2(12.8,2.35)+vec2(2.74*flow,.85*t));
    float flame=fb(q*vec2(25.,3.4)+vec2(2.8*folds,2.03*t));
    float silk=sat(.98*folds+.78*flame-.17);
    vec3 curtain=vec3(.42,.004,.026)+vec3(.77,.105,.052)*sq(silk);
    curtain+=vec3(1.,.385,.145)*pow(silk,5.)*(.35+.77*g(q.x,.59));
    curtain+=vec3(.62,.22,.106)*g(q.x+.027*(folds-.48),.031)*(.49+.55*flame);
    float plume=fb(q*vec2(19.,6.4)+vec2(1.8*flow,2.6*t));
    float glow=g(d,.225)*(.22+1.35*sq(plume))+.39*g(d,.72);
    vec3 c=curtain*mask+vec3(1.,.044,.024)*glow;
    c+=vec3(1.,.225,.053)*g(d,.064)*(.44+1.17*plume);
    c+=vec3(1.,.65,.39)*g(d,.017)*(.64+.79*flame);
    c+=vec3(1.,.36,.12)*g(q.y-.02,.007)*g(q.x,1.95)*.24;
    c+=vec3(.91,.068,.026)*g(q.y-1.02,.092)*g(q.x,1.31)*.50;
    return c;
#else
    // A pointed arch with a curtain of rising fire and a luminous horizon.
    vec2 q=p/vec2(.103,.218);
    q.x*=1.+.60*sq(min(q.y,0.));
    float R=length(q);
    float n=fb(q*vec2(5.,2.6)+vec2(.3*t,1.83*t));
    float d=R-1.+.14*(n-.5);
    mask=s(.027,-.044,d);
    float threads=fb(q*vec2(15.,3.3)+vec2(n*4.,2.5*t));
    float flame=fb(q*vec2(7.,2.2)+vec2(threads*3.,2.*t));
    float glow=g(d,.26)*(.32+1.52*sq(flame));
    float edge=(.75+threads)*g(d,.044)+.59*g(d,.008);
    float silk=sat(threads*.92+flame*.76-.16);
    vec3 c=ruby*(glow+.52*g(d,.67)+edge*1.3);
    c+=vec3(1.,.60,.24)*edge;
    c+=mask*(vec3(.53,.017,.047)+vec3(.93,.23,.056)*pow(silk,3.));
    c+=vec3(1.,.47,.21)*mask*(sq(silk)*g(q.x,.36)+g(q.x,.025)*.64);
    c+=vec3(1.,.78,.45)*g(q.x,.042)*g(q.y-.05,.44);
    c+=vec3(1.,.40,.12)*g(q.y-.02,.009)*g(q.x,1.93)*.28;
    return c;
#endif
}
vec3 bough(vec3 col,vec2 v){
    if(min(v.x,v.y)<0.||max(v.x,v.y)>1.) return col;
    vec4 leaf=textureLod(oak,v,1.9);
    return mix(col,leaf.rgb*vec3(.65,.85,.94),leaf.a);
}
vec3 stones(){
    float t=now-T_stones;
    float open=ease(T_branches,T_path+1.98);
    float walk=ease(T_branches,T_shot);
    float rush=sat((now-T_shot)/.805);
    float view=(1.-.165*walk)*(1.-.986*pow(rush,1.25));
    vec2 center=vec2(.5,.461);
    vec2 v=vec2(.5,.5-.039*(1.-view))+(uv-.5)*view;
    vec2 p=(v-center)*ar;
    vec3 col=texture(circle,v).rgb;
    float instant=now*.63;
    float mist=fb(v*vec2(6.,27.)+vec2(.086*now,.16*sin(instant)));
    col+=vec3(.17,.30,.488)*mist*g(v.y-.543,.060);
    float opacity;
    vec3 gate=gateway(p,t,opacity);
    float pulse=.83+.12*sin(t*2.1)+.05*sin(t*6.284);
    col=col*(1.-opacity)+gate*pulse;
    float ripple=noise(v*vec2(180.,376.)+vec2(0.,-t*3.));
    col+=ruby*g(v.y-.762,.054)*g(p.x,.09)*ripple*pulse*.80;
    col+=stars(p,17.,1.74,1.,.038)*vec3(1.,.47,.17)*g(p.x,.41);
    col+=stars(p,6.,1.,40.,.06)*ruby*.94;
    col+=vec3(.2,.32,.39)*g(length((v-vec2(.212,.09))*ar),.129);
    // Six independently positioned foreground branches open on the clearing.
    if(open<.99){
        float L=open*.81;
        float sway=sin(t*1.26)*.008;
        for(int k=0;k<3;k++){
            float f=float(k);
            vec2 b=vec2(v.x+L*(1.+.13*f),v.y+.064-.327*f+sway*sin(f+3.));
            vec2 c=vec2(1.-v.x+L*(1.+.17*f),v.y+.107-.31*f-sway);
            col=bough(col,b/vec2(.76-.054*f,.626));
            col=bough(col,c/vec2(.707+.042*f,.62));
        }
    }
    col=mix(col,vec3(1.,.904,.792),s(.57,.964,rush));
    return col;
}
vec3 title(){
    float t=now-T_title;
    vec2 p=(uv-.5)*ar;
    vec2 v=(uv-.5)*(1.-t*.006)+.5;
    vec3 col=texture(citadel,v).rgb;
    float ripple=noise(v*vec2(177.,530.)+vec2(.69*t,t*3.29));
    col+=s(.86,.895,v.y)*s(.21,.65,col.r)*(ripple-.48)*.38*amber;
    float fog=fb(v*vec2(7.,35.)-vec2(.129*t,0.));
    col+=vec3(.157,.246,.29)*g(v.y-.841,.046)*fog;
    col+=stars(p,23.,.78,32.,-.001)*s(.60,.24,v.y)*.54;
    col+=amber*g(length((v-vec2(.44,.665))*ar),.154)*(.077+.022*sin(t*1.3));
    return gild(col,uv,.295,.03+.16*t,false);
}
