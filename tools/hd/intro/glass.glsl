// The screen is an unbroken sheet of blue-violet plasma. Local distortion
// comes from the rendered head's actual depth, never a circular cut-out.
uniform sampler2D relief;
uniform vec4 push;
float heightAt(vec2 p) { return texture(relief,p).a; }
float softDepth(vec2 p, vec2 r){
    float d=heightAt(p)*.2;
    for(int i=0;i<8;i++){
        vec2 v=vec2(cos(float(i)*.785398),sin(float(i)*.785398));
        d+=heightAt(p+v*r)*.1;
    }
    return d;
}
vec3 screenBlue(vec2 p,float t){
    float n=fb(p*3.2+vec2(.025*t,t*.087));
    float k=fb(p*7.5+vec2(-t*.083,t*.025)+n*2.4);
    float h=fb(p*15.5+k*2.23+vec2(.13*t,t*-.09));
    float veins=pow(sat(1.-abs(h-.51)*3.92),5.);
    float intensity=sat(.89*n+.82*k+.57*h+.25*veins-.623);
    vec3 light=mix(vec3(.038,.084,.451),vec3(.421,.064,.91),.59+.36*sin(.32*t+6.*k));
    vec3 col=vec3(.014,.014,.112)+light*intensity;
    col+=vec3(.052,.276,.533)*(sq(intensity)+.36*veins)*(.5+h);
    return col;
}
vec3 astral(vec2 uv0){
    float time=now-T_static;
    vec2 xy=(uv0-.5)*ar;
    if(now>=T_outnoise) return pinpoint(xy+.00076*vec2(sin(233.*time),cos(now*288.)));
    if(now>=T_outstatic || now<T_static2 || (now>=T_static2+.20&&now<T_static3) ||
       (now>=T_static3+.2 && now<T_current)) return snow(uv0,time);
    vec4 face=texture(relief,uv0);
    float d=face.a;
    float weight=push.x;
    float swell=s(.02,.43,weight);
    float appear=s(.66,.98,push.w);
    float pressing=swell*(1.-appear);
    float depth=softDepth(uv0,texel*6.);
    float rim=softDepth(uv0,texel*21.);
    float farMask=softDepth(uv0,texel*55.);
    vec2 slope=vec2(heightAt(uv0+vec2(.006,0))-heightAt(uv0-vec2(.006,0)),
                    heightAt(uv0+vec2(0,.01))-heightAt(uv0-vec2(0,.01)));
    vec2 origin=vec2(-.159*push.y,-.174*push.y-.124*push.z);
    vec2 relative=(uv0-.5-origin)*ar;
    vec2 lens=relative*(.25*depth+.16*rim+.14*farMask)*weight;
    vec2 p=xy-lens*(1.-.88*appear)-clamp(slope,vec2(-.11),vec2(.11))*.154*swell;
    vec3 plasma=screenBlue(p,time);
    float distort=sat(1.25*length(slope))*swell;
    float band=sin((uv0.y+depth*.085*pressing)*1715.-time*4.7);
    plasma*=.94+.056*band+.035*sin(66.*p.y+5.*time);
    float deep=s(.01,.15,d);
    float edge=abs(d-depth);
    float bulge=s(.20,.39,weight)*deep*s(.07,.62,d+.25*weight);
    float bulgeLight=clamp(.28-4.8*dot(slope,vec2(.32,.78)),0.,1.);
    vec3 col=plasma*(1.-.8*sat(farMask*2.1)*swell);
    vec3 refraction=plasma*(.46+.84*bulgeLight)+ice*(.12+bulgeLight*.65)*distort;
    float patch=fb(p*12.+time*.13);
    float reveal=s(.86,.99,weight+d*.27+(patch-.5)*.09)*s(.60,.78,push.w);
    float exposure=max(reveal,appear)*deep;
    vec3 skin=face.rgb;
    vec3 embossed=refraction+vec3(.18,.44,.86)*bulgeLight*d;
    embossed+=vec3(.31,.51,.94)*dot(skin,vec3(.39,.47,.14))*s(.13,.7,weight);
    col=mix(col,embossed,bulge);
    col=mix(col,skin,exposure);
    float glint=s(.065,.46,edge)*swell*(.3+.7*appear);
    col+=vec3(.45,.79,1.)*(glint*(.76-.51*appear)+.075*distort*pressing);
    col+=vec3(.20,.35,.93)*(sat(rim*2.4)-deep*.79)*swell*(1.-deep)*.37;
    // Outgoing horizontal sync errors at impact and release.
    float k=0.;
    for(int i=0;i<4;i++){
        float delta=now-(i==0?T_guardian1:i==1?T_guardian2:i==2?T_guardian3:T_guardian4);
        if(delta>=0.&&delta<1.4) k+=exp(-delta*3.3)*g(fract(uv0.y+delta*.97)-.48,.066);
    }
    col+=ice*k*(.11+.11*noise(vec2(uv0.y*122.,time*32.)));
    return col;
}
