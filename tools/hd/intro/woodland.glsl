// Original widescreen woodland, hand-illustrated Britannia chart and study.
// The woodland uses screen UVs. The study uses coordinates on a 1881 x 836 set.
uniform sampler2D monarch, britannia, moonstone;
uniform vec4 shutter;

vec3 summerTitle(vec3 c){
    // The outer stroke and bevel follow the Victorian Std outlines.
    vec2 q=(uv-vec2(.5,.25))/vec2(1.285,1.145)+vec2(.5,.25);
    float coverage=texture(letters,q).r;
    float bevel=texture(letters,q+texel*1.85).r-texture(letters,q-texel*1.85).r;
    float stroke=0.,shadow=0.;
    for(int i=0;i<10;i++){
        vec2 n=vec2(cos(float(i)*TAU*.1),sin(float(i)*TAU*.1));
        stroke+=texture(letters,q+n*texel*2.6).r*.1;
        shadow+=texture(letters,q+(n*5.5-vec2(1.,6.))*texel).r*.1;
    }
    float h=(q.y*1080.-155.)/208.;
    vec3 enamel=mix(vec3(.85,.128,.039),vec3(1.,.704,.081),s(-.03,.42,h));
    enamel=mix(enamel,vec3(1.,.962,.613),s(.3,.65,h));
    enamel=mix(enamel,vec3(.53,.95,.94),s(.63,.97,h));
    enamel+=.17*g(h-.625,.095)+.18*bevel;
    c*=1.-.86*s(.006,.66,shadow);
    c=mix(c,vec3(1.,.973,.73),s(.04,.32,stroke));
    return mix(c,enamel,coverage);
}

vec3 wingSample(vec3 c,vec4 pose){
    float t=now-T_flight;
    float landing=ease(T_perch-1.15,T_perch);
    vec2 screen=(uv-pose.xy)*ar;
    float roll=pose.w*.93+.09*sin(t*4.3)*(1.-landing);
    vec2 view=rot(roll)*screen/mix(.285,.255,landing);
    float bank=(pose.w*.22+.064*sin(t*4.9))*(1.-landing);
    float side=sign(view.x);
    float pitch=mix(.45,.105,landing)+.10*sin(t*5.)*(1.-landing);
    float fold=pose.z*1.32+side*bank;
    // Intersect the view ray with each wing plane rotated around the thorax.
    // Depth foreshortens the tips and raises them as the wings fold.
    float hinge=.028;
    float x=max(0.,abs(view.x)-hinge);
    float breadth=x/max(.12,cos(fold)+x*sin(fold)*.30);
    float z=breadth*sin(fold);
    float y=(view.y*(1.-.30*z)+z*sin(pitch))/cos(pitch);
    vec2 w=vec2(side*(min(abs(view.x),hinge)+breadth),y*2.)+vec2(.5,.435);
    vec4 insect=texture(monarch,w);
    if(min(w.x,w.y)<0.||max(w.x,w.y)>1.)insect.a=0.;
    insect.rgb*=mix(1.,.76+.28*cos(fold),s(.012,.105,x));
    vec3 shade=c*(1.-.2*landing*texture(monarch,w-vec2(.007,.045)).a*float(w.y<1.045));
    return mix(shade,insect.rgb,s(.035,.94,insect.a));
}
vec3 butterfly(vec3 c){
    if(wing.x<0.||length((uv-wing.xy)*ar)>.22)return c;
    // Integrate the two hinges and their translation over half a frame.
    vec3 accum=vec3(0.);
    for(int i=0;i<7;i++)
        accum+=wingSample(c,wing+shutter*((float(i)-3.)/7.));
    return accum/7.;
}
vec3 forest(){
    vec2 v=uv;
    vec3 col=texture(grove,v).rgb;
    // Two breezes cross the leafy canopy and scatter light over the grass.
    float t=now-T_grove;
    float canopy=s(.67,.39,v.y)*s(.04,.34,col.g-col.b);
    float light=fb(v*vec2(13.,7.)+vec2(t*.17,t*.025));
    float grass=s(.70,.91,v.y)*s(.008,.24,col.g-col.b);
    col*=1.+(.47*canopy+.26*grass)*(light-.50);
    col*=1.-.22*s(.5,.2,v.y);
    col=mix(col,col*vec3(.87,.96,1.10),s(.03,.3,col.b-col.r));
    return butterfly(summerTitle(col));
}

