#version 330
uniform vec3 cam;
uniform vec2 aim;
uniform float t;
uniform sampler2D parts, face, randmap;
uniform vec4 actor, leftHand, rightHand;
uniform float pressure;
in vec2 uv;
out vec4 color;
float sq(float x){return x*x;}
float g(float x){return exp(-x*x);}
float sat(float x){return clamp(x,0.,1.);}
float noise(vec2 x){return texture(randmap,x/256.).r;}
float pulse(float a,float r){return g((t-a)/r);}
mat2 turn(float x){return mat2(cos(x),sin(x),-sin(x),cos(x));}
vec3 blu=vec3(.35,.62,1.);
vec3 red=vec3(1.,.125,.016);
vec2 ray;
vec4 layer(vec4 under,vec4 over){
    float a=under.a*(1.-over.a)+over.a;
    return vec4((under.rgb*under.a*(1.-over.a)+over.rgb*over.a)/max(a,.00001),a);
}
float arc(vec2 x,float a){
    float d=abs(x.x-7.*(noise(vec2(x.y*.041,a))-0.5)-5.*(noise(vec2(x.y*.25,a*2.))-.5)
              -1.9*(noise(vec2(x.y*.69,a*3.))-.5));
    return (1.47*g(d/.51)+.47*g(d/1.9)+.19*g(d/5.3))*g(x.y/63.);
}
vec4 hand(vec2 plane,vec4 wrist,float side,float width,vec2 shoulder,float sd){
    vec2 q=cam.xy+ray*(cam.z-wrist.z)-wrist.xy;
    vec2 a=vec2(.67*shoulder.x+side*22.,max(shoulder.y+101.,wrist.y+72.));
    vec2 palmPos=cam.xy+(wrist.xy-cam.xy)*cam.z/(cam.z-wrist.z);
    vec2 point=palmPos-a;
    float angle=clamp(atan(point.x,max(40.,-point.y)),-1.34,1.34)+side*(.07+.11*cos(t*2.2));
    q=turn(-angle)*q;
    q.x*=side;
    vec2 st=q/width;
    float flex=smoothstep(.1,.59,-st.y);
    st.x*=1.+.13*flex*sin(t*4.1);
    st.y*=1.+.154*flex*(1.+sin(t*3.4+9.*st.x+1.14*side));
    vec2 pt=st*vec2(760.,760.)+vec2(1172.,534.);
    vec4 palm=texture(parts,pt/vec2(1536.,1024.));
    palm.a*=smoothstep(760.,774.,pt.x)*(1.-smoothstep(783.,924.,pt.y));
    float extend=smoothstep(0.,40.,wrist.z)*smoothstep(21.5,22.86,t);
    float attach=1.-smoothstep(0.,1.8,sd);
    float brightness=wrist.w;
    palm.a*=mix(attach,1.,extend)*brightness;
    palm.rgb*=vec3(1.1,.74,.78)*(.55+.73*brightness);
    palm.rgb+=red*.27*g(st.y/.4)*g(st.x/.34)*pressure;
    // The forearm is a tapered cylinder from the elbow to the palm heel.
    vec2 offset=turn(angle)*vec2(0,.29*width);
    vec2 target=wrist.xy+offset;

    vec2 b=cam.xy+(target-cam.xy)*cam.z/(cam.z-wrist.z);
    vec2 axis=b-a;
    float u=sat(dot(plane-a,axis)/max(dot(axis,axis),1.));
    vec2 r=plane-a-u*axis;
    float radius=mix(26.,width*.186,u)+5.*sin(u*3.14);
    float f=length(r)/radius;
    float lam=sqrt(max(0.,1.-f*f));
    float m=noise(plane*.14)*.22+noise(plane*.41)*.14+.64;
    vec4 arm=vec4(vec3(.42,.043,.028)*m*pow(lam,1.8)*(.54+.35*sin(2.3*u))+.085*blu*g((f-.95)/.051),
                  (1.-smoothstep(.94,1.,f))*brightness*mix(attach,1.,extend*smoothstep(.05,.29,u)));
    vec2 axisN=normalize(axis);
    float rside=dot(r,vec2(-axisN.y,axisN.x))*side/radius;
    vec2 loc=vec2(1158.+rside*152.,816.+abs(fract((length(plane-b)+7.)*.006)*2.-1.)*136.);
    vec3 stone=texture(parts,loc/vec2(1536.,1024.)).rgb;
    arm.rgb+=stone*pow(lam,.59)*(.42+.48*u);
    arm.a*=(1.-smoothstep(.77,1.,u)*smoothstep(.62,1.,f));
    arm.a*=.76+.24*u;
    arm.a*=mix(smoothstep(.47,1.,u),1.,actor.w);
    vec2 upper=plane-shoulder;
    vec2 link=a-shoulder;
    float k=sat(dot(upper,link)/max(dot(link,link),1.));
    float radial=length(upper-link*k)/(26.+13.*g((k-.38)/.28));
    vec3 bicep=texture(parts,vec2(1120.+128.*min(1.,radial),790.+k*165.)/vec2(1536.,1024.)).rgb;
    vec4 upperArm=vec4((bicep*.83+vec3(.074,.006,.011))*(1.-.9*smoothstep(.0,1.16,radial)),
        (1.-smoothstep(.69,1.,radial))*brightness*attach*actor.w*smoothstep(.03,.54,k));
    return layer(layer(upperArm,arm),palm);
}
void main(){
    ray=(uv-.5)*vec2(1672.8889,941.)/1100.+aim;
    vec2 plane=cam.xy+ray*cam.z;
    float sd=max(abs(plane.x)-138.,abs(plane.y+22.)-215.);
    float attach=1.-smoothstep(-.4,1.4,sd);
    float size=actor.z;
    float strength=actor.w;
    vec2 neck=actor.xy+vec2(0,.30*size);
    vec2 chest=(plane-neck)/size;
    vec2 coord=vec2(389,131)+chest*vec2(311,315);
    vec4 torso=texture(parts,coord/vec2(1536.,1024.));
    torso.a*=attach*strength*(1.-smoothstep(741.,755.,coord.x))*(1.-smoothstep(809.,989.,coord.y));
    torso.rgb*=vec3(1.,.67,.71)*(.46+.39*strength)*(1.-.82*g(chest.x/.46)*g(chest.y/.41));
    float fog=noise(plane*.02+t*.56)*.7+noise(plane*.079-t*.2)*.3;
    torso.rgb*=clamp(1.17+fog*.27-.0035*(plane.y+74.),0.,1.);
    float z=13.+pressure*43.;
    vec2 v=cam.xy+ray*(cam.z-z)-actor.xy;
    vec2 st=v/(size*vec2(1.77778,1.))+.5;
    vec4 head=texture(face,st);
    head.a=step(.007,head.a)*strength*attach;
    head.rgb*=vec3(1.07,.97,.94)*(.67+.39*strength);
    vec4 c=layer(torso,head);
    c=layer(c,hand(plane,leftHand,-1.,size*.79,neck-vec2(.74*size,-62.),sd));
    c=layer(c,hand(plane,rightHand,1.,size*.74,neck+vec2(.74*size,62.),sd));
    c.rgb*=.91+.09*fog;
    c.rgb*=mix(.62,1.,smoothstep(20.9,22.8,t));
    c.rgb*=1.-.8*smoothstep(69.,193.,plane.y);
    float flash=pulse(17.99,.13)+pulse(19.25,.14)+pulse(23.04,.18)+pulse(24.48,.15)+pulse(26.66,.19)
                +pulse(30.43,.42)+pulse(30.88,.2);
    float spark=0.;
    if(flash>.012){
        float seed=floor(t*18.)*7.;
        for(int i=0;i<6;i++){
            float h=float(i);
            vec2 loc=i<3?leftHand.xy:rightHand.xy;
            loc=cam.xy+(loc-cam.xy)*cam.z/(cam.z-(i<3?leftHand.z:rightHand.z));
            vec2 q=turn(h*1.9+seed*.08)*(plane-loc)-vec2(33.+h*4.,4.);
            spark+=arc(q,seed+h*8.)*(i<3?leftHand.w:rightHand.w);
        }
    }
    float force=pulse(30.55,.45)*.42;
    c.rgb+=blu*flash*.16*fog;
    c.rgb+=red*force*g(v.x/77.)*g(v.y/110.);
    float mist=flash*(.1+.53*fog)*attach;
    float alpha=sat(flash*spark+mist);
    c=layer(c,vec4(blu*(.09+.19*fog+1.48*sat(spark*2.8)),alpha));
    c.a*=smoothstep(16.76,17.5,t)*(1.-smoothstep(30.48,31.12,t));
    color=c;
}
