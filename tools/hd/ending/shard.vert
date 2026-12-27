#version 330
uniform vec3 cam;
uniform vec2 aim;
uniform float t;
uniform int shadow;
in vec3 pos, normal, center, velocity, spin;
in float edge,face;
out vec3 world, N;
out vec2 xy;
out float border, onset, altitude;
flat out float surface;
mat2 turn(float x){return mat2(cos(x),sin(x),-sin(x),cos(x));}
void main(){
    xy=pos.xy; border=edge; surface=face;
    float delay=length(center.xy-vec2(7,-34))*.00061+.007*abs(spin.z);
    float a=max(t-31.27-delay,0.);
    onset=smoothstep(0.,.042,a);
    float gravity=741.;
    float size=center.z, vy=velocity.y, plane=179.15;
    float shardHeight=1.8+.15*size+abs(spin.z)*.73;
    plane=193.-shardHeight;
    float impact=(sqrt(max(0.,vy*vy+2.*gravity*(plane-center.y)))-vy)/gravity;
    float b=max(0.,a-impact);
    float m=min(impact,a);
    float bounce=.258*(vy+gravity*impact);
    float period=2.*bounce/gravity;
    float hop1=min(b,period);
    float hop2=clamp(b-period,0.,period*.32);
    float hop=hop1*(bounce-.5*gravity*hop1)+hop2*(bounce*.32-.5*gravity*hop2);
    vec3 hub=vec3(center.xy,13.5);
    float roll=m+.19*(1.-exp(-4.*b));
    float z=spin.z*roll;
    vec3 angles=spin*roll;
    float rest=smoothstep(.0,.36,b);
    angles.xy=mix(angles.xy,vec2(round(angles.x/3.14159265)*3.14159265+1.5707963,round(angles.y/3.14159265)*3.14159265),rest);
    vec3 q=pos-hub;
    q.z*=mix(1.,shardHeight/13.5,smoothstep(.0,.21,a));
    q.z+=onset*(.14*spin.x*q.x+.13*spin.y*q.y);
    angles.y+=rest*.18*sin(spin.z);
    angles.x+=rest*.21*cos(spin.x);
    N=normal;
    q.xy=turn(z)*q.xy; N.xy=turn(z)*N.xy;
    q.yz=turn(angles.x)*q.yz; N.yz=turn(angles.x)*N.yz;
    q.xz=turn(angles.y)*q.xz; N.xz=turn(angles.y)*N.xz;
    hub.xz+=velocity.xz*roll;
    hub.y+=vy*m+.5*gravity*m*m-hop;
    if(a>0.) hub.y=min(hub.y,plane-abs(cos(angles.x))*size*.31);
    altitude=max(0.,179.-hub.y);
    world=q+hub;
    if(shadow!=0){
        world.x+=altitude*.19;
        world.y=193.;
        world.z-=altitude*.31;
    }
    float depth=cam.z+world.z;
    vec2 film=1100.*(world.xy-cam.xy-aim*depth);
    gl_Position=vec4(film/vec2(836.44444,470.5),depth*1.003-10.,depth);
}