// Wood, brass tacks, cotton and monitor are all on the same camera track.
vec3 tack(vec2 p,vec3 c){
    float r=length(p);
    c*=1.-.88*g(length(p-vec2(2.6,4.)),7.);
    vec3 metal=vec3(.52,.30,.094)*(.72-.034*p.y)+.51*g(r-5.3,.7);
    metal+=vec3(1.,.88,.59)*g(length(p+vec2(2.,2.4)),2.);
    return mix(c,metal,s(6.7,5.5,r));
}

vec3 hangingChart(vec2 point,vec3 base){
    vec2 p=rot(-.031)*(point-vec2(1257.,272.));
    if(abs(p.x)>400.||abs(p.y)>321.)return base;
    vec2 dims=vec2(655.,493.);
    vec2 st=p/dims+.5;
    // A cloth pinned by two corners forms a catenary. Its old pressed
    // quarter folds catch the raking light of the desk lamp.
    float span=sin(st.x*PI);
    float sag=span*(.048-.024*st.y)+.011*sin(st.x*TAU*2.)*st.y;
    st.y-=sag;
    float u=st.x+.008*sin(8.*st.y-2.)+.013*sin(4.*st.y)*sin(st.x*PI*3.);
    float wave=sin(31.*u+.32*sin(st.y*6.));
    st.x+=st.y*(.012*wave+.016*sin(st.y*6.-1.));
    st.y+=.007*sin(st.x*18.+st.y*4.);
    float noiseField=fb(st*vec2(19.,14.));
    st+=.005*(noiseField-.5);
    vec2 q=(abs(st-.5)-.5)*dims;
    float seam=max(q.x,q.y);
    vec2 offset=(abs(st-.5-vec2(.018,.026))-.5)*dims;
    float drop=max(offset.x,offset.y);
    base*=1.-.73*s(26.,-4.,drop);
    if(seam>3.)return base;
    float folds=.106*wave-.058*cos(2.*wave)+.067*sin(17.*st.y+4.*st.x);
    vec2 bend=fract(st*4.+.5)-.5;
    folds+=.146*(g(bend.x+.028,.052)-g(bend.x-.04,.102));
    folds+=.088*(g(bend.y+.04,.047)-g(bend.y-.03,.089));
    float weave=noise(st*vec2(515.,393.))*.17+noise(st*vec2(193.,453.))*.067-.116;
    float wash=.80+.135*(.48-st.x)-.18*st.y+.14*noiseField+folds+weave;
    vec3 fabric=texture(britannia,st).rgb;
    fabric=(fabric-.34)*1.08+.305;
    fabric*=vec3(1.015,.985,.91)*wash;
    fabric+=vec3(.068,.043,.01)*g(st.x,.36);
    fabric*=1.-.28*g(seam+2.,1.1);
    vec3 c=mix(base,fabric,s(.84,-.7,seam));
    c=tack((st-vec2(.017,.017))*dims,c);
    c=tack((st-vec2(.982,.017))*dims,c);
    return c;
}

