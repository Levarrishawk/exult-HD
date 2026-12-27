#ifdef GUARDIAN
// All shading is clipped to the three lines of type, including the bevels.
vec3 closingTitle(){
    vec2 q=uv;
    float alpha=texture(letters,q).r;
    if(alpha<=0.) return vec3(0.);
    float y=q.y*1080.;
    vec2 slope=vec2(1.6,2.4)*texel*(y<570.?1.:y<700.?.72:.55);
    float bevel=texture(letters,q+slope).r-texture(letters,q-slope).r;
    float h=y<570.?(y-315.)/217.:y<700.?(y-598.)/77.:(y-723.)/47.;
    vec3 blue=mix(vec3(.48,.79,1.),vec3(.076,.30,.79),s(.06,.74,h));
    blue+=vec3(.28,.32,.19)*g(h-.91,.22);
    blue+=vec3(.22,.19,.095)*g(h-.32,.11);
    blue+=vec3(.35,.35,.24)*bevel;
    return clamp(blue,0.,1.)*alpha;
}
#endif
void main(){
#ifdef GUARDIAN
    if(scene==5){
        pixel=vec4(closingTitle()*levels.x,1.);
        return;
    }
#endif
    vec2 p=(uv-.5)*ar;
    vec3 c=vec3(0.);
    if(scene==0){
        c+=.065*vec3(.18,.32,.42)*g(length(p),.45);
        c+=stars(p,16.,.87,5.,.018)*.54*amber;
        c=gild(c,uv,.499,-.05+.42*now,true);
    }
    else if(scene==1) c=forest();
    else if(scene==2) c=astral(uv);
    else if(scene==3) c=desk();
    else if(scene==4) c=stones();
    else c=title();
    // Preserve the detail in hot highlights.
    vec3 excess=max(c-.82,vec3(0.));
    c=min(c,vec3(.82))+.18*(1.-exp(-excess/.215));
    c*=1.-.27*s(.43,1.09,length(p));
    c=caption(c);
    float grain=hash(floor(gl_FragCoord.xy)+fract(now)*544.);
    c+=(grain-.5)*.016;
    pixel=vec4(c*levels.x,1.);
}
