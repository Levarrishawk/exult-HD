// Three manifestations in a field of cold plasma. Polar coordinates on
// concentric shells keep the corona continuous across the angle seam.
vec3 veils(vec2 p,float t){
    float n=fb(p*2.+vec2(.023*t,t*.04));
    float h=fb(p*3.2+vec2(-.035*t,t*.012)+2.3*n);
    float clouds=fb(p*vec2(4.,7.)+3.3*h-vec2(-.04*t,.08*t));
    float veins=pow(sat(1.-abs(clouds-.51)*3.3),6.);
    vec3 c=vec3(.008,.016,.054)+vec3(.022,.069,.195)*n;
    c+=mix(vec3(.157,.084,.52),vec3(.061,.532,.859),h)*((1.68*clouds*clouds+.28*veins)*h);
    return c*(.58+.59*h);
}
// The emissive threads sit on tilted circular orbits. Solve for the
// intersection with each plane and suppress the far arcs behind the core.
vec3 orbit(vec2 q,float t,float tilt,float angle,float k,vec3 tint){
    vec2 p=rot(angle)*q;
    float height=.052*sin(p.x*1.7+k+t*.27)+.04*sin(p.x*4.-t*.19);
    vec2 v=vec2(p.x,(p.y+height)/tilt);
    float r=length(v);
    vec2 dir=v/(r+.0001);
    float side=s(-.60,.2,v.y);
    float show=mix(s(.99,1.027,length(q)),1.,side);
    float ring=s(1.11,1.6,r)*s(3.2,1.8,r);
    if(show*ring<.001) return vec3(0.);
    float a=t*.16+k*2.;
    float b=fb(rot(a)*dir*3.+vec2(r*2.,-t*.21));
    float value=noise(vec2(r*82.+b*6.,4.*dot(rot(a)*dir,vec2(.7,.51))+k*34.));
    float rays=g(r-1.60+.25*(b-.5),.020)+.5*g(r-1.82+.16*(b-.5),.007);
    float dust=pow(value,5.)*1.9+.115;
    return tint*(dust+rays)*ring*show*sq(b)*(.45+side*1.7);
}
// Debris uses perspective division with an orbital camera, giving the
// brightest sparks independent depth, velocity and occultation.
vec3 debris(vec2 p,float time,float size){
    vec3 c=vec3(0.);
    for(int k=0;k<6;k++){
        float layer=float(k);
        float z=fract(time*.025+.16666*layer);
        vec2 coord=rot(time*(.012+.007*layer))*(p*(1.8-z));
        vec2 id=floor(coord*9.+37.*layer);
        vec2 local=fract(coord*9.+37.*layer);
        vec4 seed=textureLod(randoms,(id+.5)/512.,0.);
        vec2 v=(local-.18-.64*seed.xy);
        float d=length(v);
        float focus=.004+.022*sq(z)*pow(seed.w,3.);
        float grain=g(d,focus)+.25*g(d,focus*3.);
        float occlude=s(.23,.84,z)+s(size*.96,size*1.06,length(p));
        float amp=s(.67,.971,seed.z)*sin(PI*z)*min(occlude,1.);
        c+=mix(ice,ruby,.18+.82*seed.w)*grain*amp*(.76+.35*sin(time*3.+seed.y*72.));
    }
    return c;
}
vec3 eclipse(vec2 p,float t,float size,float voice,float epoch){
    float r=length(p);
    vec2 q=p/size;
    float R=r/size;
    vec2 radial=q/(R+.00001);
    float spin=.08*t+.32*sin(t*.198);
    vec2 u=rot(spin)*radial;
    float b=fb(u*3.+vec2(.08*t,R*.9));
    float v=fb(rot(-spin)*radial*6.+vec2(0.,-t*.262)+2.*b);
    float detail=fb(23.*u+vec2(5.*v,R*3.-t*.8));
    float breakup=(v-.5)*.148+(b-.5)*.15+(detail-.5)*.07;
    float delta=R-1.+breakup;
    float power=.58+.52*voice+.15*sin(t*.7);
    vec3 hot=mix(vec3(1.,.23,.051),vec3(1.,.54,.134),epoch);
    vec3 cold=mix(vec3(.082,.45,1.),vec3(.49,.2,1.),epoch);
    float heat=s(-.83,.3,cos(2.8*b+u.y*2.2-.13*t)+.5*u.x+voice*.55);
    vec3 fire=mix(cold,hot,heat);
    // Rays and long strands flow along the moving radial field.
    float stream=fb(rot(.35*log(.01+R)+.1*b)*u*vec2(44.,61.)+vec2(v*2.,t*.21));
    float streaks=pow(sat(stream*1.31),4.)*g(delta,.66)*s(-.09,.14,delta);
    float prominence=v*.63+detail*.37;
    float plume=g(delta-.04,.06+sq(prominence)*.62);
    float edge=g(delta,.012)*1.76+g(delta,.043)*.74+g(delta,.102)*.39;
    float halo=power*(.26*g(delta,.54)+.24*g(delta,.22)+.18*g(delta,1.3));
    vec3 col=fire*(edge*(.36+.96*detail)+streaks*1.04+halo+plume*sq(prominence)*1.9);
    col+=vec3(1.,.68,.49)*g(delta,.009)*(.7+voice*.48);
    col+=fire*g(delta+.025,.009)*(.4+v);

    // The central void gradually opens onto a second, much smaller light.
    float core=s(-.006,-.034,delta);
    vec2 sphere=rot(.235*t)*q;
    float inner=fb(sphere*2.2+vec2(-t*.05,t*.08)+b);
    float dark=pow(sat(1.-R),.28);
    col*=1.-core*.955;
    col+=core*(.14*vec3(.28,.43,.76)*inner+.065*fire*sq(1.-dark));
    float phase=s(T_rise,T_voice,now)*s(T_guardian4,T_voice_end,now);
    float aperture=.12+voice*.072+.026*sin(t*.35);
    float ribbon=R-aperture+breakup*.13;
    float well=g(ribbon,.006)*.44+g(ribbon,.026)*.24+.6*g(R,.235);
    float spokes=pow(detail*1.12,3.)*g(R,.50);
    float pulse=g(R,.018+voice*.05)+g(R,.07)*.33+g(q.y,.0045)*g(q.x,.65)*voice;
    col+=phase*((hot*(well+spokes))*(.23+1.09*voice)+vec3(1.,.78,.48)*pulse*(.5+voice));
    // Slow sweeping, high-contrast streamers in front of the sphere.
    float theta=.34*cos(.153*t)+.21*sin(.097*t)+.18*epoch;
    col+=orbit(q,t,.33+.21*sin(t*.081),theta,3.,hot)*(.78+.37*voice);
    col+=orbit(q,t,.55+.22*sin(t*.092),theta-.22,9.,cold)*.66;
    col+=orbit(q,t,.36,theta+.34+.36*sin(t*.118),1.,vec3(.96,.63,.41))*.29;
    return col;
}
vec3 astral(vec2 uv0){
    float time=now-T_static;
    vec2 xy=(uv0-.5)*ar;
    if(now>=T_outnoise) return pinpoint(xy+.00085*(vec2(hash(xy*0.+floor(now*60.)),cos(now*288.))-.5));
    if(now>=T_outstatic || now<T_static2 || (now>=T_static2+.20&&now<T_static3) ||
       (now>=T_static3+.2 && now<T_current)) return snow(uv0,time);
    float stage1=ease(T_guardian1,T_guardian1+.67)*ease(T_guardian1+1.36,T_guardian1+.67);
    float stage2=ease(T_guardian2,T_guardian2+.76)*ease(T_guardian2+1.52,T_guardian2+.76);
    float reveal=ease(T_guardian3,T_guardian3+1.05)*ease(T_guardian4+1.05,T_guardian4);
    float weight=max(max(stage1,stage2),reveal);
    float voice=levels.z;
    float t=now-T_voice;
    float evolve=s(11.,23.,t);
    float last=s(31.,43.,t);
    vec2 center=vec2(-.283,-.252)*stage1+vec2(.03,-.143)*stage2;
    center+=vec2(.178*sin(t*.169),.041*cos(.228*t))*reveal*s(-1.,12.,t)*s(45.,29.,t);
    vec2 p=xy-center;
    float R=length(p);
    float size=.108*stage1+.161*stage2+reveal*(.248+.072*evolve+.054*last+.048*sin(.36*t)*s(.0,6.,t));
    size*=1.+.043*voice;
    float lens=atan(R*5.)*.083*weight;
    vec2 space=rot(lens-.027*time)*(p+.23*center)*(1.-weight*.42*g(R,max(size,.1)*1.67));
    vec3 sky=veils(space*(1.42-.26*last),time);
    sky+=stars(space,53.,1.,2.,.002)+stars(space,24.,1.9,6.,-.003)*.6;
    vec3 c=sky;
    if(weight>.0001){
        float cutoff=s(size*.85,size*1.12,R);
        vec3 sun=eclipse(rot(.025*sin(t*.28))*p,time,max(.019,size),voice,last);
        c=mix(c,sky*(.105+.69*cutoff)+sun,s(.0,.4,weight));
    }
    c+=debris(p,time,size);
    float shock=0.;
    for(int i=0;i<4;i++){
        float a=now-(i==0?T_guardian1:i==1?T_guardian2:i==2?T_guardian3:T_guardian4);
        if(a>0. && a<1.55) shock+=g(R-.65*a,.026+.06*a)*exp(-a*2.);
    }
    c+=.52*ice*shock;
    return c;
}