vec3 cathodeRay(vec2 point,vec3 c,float t){
    vec2 a=(point-vec2(462.,285.))/vec2(255.,199.);
    vec2 cr=a*(1.+.065*a.yx*a.yx);
    float edge=max(abs(cr.x),abs(cr.y));
    if(edge>1.44)return c;
    float illumination=.052;
    vec3 screen=vec3(.006,.013,.019);
    if(t<.4)screen+=pinpoint(a*vec2(.74,.53));
    else if(levels.w==1.){
        screen+=snow(.5*cr+.5,t);
        illumination=.68;
    }else if(levels.w==2.){
        vec2 coords=.5+.5*cr;
        float type=texture(wordmark,coords).r;
        screen+=mix(texture(citadel,coords).rgb*.86,vec3(.96,.82,.52),type)*vec3(.828,1.,1.17);
        illumination=.37;
    }
    screen*=.88+.105*cos(cr.y*PI*152.)+.012*sin(145.*t);
    screen+=ice*.06*g(cr.y-.9*sin(.72*t),.22)*illumination;
    float mask=s(.995,.966,edge);
    return mix(c,screen,mask)+ice*illumination*(.16*g(edge-1.,.19)+.085*g(edge-1.,.8));
}
vec3 orbOfMoons(vec2 point,vec3 wood){
    vec2 p=point-vec2(1238.,690.);
    if(abs(p.x)>240.||abs(p.y)>128.)return wood;
    // About five centimetres across, set on the wood with a contact shadow.
    vec2 st=p/vec2(98.,61.3)+.5;
    float phase=now-T_tilt;
    float pulse=.78-.22*cos(phase*2.16+.8);
    float strength=.12+ease(T_tilt+.18,T_orb-.28)*pulse;
    vec3 moon=vec3(.615,.839,1.);
    float table=g(length((p-vec2(1.,23.))/vec2(85.,33.)),1.);
    vec2 reflection=p-vec2(1.,42.);
    float shine=g(length(reflection/vec2(45.,31.)),1.);
    float grain=.22+.67*wood.r+.10*noise(point*vec2(.4,1.8));
    wood=mix(wood,moon*grain,table*strength*.91);
    wood+=shine*moon*strength*grain*.42;
    wood*=1.-.78*g(length((p-vec2(5.,25.))/vec2(43.,7.)),1.);
    wood*=1.-.34*g(length((p-vec2(20.,21.))/vec2(43.,13.)),1.);
    vec4 rock=texture(moonstone,st);
    if(min(st.x,st.y)<0.||max(st.x,st.y)>1.)rock.a=0.;
    float high=s(.31,.85,rock.b);
    float vein=s(.012,.11,rock.b-rock.r);
    vec3 stone=rock.rgb*vec3(.92,.92,.98)*.80;
    stone+=moon*strength*(.15+.34*high+.19*vein)*(.95-.38*st.y);
    float bloom=g(length((p-vec2(4.,-5.))/vec2(45.,30.)),1.);
    return mix(wood,stone,s(.07,.94,rock.a))+moon*.24*strength*bloom;
}

vec3 desk(){
    float t=now-T_desk;
    float zoom=ease(T_desk,T_hit);
    float pan=ease(T_pan,T_pan_end);
    float down=ease(T_tilt,T_orb);
    float push=ease(T_orb,T_stones);
    vec2 center=mix(vec2(462.,285.),vec2(552.,316.),zoom);
    center=mix(center,vec2(1236.,324.),pan);
    center=mix(center,vec2(1159.,627.),down);
    center=mix(center,vec2(1166.,696.),push);
    float height=mix(248.,610.,zoom);
    height=mix(height,646.,pan);
    height=mix(height,399.,down);
    height=mix(height,265.,push);
    vec2 point=center+(uv-.5)*height*ar;
    float elapsed=now-T_monitorslap;
    float phase=elapsed-.6*clamp(floor((elapsed+.25)/.6),0.,2.);
    float hit=exp(-abs(phase)*18.)*sin(phase*138.);
    point.x+=7.*hit;
    vec3 col=texture(study,point/vec2(1881.,836.)).rgb*vec3(.84,.847,.904);
    col=cathodeRay(point,col,t);
    col=hangingChart(point,col);
    col=orbOfMoons(point,col);
    if(elapsed>-.22 && elapsed<1.94){
        float strike=s(-.20,0.,phase)*s(.33,.064,phase);
        float enter=s(-.22,-.04,elapsed)*s(1.91,1.39,elapsed);
        vec2 wrist=vec2(-21.+68.*strike,536.-61.*strike);
        vec2 coord=rot(.26*(1.-strike)+.13*(1.-enter))*(point-wrist);
        coord+=vec2(190.,-370.)*(1.-enter);
        vec2 u=coord/vec2(369.,554.)+vec2(.5,.535);
        if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){
            vec4 h=texture(hand,u);
            col*=1.-.42*strike*texture(hand,u-vec2(.031,.015)).a;
            col=mix(col,h.rgb*(.91+.16*strike),s(.25,.95,h.a));
        }
    }
    return col;
}
